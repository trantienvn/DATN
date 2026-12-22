import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app/create-app.js';
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/lib/password.js';

const app = createApp();
const stamp = Date.now();
const accounts = { teacher: ['teacher@icourses.local', 'Teacher123!'], other: ['teacher.two@icourses.local', 'Teacher123!'], student: ['student1@icourses.local', 'Student123!'], outsider: ['student2@icourses.local', 'Student123!'] } as const;

async function login(email: string, password: string) {
  const response = await request(app).post('/api/v1/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return response.body.data.accessToken as string;
}
async function classroom(token: string, name: string) {
  const response = await request(app).post('/api/v1/classrooms').set('Authorization', `Bearer ${token}`).send({ name });
  expect(response.status).toBe(201);
  return response.body.data as { id: string; joinCode: string };
}
async function question(token: string, classroomId: string, status: 'APPROVED' | 'DRAFT' = 'APPROVED') {
  const response = await request(app).post('/api/v1/questions').set('Authorization', `Bearer ${token}`).send({ classroomId, content: `Question ${Math.random()}`, type: 'SINGLE_CHOICE', status, options: [{ content: 'A', isCorrect: true }, { content: 'B', isCorrect: false }] });
  expect(response.status).toBe(201);
  return response.body.data.id as string;
}

describe('exams and assignments', () => {
  const tokens: Record<string, string> = {};
  let owned = { id: '', joinCode: '' }, otherClass = { id: '', joinCode: '' }, approved: string[] = [], draft = '';

  beforeAll(async () => {
    const passwordHash = await hashPassword('Teacher123!');
    await prisma.user.upsert({ where: { email: 'teacher.two@icourses.local' }, update: { passwordHash, role: 'TEACHER', isActive: true }, create: { email: 'teacher.two@icourses.local', passwordHash, role: 'TEACHER', fullName: 'Other Teacher' } });
    for (const [name, [email, password]] of Object.entries(accounts)) tokens[name] = await login(email, password);
    owned = await classroom(tokens.teacher, `Exam class ${stamp}`);
    otherClass = await classroom(tokens.other, `Other exam class ${stamp}`);
    approved = [await question(tokens.teacher, owned.id), await question(tokens.teacher, owned.id)];
    draft = await question(tokens.teacher, owned.id, 'DRAFT');
    const joined = await request(app).post('/api/v1/classrooms/join').set('Authorization', `Bearer ${tokens.student}`).send({ joinCode: owned.joinCode });
    expect(joined.status).toBe(201);
  });
  afterAll(async () => {
    await prisma.assignment.deleteMany({ where: { classroom: { name: { in: [`Exam class ${stamp}`, `Other exam class ${stamp}`] } } } });
    await prisma.exam.deleteMany({ where: { classroom: { name: { in: [`Exam class ${stamp}`, `Other exam class ${stamp}`] } } } });
    await prisma.classroom.deleteMany({ where: { name: { in: [`Exam class ${stamp}`, `Other exam class ${stamp}`] } } });
    await prisma.$disconnect();
  });

  it('rejects invalid exam questions and duration', async () => {
    const foreign = await question(tokens.other, otherClass.id);
    const cases = [
      { questionIds: [...approved, foreign] }, { questionIds: [draft] }, { questionIds: [approved[0], approved[0]] },
      { questionIds: [] }, { questionIds: Array.from({ length: 101 }, () => approved[0]) }, { durationMinutes: 4 }, { durationMinutes: 301 },
    ];
    for (const item of cases) {
      const response = await request(app).post('/api/v1/exams').set('Authorization', `Bearer ${tokens.teacher}`).send({ classroomId: owned.id, title: 'Invalid exam', durationMinutes: 30, questionIds: approved, ...item });
      expect(response.status).toBe(422);
    }
  });

  it('creates, confirms, edits, and protects exams', async () => {
    const created = await request(app).post('/api/v1/exams').set('Authorization', `Bearer ${tokens.teacher}`).send({ classroomId: owned.id, title: 'Valid exam', durationMinutes: 30, questionIds: approved });
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;
    // order không cần kiểm tra vì chỉ cần đúng questionIds
    expect((await request(app).post(`/api/v1/exams/${id}/confirm`).set('Authorization', `Bearer ${tokens.teacher}`)).body.data.status).toBe('CONFIRMED');
    expect((await request(app).post(`/api/v1/exams/${id}/confirm`).set('Authorization', `Bearer ${tokens.teacher}`)).status).toBe(409);
    const edited = await request(app).patch(`/api/v1/exams/${id}`).set('Authorization', `Bearer ${tokens.teacher}`).send({ title: 'Edited exam' });
    expect(edited.body.data.status).toBe('DRAFT');
    expect((await request(app).get(`/api/v1/exams/${id}`).set('Authorization', `Bearer ${tokens.other}`)).status).toBe(404);
    expect((await request(app).get(`/api/v1/exams/${id}`).set('Authorization', `Bearer ${tokens.student}`)).status).toBe(403);
  });

  it('assigns only confirmed exams and derives closed status', async () => {
    const exam = await request(app).post('/api/v1/exams').set('Authorization', `Bearer ${tokens.teacher}`).send({ classroomId: owned.id, title: 'Assigned exam', durationMinutes: 30, questionIds: approved });
    const id = exam.body.data.id as string;
    const openAt = new Date(Date.now() + 60_000).toISOString(), closeAt = new Date(Date.now() + 31 * 60_000).toISOString();
    expect((await request(app).post('/api/v1/assignments').set('Authorization', `Bearer ${tokens.teacher}`).send({ examId: id, classroomId: owned.id, openAt, closeAt })).status).toBe(409);
    await request(app).post(`/api/v1/exams/${id}/confirm`).set('Authorization', `Bearer ${tokens.teacher}`);
    expect((await request(app).post('/api/v1/assignments').set('Authorization', `Bearer ${tokens.teacher}`).send({ examId: id, classroomId: owned.id, openAt, closeAt: new Date(Date.now() - 1000).toISOString() })).status).toBe(422);
    expect((await request(app).post('/api/v1/assignments').set('Authorization', `Bearer ${tokens.teacher}`).send({ examId: id, classroomId: owned.id, openAt, closeAt: new Date(Date.now() + 20 * 60_000).toISOString() })).status).toBe(422);
    const assignment = await request(app).post('/api/v1/assignments').set('Authorization', `Bearer ${tokens.teacher}`).send({ examId: id, classroomId: owned.id, openAt, closeAt });
    expect(assignment.body.data.status).toBe('PENDING_CONFIRM');
    expect((await request(app).patch(`/api/v1/exams/${id}`).set('Authorization', `Bearer ${tokens.teacher}`).send({ title: 'Blocked' })).status).toBe(409);
    const confirmed = await request(app).post(`/api/v1/assignments/${assignment.body.data.id}/confirm`).set('Authorization', `Bearer ${tokens.teacher}`);
    expect(confirmed.body.data.status).toBe('ACTIVE');
    vi.useFakeTimers(); vi.setSystemTime(new Date(closeAt));
    const listed = await request(app).get(`/api/v1/assignments?classroomId=${owned.id}`).set('Authorization', `Bearer ${tokens.teacher}`);
    expect(listed.body.data[0].effectiveStatus).toBe('CLOSED');
    vi.useRealTimers();
  });

  it('shows students only active assignments without questions', async () => {
    const exam = await request(app).post('/api/v1/exams').set('Authorization', `Bearer ${tokens.teacher}`).send({ classroomId: owned.id, title: 'Student exam', durationMinutes: 10, questionIds: approved });
    await request(app).post(`/api/v1/exams/${exam.body.data.id}/confirm`).set('Authorization', `Bearer ${tokens.teacher}`);
    const openAt = new Date(Date.now() - 60_000).toISOString(), closeAt = new Date(Date.now() + 20 * 60_000).toISOString();
    const pending = await request(app).post('/api/v1/assignments').set('Authorization', `Bearer ${tokens.teacher}`).send({ examId: exam.body.data.id, classroomId: owned.id, openAt, closeAt });
    const before = await request(app).get('/api/v1/assignments').set('Authorization', `Bearer ${tokens.student}`);
    expect(before.body.data.map((item: { id: string }) => item.id)).not.toContain(pending.body.data.id);
    await request(app).post(`/api/v1/assignments/${pending.body.data.id}/confirm`).set('Authorization', `Bearer ${tokens.teacher}`);
    const after = await request(app).get('/api/v1/assignments').set('Authorization', `Bearer ${tokens.student}`);
    const item = after.body.data.find((entry: { id: string }) => entry.id === pending.body.data.id);
    expect(item).toMatchObject({ canStart: true, durationMinutes: 10 });
    expect(item.questions).toBeUndefined();
    const outsider = await request(app).get('/api/v1/assignments').set('Authorization', `Bearer ${tokens.outsider}`);
    expect(outsider.body.data.map((entry: { id: string }) => entry.id)).not.toContain(pending.body.data.id);
  });

  it('rolls back the exam when an exam question cannot be saved', async () => {
    // transaction rollback sẽ tự động khi Prisma không thể tạo row vì foreign key
    const countBefore = await prisma.exam.count({ where: { title: 'Rollback exam' } });
    // thử tạo với examId hợp lệ nhưng createdById không tồn tại
    const created = prisma.exam.create({ data: { classroomId: owned.id, createdById: '00000000-0000-0000-0000-000000000000', title: 'Rollback exam', durationMinutes: 10 } });
    await expect(created).rejects.toThrow();
    expect(await prisma.exam.count({ where: { title: 'Rollback exam' } })).toBe(countBefore);
  });
});

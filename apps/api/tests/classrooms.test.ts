import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app/create-app.js';
import { hashPassword } from '../src/lib/password.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();
const testClassroomName = `Classroom integration ${Date.now()}`;
const accounts = {
  teacher: { email: 'teacher@icourses.local', password: 'Teacher123!' },
  student: { email: 'student1@icourses.local', password: 'Student123!' },
  otherStudent: { email: 'student2@icourses.local', password: 'Student123!' },
};

async function login(email: string, password: string) {
  const response = await request(app).post('/api/v1/auth/login').send({ email, password });
  expect(response.status).toBe(200);
  return response.body.data.accessToken as string;
}

async function createTeacher(email: string) {
  const passwordHash = await hashPassword('Teacher123!');
  return prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'TEACHER', isActive: true, fullName: 'Other Teacher' },
    create: { email, passwordHash, role: 'TEACHER', fullName: 'Other Teacher' },
  });
}

beforeAll(async () => {
  await createTeacher('teacher.two@icourses.local');
  await prisma.classroom.deleteMany({ where: { name: testClassroomName } });
});

afterAll(async () => {
  await prisma.classroom.deleteMany({ where: { name: testClassroomName } });
  await prisma.classroom.deleteMany({ where: { teacher: { email: 'teacher.two@icourses.local' } } });
  await prisma.user.deleteMany({ where: { email: 'teacher.two@icourses.local' } });
  await prisma.$disconnect();
});

describe('classrooms and enrollments', () => {
  let classroomId = '';
  let joinCode = '';
  let teacherToken = '';
  let otherTeacherToken = '';
  let studentToken = '';
  let otherStudentToken = '';

  beforeAll(async () => {
    teacherToken = await login(accounts.teacher.email, accounts.teacher.password);
    otherTeacherToken = await login('teacher.two@icourses.local', 'Teacher123!');
    studentToken = await login(accounts.student.email, accounts.student.password);
    otherStudentToken = await login(accounts.otherStudent.email, accounts.otherStudent.password);
  });

  it('creates classrooms and generates a valid join code', async () => {
    const response = await request(app)
      .post('/api/v1/classrooms')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: testClassroomName });
    expect(response.status).toBe(201);
    expect(response.body.data.joinCode).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    classroomId = response.body.data.id;
    joinCode = response.body.data.joinCode;
  });

  it('forbids another teacher from opening or managing classrooms', async () => {
    const teacherList = await request(app)
      .get('/api/v1/classrooms')
      .set('Authorization', `Bearer ${otherTeacherToken}`);
    expect(teacherList.body.data.map((item: { id: string }) => item.id)).not.toContain(classroomId);

    const response = await request(app)
      .get(`/api/v1/classrooms/${classroomId}`)
      .set('Authorization', `Bearer ${otherTeacherToken}`);
    expect(response.status).toBe(403);

    const createChapter = await request(app)
      .post(`/api/v1/classrooms/${classroomId}/chapters`)
      .set('Authorization', `Bearer ${otherTeacherToken}`)
      .send({ name: 'Blocked chapter' });
    expect(createChapter.status).toBe(403);
  });

  it('allows a student to join and rejects a duplicate enrollment', async () => {
    const response = await request(app)
      .post('/api/v1/classrooms/join')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ joinCode: joinCode.toLowerCase() });
    expect(response.status).toBe(201);
    expect(response.body.data.classroomId).toBe(classroomId);

    const duplicate = await request(app)
      .post('/api/v1/classrooms/join')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ joinCode });
    expect(duplicate.status).toBe(409);
  });

  it('rejects inactive students from joining', async () => {
    const inactiveEmail = 'inactive.join@icourses.local';
    const passwordHash = await hashPassword('Student123!');
    await prisma.user.upsert({
      where: { email: inactiveEmail },
      update: { passwordHash, isActive: false, role: 'STUDENT' },
      create: { email: inactiveEmail, passwordHash, fullName: 'Inactive Student', role: 'STUDENT', isActive: false },
    });
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: inactiveEmail, password: 'Student123!' });
    expect(loginResponse.status).toBe(403);
    await prisma.user.delete({ where: { email: inactiveEmail } });
  });

  it('returns 404 for an unknown code and 403 for a non-member', async () => {
    const unknown = await request(app)
      .post('/api/v1/classrooms/join')
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .send({ joinCode: 'ZZZZZZZZ' });
    expect(unknown.status).toBe(404);

    const detail = await request(app)
      .get(`/api/v1/classrooms/${classroomId}`)
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(detail.status).toBe(403);
  });

  it('lists only a student’s enrolled classrooms and denies teacher endpoints', async () => {
    const list = await request(app)
      .get('/api/v1/classrooms?page=1&limit=10')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data.map((item: { id: string }) => item.id)).toContain(classroomId);

    const studentList = await request(app)
      .get('/api/v1/classrooms')
      .set('Authorization', `Bearer ${otherStudentToken}`);
    expect(studentList.status).toBe(200);
    expect(studentList.body.data.map((item: { id: string }) => item.id)).not.toContain(classroomId);

    const students = await request(app)
      .get(`/api/v1/classrooms/${classroomId}/students`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(students.status).toBe(403);

    const create = await request(app)
      .post('/api/v1/classrooms')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Student cannot create' });
    expect(create.status).toBe(403);
  });

  it('lists enrolled students and manages ordered chapters for the owner', async () => {
    const students = await request(app)
      .get(`/api/v1/classrooms/${classroomId}/students`)
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(students.status).toBe(200);
    expect(students.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ email: accounts.student.email, fullName: expect.any(String) }),
      ]),
    );

    const chapterOne = await request(app)
      .post(`/api/v1/classrooms/${classroomId}/chapters`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Chuong 1', orderIndex: 2 });
    const chapterTwo = await request(app)
      .post(`/api/v1/classrooms/${classroomId}/chapters`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ name: 'Chuong 0', orderIndex: 1 });
    expect(chapterOne.status).toBe(201);
    expect(chapterTwo.status).toBe(201);

    const chapters = await request(app)
      .get(`/api/v1/classrooms/${classroomId}/chapters`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(chapters.status).toBe(200);
    expect(chapters.body.data.map((chapter: { name: string }) => chapter.name)).toEqual([
      'Chuong 0',
      'Chuong 1',
    ]);
  });
});

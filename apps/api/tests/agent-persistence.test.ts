import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { hashPassword } from '../src/lib/password.js';
import { prisma } from '../src/lib/prisma.js';

const { chat } = vi.hoisted(() => ({ chat: vi.fn() }));
vi.mock('../src/ai-agent/llm/vercel-llm-client.js', () => ({
  VercelLlmClient: class { chat = chat; },
}));
const { createApp } = await import('../src/app/create-app.js');

const app = createApp();
const email = `agent.persist.${Date.now()}@icourses.local`;
let token = '', teacherId = '', classroomId = '', documentId = '', questionId = '';

async function send(content: string) {
  const session = await request(app).post('/api/v1/agent/sessions').set('Authorization', `Bearer ${token}`).send({});
  const id = session.body.data.id as string;
  const response = await request(app).post(`/api/v1/agent/sessions/${id}/messages`).set('Authorization', `Bearer ${token}`).send({ content });
  return { id, stream: response.text };
}

describe('agent persistence', () => {
  beforeAll(async () => {
    const teacher = await prisma.user.create({ data: { email, fullName: 'Agent Persist', role: 'TEACHER', passwordHash: await hashPassword('Teacher123!') } });
    teacherId = teacher.id;
    token = (await request(app).post('/api/v1/auth/login').send({ email, password: 'Teacher123!' })).body.data.accessToken;
    classroomId = (await request(app).post('/api/v1/classrooms').set('Authorization', `Bearer ${token}`).send({ name: 'Agent persist class' })).body.data.id;
    documentId = (await prisma.document.create({ data: { classroomId, uploaderId: teacherId, fileName: 'a.txt', mimeType: 'text/plain', storagePath: 'a.txt', extractedText: 'Nội dung' } })).id;
    questionId = (await request(app).post('/api/v1/questions').set('Authorization', `Bearer ${token}`).send({ classroomId, content: 'Câu không có chương', type: 'SINGLE_CHOICE', options: [{ content: 'A', isCorrect: true }, { content: 'B', isCorrect: false }] })).body.data.id;
  });

  afterAll(async () => {
    await prisma.toolCallLog.deleteMany({ where: { userId: teacherId } });
    await prisma.agentSession.deleteMany({ where: { userId: teacherId } });
    await prisma.exam.deleteMany({ where: { classroomId } });
    await prisma.question.deleteMany({ where: { classroomId } });
    await prisma.classroom.deleteMany({ where: { id: classroomId } });
    await prisma.user.delete({ where: { id: teacherId } });
    await prisma.$disconnect();
  });

  it('keeps the tool log when the LLM fails after a successful tool call', async () => {
    chat.mockReset()
      .mockResolvedValueOnce({ toolCalls: [{ id: 'c1', name: 'create_exam', input: { classroomId, title: 'Đề giữ log', durationMinutes: 15, questionIds: [questionId] } }] })
      .mockRejectedValueOnce(new Error('LLM down'));
    const { id, stream } = await send('Tạo đề');
    expect(stream).toContain('event: error');
    expect(await prisma.exam.count({ where: { classroomId, title: 'Đề giữ log' } })).toBe(1);
    expect(await prisma.toolCallLog.findMany({ where: { sessionId: id }, select: { toolName: true, status: true } })).toEqual([{ toolName: 'create_exam', status: 'SUCCESS' }]);
    expect(await prisma.agentMessage.count({ where: { sessionId: id, role: 'TOOL' } })).toBe(1);
  });

  it('finds approved questions that have no chapter', async () => {
    chat.mockReset()
      .mockResolvedValueOnce({ toolCalls: [{ id: 'c1', name: 'search_question_bank', input: { classroomId, limit: 10 } }] })
      .mockResolvedValueOnce({ text: 'Có 1 câu.' });
    const { id } = await send('Tìm câu hỏi');
    const log = await prisma.toolCallLog.findFirstOrThrow({ where: { sessionId: id } });
    expect(log.status).toBe('SUCCESS');
    expect(log.result).toMatchObject([{ id: questionId, chapter: null }]);
  });

  it('links generated drafts to their source document', async () => {
    const generated = [{ content: 'Câu sinh từ tài liệu', type: 'TRUE_FALSE', difficulty: 'EASY', options: [{ content: 'Đúng', isCorrect: true }, { content: 'Sai', isCorrect: false }] }];
    chat.mockReset()
      .mockResolvedValueOnce({ toolCalls: [{ id: 'c1', name: 'generate_questions', input: { classroomId, documentId, count: 1, type: 'TRUE_FALSE' } }] })
      .mockResolvedValueOnce({ text: JSON.stringify(generated) })
      .mockResolvedValueOnce({ text: 'Đã sinh 1 câu.' });
    await send('Sinh câu hỏi');
    expect(await prisma.question.findFirst({ where: { classroomId, source: 'AI' }, select: { documentId: true, status: true, type: true } }))
      .toEqual({ documentId, status: 'DRAFT', type: 'TRUE_FALSE' });
  });

  it('keeps Vietnamese file names on upload', async () => {
    const response = await request(app)
      .post(`/api/v1/classrooms/${classroomId}/documents`)
      .set('Authorization', `Bearer ${token}`)
      .attach('file', Buffer.from('Nội dung'), { filename: 'Bài học số 1.txt', contentType: 'text/plain' });
    expect(response.status).toBe(201);
    expect(response.body.data.fileName).toBe('Bài học số 1.txt');
  });

  it('gives the model the current time and the confirmed exams', async () => {
    const exam = await prisma.exam.create({ data: { classroomId, createdById: teacherId, title: 'Đề đã xác nhận', durationMinutes: 15, status: 'CONFIRMED' } });
    chat.mockReset().mockResolvedValueOnce({ text: 'Xong.' });
    await send('Giao đề');
    const system = String(chat.mock.calls[0]?.[0]?.[0]?.content);
    expect(system).toMatch(/"currentTime": "[^"]+\+07:00"/);
    expect(system).toContain(exam.id);
  });
});

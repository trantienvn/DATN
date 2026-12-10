import type { ExamStatus, Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { classroomsRepository } from '../classrooms/classrooms.repository.js';
import { examsRepository } from './exams.repository.js';
import type { CreateExamInput, ExamListQuery, UpdateExamInput } from './exams.validation.js';

type ExamRecord = NonNullable<Awaited<ReturnType<typeof examsRepository.findById>>>;

export class ExamsService {
  create(userId: string, input: CreateExamInput) { return this.createExam({ ...input, userId, initialStatus: 'DRAFT' }); }

  async createExam(input: CreateExamInput & { userId: string; initialStatus: Extract<ExamStatus, 'DRAFT' | 'PENDING_CONFIRM'> }) {
    await this.assertOwner(input.classroomId, input.userId);
    await this.assertQuestions(input.classroomId, input.questionIds);
    return examsRepository.create({ classroom: { connect: { id: input.classroomId } }, createdBy: { connect: { id: input.userId } }, title: input.title, durationMinutes: input.durationMinutes, status: input.initialStatus, questions: { create: input.questionIds.map((questionId, orderIndex) => ({ question: { connect: { id: questionId } }, orderIndex, points: 1 })) } });
  }

  async list(userId: string, query: ExamListQuery) {
    await this.assertOwner(query.classroomId, userId);
    const result = await examsRepository.list({ classroomId: query.classroomId, ...(query.status ? { status: query.status } : {}) }, (query.page - 1) * query.limit, query.limit);
    return { data: result.data.map(toExam), pagination: { page: query.page, limit: query.limit, total: result.total, totalPages: Math.ceil(result.total / query.limit) } };
  }

  async get(userId: string, id: string) { return toExam(await this.requireOwned(id, userId)); }

  async update(userId: string, id: string, input: UpdateExamInput) {
    const exam = await this.requireOwned(id, userId);
    if (exam._count.assignments > 0) throw new AppError('CONFLICT', 'Cannot edit an exam that has an assignment');
    if (input.questionIds) await this.assertQuestions(exam.classroomId, input.questionIds);
    const data: Prisma.ExamUpdateInput = { status: 'DRAFT', ...(input.title !== undefined ? { title: input.title } : {}), ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}), ...(input.questionIds ? { questions: { deleteMany: {}, create: input.questionIds.map((questionId, orderIndex) => ({ question: { connect: { id: questionId } }, orderIndex, points: 1 })) } } : {}) };
    return toExam(await examsRepository.update(id, data));
  }

  async confirm(userId: string, id: string) {
    const exam = await this.requireOwned(id, userId);
    if (exam.status === 'CONFIRMED') throw new AppError('CONFLICT', 'Exam is already confirmed');
    await this.assertQuestions(exam.classroomId, exam.questions.map((item) => item.questionId));
    return toExam(await examsRepository.setStatus(id, 'CONFIRMED'));
  }

  private async assertQuestions(classroomId: string, ids: string[]): Promise<void> {
    const questions = await examsRepository.findQuestions(ids);
    if (questions.length !== ids.length || questions.some((question) => question.classroomId !== classroomId || question.status !== 'APPROVED')) throw new AppError('UNPROCESSABLE_ENTITY', 'Every question must be approved and belong to the exam classroom');
  }

  private async assertOwner(classroomId: string, userId: string): Promise<void> {
    const classroom = await classroomsRepository.findById(classroomId);
    if (!classroom || classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Classroom not found');
  }

  private async requireOwned(id: string, userId: string): Promise<ExamRecord> {
    const exam = await examsRepository.findById(id);
    if (!exam || exam.createdById !== userId) throw new AppError('NOT_FOUND', 'Exam not found');
    return exam;
  }
}

export function toExam(exam: ExamRecord) {
  return { id: exam.id, classroomId: exam.classroomId, title: exam.title, durationMinutes: exam.durationMinutes, status: exam.status, createdAt: exam.createdAt, questionCount: exam.questions.length, questions: exam.questions.map((item) => ({ id: item.question.id, orderIndex: item.orderIndex, points: item.points, content: item.question.content, type: item.question.type, difficulty: item.question.difficulty, status: item.question.status, options: item.question.options })) };
}

export const examsService = new ExamsService();

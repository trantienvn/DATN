import { Prisma, type QuestionType } from '@prisma/client';
import { validateQuestionOptions } from '@aoe/validation';
import { AppError } from '../../lib/errors.js';
import { classroomsRepository } from '../classrooms/classrooms.repository.js';
import { questionsRepository, type QuestionsRepository } from './questions.repository.js';
import type { CreateQuestionInput, QuestionListQuery, UpdateQuestionInput } from './questions.validation.js';

export interface AiDraftQuestionInput {
  content: string;
  explanation?: string;
  type: QuestionType;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  options: { content: string; isCorrect: boolean }[];
}

export class QuestionsService {
  // Dùng bởi ai-agent tool generate_questions (BR-03): luôn DRAFT, nguồn AI, gắn documentId.
  async createManyDraftFromAi(
    userId: string,
    input: { classroomId: string; documentId: string; chapterId?: string },
    questions: AiDraftQuestionInput[],
  ) {
    await this.assertOwner(input.classroomId, userId);
    await this.assertChapter(input.classroomId, input.chapterId);
    const created = [];
    for (const question of questions) {
      created.push(
        await questionsRepository.create({
          classroom: { connect: { id: input.classroomId } },
          owner: { connect: { id: userId } },
          document: { connect: { id: input.documentId } },
          ...(input.chapterId ? { chapter: { connect: { id: input.chapterId } } } : {}),
          content: question.content,
          explanation: question.explanation ?? undefined,
          type: question.type,
          difficulty: question.difficulty,
          status: 'DRAFT',
          source: 'AI',
          options: { create: question.options.map((option, orderIndex) => ({ ...option, orderIndex })) },
        }),
      );
    }
    return created;
  }

  async create(userId: string, input: CreateQuestionInput) {
    await this.assertOwner(input.classroomId, userId);
    await this.assertChapter(input.classroomId, input.chapterId);
    const status = input.source === 'AI' ? 'DRAFT' : input.status ?? 'APPROVED';
    return questionsRepository.create({
      classroom: { connect: { id: input.classroomId } }, owner: { connect: { id: userId } },
      ...(input.chapterId ? { chapter: { connect: { id: input.chapterId } } } : {}),
      content: input.content, explanation: input.explanation ?? undefined, type: input.type, difficulty: input.difficulty, status, source: input.source,
      options: { create: input.options.map((option, orderIndex) => ({ ...option, orderIndex })) },
    });
  }

  async list(userId: string, query: QuestionListQuery) {
    await this.assertOwner(query.classroomId, userId);
    const where: Prisma.QuestionWhereInput = { classroomId: query.classroomId, ...(query.chapterId ? { chapterId: query.chapterId } : {}), ...(query.type ? { type: query.type } : {}), ...(query.difficulty ? { difficulty: query.difficulty } : {}), ...(query.status ? { status: query.status } : {}), ...(query.source ? { source: query.source } : {}) };
    const result = await questionsRepository.list(where, (query.page - 1) * query.limit, query.limit);
    return { data: result.data.map((question) => this.toListItem(question)), pagination: { page: query.page, limit: query.limit, total: result.total, totalPages: Math.ceil(result.total / query.limit) } };
  }

  get(userId: string, id: string) { return this.requireOwned(id, userId); }

  async update(userId: string, id: string, input: UpdateQuestionInput) {
    const question = await this.requireOwned(id, userId);
    if (await questionsRepository.hasAssignedExam(id)) throw new AppError('CONFLICT', 'Cannot edit a question that belongs to an assigned exam');
    await this.assertChapter(question.classroomId, input.chapterId);
    if (input.options) {
      const optionError = validateQuestionOptions(question.type, input.options);
      if (optionError) throw new AppError('UNPROCESSABLE_ENTITY', optionError);
    }
    const data: Prisma.QuestionUpdateInput = {
      ...(input.content !== undefined ? { content: input.content } : {}),
      ...(input.explanation !== undefined ? { explanation: input.explanation } : {}),
      ...(input.difficulty !== undefined ? { difficulty: input.difficulty } : {}),
      ...(input.chapterId !== undefined ? { chapter: input.chapterId ? { connect: { id: input.chapterId } } : { disconnect: true } } : {}),
      ...(input.options ? { options: { deleteMany: {}, create: input.options.map((option, orderIndex) => ({ ...option, orderIndex })) } } : {}),
    };
    return questionsRepository.update(id, data);
  }

  async delete(userId: string, id: string): Promise<void> {
    await this.requireOwned(id, userId);
    if (await questionsRepository.hasAnyExam(id)) throw new AppError('CONFLICT', 'Cannot delete a question that belongs to an exam');
    await questionsRepository.delete(id);
  }

  async approve(userId: string, id: string) {
    const question = await this.requireOwned(id, userId);
    if (question.status !== 'DRAFT') throw new AppError('CONFLICT', 'Only DRAFT questions can be approved');
    const error = validateStoredOptions(question.type, question.options);
    if (error) throw new AppError('CONFLICT', `Question is invalid and cannot be approved: ${error}`);
    return questionsRepository.setStatus(id, 'APPROVED');
  }

  private async assertOwner(classroomId: string, userId: string): Promise<void> {
    const classroom = await classroomsRepository.findById(classroomId);
    if (!classroom || classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Classroom not found');
  }

  private async assertChapter(classroomId: string, chapterId?: string | null): Promise<void> {
    if (!chapterId) return;
    const chapters = await classroomsRepository.listChapters(classroomId);
    if (!chapters.some((chapter) => chapter.id === chapterId)) throw new AppError('UNPROCESSABLE_ENTITY', 'Chapter does not belong to this classroom');
  }

  private async requireOwned(id: string, userId: string) {
    const question = await questionsRepository.findById(id);
    if (!question || question.ownerId !== userId) throw new AppError('NOT_FOUND', 'Question not found');
    return question;
  }

  private toListItem(question: NonNullable<Awaited<ReturnType<QuestionsRepository['findById']>>>) {
    return { id: question.id, classroomId: question.classroomId, chapterId: question.chapterId, chapterName: question.chapter?.name ?? null, content: question.content, type: question.type, difficulty: question.difficulty, status: question.status, source: question.source, createdAt: question.createdAt };
  }
}

function validateStoredOptions(type: QuestionType, options: Array<{ isCorrect: boolean }>): string | undefined {
  const correct = options.filter((option) => option.isCorrect).length;
  if (type === 'TRUE_FALSE' && (options.length !== 2 || correct !== 1)) return 'TRUE_FALSE requires exactly 2 options and 1 correct option';
  if (type === 'SINGLE_CHOICE' && (options.length < 2 || options.length > 6 || correct !== 1)) return 'SINGLE_CHOICE requires 2-6 options and 1 correct option';
  if (type === 'MULTIPLE_CHOICE' && (options.length < 2 || options.length > 6 || correct < 1)) return 'MULTIPLE_CHOICE requires 2-6 options and at least 1 correct option';
  return undefined;
}

export const questionsService = new QuestionsService();

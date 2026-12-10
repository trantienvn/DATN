import type { Prisma, QuestionStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const questionInclude = { options: { orderBy: { orderIndex: 'asc' as const } }, chapter: true };

export class QuestionsRepository {
  create(data: Prisma.QuestionCreateInput) {
    return prisma.question.create({ data, include: questionInclude });
  }

  async list(where: Prisma.QuestionWhereInput, skip: number, take: number) {
    const [data, total] = await prisma.$transaction([
      prisma.question.findMany({ where, include: questionInclude, orderBy: { createdAt: 'desc' }, skip, take }),
      prisma.question.count({ where }),
    ]);
    return { data, total };
  }

  findById(id: string) {
    return prisma.question.findUnique({ where: { id }, include: questionInclude });
  }

  update(id: string, data: Prisma.QuestionUpdateInput) {
    return prisma.question.update({ where: { id }, data, include: questionInclude });
  }

  delete(id: string) {
    return prisma.question.delete({ where: { id } });
  }

  async hasAssignedExam(id: string): Promise<boolean> {
    const count = await prisma.examQuestion.count({
      where: { questionId: id, exam: { assignments: { some: {} } } },
    });
    return count > 0;
  }

  async hasAnyExam(id: string): Promise<boolean> {
    return (await prisma.examQuestion.count({ where: { questionId: id } })) > 0;
  }

  setStatus(id: string, status: QuestionStatus) {
    return prisma.question.update({ where: { id }, data: { status }, include: questionInclude });
  }
}

export const questionsRepository = new QuestionsRepository();

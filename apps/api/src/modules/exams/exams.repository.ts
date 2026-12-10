import type { ExamStatus, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const include = { questions: { orderBy: { orderIndex: 'asc' as const }, include: { question: { include: { options: { orderBy: { orderIndex: 'asc' as const } } } } } }, _count: { select: { assignments: true } } };

export class ExamsRepository {
  create(data: Prisma.ExamCreateInput) { return prisma.exam.create({ data, include }); }
  findById(id: string) { return prisma.exam.findUnique({ where: { id }, include }); }
  async list(where: Prisma.ExamWhereInput, skip: number, take: number) {
    const [data, total] = await prisma.$transaction([prisma.exam.findMany({ where, include, orderBy: { createdAt: 'desc' }, skip, take }), prisma.exam.count({ where })]);
    return { data, total };
  }
  update(id: string, data: Prisma.ExamUpdateInput) { return prisma.exam.update({ where: { id }, data, include }); }
  setStatus(id: string, status: ExamStatus) { return prisma.exam.update({ where: { id }, data: { status }, include }); }
  findQuestions(ids: string[]) { return prisma.question.findMany({ where: { id: { in: ids } }, select: { id: true, classroomId: true, status: true } }); }
}

export const examsRepository = new ExamsRepository();

import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const include = { exam: { select: { id: true, title: true, durationMinutes: true, status: true, createdById: true, classroomId: true, _count: { select: { questions: true } } } }, classroom: { select: { teacherId: true } } };

export class AssignmentsRepository {
  create(data: Prisma.AssignmentCreateInput) { return prisma.assignment.create({ data, include }); }
  findById(id: string) { return prisma.assignment.findUnique({ where: { id }, include }); }
  list(where: Prisma.AssignmentWhereInput) { return prisma.assignment.findMany({ where, include, orderBy: { openAt: 'asc' } }); }
  setActive(id: string) { return prisma.assignment.update({ where: { id }, data: { status: 'ACTIVE' }, include }); }
  listStudent(studentId: string) {
    return prisma.assignment.findMany({
      where: {
        classroom: { enrollments: { some: { studentId } } },
        OR: [
          { status: 'ACTIVE' },
          { status: 'CLOSED', submissions: { some: { studentId, status: 'GRADED' } } },
        ],
      },
      include,
      orderBy: { openAt: 'asc' },
    });
  }
}

export const assignmentsRepository = new AssignmentsRepository();

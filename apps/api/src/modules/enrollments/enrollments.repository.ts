import { prisma } from '../../lib/prisma.js';

export class EnrollmentsRepository {
  find(classroomId: string, studentId: string) {
    return prisma.enrollment.findUnique({
      where: { classroomId_studentId: { classroomId, studentId } },
    });
  }

  create(classroomId: string, studentId: string) {
    return prisma.enrollment.create({ data: { classroomId, studentId } });
  }

  async listStudents(classroomId: string) {
    const enrollments = await prisma.enrollment.findMany({
      where: { classroomId },
      select: {
        joinedAt: true,
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: [{ joinedAt: 'asc' }, { student: { fullName: 'asc' } }],
    });

    return enrollments.map(({ student, joinedAt }) => ({ ...student, joinedAt }));
  }
}

export const enrollmentsRepository = new EnrollmentsRepository();

import type { Classroom, Chapter, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const classroomSummary = {
  teacher: { select: { id: true, fullName: true, email: true } },
  _count: { select: { enrollments: true, chapters: true } },
};

export class ClassroomsRepository {
  create(data: { name: string; teacherId: string; joinCode: string }): Promise<Classroom> {
    return prisma.classroom.create({ data });
  }

  findById(id: string) {
    return prisma.classroom.findUnique({
      where: { id },
      include: {
        teacher: { select: { id: true, fullName: true, email: true } },
        _count: { select: { enrollments: true, chapters: true } },
      },
    });
  }

  findByJoinCode(joinCode: string): Promise<Classroom | null> {
    return prisma.classroom.findUnique({ where: { joinCode } });
  }

  async listForTeacher(teacherId: string, skip: number, take: number) {
    const [data, total] = await prisma.$transaction([
      prisma.classroom.findMany({
        where: { teacherId },
        include: classroomSummary,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.classroom.count({ where: { teacherId } }),
    ]);
    return { data, total };
  }

  async listForStudent(studentId: string, skip: number, take: number) {
    const where: Prisma.ClassroomWhereInput = {
      enrollments: { some: { studentId } },
    };
    const [data, total] = await prisma.$transaction([
      prisma.classroom.findMany({
        where,
        include: classroomSummary,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      prisma.classroom.count({ where }),
    ]);
    return { data, total };
  }

  findEnrollment(classroomId: string, studentId: string) {
    return prisma.enrollment.findUnique({
      where: { classroomId_studentId: { classroomId, studentId } },
    });
  }

  createEnrollment(classroomId: string, studentId: string) {
    return prisma.enrollment.create({ data: { classroomId, studentId } });
  }

  listChapters(classroomId: string): Promise<Chapter[]> {
    return prisma.chapter.findMany({
      where: { classroomId },
      orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
    });
  }

  createChapter(data: { classroomId: string; name: string; orderIndex: number }) {
    return prisma.chapter.create({ data });
  }
}

export const classroomsRepository = new ClassroomsRepository();

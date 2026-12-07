import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { classroomsRepository } from './classrooms.repository.js';
import { enrollmentsRepository } from '../enrollments/enrollments.repository.js';
import { generateJoinCode } from './join-code.js';

const MAX_JOIN_CODE_ATTEMPTS = 5;

export class ClassroomsService {
  constructor(
    private readonly repository = classroomsRepository,
    private readonly codeGenerator = generateJoinCode,
  ) {}

  async create(teacherId: string, name: string) {
    for (let attempt = 0; attempt < MAX_JOIN_CODE_ATTEMPTS; attempt += 1) {
      const joinCode = this.codeGenerator();
      try {
        return await this.repository.create({ name, teacherId, joinCode });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          continue;
        }
        throw error;
      }
    }

    throw new AppError('CONFLICT', 'Could not generate a unique classroom join code');
  }

  async list(user: { id: string; role: 'TEACHER' | 'STUDENT' }, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const result =
      user.role === 'TEACHER'
        ? await this.repository.listForTeacher(user.id, skip, limit)
        : await this.repository.listForStudent(user.id, skip, limit);

    const data =
      user.role === 'STUDENT'
        ? result.data.map((classroom) => {
            const { joinCode: _joinCode, ...visibleClassroom } = classroom;
            return visibleClassroom;
          })
        : result.data;

    return {
      data,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    };
  }

  async getForMember(classroomId: string, user: { id: string; role: 'TEACHER' | 'STUDENT' }) {
    const classroom = await this.repository.findById(classroomId);
    if (!classroom) {
      throw new AppError('NOT_FOUND', 'Classroom not found');
    }

    if (user.role === 'TEACHER') {
      if (classroom.teacherId !== user.id) {
        throw new AppError('FORBIDDEN', 'You do not own this classroom');
      }
    } else {
      const enrollment = await enrollmentsRepository.find(classroomId, user.id);
      if (!enrollment) {
        throw new AppError('FORBIDDEN', 'You are not enrolled in this classroom');
      }
    }

    return {
      id: classroom.id,
      name: classroom.name,
      joinCode: user.role === 'TEACHER' ? classroom.joinCode : undefined,
      teacher: classroom.teacher,
      createdAt: classroom.createdAt,
      studentCount: classroom._count.enrollments,
      chapterCount: classroom._count.chapters,
    };
  }

  async createChapter(
    classroomId: string,
    teacherId: string,
    input: { name: string; orderIndex?: number },
  ) {
    await this.assertTeacherOwnsClassroom(classroomId, teacherId);
    const currentChapters = await this.repository.listChapters(classroomId);
    const orderIndex = input.orderIndex ?? (currentChapters.at(-1)?.orderIndex ?? 0) + 1;

    return this.repository.createChapter({
      classroomId,
      name: input.name,
      orderIndex,
    });
  }

  async listChaptersForMember(
    classroomId: string,
    user: { id: string; role: 'TEACHER' | 'STUDENT' },
  ) {
    await this.assertCanAccessClassroom(classroomId, user);
    return this.repository.listChapters(classroomId);
  }

  async assertTeacherOwnsClassroom(classroomId: string, teacherId: string): Promise<void> {
    const classroom = await this.repository.findById(classroomId);
    if (!classroom) {
      throw new AppError('NOT_FOUND', 'Classroom not found');
    }
    if (classroom.teacherId !== teacherId) {
      throw new AppError('FORBIDDEN', 'You do not own this classroom');
    }
  }

  async assertCanAccessClassroom(
    classroomId: string,
    user: { id: string; role: 'TEACHER' | 'STUDENT' },
  ): Promise<void> {
    const classroom = await this.repository.findById(classroomId);
    if (!classroom) {
      throw new AppError('NOT_FOUND', 'Classroom not found');
    }
    if (user.role === 'TEACHER' && classroom.teacherId !== user.id) {
      throw new AppError('FORBIDDEN', 'You do not own this classroom');
    }
    if (
      user.role === 'STUDENT' &&
      !(await enrollmentsRepository.find(classroomId, user.id))
    ) {
      throw new AppError('FORBIDDEN', 'You are not enrolled in this classroom');
    }
  }
}

export const classroomsService = new ClassroomsService();

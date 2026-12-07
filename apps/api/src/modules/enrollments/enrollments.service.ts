import { Prisma, type Role } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { classroomsRepository } from '../classrooms/classrooms.repository.js';
import { classroomsService } from '../classrooms/classrooms.service.js';
import { usersService } from '../users/users.service.js';
import { enrollmentsRepository } from './enrollments.repository.js';

export class EnrollmentsService {
  async join(studentId: string, role: Role, joinCode: string) {
    if (role !== 'STUDENT') {
      throw new AppError('FORBIDDEN', 'Only students can join classrooms');
    }

    await usersService.requireActiveStudent(studentId);
    const classroom = await classroomsRepository.findByJoinCode(joinCode);

    if (!classroom) {
      throw new AppError('NOT_FOUND', 'Classroom join code not found');
    }

    if (await classroomsRepository.findEnrollment(classroom.id, studentId)) {
      throw new AppError('CONFLICT', 'You have already joined this classroom');
    }

    try {
      return await classroomsRepository.createEnrollment(classroom.id, studentId);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new AppError('CONFLICT', 'You have already joined this classroom');
      }
      throw error;
    }
  }

  async listStudents(classroomId: string, teacherId: string) {
    await classroomsService.assertTeacherOwnsClassroom(classroomId, teacherId);
    return enrollmentsRepository.listStudents(classroomId);
  }
}

export const enrollmentsService = new EnrollmentsService();

import type { Role } from '@icourses/validation';
import { AppError } from '../../lib/errors.js';
import { classroomsRepository } from '../classrooms/classrooms.repository.js';
import { examsRepository } from '../exams/exams.repository.js';
import { submissionsRepository } from '../submissions/submissions.repository.js';
import { assignmentsRepository } from './assignments.repository.js';
import type { CreateAssignmentInput } from './assignments.validation.js';

type AssignmentRecord = NonNullable<Awaited<ReturnType<typeof assignmentsRepository.findById>>>;

export class AssignmentsService {
  createAssignment(userId: string, input: CreateAssignmentInput) { return this.create(userId, input); }

  async create(userId: string, input: CreateAssignmentInput) {
    await this.assertOwner(input.classroomId, userId);
    const exam = await examsRepository.findById(input.examId);
    if (!exam || exam.createdById !== userId || exam.classroomId !== input.classroomId) throw new AppError('NOT_FOUND', 'Exam not found');
    if (exam.status !== 'CONFIRMED') throw new AppError('CONFLICT', 'Only a confirmed exam can be assigned');
    this.assertWindow(input.openAt, input.closeAt, exam.durationMinutes);
    return toTeacherAssignment(await assignmentsRepository.create({
      exam: { connect: { id: input.examId } },
      classroom: { connect: { id: input.classroomId } },
      openAt: new Date(input.openAt),
      closeAt: new Date(input.closeAt),
      status: 'PENDING_CONFIRM',
    }));
  }

  async confirm(userId: string, id: string) {
    const assignment = await this.requireOwned(id, userId);
    if (assignment.status !== 'PENDING_CONFIRM') throw new AppError('CONFLICT', 'Only a pending assignment can be confirmed');
    if (assignment.exam.status !== 'CONFIRMED' || assignment.closeAt <= new Date()) throw new AppError('CONFLICT', 'Assignment can no longer be confirmed');
    return toTeacherAssignment(await assignmentsRepository.setActive(id));
  }

  async list(userId: string, role: Role, classroomId?: string) {
    if (role === 'STUDENT') {
      const assignments = await assignmentsRepository.listStudent(userId);
      const submissions = await submissionsRepository.findStudentSubmissions(userId, assignments.map((item) => item.id));
      const byAssignment = new Map(submissions.map((item) => [item.assignmentId, item]));
      return { data: assignments.map((item) => toStudentAssignment(item, byAssignment.get(item.id))) };
    }
    if (!classroomId) throw new AppError('UNPROCESSABLE_ENTITY', 'classroomId is required');
    await this.assertOwner(classroomId, userId);
    return { data: (await assignmentsRepository.list({ classroomId })).map(toTeacherAssignment) };
  }

  private assertWindow(openAt: string, closeAt: string, durationMinutes: number): void {
    const open = new Date(openAt);
    const close = new Date(closeAt);
    const now = new Date();
    if (close <= open || close <= now || close.getTime() - open.getTime() < durationMinutes * 60_000) {
      throw new AppError('UNPROCESSABLE_ENTITY', 'Assignment window must end in the future and cover the exam duration');
    }
  }

  private async assertOwner(classroomId: string, userId: string): Promise<void> {
    const classroom = await classroomsRepository.findById(classroomId);
    if (!classroom || classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Classroom not found');
  }

  private async requireOwned(id: string, userId: string): Promise<AssignmentRecord> {
    const assignment = await assignmentsRepository.findById(id);
    if (!assignment || assignment.classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Assignment not found');
    return assignment;
  }
}

function effectiveStatus(assignment: AssignmentRecord) {
  return assignment.status === 'ACTIVE' && assignment.closeAt <= new Date() ? 'CLOSED' : assignment.status;
}

function toTeacherAssignment(assignment: AssignmentRecord) {
  return {
    id: assignment.id,
    examId: assignment.examId,
    classroomId: assignment.classroomId,
    title: assignment.exam.title,
    openAt: assignment.openAt,
    closeAt: assignment.closeAt,
    status: assignment.status,
    effectiveStatus: effectiveStatus(assignment),
    questionCount: assignment.exam._count.questions,
  };
}

function toStudentAssignment(
  assignment: AssignmentRecord,
  submission?: { id: string; status: string; score: number | null; deadlineAt: Date },
) {
  const now = new Date();
  const inWindow = now >= assignment.openAt && now < assignment.closeAt;
  const canResume = submission?.status === 'IN_PROGRESS' && submission.deadlineAt > now;
  const canStart = inWindow && (!submission || canResume);
  return {
    id: assignment.id,
    title: assignment.exam.title,
    durationMinutes: assignment.exam.durationMinutes,
    questionCount: assignment.exam._count.questions,
    openAt: assignment.openAt,
    closeAt: assignment.closeAt,
    canStart,
    mySubmissionId: submission?.id,
    mySubmissionStatus: submission?.status,
    myScore: submission?.status === 'GRADED' ? submission.score : undefined,
  };
}

export const assignmentsService = new AssignmentsService();

import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

const examQuestionInclude = {
  orderBy: { orderIndex: 'asc' as const },
  include: { question: { include: { options: { orderBy: { orderIndex: 'asc' as const } } } } },
};

const submissionInclude = {
  answers: true,
  assignment: {
    include: {
      classroom: { select: { teacherId: true } },
      exam: { include: { questions: examQuestionInclude } },
    },
  },
};

export class SubmissionsRepository {
  findById(id: string) {
    return prisma.submission.findUnique({ where: { id }, include: submissionInclude });
  }

  findByAssignmentAndStudent(assignmentId: string, studentId: string) {
    return prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      include: submissionInclude,
    });
  }

  findAssignmentForTaking(id: string) {
    return prisma.assignment.findUnique({
      where: { id },
      include: {
        classroom: { select: { teacherId: true } },
        exam: { include: { questions: examQuestionInclude } },
      },
    });
  }

  create(data: Prisma.SubmissionCreateInput) {
    return prisma.submission.create({ data, include: submissionInclude });
  }

  upsertAnswer(submissionId: string, questionId: string, selectedOptionIds: string[]) {
    return prisma.submissionAnswer.upsert({
      where: { submissionId_questionId: { submissionId, questionId } },
      create: { submissionId, questionId, selectedOptionIds },
      update: { selectedOptionIds },
    });
  }

  deleteAnswer(submissionId: string, questionId: string) {
    return prisma.submissionAnswer.deleteMany({ where: { submissionId, questionId } });
  }

  listByAssignment(assignmentId: string) {
    return prisma.submission.findMany({
      where: { assignmentId },
      include: { student: { select: { id: true, fullName: true, email: true } }, answers: true },
      orderBy: { student: { fullName: 'asc' } },
    });
  }

  listExpired(before: Date) {
    return prisma.submission.findMany({
      where: { status: 'IN_PROGRESS', deadlineAt: { lt: before } },
      include: submissionInclude,
    });
  }

  findStudentSubmissions(studentId: string, assignmentIds: string[]) {
    return prisma.submission.findMany({
      where: { studentId, assignmentId: { in: assignmentIds } },
      select: { id: true, assignmentId: true, status: true, score: true, deadlineAt: true },
    });
  }

  async replaceAnswersAndGrade(
    submissionId: string,
    answers: Array<{ questionId: string; selectedOptionIds: string[]; isCorrect: boolean; pointsAwarded: number }>,
    score: number,
  ) {
    const submittedAt = new Date();
    await prisma.$transaction([
      prisma.submissionAnswer.deleteMany({ where: { submissionId } }),
      prisma.submissionAnswer.createMany({
        data: answers.map((answer) => ({ submissionId, ...answer })),
      }),
      prisma.submission.update({
        where: { id: submissionId },
        data: { status: 'GRADED', submittedAt, score },
      }),
    ]);
    return { submittedAt, score };
  }
}

export const submissionsRepository = new SubmissionsRepository();
export type SubmissionRecord = NonNullable<Awaited<ReturnType<SubmissionsRepository['findById']>>>;

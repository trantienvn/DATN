import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { enrollmentsRepository } from '../enrollments/enrollments.repository.js';
import { assignmentsRepository } from '../assignments/assignments.repository.js';
import { submissionsRepository } from '../submissions/submissions.repository.js';
import { submissionsService } from '../submissions/submissions.service.js';

export class ResultsService {
  async getAssignmentResults(teacherId: string, assignmentId: string, page = 1, limit = 20) {
    const assignment = await this.requireOwnedAssignment(teacherId, assignmentId);
    await this.finalizeExpiredForAssignment(assignmentId);
    const enrolled = await enrollmentsRepository.listStudents(assignment.classroomId);
    const submissions = await submissionsRepository.listByAssignment(assignmentId);
    const byStudent = new Map(submissions.map((item) => [item.studentId, item]));
    const rows = enrolled.map((student) => {
      const submission = byStudent.get(student.id);
      return {
        studentId: student.id,
        fullName: student.fullName,
        email: student.email,
        status: submission ? submission.status : 'NOT_STARTED',
        score: submission?.score ?? null,
        submittedAt: submission?.submittedAt?.toISOString() ?? null,
        submissionId: submission?.id,
      };
    });
    const start = (page - 1) * limit;
    return {
      data: rows.slice(start, start + limit),
      pagination: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) || 1 },
    };
  }

  async getAssignmentStatistics(teacherId: string, assignmentId: string) {
    const assignment = await this.requireOwnedAssignment(teacherId, assignmentId);
    await this.finalizeExpiredForAssignment(assignmentId);
    return this.buildStatistics(assignment.classroomId, assignmentId);
  }

  async getClassResults(teacherId: string, classroomId: string, assignmentId?: string) {
    const classroom = await prisma.classroom.findUnique({ where: { id: classroomId } });
    if (!classroom || classroom.teacherId !== teacherId) throw new AppError('NOT_FOUND', 'Classroom not found');
    let targetId = assignmentId;
    if (!targetId) {
      const latest = await prisma.assignment.findFirst({
        where: { classroomId, status: { in: ['ACTIVE', 'CLOSED'] } },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });
      if (!latest) throw new AppError('NOT_FOUND', 'No assignment found');
      targetId = latest.id;
    }
    await this.requireOwnedAssignment(teacherId, targetId);
    await this.finalizeExpiredForAssignment(targetId);
    return this.buildStatistics(classroomId, targetId);
  }

  private async buildStatistics(classroomId: string, assignmentId: string) {
    const enrolled = await enrollmentsRepository.listStudents(classroomId);
    const submissions = await submissionsRepository.listByAssignment(assignmentId);
    const graded = submissions.filter((item) => item.status === 'GRADED' && item.score !== null);
    const scores = graded.map((item) => item.score as number);
    const submitted = submissions.filter((item) => item.status === 'GRADED' || item.status === 'SUBMITTED').length;
    return {
      enrolled: enrolled.length,
      submitted,
      notSubmitted: enrolled.length - submitted,
      average: scores.length ? round2(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null,
      min: scores.length ? Math.min(...scores) : null,
      max: scores.length ? Math.max(...scores) : null,
      distribution: buildDistribution(scores),
      topWrongQuestions: await this.topWrongQuestions(assignmentId, graded.map((item) => item.id)),
    };
  }

  private async topWrongQuestions(assignmentId: string, gradedSubmissionIds: string[]) {
    const examQuestions = await prisma.examQuestion.findMany({
      where: { exam: { assignments: { some: { id: assignmentId } } } },
      include: { question: { select: { id: true, content: true } } },
      orderBy: { orderIndex: 'asc' },
    });
    if (!gradedSubmissionIds.length) return [];
    const answers = await prisma.submissionAnswer.findMany({
      where: { submissionId: { in: gradedSubmissionIds } },
      select: { questionId: true, isCorrect: true },
    });
    return examQuestions
      .map((item) => {
        const rows = answers.filter((answer) => answer.questionId === item.questionId);
        const wrong = rows.filter((answer) => answer.isCorrect === false).length;
        return {
          questionId: item.questionId,
          content: item.question.content,
          wrongRate: rows.length ? wrong / rows.length : 0,
          answeredCount: rows.length,
        };
      })
      .filter((item) => item.answeredCount > 0)
      .sort((a, b) => b.wrongRate - a.wrongRate)
      .slice(0, 5);
  }

  private async requireOwnedAssignment(teacherId: string, assignmentId: string) {
    const assignment = await assignmentsRepository.findById(assignmentId);
    if (!assignment || assignment.classroom.teacherId !== teacherId) throw new AppError('NOT_FOUND', 'Assignment not found');
    return assignment;
  }

  private async finalizeExpiredForAssignment(assignmentId: string) {
    const expired = await prisma.submission.findMany({
      where: { assignmentId, status: 'IN_PROGRESS', deadlineAt: { lt: new Date() } },
      select: { id: true },
    });
    for (const item of expired) {
      const submission = await submissionsRepository.findById(item.id);
      if (submission) await submissionsService.ensureNotExpired(submission);
    }
  }
}

function buildDistribution(scores: number[]) {
  const buckets = { '0-2': 0, '2-4': 0, '4-6': 0, '6-8': 0, '8-10': 0 };
  for (const score of scores) {
    if (score < 2) buckets['0-2'] += 1;
    else if (score < 4) buckets['2-4'] += 1;
    else if (score < 6) buckets['4-6'] += 1;
    else if (score < 8) buckets['6-8'] += 1;
    else buckets['8-10'] += 1;
  }
  return buckets;
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

export const resultsService = new ResultsService();

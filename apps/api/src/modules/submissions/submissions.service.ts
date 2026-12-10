import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { SUBMISSION_DEADLINE_GRACE_MS, AUTOSAVE_RATE_LIMIT_PER_MINUTE } from '../../config/submissions.js';
import { enrollmentsRepository } from '../enrollments/enrollments.repository.js';
import { gradeQuestion, computeScore } from '../grading/grading.service.js';
import { submissionsRepository, type SubmissionRecord } from './submissions.repository.js';
import type { AutosaveAnswersInput } from './submissions.validation.js';

const autosaveHits = new Map<string, number[]>();

export class SubmissionsService {
  async start(userId: string, assignmentId: string) {
    const assignment = await submissionsRepository.findAssignmentForTaking(assignmentId);
    if (!assignment) throw new AppError('NOT_FOUND', 'Assignment not found');
    if (!(await enrollmentsRepository.find(assignment.classroomId, userId))) throw new AppError('FORBIDDEN', 'Not enrolled in the classroom');
    if (assignment.status !== 'ACTIVE') throw new AppError('CONFLICT', 'Assignment is not active');

    const now = new Date();
    if (now < assignment.openAt || now > assignment.closeAt) throw new AppError('CONFLICT', 'Assignment window is closed');

    const existing = await submissionsRepository.findByAssignmentAndStudent(assignmentId, userId);
    if (existing) {
      if (existing.status !== 'IN_PROGRESS') throw new AppError('CONFLICT', 'Submission already finalized');
      if (isPastDeadline(existing.deadlineAt, now)) {
        await this.gradeAndFinalize(existing, true);
        throw new AppError('CONFLICT', 'Submission already finalized');
      }
      return this.buildStartResponse(existing, now);
    }

    const deadlineAt = new Date(Math.min(now.getTime() + assignment.exam.durationMinutes * 60_000, assignment.closeAt.getTime()));
    try {
      const created = await submissionsRepository.create({
        assignment: { connect: { id: assignmentId } },
        student: { connect: { id: userId } },
        deadlineAt,
      });
      return this.buildStartResponse(created, now);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const raced = await submissionsRepository.findByAssignmentAndStudent(assignmentId, userId);
        if (!raced) throw error;
        if (raced.status !== 'IN_PROGRESS') throw new AppError('CONFLICT', 'Submission already finalized');
        return this.buildStartResponse(raced, now);
      }
      throw error;
    }
  }

  async autosave(userId: string, submissionId: string, input: AutosaveAnswersInput) {
    this.assertRateLimit(submissionId);
    const submission = await this.requireOwned(submissionId, userId);
    if (submission.status !== 'IN_PROGRESS') throw new AppError('CONFLICT', 'Submission is not in progress');

    const now = new Date();
    if (isPastDeadline(submission.deadlineAt, now)) {
      await this.gradeAndFinalize(submission, true);
      throw new AppError('CONFLICT', 'SUBMISSION_CLOSED');
    }

    const examQuestions = submission.assignment.exam.questions;
    for (const { questionId, selectedOptionIds } of input.answers) {
      const examQuestion = examQuestions.find((item) => item.questionId === questionId);
      if (!examQuestion) throw new AppError('UNPROCESSABLE_ENTITY', 'Question does not belong to this exam');
      const question = examQuestion.question;
      if (selectedOptionIds.length === 0) {
        await submissionsRepository.deleteAnswer(submissionId, questionId);
        continue;
      }
      if ((question.type === 'SINGLE_CHOICE' || question.type === 'TRUE_FALSE') && selectedOptionIds.length > 1) {
        throw new AppError('UNPROCESSABLE_ENTITY', `${question.type} allows at most 1 selected option`);
      }
      const valid = new Set(question.options.map((option) => option.id));
      if (selectedOptionIds.some((id) => !valid.has(id))) throw new AppError('UNPROCESSABLE_ENTITY', 'Selected option does not belong to the question');
      await submissionsRepository.upsertAnswer(submissionId, questionId, selectedOptionIds);
    }
    return { ok: true as const };
  }

  async submit(userId: string, submissionId: string) {
    const submission = await this.requireOwned(submissionId, userId);
    if (submission.status !== 'IN_PROGRESS') return this.buildSubmitResponse(submission, false);
    return this.gradeAndFinalize(submission, isPastDeadline(submission.deadlineAt, new Date()));
  }

  async get(userId: string, role: 'TEACHER' | 'STUDENT' | 'ADMIN', submissionId: string) {
    const submission = await this.requireReadable(submissionId, userId, role);
    if (submission.status === 'IN_PROGRESS' && isPastDeadline(submission.deadlineAt, new Date())) {
      return this.buildDetail(await this.reload(await this.gradeAndFinalize(submission, true).then(() => submission.id)), role);
    }
    return this.buildDetail(submission, role);
  }

  async finalizeExpired() {
    const expired = await submissionsRepository.listExpired(new Date(Date.now() - SUBMISSION_DEADLINE_GRACE_MS));
    for (const submission of expired) await this.gradeAndFinalize(submission, true);
    return expired.length;
  }

  async ensureNotExpired(submission: SubmissionRecord) {
    if (submission.status === 'IN_PROGRESS' && isPastDeadline(submission.deadlineAt, new Date())) {
      await this.gradeAndFinalize(submission, true);
      return this.reload(submission.id);
    }
    return submission;
  }

  private async gradeAndFinalize(submission: SubmissionRecord, expired: boolean) {
    const fresh = await this.reload(submission.id);
    if (fresh.status !== 'IN_PROGRESS') return this.buildSubmitResponse(fresh, expired);

    const examQuestions = fresh.assignment.exam.questions;
    const saved = new Map(fresh.answers.map((answer) => [answer.questionId, answer.selectedOptionIds]));
    const graded = examQuestions.map((item) => {
      const selectedOptionIds = saved.get(item.questionId) ?? [];
      const correctOptionIds = item.question.options.filter((option) => option.isCorrect).map((option) => option.id);
      const result = gradeQuestion(item.question.type, item.points, correctOptionIds, selectedOptionIds);
      return {
        questionId: item.questionId,
        selectedOptionIds,
        isCorrect: result.isCorrect,
        pointsAwarded: result.pointsAwarded,
      };
    });
    const score = computeScore(
      examQuestions.map((item) => ({ points: item.points })),
      graded.map((item) => ({ pointsAwarded: item.pointsAwarded })),
    );
    const { submittedAt } = await submissionsRepository.replaceAnswersAndGrade(fresh.id, graded, score);
    return {
      submissionId: fresh.id,
      status: 'GRADED' as const,
      score,
      submittedAt: submittedAt.toISOString(),
      expired,
    };
  }

  private async requireOwned(submissionId: string, userId: string) {
    const submission = await submissionsRepository.findById(submissionId);
    if (!submission || submission.studentId !== userId) throw new AppError('NOT_FOUND', 'Submission not found');
    return submission;
  }

  private async requireReadable(submissionId: string, userId: string, role: string) {
    const submission = await submissionsRepository.findById(submissionId);
    if (!submission) throw new AppError('NOT_FOUND', 'Submission not found');
    if (role === 'STUDENT' && submission.studentId !== userId) throw new AppError('NOT_FOUND', 'Submission not found');
    if (role === 'TEACHER' && submission.assignment.classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Submission not found');
    return submission;
  }

  private async reload(id: string) {
    const submission = await submissionsRepository.findById(id);
    if (!submission) throw new AppError('NOT_FOUND', 'Submission not found');
    return submission;
  }

  private assertRateLimit(submissionId: string) {
    const now = Date.now();
    const windowStart = now - 60_000;
    const hits = (autosaveHits.get(submissionId) ?? []).filter((time) => time > windowStart);
    if (hits.length >= AUTOSAVE_RATE_LIMIT_PER_MINUTE) throw new AppError('CONFLICT', 'Autosave rate limit exceeded');
    hits.push(now);
    autosaveHits.set(submissionId, hits);
  }

  private buildStartResponse(submission: SubmissionRecord, serverTime: Date) {
    return {
      submissionId: submission.id,
      deadlineAt: submission.deadlineAt.toISOString(),
      serverTime: serverTime.toISOString(),
      questions: submission.assignment.exam.questions.map((item) => ({
        id: item.questionId,
        orderIndex: item.orderIndex,
        content: item.question.content,
        type: item.question.type,
        options: item.question.options.map((option) => ({ id: option.id, content: option.content, orderIndex: option.orderIndex })),
      })),
      savedAnswers: submission.answers.map((answer) => ({
        questionId: answer.questionId,
        selectedOptionIds: answer.selectedOptionIds,
      })),
    };
  }

  private buildSubmitResponse(submission: SubmissionRecord | { submissionId: string; status: string; score: number | null; submittedAt: string | null; expired: boolean }, expired = false) {
    if ('submissionId' in submission && 'expired' in submission) return submission;
    return {
      submissionId: submission.id,
      status: submission.status,
      score: submission.score,
      submittedAt: submission.submittedAt?.toISOString() ?? null,
      expired,
    };
  }

  private buildDetail(submission: SubmissionRecord, role: string) {
    const showReview = role === 'TEACHER' || new Date() > submission.assignment.closeAt;
    return {
      id: submission.id,
      assignmentId: submission.assignmentId,
      status: submission.status,
      startedAt: submission.startedAt.toISOString(),
      deadlineAt: submission.deadlineAt.toISOString(),
      submittedAt: submission.submittedAt?.toISOString() ?? null,
      score: submission.score,
      questions: showReview
        ? submission.assignment.exam.questions.map((item) => {
            const answer = submission.answers.find((entry) => entry.questionId === item.questionId);
            return {
              id: item.questionId,
              content: item.question.content,
              type: item.question.type,
              explanation: item.question.explanation,
              options: item.question.options.map((option) => ({
                id: option.id,
                content: option.content,
                orderIndex: option.orderIndex,
                isCorrect: option.isCorrect,
              })),
              selectedOptionIds: answer?.selectedOptionIds ?? [],
              isCorrect: answer?.isCorrect ?? null,
              pointsAwarded: answer?.pointsAwarded ?? null,
            };
          })
        : null,
    };
  }
}

function isPastDeadline(deadlineAt: Date, now: Date) {
  return now.getTime() > deadlineAt.getTime() + SUBMISSION_DEADLINE_GRACE_MS;
}

export const submissionsService = new SubmissionsService();

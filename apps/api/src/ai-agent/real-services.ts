import { prisma } from '../lib/prisma.js';
import { assignmentsService } from '../modules/assignments/assignments.service.js';
import { classroomsService } from '../modules/classrooms/classrooms.service.js';
import { examsService } from '../modules/exams/exams.service.js';
import { questionsService } from '../modules/questions/questions.service.js';
import { resultsService } from '../modules/results/results.service.js';
import type {
  AssignmentToolService,
  ClassroomAccessService,
  DocumentReaderService,
  ExamToolService,
  QuestionBankService,
  QuestionWriterService,
  ResultsService,
} from './services.js';

export class RealClassroomAccessService implements ClassroomAccessService {
  async ownsClassroom(classroomId: string, userId: string): Promise<boolean> {
    try {
      await classroomsService.assertTeacherOwnsClassroom(classroomId, userId);
      return true;
    } catch {
      return false;
    }
  }
}

export class RealQuestionBankService implements QuestionBankService {
  async search(input: {
    classroomId: string;
    chapterId?: string;
    type?: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
    difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
    limit: number;
  }) {
    const rows = await prisma.question.findMany({
      where: {
        classroomId: input.classroomId,
        status: 'APPROVED',
        ...(input.chapterId ? { chapterId: input.chapterId } : {}),
        ...(input.type ? { type: input.type } : {}),
        ...(input.difficulty ? { difficulty: input.difficulty } : {}),
      },
      take: input.limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        content: true,
        type: true,
        difficulty: true,
        chapter: { select: { id: true, name: true } },
      },
    });
    return rows.map((r) => ({
      ...r,
      chapter: r.chapter ?? { id: '', name: 'Chung' },
    }));
  }
}

export class RealResultsService implements ResultsService {
  constructor(private readonly teacherId: string) {}

  async getResults(classroomId: string, assignmentId?: string) {
    const stats = await resultsService.getClassResults(this.teacherId, classroomId, assignmentId);
    return {
      total: stats.enrolled,
      submitted: stats.submitted,
      average: stats.average ?? 0,
      distribution: stats.distribution,
      topWrongQuestions: stats.topWrongQuestions.map((q) => ({
        questionId: q.questionId,
        content: q.content,
        wrongCount: Math.round(q.wrongRate * q.answeredCount),
      })),
    };
  }
}

export class RealDocumentReaderService implements DocumentReaderService {
  async getDocumentText(classroomId: string, documentId: string) {
    const doc = await prisma.document.findFirst({
      where: { id: documentId, classroomId },
      select: { id: true, fileName: true, extractedText: true },
    });
    if (!doc) return null;
    return {
      id: doc.id,
      fileName: doc.fileName,
      extractedText: doc.extractedText ?? '',
    };
  }
}

export class RealQuestionWriterService implements QuestionWriterService {
  async createDraftQuestions(
    userId: string,
    input: {
      classroomId: string;
      chapterId?: string;
      documentId: string;
      questions: {
        content: string;
        type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
        difficulty: 'EASY' | 'MEDIUM' | 'HARD';
        explanation?: string;
        options: { content: string; isCorrect: boolean }[];
      }[];
    },
  ) {
    const created: { id: string; content: string; type: string }[] = [];
    for (const q of input.questions) {
      const saved = await questionsService.create(userId, {
        classroomId: input.classroomId,
        chapterId: input.chapterId,
        documentId: input.documentId,
        content: q.content,
        type: q.type,
        difficulty: q.difficulty,
        explanation: q.explanation,
        options: q.options,
        source: 'AI',
        status: 'DRAFT',
      } as Parameters<typeof questionsService.create>[1]);
      created.push({ id: saved.id, content: saved.content, type: saved.type });
    }
    return created;
  }
}

export class RealExamToolService implements ExamToolService {
  async createPendingExam(
    userId: string,
    input: {
      classroomId: string;
      title: string;
      durationMinutes: number;
      questionIds: string[];
    },
  ) {
    const exam = await examsService.createExam({
      ...input,
      userId,
      initialStatus: 'PENDING_CONFIRM',
    });
    return {
      examId: exam.id,
      status: exam.status,
      questionCount: input.questionIds.length,
    };
  }
}

export class RealAssignmentToolService implements AssignmentToolService {
  async createPendingAssignment(
    userId: string,
    input: {
      examId: string;
      openAt: string;
      closeAt: string;
    },
  ) {
    const exam = await examsService.get(userId, input.examId);
    const assignment = await assignmentsService.create(userId, {
      ...input,
      classroomId: exam.classroomId,
    });
    return {
      assignmentId: assignment.id,
      status: assignment.status,
    };
  }
}

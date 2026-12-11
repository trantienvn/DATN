import { AppError } from '../lib/errors.js';
import { classroomsRepository } from '../modules/classrooms/classrooms.repository.js';
import { documentsRepository } from '../modules/documents/documents.repository.js';
import { questionsService } from '../modules/questions/questions.service.js';
import { examsService } from '../modules/exams/exams.service.js';
import { assignmentsService } from '../modules/assignments/assignments.service.js';
import { resultsService } from '../modules/results/results.service.js';
import { examsRepository } from '../modules/exams/exams.repository.js';
import { AGENT_SNAPSHOT_MAX_CHAPTERS_PER_CLASSROOM, AGENT_SNAPSHOT_MAX_CLASSROOMS } from '../config/agent.js';
import type { Question, SearchQuestionBankInput } from './schemas/question-bank.schema.js';
import type { ClassResults } from './schemas/results.schema.js';
import type { ContextSnapshot } from './schemas/snapshot.schema.js';
import type { GeneratedQuestion } from './schemas/generate-questions.schema.js';
import type {
  AssignmentWriteService,
  ClassroomAccessService,
  ContextSnapshotService,
  DocumentTextService,
  ExamWriteService,
  GeneratedQuestionCreated,
  QuestionBankService,
  QuestionWriteService,
  ResultsService as ResultsServicePort,
} from './services.js';

// Adapters: tool gọi service nghiệp vụ thật, không gọi Prisma trực tiếp (BR-04).
// Mỗi service nghiệp vụ đã tự kiểm tra quyền sở hữu bằng userId truyền vào; RealClassroomAccessService
// kiểm tra thêm một lần ở tầng tool (executeOwnedTool) trước khi gọi service.

export class RealClassroomAccessService implements ClassroomAccessService {
  async ownsClassroom(classroomId: string, userId: string): Promise<boolean> {
    const classroom = await classroomsRepository.findById(classroomId);
    return !!classroom && classroom.teacherId === userId;
  }
}

export class RealQuestionBankService implements QuestionBankService {
  async search(input: SearchQuestionBankInput, userId: string): Promise<Question[]> {
    const result = await questionsService.list(userId, {
      classroomId: input.classroomId,
      chapterId: input.chapterId,
      type: input.type,
      difficulty: input.difficulty,
      status: 'APPROVED',
      page: 1,
      limit: input.limit,
    } as never);
    return result.data.map((item) => ({
      id: item.id,
      content: item.content,
      type: item.type,
      difficulty: item.difficulty,
      chapter: item.chapterId ? { id: item.chapterId, name: item.chapterName ?? '' } : null,
    })) as Question[];
  }
}

export class RealResultsService implements ResultsServicePort {
  async getResults(classroomId: string, assignmentId: string | undefined, userId: string): Promise<ClassResults> {
    const stats = await resultsService.getClassResults(userId, classroomId, assignmentId);
    return {
      submitted: stats.submitted,
      total: stats.enrolled,
      average: stats.average ?? 0,
      distribution: stats.distribution,
      topWrongQuestions: stats.topWrongQuestions.map((item) => ({
        questionId: item.questionId,
        content: item.content,
        wrongCount: Math.round(item.wrongRate * item.answeredCount),
      })),
    };
  }
}

export class RealDocumentTextService implements DocumentTextService {
  async getExtractedText(documentId: string, classroomId: string): Promise<string | null> {
    const document = await documentsRepository.findById(documentId);
    if (!document || document.classroomId !== classroomId) return null;
    return document.extractedText ?? null;
  }
}

export class RealQuestionWriteService implements QuestionWriteService {
  async createDraftQuestions(
    userId: string,
    input: { classroomId: string; documentId: string; chapterId?: string },
    questions: GeneratedQuestion[],
  ): Promise<GeneratedQuestionCreated[]> {
    const created = await questionsService.createManyDraftFromAi(userId, input, questions);
    return created.map((question) => ({ id: question.id, content: question.content, type: question.type }));
  }
}

export class RealExamWriteService implements ExamWriteService {
  async createPendingExam(
    userId: string,
    input: { classroomId: string; title: string; durationMinutes: number; questionIds: string[] },
  ): Promise<{ examId: string; questionCount: number }> {
    const exam = await examsService.createExam({ ...input, userId, initialStatus: 'PENDING_CONFIRM' });
    return { examId: exam.id, questionCount: exam.questions.length };
  }
}

export class RealAssignmentWriteService implements AssignmentWriteService {
  async createPendingAssignment(
    userId: string,
    input: { examId: string; openAt: string; closeAt: string },
  ): Promise<{ assignmentId: string }> {
    const exam = await examsRepository.findById(input.examId);
    if (!exam || exam.createdById !== userId) throw new AppError('NOT_FOUND', 'Exam not found');
    const assignment = await assignmentsService.createAssignment(userId, {
      examId: input.examId,
      classroomId: exam.classroomId,
      openAt: input.openAt,
      closeAt: input.closeAt,
    });
    return { assignmentId: assignment.id };
  }
}

export class RealContextSnapshotService implements ContextSnapshotService {
  async build(userId: string): Promise<ContextSnapshot> {
    const { data: classrooms } = await classroomsRepository.listForTeacher(userId, 0, AGENT_SNAPSHOT_MAX_CLASSROOMS);
    const classroomsWithDetail = await Promise.all(
      classrooms.map(async (classroom) => {
        const [chapters, documents] = await Promise.all([
          classroomsRepository.listChapters(classroom.id),
          documentsRepository.list(classroom.id),
        ]);
        return {
          id: classroom.id,
          name: classroom.name,
          chapters: chapters.slice(0, AGENT_SNAPSHOT_MAX_CHAPTERS_PER_CLASSROOM).map((chapter) => ({ id: chapter.id, name: chapter.name })),
          documents: documents.map((document) => ({ id: document.id, fileName: document.fileName })),
        };
      }),
    );
    return { classrooms: classroomsWithDetail };
  }
}

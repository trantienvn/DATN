import type { ClassResults } from './schemas/results.schema.js';
import type { Question, SearchQuestionBankInput } from './schemas/question-bank.schema.js';
import type { GeneratedQuestion } from './schemas/generate-questions.schema.js';
import type { ContextSnapshot } from './schemas/snapshot.schema.js';

export interface ClassroomAccessService {
  ownsClassroom(classroomId: string, userId: string): Promise<boolean>;
}

export interface QuestionBankService {
  search(input: SearchQuestionBankInput, userId: string): Promise<Question[]>;
}

export interface ResultsService {
  getResults(classroomId: string, assignmentId: string | undefined, userId: string): Promise<ClassResults>;
}

export interface DocumentTextService {
  // Trả về null nếu tài liệu không tồn tại hoặc không thuộc lớp (DENIED ở tầng tool).
  getExtractedText(documentId: string, classroomId: string): Promise<string | null>;
}

export interface GeneratedQuestionCreated { id: string; content: string; type: string }

export interface QuestionWriteService {
  // Lưu các câu hỏi nháp (status DRAFT, source AI) do LLM sinh, đã qua kiểm tra Zod/luật theo loại.
  createDraftQuestions(
    userId: string,
    input: { classroomId: string; documentId: string; chapterId?: string },
    questions: GeneratedQuestion[],
  ): Promise<GeneratedQuestionCreated[]>;
}

export interface ExamWriteService {
  // Tương đương ExamsService.createExam({ ..., initialStatus: 'PENDING_CONFIRM' }); mọi quy tắc BR-01 nằm ở service.
  createPendingExam(
    userId: string,
    input: { classroomId: string; title: string; durationMinutes: number; questionIds: string[] },
  ): Promise<{ examId: string; questionCount: number }>;
}

export interface AssignmentWriteService {
  // Tương đương AssignmentsService.createAssignment; yêu cầu đề CONFIRMED (BR-02).
  createPendingAssignment(
    userId: string,
    input: { examId: string; openAt: string; closeAt: string },
  ): Promise<{ assignmentId: string }>;
}

export interface ContextSnapshotService {
  build(userId: string): Promise<ContextSnapshot>;
}

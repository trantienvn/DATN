import type { ClassResults } from './schemas/results.schema.js';
import type { Question, SearchQuestionBankInput } from './schemas/question-bank.schema.js';

export interface ClassroomAccessService {
  ownsClassroom(classroomId: string, userId: string): Promise<boolean>;
}

export interface QuestionBankService {
  search(input: SearchQuestionBankInput): Promise<Question[]>;
}

export interface ResultsService {
  getResults(classroomId: string, assignmentId?: string): Promise<ClassResults>;
}

export interface GeneratedQuestionDraftInput {
  content: string;
  type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE';
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  explanation?: string;
  options: { content: string; isCorrect: boolean }[];
}

export interface DocumentReaderService {
  getDocumentText(classroomId: string, documentId: string): Promise<{ id: string; fileName: string; extractedText: string } | null>;
}

export interface QuestionWriterService {
  createDraftQuestions(
    userId: string,
    input: {
      classroomId: string;
      chapterId?: string;
      documentId: string;
      questions: GeneratedQuestionDraftInput[];
    },
  ): Promise<{ id: string; content: string; type: string }[]>;
}

export interface ExamToolService {
  createPendingExam(
    userId: string,
    input: {
      classroomId: string;
      title: string;
      durationMinutes: number;
      questionIds: string[];
    },
  ): Promise<{ examId: string; status: string; questionCount: number }>;
}

export interface AssignmentToolService {
  createPendingAssignment(
    userId: string,
    input: {
      examId: string;
      openAt: string;
      closeAt: string;
    },
  ): Promise<{ assignmentId: string; classroomId?: string; status: string }>;
}

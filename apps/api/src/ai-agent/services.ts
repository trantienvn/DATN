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

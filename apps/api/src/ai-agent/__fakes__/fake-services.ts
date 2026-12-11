import type { ClassResults } from '../schemas/results.schema.js';
import type { Question, SearchQuestionBankInput } from '../schemas/question-bank.schema.js';
import type { ClassroomAccessService, QuestionBankService, ResultsService } from '../services.js';

export interface ClassroomRecord {
  id: string;
  name: string;
  teacherId: string;
}

export const FAKE_TEACHER_ID = '00000000-0000-0000-0000-000000000001';
export const OTHER_TEACHER_ID = '00000000-0000-0000-0000-000000000002';
export const CLASSROOM_A_ID = '00000000-0000-0000-0000-000000000010';
export const CLASSROOM_OTHER_ID = '00000000-0000-0000-0000-000000000011';
export const ASSIGNMENT_A_ID = '00000000-0000-0000-0000-000000000020';
export const CHAPTER_1_ID = '00000000-0000-0000-0000-000000000031';
export const CHAPTER_2_ID = '00000000-0000-0000-0000-000000000032';
export const CHAPTER_3_ID = '00000000-0000-0000-0000-000000000033';

export const fakeClassrooms: ClassroomRecord[] = [
  { id: CLASSROOM_A_ID, name: 'Lớp A', teacherId: FAKE_TEACHER_ID },
  { id: CLASSROOM_OTHER_ID, name: 'Lớp B', teacherId: OTHER_TEACHER_ID },
];

const chapterNames = new Map([
  [CHAPTER_1_ID, 'Chương 1'],
  [CHAPTER_2_ID, 'Chương 2'],
  [CHAPTER_3_ID, 'Chương 3'],
]);

const fakeQuestions: Question[] = Array.from({ length: 35 }, (_, index) => {
  const approved = index < 30;
  const chapterId = [CHAPTER_1_ID, CHAPTER_2_ID, CHAPTER_3_ID][index % 3] ?? CHAPTER_1_ID;
  const difficulty = Math.floor(index / 3) % 3 === 0 ? 'EASY' : Math.floor(index / 3) % 3 === 1 ? 'MEDIUM' : 'HARD';
  return {
    id: `00000000-0000-0000-0000-${String(index + 100).padStart(12, '0')}`,
    content: `${approved ? 'Câu hỏi đã duyệt' : 'Câu hỏi nháp'} ${index + 1}`,
    type: index % 2 === 0 ? 'SINGLE_CHOICE' : 'TRUE_FALSE',
    difficulty,
    chapter: { id: chapterId, name: chapterNames.get(chapterId) ?? 'Chương' },
  };
});

export class FakeClassroomAccessService implements ClassroomAccessService {
  async ownsClassroom(classroomId: string, userId: string): Promise<boolean> {
    return fakeClassrooms.some((classroom) => classroom.id === classroomId && classroom.teacherId === userId);
  }
}

export class FakeQuestionBankService implements QuestionBankService {
  async search(input: SearchQuestionBankInput, _userId: string): Promise<Question[]> {
    return fakeQuestions
      .filter((_question, index) => index < 30)
      .filter((question) => !input.chapterId || question.chapter?.id === input.chapterId)
      .filter((question) => !input.type || question.type === input.type)
      .filter((question) => !input.difficulty || question.difficulty === input.difficulty)
      .slice(0, input.limit);
  }
}

export class FakeResultsService implements ResultsService {
  async getResults(classroomId: string, assignmentId = ASSIGNMENT_A_ID, _userId?: string): Promise<ClassResults> {
    if (classroomId !== CLASSROOM_A_ID || assignmentId !== ASSIGNMENT_A_ID) {
      throw new Error('Assignment results not found');
    }
    return {
      submitted: 24,
      total: 30,
      average: 7.8,
      distribution: { '0-4': 2, '5-6': 5, '7-8': 10, '9-10': 7 },
      topWrongQuestions: [
        { questionId: fakeQuestions[2]?.id ?? '', content: 'Câu hỏi đã duyệt 3', wrongCount: 12 },
        { questionId: fakeQuestions[5]?.id ?? '', content: 'Câu hỏi đã duyệt 6', wrongCount: 9 },
      ],
    };
  }
}

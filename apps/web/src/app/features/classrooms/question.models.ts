export interface QuestionOption { id?: string; content: string; isCorrect: boolean; orderIndex?: number; }
export interface Question { id: string; classroomId: string; chapterId?: string | null; content: string; explanation?: string | null; type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE'; difficulty: 'EASY' | 'MEDIUM' | 'HARD'; status: 'DRAFT' | 'APPROVED'; source: 'MANUAL' | 'AI'; createdAt: string; options?: QuestionOption[]; }
export interface DocumentItem { id: string; fileName: string; mimeType: string; createdAt: string; textLength: number; }

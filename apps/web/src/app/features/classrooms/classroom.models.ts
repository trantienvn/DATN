export interface Classroom {
  id: string;
  name: string;
  joinCode?: string;
  teacherId?: string;
  teacher?: { id: string; fullName: string; email: string };
  createdAt: string;
  studentCount?: number;
  chapterCount?: number;
  _count?: { enrollments: number; chapters: number };
}

export interface Chapter {
  id: string;
  classroomId: string;
  name: string;
  orderIndex: number;
}

export interface EnrolledStudent {
  id: string;
  fullName: string;
  email: string;
  joinedAt: string;
}

export interface ApiErrorResponse {
  error?: { code?: string; message?: string };
}

import { prisma } from '../lib/prisma.js';

const MAX_CLASSROOMS = 20;
const MAX_CHAPTERS_PER_CLASSROOM = 20;
const MAX_DOCUMENTS_PER_CLASSROOM = 20;
const MAX_EXAMS_PER_CLASSROOM = 10;

/** Giờ Việt Nam (UTC+7, không có giờ mùa hè) kèm thứ, để LLM quy đổi "thứ Sáu tuần sau". */
export function describeNow(now = new Date()): string {
  const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(now);
  const local = new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 19);
  return `${weekday}, ${local}+07:00`;
}

export async function buildTeacherContextSnapshot(teacherId: string): Promise<string> {
  const classrooms = await prisma.classroom.findMany({
    where: { teacherId },
    take: MAX_CLASSROOMS,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      chapters: {
        take: MAX_CHAPTERS_PER_CLASSROOM,
        orderBy: { orderIndex: 'asc' },
        select: { id: true, name: true },
      },
      documents: {
        take: MAX_DOCUMENTS_PER_CLASSROOM,
        orderBy: { createdAt: 'desc' },
        select: { id: true, fileName: true },
      },
      exams: {
        where: { status: 'CONFIRMED' },
        take: MAX_EXAMS_PER_CLASSROOM,
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, durationMinutes: true, _count: { select: { questions: true } } },
      },
    },
  });

  if (classrooms.length === 0) {
    return `Thời điểm hiện tại: ${describeNow()}. Giảng viên chưa có lớp học nào.`;
  }

  return JSON.stringify(
    {
      currentTime: describeNow(),
      classrooms: classrooms.map((c) => ({
        id: c.id,
        name: c.name,
        chapters: c.chapters,
        documents: c.documents,
        confirmedExams: c.exams.map((exam) => ({ id: exam.id, title: exam.title, durationMinutes: exam.durationMinutes, questionCount: exam._count.questions })),
      })),
    },
    null,
    2,
  );
}

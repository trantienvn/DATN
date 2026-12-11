import { prisma } from '../lib/prisma.js';

const MAX_CLASSROOMS = 20;
const MAX_CHAPTERS_PER_CLASSROOM = 20;
const MAX_DOCUMENTS_PER_CLASSROOM = 20;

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
    },
  });

  if (classrooms.length === 0) {
    return 'Giảng viên chưa có lớp học nào.';
  }

  return JSON.stringify(
    {
      classrooms: classrooms.map((c: { id: string; name: string; chapters: { id: string; name: string }[]; documents: { id: string; fileName: string }[] }) => ({
        id: c.id,
        name: c.name,
        chapters: c.chapters,
        documents: c.documents,
      })),
    },
    null,
    2,
  );
}

import { prisma } from '../../lib/prisma.js';

export class DocumentsRepository {
  create(data: { classroomId: string; uploaderId: string; fileName: string; mimeType: string; storagePath: string; extractedText: string }) {
    return prisma.document.create({ data });
  }

  list(classroomId: string) {
    return prisma.document.findMany({ where: { classroomId }, orderBy: { createdAt: 'desc' } });
  }

  findById(id: string) {
    return prisma.document.findUnique({ where: { id } });
  }
}

export const documentsRepository = new DocumentsRepository();

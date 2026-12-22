import { mkdir, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { extname, join } from 'node:path';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { AppError } from '../../lib/errors.js';
import { classroomsRepository } from '../classrooms/classrooms.repository.js';
import { documentsRepository } from './documents.repository.js';
import { DOCUMENT_STORAGE_DIR, MAX_DOCUMENT_SIZE_BYTES, MAX_EXTRACTED_TEXT_LENGTH } from '../../config/storage.js';

const ALLOWED = new Map([
  ['.pdf', ['application/pdf']],
  ['.docx', ['application/vnd.openxmlformats-officedocument.wordprocessingml.document']],
  ['.txt', ['text/plain']],
]);

export interface UploadedDocument {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
}

export class DocumentsService {
  async upload(userId: string, classroomId: string, file: UploadedDocument) {
    await this.assertOwner(classroomId, userId);
    this.validateFile(file);
    const extension = extname(file.originalname).toLowerCase();
    const storagePath = join(DOCUMENT_STORAGE_DIR, randomUUID());
    await mkdir(DOCUMENT_STORAGE_DIR, { recursive: true });
    await writeFile(storagePath, file.buffer);
    try {
      let extractedText = await extractText(extension, file.buffer);
      if (!extractedText.trim()) throw new AppError('UNPROCESSABLE_ENTITY', 'No text could be extracted from the document');
      if (extractedText.length > MAX_EXTRACTED_TEXT_LENGTH) {
        console.warn(`Document text truncated at ${MAX_EXTRACTED_TEXT_LENGTH} characters: ${file.originalname}`);
        extractedText = extractedText.slice(0, MAX_EXTRACTED_TEXT_LENGTH);
      }
      return await documentsRepository.create({ classroomId, uploaderId: userId, fileName: file.originalname, mimeType: file.mimetype, storagePath, extractedText });
    } catch (error) {
      await rm(storagePath, { force: true });
      throw error;
    }
  }

  async list(userId: string, classroomId: string) {
    await this.assertOwner(classroomId, userId);
    const documents = await documentsRepository.list(classroomId);
    return documents.map((document) => ({ id: document.id, fileName: document.fileName, mimeType: document.mimeType, createdAt: document.createdAt, textLength: document.extractedText?.length ?? 0 }));
  }

  private async assertOwner(classroomId: string, userId: string): Promise<void> {
    const classroom = await classroomsRepository.findById(classroomId);
    if (!classroom || classroom.teacherId !== userId) throw new AppError('NOT_FOUND', 'Classroom not found');
  }

  private validateFile(file: UploadedDocument): void {
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) throw new AppError('UNPROCESSABLE_ENTITY', 'Document exceeds the configured upload limit');
    const extension = extname(file.originalname).toLowerCase();
    const mimes = ALLOWED.get(extension);
    if (!mimes || !mimes.includes(file.mimetype)) throw new AppError('UNPROCESSABLE_ENTITY', 'Only PDF, DOCX, and TXT documents are allowed');
    if (!hasMagicBytes(extension, file.buffer)) throw new AppError('UNPROCESSABLE_ENTITY', 'File signature does not match its extension');
  }
}

async function extractText(extension: string, buffer: Buffer): Promise<string> {
  if (extension === '.txt') return buffer.toString('utf8');
  if (extension === '.docx') return (await mammoth.extractRawText({ buffer })).value;
  const parser = new PDFParse({ data: buffer });
  try {
    return (await parser.getText()).text;
  } finally {
    await parser.destroy();
  }
}

function hasMagicBytes(extension: string, buffer: Buffer): boolean {
  if (extension === '.pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (extension === '.docx') return buffer.subarray(0, 2).equals(Buffer.from([0x50, 0x4b]));
  return true;
}

export const documentsService = new DocumentsService();

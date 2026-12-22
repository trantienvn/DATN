import { resolve } from 'node:path';
import { env } from './env.js';

export const MAX_DOCUMENT_SIZE_BYTES = env.UPLOAD_MAX_MB * 1024 * 1024;
export const MAX_EXTRACTED_TEXT_LENGTH = env.MAX_EXTRACTED_TEXT_LENGTH;
export const DOCUMENT_STORAGE_DIR = resolve(process.cwd(), '../../storage', 'documents');

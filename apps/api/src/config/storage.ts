import { resolve } from 'node:path';

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_EXTRACTED_TEXT_LENGTH = 200_000;
export const DOCUMENT_STORAGE_DIR = resolve(process.cwd(), '../../storage', 'documents');

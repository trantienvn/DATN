import { Router } from 'express';
import multer from 'multer';
import { authenticate, requireRole, validate } from '../../middlewares/index.js';
import { documentsController } from './documents.controller.js';
import { documentClassroomParamsSchema } from './documents.validation.js';
import { MAX_DOCUMENT_SIZE_BYTES } from '../../config/storage.js';

// defParamCharset: trình duyệt gửi tên tệp bằng UTF-8, mặc định của multer là latin1 nên hỏng dấu tiếng Việt.
const upload = multer({ defParamCharset: 'utf8', storage: multer.memoryStorage(), limits: { fileSize: MAX_DOCUMENT_SIZE_BYTES + 1, files: 1, fields: 0 } });
export const documentsRouter = Router();
documentsRouter.use('/:id/documents', authenticate, requireRole('TEACHER'));
documentsRouter.post('/:id/documents', validate(documentClassroomParamsSchema, 'params'), upload.single('file'), (req, res, next) => documentsController.upload(req, res, next));
documentsRouter.get('/:id/documents', validate(documentClassroomParamsSchema, 'params'), (req, res, next) => documentsController.list(req, res, next));

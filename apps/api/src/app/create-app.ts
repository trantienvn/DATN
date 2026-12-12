import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from '../config/env.js';
import { errorHandler, notFoundHandler } from '../middlewares/index.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { usersRouter } from '../modules/users/users.routes.js';
import { classroomsRouter } from '../modules/classrooms/classrooms.routes.js';
import { enrollmentsRouter } from '../modules/enrollments/enrollments.routes.js';
import { questionsRouter } from '../modules/questions/questions.routes.js';
import { examsRouter } from '../modules/exams/exams.routes.js';
import { assignmentsRouter } from '../modules/assignments/assignments.routes.js';
import { submissionsRouter } from '../modules/submissions/submissions.routes.js';
import { resultsRouter } from '../modules/results/results.routes.js';
import { documentsRouter } from '../modules/documents/documents.routes.js';
import { agentRouter } from '../ai-agent/agent.routes.js';
import { buildOpenApiDocument } from '../openapi/document.js';

export function createApp() {
  const app = express();
  if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.NODE_ENV === 'test' ? 'tiny' : 'dev'));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const openApiDocument = buildOpenApiDocument();
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1/classrooms', enrollmentsRouter);
  app.use('/api/v1/classrooms', documentsRouter);
  app.use('/api/v1/classrooms', classroomsRouter);
  app.use('/api/v1/questions', questionsRouter);
  app.use('/api/v1/exams', examsRouter);
  app.use('/api/v1/assignments', assignmentsRouter);
  app.use('/api/v1/assignments', resultsRouter);
  app.use('/api/v1/submissions', submissionsRouter);
  app.use('/api/v1/agent', agentRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

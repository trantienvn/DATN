import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  AuthTokenResponseSchema,
  ChangePasswordBodySchema,
  CreateUserBodySchema,
  LoginBodySchema,
  UpdateUserBodySchema,
  UserPublicSchema,
} from '@icourses/validation';
import {
  classroomIdParamsSchema,
  createChapterSchema,
  createClassroomSchema,
  paginationQuerySchema,
} from '../modules/classrooms/classrooms.validation.js';
import { joinClassroomSchema } from '../modules/enrollments/enrollments.validation.js';
import { createQuestionSchema, questionIdParamsSchema, questionListQuerySchema, updateQuestionSchema } from '../modules/questions/questions.validation.js';
import { documentClassroomParamsSchema } from '../modules/documents/documents.validation.js';
import { createExamSchema, examIdParamsSchema, examListQuerySchema, updateExamSchema } from '../modules/exams/exams.validation.js';
import { assignmentIdParamsSchema, assignmentListQuerySchema, createAssignmentSchema } from '../modules/assignments/assignments.validation.js';
import { submissionIdParamsSchema, autosaveAnswersSchema, startSubmissionResponseSchema, submissionDetailSchema, studentResultRowSchema, statisticsSchema } from '../modules/submissions/submissions.validation.js';

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

const ErrorSchema = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().optional(),
    }),
  })
  .openapi('ErrorResponse');

const BearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

registry.register('LoginBody', LoginBodySchema);
registry.register('ChangePasswordBody', ChangePasswordBodySchema);
registry.register('CreateUserBody', CreateUserBodySchema);
registry.register('UpdateUserBody', UpdateUserBodySchema);
registry.register('UserPublic', UserPublicSchema);
registry.register('AuthTokenResponse', AuthTokenResponseSchema);

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/login',
  tags: ['Auth'],
  request: {
    body: {
      content: {
        'application/json': {
          schema: LoginBodySchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Login success',
      content: {
        'application/json': {
          schema: z.object({ data: AuthTokenResponseSchema }),
        },
      },
    },
    401: {
      description: 'Invalid credentials',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/logout',
  tags: ['Auth'],
  security: [{ [BearerAuth.name]: [] }],
  responses: {
    200: {
      description: 'Logout success',
      content: {
        'application/json': {
          schema: z.object({ data: z.object({ ok: z.literal(true) }) }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/auth/me',
  tags: ['Auth'],
  security: [{ [BearerAuth.name]: [] }],
  responses: {
    200: {
      description: 'Current user',
      content: {
        'application/json': {
          schema: z.object({ data: UserPublicSchema }),
        },
      },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/auth/password',
  tags: ['Auth'],
  security: [{ [BearerAuth.name]: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: ChangePasswordBodySchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Password updated',
      content: {
        'application/json': {
          schema: z.object({ data: z.object({ ok: z.literal(true) }) }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/users',
  tags: ['Users'],
  security: [{ [BearerAuth.name]: [] }],
  responses: {
    200: {
      description: 'List users (ADMIN)',
      content: {
        'application/json': {
          schema: z.object({ data: z.array(UserPublicSchema) }),
        },
      },
    },
    403: {
      description: 'Forbidden',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/users',
  tags: ['Users'],
  security: [{ [BearerAuth.name]: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: CreateUserBodySchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: 'User created',
      content: {
        'application/json': {
          schema: z.object({ data: UserPublicSchema }),
        },
      },
    },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/users/{id}',
  tags: ['Users'],
  security: [{ [BearerAuth.name]: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: {
        'application/json': {
          schema: UpdateUserBodySchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'User updated',
      content: {
        'application/json': {
          schema: z.object({ data: UserPublicSchema }),
        },
      },
    },
  },
});

const ClassroomSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  joinCode: z.string().length(8).optional(),
  teacherId: z.string().uuid().optional(),
  teacher: z.object({ id: z.string().uuid(), fullName: z.string(), email: z.string().email() }).optional(),
  createdAt: z.string().datetime(),
  studentCount: z.number().int().optional(),
  chapterCount: z.number().int().optional(),
});
const ClassroomListItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  joinCode: z.string().length(8).optional(),
  teacherId: z.string().uuid(),
  teacher: z.object({ id: z.string().uuid(), fullName: z.string(), email: z.string().email() }),
  createdAt: z.string().datetime(),
  _count: z.object({ enrollments: z.number().int(), chapters: z.number().int() }),
});
const ChapterSchema = z.object({
  id: z.string().uuid(),
  classroomId: z.string().uuid(),
  name: z.string(),
  orderIndex: z.number().int(),
});
const StudentEnrollmentSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  email: z.string().email(),
  joinedAt: z.string().datetime(),
});

registry.register('Classroom', ClassroomSchema);
registry.register('ClassroomListItem', ClassroomListItemSchema);
registry.register('Chapter', ChapterSchema);
registry.register('StudentEnrollment', StudentEnrollmentSchema);
registry.register('CreateClassroomBody', createClassroomSchema);
registry.register('JoinClassroomBody', joinClassroomSchema);
registry.register('CreateChapterBody', createChapterSchema);

registry.registerPath({
  method: 'post',
  path: '/api/v1/classrooms',
  tags: ['Classrooms'],
  security: [{ [BearerAuth.name]: [] }],
  request: { body: { content: { 'application/json': { schema: createClassroomSchema } } } },
  responses: {
    201: { description: 'Classroom created', content: { 'application/json': { schema: z.object({ data: z.object({ id: z.string().uuid(), name: z.string(), joinCode: z.string(), teacherId: z.string().uuid(), createdAt: z.string().datetime() }) }) } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/classrooms',
  tags: ['Classrooms'],
  security: [{ [BearerAuth.name]: [] }],
  request: { query: paginationQuerySchema },
  responses: {
    200: { description: 'Paginated classrooms visible to the current teacher or student', content: { 'application/json': { schema: z.object({ data: z.array(ClassroomListItemSchema), pagination: z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() }) }) } } },
    403: { description: 'Forbidden', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/classrooms/{id}',
  tags: ['Classrooms'],
  security: [{ [BearerAuth.name]: [] }],
  request: { params: classroomIdParamsSchema },
  responses: {
    200: { description: 'Classroom detail for its owner or enrolled student', content: { 'application/json': { schema: z.object({ data: ClassroomSchema }) } } },
    403: { description: 'Not a member', content: { 'application/json': { schema: ErrorSchema } } },
    404: { description: 'Classroom not found', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/classrooms/join',
  tags: ['Enrollments'],
  security: [{ [BearerAuth.name]: [] }],
  request: { body: { content: { 'application/json': { schema: joinClassroomSchema } } } },
  responses: {
    201: { description: 'Enrollment created', content: { 'application/json': { schema: z.object({ data: z.object({ id: z.string().uuid(), classroomId: z.string().uuid(), studentId: z.string().uuid(), joinedAt: z.string().datetime() }) }) } } },
    404: { description: 'Join code not found', content: { 'application/json': { schema: ErrorSchema } } },
    409: { description: 'Already joined', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/classrooms/{id}/chapters',
  tags: ['Classrooms'],
  security: [{ [BearerAuth.name]: [] }],
  request: { params: classroomIdParamsSchema, body: { content: { 'application/json': { schema: createChapterSchema } } } },
  responses: {
    201: { description: 'Chapter created', content: { 'application/json': { schema: z.object({ data: ChapterSchema }) } } },
    403: { description: 'Not classroom owner', content: { 'application/json': { schema: ErrorSchema } } },
    404: { description: 'Classroom not found', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/classrooms/{id}/chapters',
  tags: ['Classrooms'],
  security: [{ [BearerAuth.name]: [] }],
  request: { params: classroomIdParamsSchema },
  responses: {
    200: { description: 'Chapters visible to the classroom owner or members', content: { 'application/json': { schema: z.object({ data: z.array(ChapterSchema) }) } } },
    403: { description: 'Not a member', content: { 'application/json': { schema: ErrorSchema } } },
    404: { description: 'Classroom not found', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/classrooms/{id}/students',
  tags: ['Enrollments'],
  security: [{ [BearerAuth.name]: [] }],
  request: { params: classroomIdParamsSchema },
  responses: {
    200: { description: 'Students enrolled in the teacher-owned classroom', content: { 'application/json': { schema: z.object({ data: z.array(StudentEnrollmentSchema) }) } } },
    403: { description: 'Not classroom owner', content: { 'application/json': { schema: ErrorSchema } } },
    404: { description: 'Classroom not found', content: { 'application/json': { schema: ErrorSchema } } },
  },
});

const QuestionOptionSchema = z.object({ id: z.string().uuid(), content: z.string(), isCorrect: z.boolean(), orderIndex: z.number().int() });
const QuestionListItemSchema = z.object({ id: z.string().uuid(), classroomId: z.string().uuid(), chapterId: z.string().uuid().nullable(), content: z.string(), type: z.string(), difficulty: z.string(), status: z.string(), source: z.string(), createdAt: z.string().datetime() });
const QuestionDetailSchema = QuestionListItemSchema.extend({ explanation: z.string().nullable(), options: z.array(QuestionOptionSchema) });
const DocumentSchema = z.object({ id: z.string().uuid(), fileName: z.string(), mimeType: z.string(), createdAt: z.string().datetime(), textLength: z.number().int() });
registry.register('QuestionOption', QuestionOptionSchema);
registry.register('Question', QuestionDetailSchema);
registry.register('QuestionListItem', QuestionListItemSchema);
registry.register('Document', DocumentSchema);
registry.registerPath({
  method: 'post', path: '/api/v1/questions', tags: ['Questions'], security: [{ [BearerAuth.name]: [] }],
  request: { body: { content: { 'application/json': { schema: createQuestionSchema } } } },
  responses: { 201: { description: 'Question created', content: { 'application/json': { schema: z.object({ data: QuestionDetailSchema }) } } }, 404: { description: 'Classroom not found', content: { 'application/json': { schema: ErrorSchema } } } },
});
registry.registerPath({
  method: 'get', path: '/api/v1/questions', tags: ['Questions'], security: [{ [BearerAuth.name]: [] }], request: { query: questionListQuerySchema },
  responses: { 200: { description: 'Question list', content: { 'application/json': { schema: z.object({ data: z.array(QuestionListItemSchema), pagination: z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() }) }) } } } },
});
registry.registerPath({
  method: 'get', path: '/api/v1/questions/{id}', tags: ['Questions'], security: [{ [BearerAuth.name]: [] }], request: { params: questionIdParamsSchema },
  responses: { 200: { description: 'Question detail', content: { 'application/json': { schema: z.object({ data: QuestionDetailSchema }) } } }, 404: { description: 'Question not found', content: { 'application/json': { schema: ErrorSchema } } } },
});
registry.registerPath({
  method: 'patch', path: '/api/v1/questions/{id}', tags: ['Questions'], security: [{ [BearerAuth.name]: [] }], request: { params: questionIdParamsSchema, body: { content: { 'application/json': { schema: updateQuestionSchema } } } },
  responses: { 200: { description: 'Question updated', content: { 'application/json': { schema: z.object({ data: QuestionDetailSchema }) } } }, 409: { description: 'Question is protected', content: { 'application/json': { schema: ErrorSchema } } } },
});
registry.registerPath({
  method: 'delete', path: '/api/v1/questions/{id}', tags: ['Questions'], security: [{ [BearerAuth.name]: [] }], request: { params: questionIdParamsSchema },
  responses: { 200: { description: 'Question deleted', content: { 'application/json': { schema: z.object({ data: z.object({ ok: z.literal(true) }) }) } } }, 409: { description: 'Question belongs to an exam', content: { 'application/json': { schema: ErrorSchema } } } },
});
registry.registerPath({
  method: 'post', path: '/api/v1/questions/{id}/approve', tags: ['Questions'], security: [{ [BearerAuth.name]: [] }], request: { params: questionIdParamsSchema },
  responses: { 200: { description: 'Question approved', content: { 'application/json': { schema: z.object({ data: QuestionDetailSchema }) } } }, 409: { description: 'Question is not a valid draft', content: { 'application/json': { schema: ErrorSchema } } } },
});
registry.registerPath({
  method: 'post', path: '/api/v1/classrooms/{id}/documents', tags: ['Documents'], security: [{ [BearerAuth.name]: [] }], request: { params: documentClassroomParamsSchema, body: { content: { 'multipart/form-data': { schema: z.object({ file: z.string().openapi({ type: 'string', format: 'binary' }) }) } } } },
  responses: { 201: { description: 'Document uploaded', content: { 'application/json': { schema: z.object({ data: DocumentSchema }) } } }, 422: { description: 'Invalid document', content: { 'application/json': { schema: ErrorSchema } } } },
});
registry.registerPath({
  method: 'get', path: '/api/v1/classrooms/{id}/documents', tags: ['Documents'], security: [{ [BearerAuth.name]: [] }], request: { params: documentClassroomParamsSchema },
  responses: { 200: { description: 'Document list', content: { 'application/json': { schema: z.object({ data: z.array(DocumentSchema) }) } } } },
});

const ExamSchema = z.object({ id: z.string().uuid(), classroomId: z.string().uuid(), title: z.string(), durationMinutes: z.number(), status: z.string(), createdAt: z.string().datetime(), questionCount: z.number(), questions: z.array(z.object({ id: z.string().uuid(), orderIndex: z.number(), points: z.number(), content: z.string(), type: z.string(), difficulty: z.string(), status: z.string(), options: z.array(QuestionOptionSchema) })) });
const TeacherAssignmentSchema = z.object({ id: z.string().uuid(), examId: z.string().uuid(), classroomId: z.string().uuid(), title: z.string(), openAt: z.string().datetime(), closeAt: z.string().datetime(), status: z.string(), effectiveStatus: z.string(), questionCount: z.number() });
const StudentAssignmentSchema = z.object({ id: z.string().uuid(), title: z.string(), durationMinutes: z.number(), questionCount: z.number(), openAt: z.string().datetime(), closeAt: z.string().datetime(), canStart: z.boolean() });
registry.register('Exam', ExamSchema);
registry.registerPath({ method: 'post', path: '/api/v1/exams', tags: ['Exams'], security: [{ [BearerAuth.name]: [] }], request: { body: { content: { 'application/json': { schema: createExamSchema } } } }, responses: { 201: { description: 'Draft exam created', content: { 'application/json': { schema: z.object({ data: ExamSchema }) } } }, 422: { description: 'Invalid exam', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'get', path: '/api/v1/exams', tags: ['Exams'], security: [{ [BearerAuth.name]: [] }], request: { query: examListQuerySchema }, responses: { 200: { description: 'Exam list', content: { 'application/json': { schema: z.object({ data: z.array(ExamSchema), pagination: z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() }) }) } } } } });
registry.registerPath({ method: 'get', path: '/api/v1/exams/{id}', tags: ['Exams'], security: [{ [BearerAuth.name]: [] }], request: { params: examIdParamsSchema }, responses: { 200: { description: 'Exam detail', content: { 'application/json': { schema: z.object({ data: ExamSchema }) } } }, 404: { description: 'Exam not found', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'patch', path: '/api/v1/exams/{id}', tags: ['Exams'], security: [{ [BearerAuth.name]: [] }], request: { params: examIdParamsSchema, body: { content: { 'application/json': { schema: updateExamSchema } } } }, responses: { 200: { description: 'Exam updated and returned to draft', content: { 'application/json': { schema: z.object({ data: ExamSchema }) } } }, 409: { description: 'Exam has an assignment', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'post', path: '/api/v1/exams/{id}/confirm', tags: ['Exams'], security: [{ [BearerAuth.name]: [] }], request: { params: examIdParamsSchema }, responses: { 200: { description: 'Exam confirmed', content: { 'application/json': { schema: z.object({ data: ExamSchema }) } } }, 409: { description: 'Exam cannot be confirmed', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'post', path: '/api/v1/assignments', tags: ['Assignments'], security: [{ [BearerAuth.name]: [] }], request: { body: { content: { 'application/json': { schema: createAssignmentSchema } } } }, responses: { 201: { description: 'Pending assignment created', content: { 'application/json': { schema: z.object({ data: TeacherAssignmentSchema }) } } }, 409: { description: 'Exam is not confirmed', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'post', path: '/api/v1/assignments/{id}/confirm', tags: ['Assignments'], security: [{ [BearerAuth.name]: [] }], request: { params: assignmentIdParamsSchema }, responses: { 200: { description: 'Assignment activated', content: { 'application/json': { schema: z.object({ data: TeacherAssignmentSchema }) } } }, 409: { description: 'Assignment cannot be confirmed', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.register('StartSubmissionResponse', startSubmissionResponseSchema);
registry.register('SubmissionDetail', submissionDetailSchema);
registry.register('StudentResultRow', studentResultRowSchema);
registry.register('Statistics', statisticsSchema);

// Extend StudentAssignmentSchema with submission fields
const StudentAssignmentWithSubmissionSchema = StudentAssignmentSchema.extend({
  mySubmissionId: z.string().uuid().optional(),
  mySubmissionStatus: z.enum(['IN_PROGRESS', 'SUBMITTED', 'GRADED']).optional(),
  myScore: z.number().nullable().optional(),
});

// Update GET /assignments path to return StudentAssignmentWithSubmissionSchema for students
registry.registerPath({ method: 'get', path: '/api/v1/assignments', tags: ['Assignments'], security: [{ [BearerAuth.name]: [] }], request: { query: assignmentListQuerySchema },
  responses: { 200: { description: 'Teacher or student assignment list', content: { 'application/json': { schema: z.object({ data: z.array(z.union([TeacherAssignmentSchema, StudentAssignmentWithSubmissionSchema])) }) } } } } });

// Submission endpoints
registry.registerPath({ method: 'post', path: '/api/v1/assignments/{id}/start', tags: ['Submissions'], security: [{ [BearerAuth.name]: [] }], request: { params: assignmentIdParamsSchema }, responses: { 201: { description: 'Submission started or resumed', content: { 'application/json': { schema: z.object({ data: startSubmissionResponseSchema }) } } }, 403: { description: 'Not enrolled or assignment not active', content: { 'application/json': { schema: ErrorSchema } } }, 409: { description: 'Submission already finalized', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'put', path: '/api/v1/submissions/{id}/answers', tags: ['Submissions'], security: [{ [BearerAuth.name]: [] }], request: { params: submissionIdParamsSchema, body: { content: { 'application/json': { schema: autosaveAnswersSchema } } } }, responses: { 200: { description: 'Answers saved', content: { 'application/json': { schema: z.object({ data: z.object({ ok: z.literal(true) }) }) } } }, 409: { description: 'Submission closed', content: { 'application/json': { schema: ErrorSchema } } }, 422: { description: 'Invalid answer data', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'post', path: '/api/v1/submissions/{id}/submit', tags: ['Submissions'], security: [{ [BearerAuth.name]: [] }], request: { params: submissionIdParamsSchema }, responses: { 200: { description: 'Submission graded', content: { 'application/json': { schema: z.object({ data: z.object({ submissionId: z.string().uuid(), status: z.string(), score: z.number().nullable(), submittedAt: z.string().datetime().nullable(), expired: z.boolean() }) }) } } } } });
registry.registerPath({ method: 'get', path: '/api/v1/submissions/{id}', tags: ['Submissions'], security: [{ [BearerAuth.name]: [] }], request: { params: submissionIdParamsSchema }, responses: { 200: { description: 'Submission detail', content: { 'application/json': { schema: z.object({ data: submissionDetailSchema }) } } }, 404: { description: 'Submission not found', content: { 'application/json': { schema: ErrorSchema } } } } });

// Results and statistics (teacher only)
registry.registerPath({ method: 'get', path: '/api/v1/assignments/{id}/results', tags: ['Results'], security: [{ [BearerAuth.name]: [] }], request: { params: assignmentIdParamsSchema }, responses: { 200: { description: 'Per‑student results', content: { 'application/json': { schema: z.object({ data: z.array(studentResultRowSchema), pagination: z.object({ page: z.number(), limit: z.number(), total: z.number(), totalPages: z.number() }) }) } } }, 404: { description: 'Assignment not found', content: { 'application/json': { schema: ErrorSchema } } } } });
registry.registerPath({ method: 'get', path: '/api/v1/assignments/{id}/statistics', tags: ['Results'], security: [{ [BearerAuth.name]: [] }], request: { params: assignmentIdParamsSchema }, responses: { 200: { description: 'Assignment statistics', content: { 'application/json': { schema: z.object({ data: statisticsSchema }) } } }, 404: { description: 'Assignment not found', content: { 'application/json': { schema: ErrorSchema } } } } });

export function buildOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'AI Online Examination API',
      version: '0.1.0',
      description: 'Auth and user management bootstrap',
    },
    servers: [{ url: 'http://localhost:3000' }],
  });
}

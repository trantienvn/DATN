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
} from '@aoe/validation';
import {
  classroomIdParamsSchema,
  createChapterSchema,
  createClassroomSchema,
  paginationQuerySchema,
} from '../modules/classrooms/classrooms.validation.js';
import { joinClassroomSchema } from '../modules/enrollments/enrollments.validation.js';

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

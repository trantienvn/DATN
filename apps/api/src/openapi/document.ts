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

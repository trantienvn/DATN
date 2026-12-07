import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from '../src/openapi/document.js';

describe('classrooms OpenAPI document', () => {
  it('documents all classroom and enrollment operations with schemas', () => {
    const document = buildOpenApiDocument();
    const expected = [
      ['/api/v1/classrooms', 'post'],
      ['/api/v1/classrooms', 'get'],
      ['/api/v1/classrooms/{id}', 'get'],
      ['/api/v1/classrooms/join', 'post'],
      ['/api/v1/classrooms/{id}/students', 'get'],
      ['/api/v1/classrooms/{id}/chapters', 'get'],
      ['/api/v1/classrooms/{id}/chapters', 'post'],
    ] as const;

    for (const [path, method] of expected) {
      const operation = document.paths[path]?.[method];
      expect(operation, `${method.toUpperCase()} ${path}`).toBeDefined();
      expect(operation?.responses).toBeDefined();
      if (method === 'post') expect(operation?.requestBody).toBeDefined();
    }
  });
});

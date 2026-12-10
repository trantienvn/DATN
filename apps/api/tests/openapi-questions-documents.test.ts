import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from '../src/openapi/document.js';

describe('questions and documents OpenAPI', () => {
  it('documents every requested operation', () => {
    const document = buildOpenApiDocument();
    const expected = [
      ['/api/v1/questions', 'post'], ['/api/v1/questions', 'get'], ['/api/v1/questions/{id}', 'get'],
      ['/api/v1/questions/{id}', 'patch'], ['/api/v1/questions/{id}', 'delete'], ['/api/v1/questions/{id}/approve', 'post'],
      ['/api/v1/classrooms/{id}/documents', 'post'], ['/api/v1/classrooms/{id}/documents', 'get'],
    ] as const;
    for (const [path, method] of expected) expect(document.paths[path]?.[method], `${method} ${path}`).toBeDefined();
  });
});

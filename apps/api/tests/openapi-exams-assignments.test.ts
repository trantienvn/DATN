import { describe, expect, it } from 'vitest';
import { buildOpenApiDocument } from '../src/openapi/document.js';

describe('exams and assignments OpenAPI', () => {
  it('documents all eight operations', () => {
    const document = buildOpenApiDocument();
    const expected = [['/api/v1/exams', 'post'], ['/api/v1/exams', 'get'], ['/api/v1/exams/{id}', 'get'], ['/api/v1/exams/{id}', 'patch'], ['/api/v1/exams/{id}/confirm', 'post'], ['/api/v1/assignments', 'post'], ['/api/v1/assignments/{id}/confirm', 'post'], ['/api/v1/assignments', 'get']] as const;
    for (const [path, method] of expected) expect(document.paths[path]?.[method], `${method} ${path}`).toBeDefined();
  });
});

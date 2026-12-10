import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app/create-app.js';

describe('questions and documents routes', () => {
  it('requires authentication for question and document endpoints', async () => {
    const app = createApp();
    expect((await request(app).get('/api/v1/questions?classroomId=00000000-0000-0000-0000-000000000001')).status).toBe(401);
    expect((await request(app).get('/api/v1/classrooms/00000000-0000-0000-0000-000000000001/documents')).status).toBe(401);
  });
});

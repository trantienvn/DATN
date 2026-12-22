import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app/create-app.js';
import { hashPassword } from '../src/lib/password.js';
import { prisma } from '../src/lib/prisma.js';

const app = createApp();

beforeAll(async () => {
  await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          'admin.test@icourses.local',
          'teacher.test@icourses.local',
          'student.test@icourses.local',
          'inactive.test@icourses.local',
          'new.user@icourses.local',
        ],
      },
    },
  });

  const passwordHash = await hashPassword('Password123!');

  await prisma.user.create({
    data: {
      email: 'admin.test@icourses.local',
      fullName: 'Admin Test',
      role: 'ADMIN',
      passwordHash,
    },
  });
  await prisma.user.create({
    data: {
      email: 'teacher.test@icourses.local',
      fullName: 'Teacher Test',
      role: 'TEACHER',
      passwordHash,
    },
  });
  await prisma.user.create({
    data: {
      email: 'student.test@icourses.local',
      fullName: 'Student Test',
      role: 'STUDENT',
      passwordHash,
    },
  });
  await prisma.user.create({
    data: {
      email: 'inactive.test@icourses.local',
      fullName: 'Inactive Test',
      role: 'STUDENT',
      passwordHash,
      isActive: false,
    },
  });

});

afterAll(async () => {
  await prisma.$disconnect();
});

async function login(email: string, password = 'Password123!') {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res;
}

describe('Auth and users', () => {
  it('logs in successfully', async () => {
    const res = await login('admin.test@icourses.local');
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTypeOf('string');
    expect(res.body.data.user.email).toBe('admin.test@icourses.local');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects invalid credentials', async () => {
    const res = await login('admin.test@icourses.local', 'wrong-password');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects inactive users', async () => {
    const res = await login('inactive.test@icourses.local');
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 401 for /auth/me without token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns current user for /auth/me with token', async () => {
    const loginRes = await login('teacher.test@icourses.local');
    const token = loginRes.body.data.accessToken as string;
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('TEACHER');
  });

  it('returns 403 when student lists users', async () => {
    const loginRes = await login('student.test@icourses.local');
    const token = loginRes.body.data.accessToken as string;
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows admin to list and create users', async () => {
    const loginRes = await login('admin.test@icourses.local');
    const token = loginRes.body.data.accessToken as string;

    const listRes = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);

    const createRes = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${token}`)
      .send({
        email: 'new.user@icourses.local',
        password: 'Password123!',
        fullName: 'New User',
        role: 'TEACHER',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.email).toBe('new.user@icourses.local');
    expect(createRes.body.data.passwordHash).toBeUndefined();
  });

  it('applies account lock and role change to tokens already issued', async () => {
    const adminToken = (await login('admin.test@icourses.local')).body.data.accessToken as string;
    const studentLogin = (await login('student.test@icourses.local')).body.data as { accessToken: string; user: { id: string } };
    const patch = (body: object) => request(app).patch(`/api/v1/users/${studentLogin.user.id}`).set('Authorization', `Bearer ${adminToken}`).send(body);
    const as = (path: string) => request(app).get(path).set('Authorization', `Bearer ${studentLogin.accessToken}`);

    expect((await patch({ isActive: false })).status).toBe(200);
    expect((await as('/api/v1/auth/me')).status).toBe(401);
    expect((await patch({ isActive: true, role: 'ADMIN' })).status).toBe(200);
    expect((await as('/api/v1/users')).status).toBe(200);
    expect((await patch({ role: 'STUDENT' })).status).toBe(200);
    expect((await as('/api/v1/users')).status).toBe(403);
  });

  it('returns 401 for /users without token', async () => {
    const res = await request(app).get('/api/v1/users');
    expect(res.status).toBe(401);
  });
});

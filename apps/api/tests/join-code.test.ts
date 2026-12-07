import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { ClassroomsService } from '../src/modules/classrooms/classrooms.service.js';
import { generateJoinCode, JOIN_CODE_CHARACTERS } from '../src/modules/classrooms/join-code.js';

const uuid = '09f17b94-12ba-4e25-93cf-27b5ddf23c0d';

describe('classroom join code', () => {
  it('generates eight uppercase characters without look-alikes', () => {
    const code = generateJoinCode(() => 0.25);
    expect(code).toHaveLength(8);
    expect(code).toMatch(/^[A-Z2-9]{8}$/);
    expect(code).not.toMatch(/[01OI]/);
    expect(JOIN_CODE_CHARACTERS).not.toMatch(/[01OI]/);
  });

  it('retries when generated code collides with an existing code', async () => {
    const prismaError = new Prisma.PrismaClientKnownRequestError('Unique constraint', {
      code: 'P2002',
      clientVersion: '6.19.0',
    });
    const create = vi
      .fn()
      .mockRejectedValueOnce(prismaError)
      .mockRejectedValueOnce(prismaError)
      .mockResolvedValueOnce({ id: uuid, joinCode: 'BCDEFGHJ' });

    const repository = { create } as never;
    const service = new ClassroomsService(repository, vi.fn().mockReturnValue('BCDEFGHJ'));
    const result = await service.create(uuid, 'Test class');

    expect(result.joinCode).toBe('BCDEFGHJ');
    expect(create).toHaveBeenCalledTimes(3);
  });
});

import { resolve } from 'node:path';
import { config } from 'dotenv';

config({ path: resolve(process.cwd(), '../../.env') });

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= 'test-jwt-secret-16chars';
process.env.JWT_EXPIRES_IN ??= '1h';
process.env.PORT ??= '3000';
process.env.CORS_ORIGIN ??= 'http://localhost:4200';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required for API tests');
}

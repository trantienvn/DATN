import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

const candidates = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '../../.env'),
];

for (const path of process.env.NODE_ENV === 'production' ? [] : candidates) {
  if (existsSync(path)) {
    loadDotenv({ path });
    break;
  }
}

function strong(value: string | undefined, length: number) {
  return value && value.length >= length && new Set(value).size >= 10 &&
    !/\s|change[-_]?me|placeholder|replace[-_]?me|your[-_]?key|^(.*)\1+$/i.test(value);
}

const positiveInt = z.coerce.number().int().positive();
const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/).default('8h'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:4200'),
  LLM_PROVIDER: z.literal('openai').default('openai'),
  LLM_MODEL: z.string().min(1).default('gpt-4o-mini'),
  LLM_API_KEY: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(1).optional(),
  ),
  LLM_BASE_URL: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().url().optional(),
  ),
  LLM_ENDPOINT: z.enum(['chat', 'responses']).default('responses'),
  UPLOAD_MAX_MB: positiveInt.max(10).default(10),
  MAX_EXTRACTED_TEXT_LENGTH: positiveInt.default(200_000),
  LOGIN_RATE_LIMIT_PER_MINUTE: positiveInt.default(10),
  AGENT_RATE_LIMIT_PER_MINUTE: positiveInt.default(20),
  AUTOSAVE_RATE_LIMIT_PER_MINUTE: positiveInt.default(60),
}).superRefine((config, ctx) => {
  if (config.NODE_ENV !== 'production') return;
  const reject = (field: string, message: string) =>
    ctx.addIssue({ code: 'custom', path: [field], message });
  if (!strong(config.JWT_SECRET, 32)) reject('JWT_SECRET', 'Use a random signing key of at least 32 characters');
  if (!strong(config.LLM_API_KEY, 20)) reject('LLM_API_KEY', 'Set a valid provider key');
  if (!/^https:\/\/[\w.-]+(:\d+)?$/.test(config.CORS_ORIGIN)) reject('CORS_ORIGIN', 'Expected an HTTPS origin');
  try {
    const db = new URL(config.DATABASE_URL);
    const password = decodeURIComponent(db.password);
    if (!['postgresql:', 'postgres:'].includes(db.protocol) || !strong(password, 24) ||
        password === config.JWT_SECRET || (process.env.POSTGRES_PASSWORD && password !== process.env.POSTGRES_PASSWORD)) {
      reject('DATABASE_URL', 'Use a separate strong PostgreSQL password matching POSTGRES_PASSWORD');
    }
  } catch {
    reject('DATABASE_URL', 'Invalid PostgreSQL URL');
  }
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;

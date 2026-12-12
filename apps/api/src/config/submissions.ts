import { env } from './env.js';

export const SUBMISSION_DEADLINE_GRACE_MS = 3_000;
export const AUTOSAVE_RATE_LIMIT_PER_MINUTE = env.AUTOSAVE_RATE_LIMIT_PER_MINUTE;
export const EXPIRY_JOB_INTERVAL_MS = 60_000;

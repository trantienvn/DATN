import { EXPIRY_JOB_INTERVAL_MS } from '../../config/submissions.js';
import { submissionsService } from './submissions.service.js';

let timer: NodeJS.Timeout | undefined;

export function startSubmissionExpiryJob() {
  if (timer || process.env.NODE_ENV === 'test') return;
  timer = setInterval(() => {
    void submissionsService.finalizeExpired().catch((error) => {
      console.error('Failed to finalize expired submissions', error);
    });
  }, EXPIRY_JOB_INTERVAL_MS);
  timer.unref?.();
}

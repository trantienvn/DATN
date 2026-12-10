import { createApp } from './app/create-app.js';
import { env } from './config/env.js';
import { startSubmissionExpiryJob } from './modules/submissions/expiry-job.js';

const app = createApp();

app.listen(env.PORT, () => {
  startSubmissionExpiryJob();
  console.log(`API listening on http://localhost:${env.PORT}`);
  console.log(`Swagger UI at http://localhost:${env.PORT}/api/docs`);
});

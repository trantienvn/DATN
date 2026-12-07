import { createApp } from './app/create-app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
  console.log(`Swagger UI at http://localhost:${env.PORT}/api/docs`);
});

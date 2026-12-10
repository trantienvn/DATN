import { config as loadDotenv } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { FakeClassroomAccessService, FakeQuestionBankService, FakeResultsService, CLASSROOM_A_ID, CHAPTER_3_ID, FAKE_TEACHER_ID } from '../__fakes__/fake-services.js';
import { AgentLoop } from '../agent/agent-loop.js';
import { VercelLlmClient } from '../llm/vercel-llm-client.js';
import { AGENT_TOOL_DEFINITIONS } from '../llm/tool-definitions.js';
import { InMemoryToolCallLogger } from '../logs/tool-call-logger.js';
import { createAgentTools } from '../tools/agent-tools.js';

for (const path of [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')]) {
  if (existsSync(path)) {
    loadDotenv({ path });
    break;
  }
}

const prompt = process.argv.slice(2).join(' ').trim();
if (!prompt) {
  console.error('Usage: pnpm agent:demo "<prompt>"');
  process.exit(1);
}

const provider = process.env.LLM_PROVIDER ?? 'openai';
const model = process.env.LLM_MODEL ?? 'gpt-4o-mini';
const apiKey = process.env.LLM_API_KEY;
const baseUrl = process.env.LLM_BASE_URL || undefined;
const endpoint = process.env.LLM_ENDPOINT === 'chat' ? 'chat' : 'responses';
if (!apiKey) {
  console.error('LLM_API_KEY is required for agent:demo.');
  process.exit(1);
}

const logger = new InMemoryToolCallLogger();
const agent = new AgentLoop(
  new VercelLlmClient({ provider, model, apiKey, baseUrl, endpoint }),
  createAgentTools(
    new FakeClassroomAccessService(),
    new FakeQuestionBankService(),
    new FakeResultsService(),
  ),
  logger,
  AGENT_TOOL_DEFINITIONS,
);

console.log(`User: ${prompt}`);
const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: `${prompt}\nNgữ cảnh: Lớp A có classroomId=${CLASSROOM_A_ID}; Chương 3 có chapterId=${CHAPTER_3_ID}.` });
console.log(`Final answer: ${result.text}`);
console.log(`Tool rounds: ${result.rounds}`);

import { expect, it } from 'vitest';
import { AgentLoop } from '../src/ai-agent/agent/agent-loop.js';
import { InMemoryToolCallLogger } from '../src/ai-agent/logs/tool-call-logger.js';
import type { LlmClient } from '../src/ai-agent/llm/llm-client.js';

it('delivers deltas before the model finishes, without replaying the completed text', async () => {
  const chunks: string[] = [];
  const llm: LlmClient = {
    async chat(_messages, _tools, options) {
      options?.onDelta?.('Xin ');
      expect(chunks).toEqual(['Xin ']);
      options?.onDelta?.('chào!');
      return { text: 'Xin chào!' };
    },
  };
  const agent = new AgentLoop(llm, {}, new InMemoryToolCallLogger(), {});
  const result = await agent.run({
    userId: 'teacher', prompt: 'Hello',
    onEvent(event) { if (event.type === 'text_delta') chunks.push(event.delta); },
  });
  expect(chunks).toEqual(['Xin ', 'chào!']);
  expect(result.text).toBe(chunks.join(''));
});

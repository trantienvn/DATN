import { AgentLoop } from './agent/agent-loop.js';
import { FakeClassroomAccessService, FakeQuestionBankService, FakeResultsService } from './__fakes__/fake-services.js';
import { FakeLlmClient } from './llm/fake-llm-client.js';
import { AGENT_TOOL_DEFINITIONS } from './llm/tool-definitions.js';
import { InMemoryToolCallLogger } from './logs/tool-call-logger.js';
import { createAgentTools } from './tools/agent-tools.js';

export function createFakeAgent(script: ConstructorParameters<typeof FakeLlmClient>[0]) {
  const logger = new InMemoryToolCallLogger();
  const tools = createAgentTools(
    new FakeClassroomAccessService(),
    new FakeQuestionBankService(),
    new FakeResultsService(),
  );
  return {
    agent: new AgentLoop(new FakeLlmClient(script), tools, logger, AGENT_TOOL_DEFINITIONS),
    logger,
  };
}

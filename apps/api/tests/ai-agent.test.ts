import { describe, expect, it } from 'vitest';
import {
  CHAPTER_3_ID,
  CLASSROOM_A_ID,
  CLASSROOM_OTHER_ID,
  FAKE_TEACHER_ID,
} from '../src/ai-agent/__fakes__/fake-services.js';
import { FakeLlmClient } from '../src/ai-agent/llm/fake-llm-client.js';
import { InMemoryToolCallLogger } from '../src/ai-agent/logs/tool-call-logger.js';
import { AgentLoop } from '../src/ai-agent/agent/agent-loop.js';
import { createAgentTools } from '../src/ai-agent/tools/agent-tools.js';
import {
  FakeClassroomAccessService,
  FakeQuestionBankService,
  FakeResultsService,
} from '../src/ai-agent/__fakes__/fake-services.js';
import { AGENT_TOOL_DEFINITIONS } from '../src/ai-agent/llm/tool-definitions.js';

function makeAgent(script: ConstructorParameters<typeof FakeLlmClient>[0]) {
  const logger = new InMemoryToolCallLogger();
  const agent = new AgentLoop(
    new FakeLlmClient(script),
    createAgentTools(
      new FakeClassroomAccessService(),
      new FakeQuestionBankService(),
      new FakeResultsService(),
    ),
    logger,
    AGENT_TOOL_DEFINITIONS,
  );
  return { agent, logger };
}

describe('AI agent prototype', () => {
  it('searches chapter 3 with the model arguments and uses the result', async () => {
    const { agent, logger } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', {
        classroomId: CLASSROOM_A_ID,
        chapterId: CHAPTER_3_ID,
        difficulty: 'EASY',
        limit: 5,
      })] },
      (messages) => ({
        text: `Tìm thấy ${JSON.stringify(messages.at(-1)?.content)}`,
      }),
    ]);

    const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Tìm 5 câu dễ chương 3 lớp A' });

    expect(result.text).toContain('Câu hỏi đã duyệt');
    expect(logger.entries()).toHaveLength(1);
    expect(logger.entries()[0]?.status).toBe('SUCCESS');
    expect(logger.entries()[0]?.arguments).toMatchObject({ chapterId: CHAPTER_3_ID, limit: 5 });
  });

  it('gets class results and returns the average', async () => {
    const { agent } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('get_class_results', { classroomId: CLASSROOM_A_ID })] },
      { text: 'Điểm trung bình của lớp là 7.8.' },
    ]);

    const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Tóm tắt kết quả lớp A' });

    expect(result.text).toContain('7.8');
  });

  it('returns schema errors to the model and succeeds with its corrected call', async () => {
    const { agent, logger } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', { classroomId: CLASSROOM_A_ID })] },
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', {
        classroomId: CLASSROOM_A_ID,
        limit: 2,
      })] },
      { text: 'Đã tìm được câu hỏi.' },
    ]);

    const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Tìm câu hỏi' });

    expect(result.text).toContain('Đã tìm được');
    expect(logger.entries()).toHaveLength(2);
    expect(logger.entries()[0]?.status).toBe('ERROR');
    expect(logger.entries()[1]?.status).toBe('SUCCESS');
  });

  it('stops after two invalid argument retries', async () => {
    const { agent, logger } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', { classroomId: CLASSROOM_A_ID })] },
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', { classroomId: CLASSROOM_A_ID })] },
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', { classroomId: CLASSROOM_A_ID })] },
    ]);

    const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Tìm câu hỏi' });

    expect(result.text).toContain('sau 2 lần sửa');
    expect(logger.entries()).toHaveLength(3);
  });

  it('denies another teacher classroom without leaking data', async () => {
    const { agent, logger } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('search_question_bank', {
        classroomId: CLASSROOM_OTHER_ID,
        limit: 5,
      })] },
      { text: 'Không thể truy cập lớp này.' },
    ]);

    const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Tìm câu hỏi lớp B' });

    expect(result.text).toBe('Không thể truy cập lớp này.');
    expect(logger.entries()[0]?.status).toBe('DENIED');
    expect(logger.entries()[0]?.result).not.toContain?.('Câu hỏi');
  });

  it('rejects a tool outside the allowlist', async () => {
    const { agent, logger } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('delete_classroom', { classroomId: CLASSROOM_A_ID })] },
      { text: 'Tool này không được phép.' },
    ]);

    await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Xóa lớp' });

    expect(logger.entries()).toHaveLength(1);
    expect(logger.entries()[0]).toMatchObject({ toolName: 'delete_classroom', status: 'DENIED' });
  });

  it('stops after six tool rounds and logs every call once', async () => {
    const { agent, logger } = makeAgent([
      { toolCalls: [FakeLlmClient.toolCall('get_class_results', { classroomId: CLASSROOM_A_ID })] },
    ]);

    const result = await agent.run({ userId: FAKE_TEACHER_ID, prompt: 'Lặp lại' });

    expect(result.rounds).toBe(6);
    expect(logger.entries()).toHaveLength(6);
    expect(result.text).toContain('vượt giới hạn 6');
  });
});

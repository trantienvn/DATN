import type { LlmToolDefinition } from './llm-client.js';

export const AGENT_TOOL_DEFINITIONS: Record<string, LlmToolDefinition> = {
  search_question_bank: {
    description: 'Tìm câu hỏi APPROVED của một lớp, có thể lọc theo chương, loại và độ khó.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['classroomId', 'limit'],
      properties: {
        classroomId: { type: 'string', format: 'uuid' },
        chapterId: { type: 'string', format: 'uuid' },
        type: { type: 'string', enum: ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE'] },
        difficulty: { type: 'string', enum: ['EASY', 'MEDIUM', 'HARD'] },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  get_class_results: {
    description: 'Lấy thống kê tổng hợp của lớp, không bao gồm tên hoặc email sinh viên.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['classroomId'],
      properties: {
        classroomId: { type: 'string', format: 'uuid' },
        assignmentId: { type: 'string', format: 'uuid' },
      },
    },
  },
};

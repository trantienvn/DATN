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
  generate_questions: {
    description: 'Sinh câu hỏi nháp (DRAFT) từ tài liệu đã tải lên của lớp học.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['classroomId', 'documentId', 'count', 'type'],
      properties: {
        classroomId: { type: 'string', format: 'uuid' },
        documentId: { type: 'string', format: 'uuid' },
        chapterId: { type: 'string', format: 'uuid' },
        count: { type: 'integer', minimum: 1, maximum: 20 },
        type: { type: 'string', enum: ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE'] },
        difficulty: { type: 'string', enum: ['EASY', 'MEDIUM', 'HARD'] },
      },
    },
  },
  create_exam: {
    description: 'Tạo đề thi ở trạng thái PENDING_CONFIRM từ danh sách ID câu hỏi đã duyệt.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['classroomId', 'title', 'durationMinutes', 'questionIds'],
      properties: {
        classroomId: { type: 'string', format: 'uuid' },
        title: { type: 'string', minLength: 1, maxLength: 200 },
        durationMinutes: { type: 'integer', minimum: 1, maximum: 300 },
        questionIds: {
          type: 'array',
          minItems: 1,
          maxItems: 100,
          items: { type: 'string', format: 'uuid' },
        },
      },
    },
  },
  assign_exam: {
    description: 'Giao đề thi đã CONFIRMED cho lớp học ở trạng thái PENDING_CONFIRM.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['examId', 'openAt', 'closeAt'],
      properties: {
        examId: { type: 'string', format: 'uuid' },
        openAt: { type: 'string', format: 'date-time' },
        closeAt: { type: 'string', format: 'date-time' },
      },
    },
  },
};

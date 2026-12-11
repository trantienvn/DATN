import { AssignExamOutputSchema, type AssignExamToolInput } from '../schemas/assign-exam.schema.js';
import { CreateExamOutputSchema, type CreateExamToolInput } from '../schemas/create-exam.schema.js';
import type { AssignmentWriteService, ExamWriteService } from '../services.js';
import type { AgentToolContext, AgentToolResult } from './tool-types.js';

// Các tools này không có đường dẫn gọi confirm; chỉ tạo bản ghi PENDING_CONFIRM (BR-02, BR-06).
export class CreateExamTool {
  constructor(private readonly exams: ExamWriteService) {}

  async execute(context: AgentToolContext, input: CreateExamToolInput): Promise<AgentToolResult> {
    try {
      const result = await this.exams.createPendingExam(context.userId, input);
      return { status: 'SUCCESS', data: CreateExamOutputSchema.parse({ ...result, status: 'PENDING_CONFIRM' }) };
    } catch (error) {
      return { status: 'ERROR', error: error instanceof Error ? error.message : 'Không thể tạo đề.' };
    }
  }
}

export class AssignExamTool {
  constructor(private readonly assignments: AssignmentWriteService) {}

  async execute(context: AgentToolContext, input: AssignExamToolInput): Promise<AgentToolResult> {
    try {
      const result = await this.assignments.createPendingAssignment(context.userId, input);
      return { status: 'SUCCESS', data: AssignExamOutputSchema.parse({ ...result, status: 'PENDING_CONFIRM' }) };
    } catch (error) {
      return { status: 'ERROR', error: error instanceof Error ? error.message : 'Không thể tạo bản giao.' };
    }
  }
}

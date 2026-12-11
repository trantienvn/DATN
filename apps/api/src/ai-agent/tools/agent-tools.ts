import { executeOwnedTool } from './execute-tool.js';
import { SearchQuestionBankInputSchema, SearchQuestionBankOutputSchema } from '../schemas/question-bank.schema.js';
import { ClassResultsSchema, GetClassResultsInputSchema } from '../schemas/results.schema.js';
import type { ClassroomAccessService, QuestionBankService, ResultsService } from '../services.js';
import type { AgentTool } from './tool-types.js';

export function createAgentTools(
  access: ClassroomAccessService,
  questionBank: QuestionBankService,
  results: ResultsService,
): Record<string, AgentTool> {
  return {
    search_question_bank: {
      name: 'search_question_bank',
      description: 'Tìm các câu hỏi đã được APPROVED trong ngân hàng câu hỏi của một lớp.',
      inputSchema: SearchQuestionBankInputSchema,
      execute: (context, input) =>
        executeOwnedTool(context, input, SearchQuestionBankInputSchema, access, async (parsed) =>
          SearchQuestionBankOutputSchema.parse(await questionBank.search(parsed)),
        ),
    },
    get_class_results: {
      name: 'get_class_results',
      description: 'Lấy thống kê tổng hợp của lớp; không trả về tên hoặc email sinh viên.',
      inputSchema: GetClassResultsInputSchema,
      execute: (context, input) =>
        executeOwnedTool(context, input, GetClassResultsInputSchema, access, async (parsed) =>
          ClassResultsSchema.parse(await results.getResults(parsed.classroomId, parsed.assignmentId)),
        ),
    },
  };
}

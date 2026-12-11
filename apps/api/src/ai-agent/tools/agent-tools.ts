import { executeOwnedTool } from './execute-tool.js';
import { AssignExamInputSchema } from '../schemas/assign-exam.schema.js';
import { CreateExamInputSchema } from '../schemas/create-exam.schema.js';
import { GenerateQuestionsInputSchema } from '../schemas/generate-questions.schema.js';
import { SearchQuestionBankInputSchema, SearchQuestionBankOutputSchema } from '../schemas/question-bank.schema.js';
import { ClassResultsSchema, GetClassResultsInputSchema } from '../schemas/results.schema.js';
import type { LlmClient } from '../llm/llm-client.js';
import type {
  AssignmentWriteService,
  ClassroomAccessService,
  DocumentTextService,
  ExamWriteService,
  QuestionBankService,
  QuestionWriteService,
  ResultsService,
} from '../services.js';
import { GenerateQuestionsTool } from './generate-questions-tool.js';
import type { AgentTool } from './tool-types.js';
import { AssignExamTool, CreateExamTool } from './write-tools.js';

export interface AgentToolDependencies {
  access: ClassroomAccessService;
  questionBank: QuestionBankService;
  results: ResultsService;
  llm?: LlmClient;
  documents?: DocumentTextService;
  questionWriter?: QuestionWriteService;
  exams?: ExamWriteService;
  assignments?: AssignmentWriteService;
}

export function createAgentTools(
  access: ClassroomAccessService,
  questionBank: QuestionBankService,
  results: ResultsService,
  dependencies: Omit<AgentToolDependencies, 'access' | 'questionBank' | 'results'> = {},
): Record<string, AgentTool> {
  return {
    search_question_bank: {
      name: 'search_question_bank',
      description: 'Tìm các câu hỏi đã được APPROVED trong ngân hàng câu hỏi của một lớp.',
      inputSchema: SearchQuestionBankInputSchema,
      execute: (context, input) =>
        executeOwnedTool(context, input, SearchQuestionBankInputSchema, access, async (parsed, ctx) =>
          SearchQuestionBankOutputSchema.parse(await questionBank.search(parsed, ctx.userId)),
        ),
    },
    ...(dependencies.llm && dependencies.documents && dependencies.questionWriter
      ? {
          generate_questions: {
            name: 'generate_questions',
            description: 'Sinh câu hỏi nháp DRAFT từ tài liệu thuộc lớp.',
            inputSchema: GenerateQuestionsInputSchema,
            execute: async (context, input) => {
              const parsed = GenerateQuestionsInputSchema.safeParse(input);
              if (!parsed.success) return { status: 'ERROR' as const, error: parsed.error.message };
              const owns = await access.ownsClassroom(parsed.data.classroomId, context.userId);
              if (!owns) return { status: 'DENIED' as const, error: 'Không tìm thấy lớp học hoặc bạn không sở hữu lớp này.' };
              return new GenerateQuestionsTool(dependencies.llm!, dependencies.documents!, dependencies.questionWriter!).execute(context, parsed.data);
            },
          },
        }
      : {}),
    ...(dependencies.exams
      ? {
          create_exam: {
            name: 'create_exam',
            description: 'Tạo đề PENDING_CONFIRM. Không xác nhận đề.',
            inputSchema: CreateExamInputSchema,
            execute: (context, input) =>
              executeOwnedTool(context, input, CreateExamInputSchema, access, async (parsed, ctx) =>
                new CreateExamTool(dependencies.exams!).execute(ctx, parsed).then((result) => {
                  if (result.status !== 'SUCCESS') throw new Error(result.error);
                  return result.data;
                }),
              ),
          },
        }
      : {}),
    ...(dependencies.assignments
      ? {
          assign_exam: {
            name: 'assign_exam',
            description: 'Tạo bản giao PENDING_CONFIRM. Không xác nhận giao đề.',
            inputSchema: AssignExamInputSchema,
            execute: async (context, input) => {
              const parsed = AssignExamInputSchema.safeParse(input);
              if (!parsed.success) return { status: 'ERROR' as const, error: parsed.error.message };
              return new AssignExamTool(dependencies.assignments!).execute(context, parsed.data);
            },
          },
        }
      : {}),
    get_class_results: {
      name: 'get_class_results',
      description: 'Lấy thống kê tổng hợp của lớp; không trả về tên hoặc email sinh viên.',
      inputSchema: GetClassResultsInputSchema,
      execute: (context, input) =>
        executeOwnedTool(context, input, GetClassResultsInputSchema, access, async (parsed, ctx) =>
          ClassResultsSchema.parse(await results.getResults(parsed.classroomId, parsed.assignmentId, ctx.userId)),
        ),
    },
  };
}

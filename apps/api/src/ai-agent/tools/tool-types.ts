import type { z } from 'zod';

export type ToolStatus = 'SUCCESS' | 'ERROR' | 'DENIED';

export interface AgentToolContext {
  userId: string;
  signal?: AbortSignal;
}

export interface AgentToolResult {
  status: ToolStatus;
  data?: unknown;
  error?: string;
}

export interface AgentTool {
  name: string;
  description: string;
  inputSchema: z.ZodTypeAny;
  execute(context: AgentToolContext, input: unknown): Promise<AgentToolResult>;
}

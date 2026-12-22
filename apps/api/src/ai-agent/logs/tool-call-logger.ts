import type { ToolStatus } from '../tools/tool-types.js';

export interface ToolCallLog {
  toolName: string;
  arguments: unknown;
  result?: unknown;
  status: ToolStatus;
  durationMs: number;
}

export interface ToolCallLogger {
  log(entry: ToolCallLog): void | Promise<void>;
  entries(): ToolCallLog[];
}

export class InMemoryToolCallLogger implements ToolCallLogger {
  private readonly logs: ToolCallLog[] = [];

  log(entry: ToolCallLog): void | Promise<void> {
    this.logs.push(entry);
    console.log(`[agent tool ${entry.status}] ${entry.toolName} (${entry.durationMs}ms)`);
  }

  entries(): ToolCallLog[] {
    return [...this.logs];
  }
}

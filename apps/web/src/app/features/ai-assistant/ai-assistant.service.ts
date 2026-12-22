import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionService } from '../../core/auth/session.service';

export interface AgentSession {
  id: string;
  title: string | null;
  createdAt: string;
}

export interface AgentMessage {
  id: string;
  sessionId: string;
  role: 'USER' | 'ASSISTANT' | 'TOOL';
  content: string;
  createdAt: string;
}

export interface ToolLogItem {
  id: string;
  toolName: string;
  status: 'SUCCESS' | 'ERROR' | 'DENIED';
  durationMs: number | null;
  createdAt: string;
}

export type SseEvent =
  | { event: 'text_delta'; data: { delta: string } }
  | { event: 'tool_start'; data: { tool: string } }
  | { event: 'tool_end'; data: { tool: string; status: 'SUCCESS' | 'ERROR' | 'DENIED' } }
  | { event: 'confirmation_required'; data: { kind: 'exam' | 'assignment'; id: string; summary: Record<string, unknown> } }
  | { event: 'error'; data: { code: string; message: string } }
  | { event: 'done'; data: Record<string, unknown> };

@Injectable({ providedIn: 'root' })
export class AiAssistantService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly baseUrl = environment.apiBaseUrl;

  listSessions(): Observable<{ data: AgentSession[] }> {
    return this.http.get<{ data: AgentSession[] }>(`${this.baseUrl}/agent/sessions`);
  }

  createSession(title?: string): Observable<{ data: AgentSession }> {
    return this.http.post<{ data: AgentSession }>(`${this.baseUrl}/agent/sessions`, { title });
  }

  listMessages(sessionId: string): Observable<{ data: AgentMessage[] }> {
    return this.http.get<{ data: AgentMessage[] }>(`${this.baseUrl}/agent/sessions/${sessionId}/messages`);
  }

  listToolLogs(): Observable<{ data: ToolLogItem[] }> {
    return this.http.get<{ data: ToolLogItem[] }>(`${this.baseUrl}/agent/tool-logs`);
  }

  confirmExam(examId: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/exams/${examId}/confirm`, {});
  }

  confirmAssignment(assignmentId: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/assignments/${assignmentId}/confirm`, {});
  }

  async streamMessage(
    sessionId: string,
    body: { content: string } | { event: { type: 'exam_confirmed' | 'assignment_confirmed'; id: string } },
    signal: AbortSignal,
    onEvent: (ev: SseEvent) => void,
  ): Promise<void> {
    const token = this.session.token();
    const response = await fetch(`${this.baseUrl}/agent/sessions/${sessionId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      let message = `Lỗi HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { error?: { message?: string } };
        if (errBody.error?.message) message = errBody.error.message;
      } catch {
        // ignore parse error
      }
      throw new Error(message);
    }

    const reader = response.body?.getReader();
    if (!reader) return;

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() ?? '';

      for (const chunk of chunks) {
        const lines = chunk.split('\n');
        let eventName = 'message';
        let dataLine = '{}';
        for (const line of lines) {
          if (line.startsWith('event: ')) eventName = line.slice(7).trim();
          else if (line.startsWith('data: ')) dataLine = line.slice(6).trim();
        }
        try {
          onEvent({ event: eventName, data: JSON.parse(dataLine) } as SseEvent);
        } catch {
          // ignore malformed SSE chunk
        }
      }
    }
  }
}

import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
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

export interface ExamDetail {
  classroomId: string;
  title: string;
  durationMinutes: number;
  status: 'DRAFT' | 'PENDING_CONFIRM' | 'CONFIRMED';
  questions: { id: string; content: string }[];
}

export interface AssignmentDetail {
  id: string;
  title: string;
  openAt: string;
  closeAt: string;
  status: 'PENDING_CONFIRM' | 'ACTIVE' | 'CLOSED';
  questionCount: number;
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

  /** API phân trang từ tin cũ nhất, nên phải tải đủ các trang để không mất phần mới nhất. */
  listMessages(sessionId: string): Observable<{ data: AgentMessage[] }> {
    const page = (number: number) =>
      this.http.get<{ data: AgentMessage[]; meta: { page: number; limit: number; total: number } }>(
        `${this.baseUrl}/agent/sessions/${sessionId}/messages`,
        { params: { page: number, limit: 100 } },
      );
    return page(1).pipe(
      expand(({ meta }) => (meta.page * meta.limit < meta.total ? page(meta.page + 1) : EMPTY)),
      reduce((all: AgentMessage[], { data }) => [...all, ...data], []),
      map((data) => ({ data })),
    );
  }

  getExam(examId: string): Observable<{ data: ExamDetail }> {
    return this.http.get<{ data: ExamDetail }>(`${this.baseUrl}/exams/${examId}`);
  }

  listAssignments(classroomId: string): Observable<{ data: AssignmentDetail[] }> {
    return this.http.get<{ data: AssignmentDetail[] }>(`${this.baseUrl}/assignments`, { params: { classroomId } });
  }

  getClassroom(classroomId: string): Observable<{ data: { name: string } }> {
    return this.http.get<{ data: { name: string } }>(`${this.baseUrl}/classrooms/${classroomId}`);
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

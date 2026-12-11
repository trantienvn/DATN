import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import type { ApiResponse } from '../../core/auth/auth.models';
import { lastValueFrom, fromEvent } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';
import type { Chapter, Classroom, Question } from '../../features/classrooms/classroom.models';

interface ApiMessage {
  content: string;
}

interface SseMessage {
  event: string;
  data: any;
}

@Injectable({ providedIn: 'root' })
export class AiAssistantService {
  private readonly baseUrl = `${environment.apiBaseUrl}/agent`;
  private sseController: AbortController | null = null;

  constructor(private readonly http: HttpClient) {}

  async listSessions(page = 1, limit = 20): Promise<{ data: { id: string; title: string }[]; pagination: { page: number; limit: number; total: number; totalPages: number } }> {
    return this.http.get<ApiResponse<{ data: { id: string; title: string }[]; pagination: any }> >(`${this.baseUrl}/sessions`, { params: new HttpParams().set('page', page.toString()).set('limit', limit.toString()) }).pipe(
      map((res) => res.data)
    ) as Promise<any>;
  }

  async createSession(title?: string): Promise<{ id: string; title: string }> {
    return this.http.post<ApiResponse<{ id: string; title: string }> >(`${this.baseUrl}/sessions`, { title }).pipe(
      map((res) => res.data)
    ) as Promise<any>;
  }

  async sendMessage(sessionId: string, content: string): Promise<void> {
    return lastValueFrom(this.http.post<void>(`${this.baseUrl}/sessions/${sessionId}/messages`, { content }));
  }

  async listMessages(sessionId: string, page = 1, limit = 20): Promise<{ data: { role: string; content: string }[]; pagination: any }> {
    return this.http.get<ApiResponse<{ data: { role: string; content: string }[]; pagination: any }> >(`${this.baseUrl}/sessions/${sessionId}/messages`, { params: new HttpParams().set('page', page.toString()).set('limit', limit.toString()) }).pipe(
      map((res) => res.data)
    ) as Promise<any>;
  }

  async listDocuments(classroomId: string): Promise<{ id: string; fileName: string }[]> {
    return this.http.get<ApiResponse<{ data: { id: string; fileName: string }[] }> >(`${environment.apiBaseUrl}/classrooms/${classroomId}/documents`).pipe(
      map((res) => res.data)
    ) as Promise<any>;
  }

  async getSseStream(sessionId: string): Promise<MessageEvent[]> {
    const events: MessageEvent[] = [];
    return new Promise((resolve) => {
      const evtSource = new EventSource(`${environment.apiBaseUrl}/agent/sessions/${sessionId}/messages?event-source`);
      evtSource.onmessage = (event: MessageEvent) => {
        const data = JSON.parse(event.data);
        events.push(new MessageEvent(event.type, { data: JSON.stringify(data) }));
      };
      evtSource.onerror = () => {
        evtSource.close();
        resolve(events);
      };
    });
  }

  async fetchRecentMessages(sessionId: string): Promise<{ role: string; content: string }[]> {
    const res = await this.listMessages(sessionId);
    return res.data;
  }

  fetchChapterNames(classroomId: string): Promise<{ id: string; name: string }[]> {
    return this.http.get<ApiResponse<{ data: { id: string; name: string }[] }> >(`${environment.apiBaseUrl}/classrooms/${classroomId}/chapters`).pipe(
      map((res) => res.data)
    ) as Promise<any>;
  }

  parseSseEvents(text: string): SseMessage[] {
    const messages: SseMessage[] = [];
    // Parse đơn giản theo format text/event-stream
    const parts = text.split('\n\n');
    let currentEvent: string | null = null;
    let currentData: string = '';

    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith('event:')) {
        currentEvent = trimmed.slice('event:'.length).trim();
      } else if (trimmed.startsWith('data:')) {
        currentData += trimmed.slice('data:'.length).trim() + '\n';
      } else if (trimmed === '' && currentEvent && currentData) {
        try {
          messages.push({ event: currentEvent, data: JSON.parse(currentData) });
        } catch {
          messages.push({ event: currentEvent, data: { raw: currentData } });
        }
        currentEvent = null;
        currentData = '';
      }
    }
    // Xử lý phần còn lại
    if (currentEvent && currentData) {
      try {
        messages.push({ event: currentEvent, data: JSON.parse(currentData) });
      } catch {
        messages.push({ event: currentEvent, data: { raw: currentData } });
      }
    }

    return messages;
  }

  formatToolName(eventName: string): string {
    const map: Record<string, string> = {
      search_question_bank: 'Đang tìm câu hỏi',
      generate_questions: 'Đang sinh câu hỏi nháp',
      create_exam: 'Đang tạo đề',
      assign_exam: 'Đang giao đề',
      get_class_results: 'Đang lấy thống kê',
    };
    return map[eventName] || eventName;
  }

  formatStatus(status: string): 'running' | 'success' | 'error' | 'denied' {
    const lower = status.toLowerCase();
    if (lower === 'error') return 'error';
    if (lower === 'denied') return 'denied';
    return 'running';
  }
}

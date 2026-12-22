import { DatePipe } from '@angular/common';
import { Check, Info, LoaderCircle, LucideAngularModule, X } from 'lucide-angular';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MarkdownComponent } from 'ngx-markdown';
import {
  AiAssistantService,
  type AgentMessage,
  type AgentSession,
  type ToolLogItem,
} from './ai-assistant.service';

interface ToolStep {
  tool: string;
  label: string;
  status: 'RUNNING' | 'SUCCESS' | 'ERROR' | 'DENIED';
}

interface PendingConfirmation {
  kind: 'exam' | 'assignment';
  id: string;
  summary: Record<string, unknown>;
  pending: boolean;
  done: boolean;
}

const TOOL_LABELS: Record<string, string> = {
  search_question_bank: 'Đang tìm câu hỏi',
  generate_questions: 'Đang sinh câu hỏi nháp',
  create_exam: 'Đang tạo đề',
  assign_exam: 'Đang giao đề',
  get_class_results: 'Đang lấy thống kê',
};

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [DatePipe, LucideAngularModule, MarkdownComponent],
  templateUrl: './ai-assistant.component.html',
  styleUrl: './ai-assistant.component.css',
})
export class AiAssistantComponent implements OnInit {
  protected readonly InfoIcon = Info;
  protected readonly LoaderIcon = LoaderCircle;
  protected readonly CheckIcon = Check;
  protected readonly XIcon = X;
  private readonly api = inject(AiAssistantService);
  private abortController: AbortController | null = null;

  readonly sessions = signal<AgentSession[]>([]);
  readonly selectedSessionId = signal<string | null>(null);
  readonly messages = signal<AgentMessage[]>([]);
  readonly toolLogs = signal<ToolLogItem[]>([]);
  readonly showLogs = signal(false);
  readonly promptInput = signal('');
  readonly streaming = signal(false);
  readonly streamingText = signal('');
  readonly toolSteps = signal<ToolStep[]>([]);
  readonly pendingConfirmation = signal<PendingConfirmation | null>(null);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.api.listSessions().subscribe({
      next: ({ data }) => {
        this.sessions.set(data);
        if (!this.selectedSessionId() && data.length > 0) {
          this.selectSession(data[0].id);
        }
      },
    });
  }

  createNewSession(): void {
    this.api.createSession().subscribe({
      next: ({ data }) => {
        this.sessions.update((items) => [data, ...items]);
        this.selectSession(data.id);
      },
    });
  }

  selectSession(sessionId: string): void {
    this.selectedSessionId.set(sessionId);
    this.errorMessage.set('');
    this.pendingConfirmation.set(null);
    this.toolSteps.set([]);
    this.api.listMessages(sessionId).subscribe({
      next: ({ data }) => this.messages.set(data),
    });
  }

  toggleLogs(): void {
    const next = !this.showLogs();
    this.showLogs.set(next);
    if (next) {
      this.api.listToolLogs().subscribe({
        next: ({ data }) => this.toolLogs.set(data),
      });
    }
  }

  readInput(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  async send(event: Event): Promise<void> {
    event.preventDefault();
    const sessionId = this.selectedSessionId();
    const content = this.promptInput().trim();
    if (!sessionId || !content || this.streaming()) return;

    this.promptInput.set('');
    this.messages.update((items) => [
      ...items,
      { id: `local-${Date.now()}`, sessionId, role: 'USER', content, createdAt: new Date().toISOString() },
    ]);
    await this.runStream(sessionId, { content });
  }

  abortStream(): void {
    this.abortController?.abort();
    this.streaming.set(false);
  }

  confirmPending(): void {
    const conf = this.pendingConfirmation();
    const sessionId = this.selectedSessionId();
    if (!conf || !sessionId || conf.pending || conf.done) return;

    this.pendingConfirmation.set({ ...conf, pending: true });
    const req$ = conf.kind === 'exam' ? this.api.confirmExam(conf.id) : this.api.confirmAssignment(conf.id);

    req$.subscribe({
      next: () => {
        this.pendingConfirmation.set({ ...conf, pending: false, done: true });
        void this.runStream(sessionId, {
          event: {
            type: conf.kind === 'exam' ? 'exam_confirmed' : 'assignment_confirmed',
            id: conf.id,
          },
        });
      },
      error: (err: { error?: { error?: { message?: string } } }) => {
        this.pendingConfirmation.set({ ...conf, pending: false });
        this.errorMessage.set(err?.error?.error?.message ?? 'Không thể xác nhận.');
      },
    });
  }

  private async runStream(
    sessionId: string,
    body: { content: string } | { event: { type: 'exam_confirmed' | 'assignment_confirmed'; id: string } },
  ): Promise<void> {
    this.streaming.set(true);
    this.streamingText.set('');
    this.toolSteps.set([]);
    this.errorMessage.set('');
    this.abortController = new AbortController();

    try {
      await this.api.streamMessage(sessionId, body, this.abortController.signal, (ev) => {
        if (ev.event === 'text_delta') {
          this.streamingText.update((t) => t + ev.data.delta);
        } else if (ev.event === 'tool_start') {
          const tool = ev.data.tool;
          this.toolSteps.update((steps) => [
            ...steps,
            { tool, label: TOOL_LABELS[tool] ?? tool, status: 'RUNNING' },
          ]);
        } else if (ev.event === 'tool_end') {
          this.toolSteps.update((steps) =>
            steps.map((s) => (s.tool === ev.data.tool && s.status === 'RUNNING' ? { ...s, status: ev.data.status } : s)),
          );
        } else if (ev.event === 'confirmation_required') {
          this.pendingConfirmation.set({
            kind: ev.data.kind,
            id: ev.data.id,
            summary: ev.data.summary,
            pending: false,
            done: false,
          });
        } else if (ev.event === 'error') {
          this.errorMessage.set(ev.data.message);
        } else if (ev.event === 'done') {
          const finalText = this.streamingText();
          if (finalText) {
            this.messages.update((items) => [
              ...items,
              {
                id: `assistant-${Date.now()}`,
                sessionId,
                role: 'ASSISTANT',
                content: finalText,
                createdAt: new Date().toISOString(),
              },
            ]);
          }
          this.streamingText.set('');
        }
      });
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        this.errorMessage.set(err instanceof Error ? err.message : 'Lỗi kết nối.');
      }
    } finally {
      this.streaming.set(false);
      this.abortController = null;
    }
  }
}

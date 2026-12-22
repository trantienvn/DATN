import { DatePipe } from '@angular/common';
import { Check, Info, LoaderCircle, LucideAngularModule, X } from 'lucide-angular';
import { afterRenderEffect, Component, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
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
  details?: {
    title: string;
    classroom?: string;
    questionCount: number;
    durationMinutes?: number;
    questions?: string[];
    openAt?: string;
    closeAt?: string;
  };
}

const TOOL_LABELS: Record<string, string> = {
  search_question_bank: 'Đang tìm câu hỏi',
  generate_questions: 'Đang sinh câu hỏi nháp',
  create_exam: 'Đang tạo đề',
  assign_exam: 'Đang giao đề',
  get_class_results: 'Đang lấy thống kê',
};

function parseConfirmable(content: string): { kind: 'exam' | 'assignment'; id: string; summary: Record<string, unknown> } | null {
  try {
    const note = JSON.parse(content) as { tool?: string; status?: string; summary?: Record<string, unknown> };
    if (note.status !== 'SUCCESS' || !note.summary) return null;
    const kind = note.tool === 'create_exam' ? 'exam' : note.tool === 'assign_exam' ? 'assignment' : null;
    const id = kind && note.summary[kind === 'exam' ? 'examId' : 'assignmentId'];
    return kind && typeof id === 'string' ? { kind, id, summary: note.summary } : null;
  } catch {
    return null;
  }
}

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

  private readonly messagesArea = viewChild<ElementRef<HTMLElement>>('messagesArea');

  constructor() {
    afterRenderEffect(() => {
      this.messages();
      this.streamingText();
      this.toolSteps();
      this.pendingConfirmation();
      this.errorMessage();
      this.scrollToBottom();
    });
  }

  scrollToBottom(): void {
    const area = this.messagesArea()?.nativeElement;
    if (area) area.scrollTop = area.scrollHeight;
  }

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
    this.messages.set([]);
    this.api.listMessages(sessionId).subscribe({
      next: ({ data }) => {
        if (this.selectedSessionId() !== sessionId) return;
        this.messages.set(data);
        this.restoreConfirmation(sessionId, data);
      },
    });
  }

  /** Dựng lại thẻ xác nhận còn chờ từ ghi chú công cụ đã lưu trong phiên. */
  private restoreConfirmation(sessionId: string, messages: AgentMessage[], skip = 0): void {
    const found = messages
      .filter((message) => message.role === 'TOOL')
      .reverse()
      .map((message) => parseConfirmable(message.content))
      .filter((item) => item !== null);
    const next = found[skip];
    if (!next) return;
    this.loadDetails(sessionId, next.kind, next.id, next.summary, () => this.restoreConfirmation(sessionId, messages, skip + 1));
  }

  /** Lấy trạng thái và nội dung thật từ API; chỉ hiện thẻ khi đối tượng còn chờ xác nhận. */
  private loadDetails(
    sessionId: string,
    kind: 'exam' | 'assignment',
    id: string,
    summary: Record<string, unknown>,
    onNotPending?: () => void,
  ): void {
    const show = (details: NonNullable<PendingConfirmation['details']>, classroomId: string) => {
      if (this.selectedSessionId() !== sessionId) return;
      const current = this.pendingConfirmation();
      if (current && current.id !== id) return;
      this.pendingConfirmation.set({ kind, id, summary, pending: current?.pending ?? false, done: current?.done ?? false, details });
      this.api.getClassroom(classroomId).subscribe({
        next: ({ data }) => this.pendingConfirmation.update((c) => (c?.id === id && c.details ? { ...c, details: { ...c.details, classroom: data.name } } : c)),
      });
    };

    if (kind === 'exam') {
      this.api.getExam(id).subscribe({
        next: ({ data }) => {
          if (onNotPending && data.status !== 'PENDING_CONFIRM') return onNotPending();
          show({ title: data.title, questionCount: data.questions.length, durationMinutes: data.durationMinutes, questions: data.questions.map((q) => q.content) }, data.classroomId);
        },
      });
      return;
    }
    const classroomId = summary['classroomId'];
    if (typeof classroomId !== 'string') return;
    this.api.listAssignments(classroomId).subscribe({
      next: ({ data }) => {
        const found = data.find((item) => item.id === id);
        if (!found || (onNotPending && found.status !== 'PENDING_CONFIRM')) return onNotPending?.();
        show({ title: found.title, questionCount: found.questionCount, openAt: found.openAt, closeAt: found.closeAt }, classroomId);
      },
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
          this.loadDetails(sessionId, ev.data.kind, ev.data.id, ev.data.summary);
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

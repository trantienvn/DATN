import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AiAssistantService } from './ai-assistant.service';
import { ChatMessageComponent } from '../shared/chat-message/chat-message.component';
import { ToolStepComponent } from '../shared/tool-step/tool-step.component';
import { ConfirmationCardComponent } from '../shared/confirmation-card/confirmation-card.component';
import { ToolLogPanelComponent } from '../shared/tool-log-panel/tool-log-panel.component';

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ChatMessageComponent,
    ToolStepComponent,
    ConfirmationCardComponent,
    ToolLogPanelComponent,
  ],
  templateUrl: './ai-assistant.component.html',
  styleUrls: ['./ai-assistant.component.css'],
})
export class AiAssistantComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  sessions = signal<any[]>([]);
  activeSession = signal<any | null>(null);
  messages = signal<any[]>([]);
  loading = signal(false);
  turnRunning = signal(false);
  steps = signal<any[]>([]);
  confirmation = signal<{ type?: string; id?: string; summary?: string } | null>(null);
  input = signal('');
  selectedClassroom = signal<string | null>(null);
  availableDocuments = signal<{ id: string; fileName: string }[]>([]);
  classroomOptions = signal<{ id: string; name: string }[]>([]);

  constructor(public readonly aiService: AiAssistantService) {}

  ngOnInit(): void {
    this.loadSessions();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  async loadSessions(): void {
    const res = await this.aiService.listSessions();
    this.sessions.set(res.data ?? []);
  }

  async onNewSession(): Promise<void> {
    await this.aiService.createSession().then((s) => {
      this.sessions.update((ss) => [s, ...ss].slice(0, 10));
      this.activeSession.set(s);
    });
  }

  async selectSession(session: any): Promise<void> {
    this.activeSession.set(session);
    this.messages.set([]);
    this.steps.set([]);
    this.confirmation.set(null);
    this.loadMessages(session.id);
    this.loadClassroomOptions(session.id);
  }

  private async loadMessages(sessionId: string): Promise<void> {
    const res = await this.aiService.fetchRecentMessages(sessionId);
    this.messages.set(res);
  }

  private async loadClassroomOptions(_sessionId: string): Promise<void> {
    // Nếu cần, lấy danh sách lớp theo session (sẽ lấy từ backend có thể lấy qua user)
    // Mặc định để trống để giáo viên chọn khi cần generate_questions
    this.classroomOptions.set([]);
    this.availableDocuments.set([]);
  }

  async loadClassrooms(): Promise<void> {
    if (!this.activeSession()) return;
    // Giả sử lấy classroom theo session; ở ví dụ hôm nay có thể lấy từ dữ liệu cục bộ hoặc mock
    this.classroomOptions.set([
      { id: 'CLASS_A', name: 'Lớp A' },
      { id: 'CLASS_B', name: 'Lớp B' },
    ]);
  }

  async onInputChange(event: Event): Promise<void> {
    const value = (event.target as HTMLInputElement).value;
    this.input.set(value);
  }

  async send(): Promise<void> {
    const content = this.input();
    if (!content.trim() && !this.confirmation()) return;
    if (this.turnRunning()) return;
    this.turnRunning.set(true);
    this.loading.set(true);
    this.input.set('');
    const session = this.activeSession();
    if (!session) { this.turnRunning.set(false); this.loading.set(false); return; }
    try {
      await this.aiService.sendMessage(session.id, content);
      // Sau khi gửi, fetch lại messages
      await this.loadMessages(session.id);
    } catch (e) {
      console.error(e);
    }
    this.turnRunning.set(false);
    this.loading.set(false);
  }

  async loadMessages(sessionId: string): Promise<void> {
    const res = await this.aiService.fetchRecentMessages(sessionId);
    this.messages.set(res);
  }

  async onStepStart(tool: string): Promise<void> {
    const newSteps = [...this.steps(), { tool, status: 'running', startedAt: new Date() }];
    this.steps.set(newSteps);
  }

  async onStepEnd(tool: string, status: 'SUCCESS' | 'ERROR' | 'DENIED'): Promise<void> {
    const newSteps = this.steps().map((s) => {
      if (s.tool === tool) return { ...s, status, finishedAt: new Date() };
      return s;
    }).filter((s) => s.tool !== undefined);
    this.steps.set(newSteps);
  }

  async onConfirmation(kind: 'exam' | 'assignment', id: string, summary: string): Promise<void> {
    this.confirmation.set({ type: kind, id, summary });
    // Gửi event xác nhận cho agent qua API
    const session = this.activeSession();
    if (!session) return;
    try {
      await this.aiService.sendMessage(session.id, JSON.stringify({ event: { type: kind === 'exam' ? 'exam_confirmed' : 'assignment_confirmed', id } }));
      this.confirmation.set(null);
      // Fetch lại messages sau khi gửi event
      await this.loadMessages(session.id);
    } catch (e) {
      console.error(e);
    }
  }

  get stepMap(): Record<string, string> {
    return {
      search_question_bank: 'Đang tìm câu hỏi',
      generate_questions: 'Đang sinh câu hỏi nháp',
      create_exam: 'Đang tạo đề',
      assign_exam: 'Đang giao đề',
      get_class_results: 'Đang lấy thống kê',
    };
  }

  canGenerate(): boolean {
    return !!this.activeSession() && !this.turnRunning() && !this.confirmation() && this.classroomOptions().length > 0;
  }
}
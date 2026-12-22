import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

interface Assignment {
  id: string;
  title: string;
  durationMinutes: number;
  questionCount: number;
  openAt: string;
  closeAt: string;
  canStart: boolean;
  mySubmissionId?: string;
}

interface Question {
  id: string;
  content: string;
  type: string;
  options: { id: string; content: string; isCorrect?: boolean }[];
}

interface Attempt {
  submissionId: string;
  serverTime: string;
  deadlineAt: string;
  questions: Question[];
  savedAnswers: { questionId: string; selectedOptionIds: string[] }[];
}

interface Result {
  score: number | null;
  questions: (Question & { selectedOptionIds: string[] })[] | null;
}

@Component({
  standalone: true,
  imports: [DatePipe],
  templateUrl: './assignments.component.html',
  styles: `
    :host { display:block; max-width:880px; margin:auto; padding:24px; }
    .card { padding:20px; margin-bottom:16px; line-height:1.6; }
    header { position:sticky; top:0; background:white; display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
    header strong { margin-right:auto; }
    label { display:block; padding:6px; cursor:pointer; }
    small, p { color:var(--color-text-secondary); }
    [role=alert] { color:var(--color-danger); }
    .correct { color:#16744b; font-weight:600; }
  `,
})
export class AssignmentsComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;
  readonly assignments = signal<Assignment[]>([]);
  readonly attempt = signal<Attempt | null>(null);
  readonly result = signal<Result | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly remaining = signal(0);
  readonly remainingLabel = computed(() => {
    const total = this.remaining();
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  });
  readonly saveStatus = signal('');
  answers: Record<string, string[] | undefined> = {};
  private timer?: number;
  private pending = new Set<string>();
  private saving?: Promise<void>;
  private destroyed = false;

  constructor() { this.list(); }

  ngOnDestroy() {
    this.destroyed = true;
    window.clearInterval(this.timer);
  }

  list() {
    this.error.set('');
    this.result.set(null);
    this.http.get<{ data: Assignment[] }>(`${this.base}/assignments`).subscribe({
      next: response => this.assignments.set(response.data),
      error: () => this.error.set('Không tải được danh sách bài thi. Hãy tải lại trang.'),
    });
  }

  async start(id: string) {
    this.busy.set(true);
    this.error.set('');
    try {
      const { data } = await firstValueFrom(this.http.post<{ data: Attempt }>(`${this.base}/assignments/${id}/start`, {}));
      if (this.destroyed) return;
      this.answers = Object.fromEntries(data.savedAnswers.map(answer => [answer.questionId, answer.selectedOptionIds]));
      this.saveStatus.set('');
      this.attempt.set(data);
      const deadline = performance.now() + Date.parse(data.deadlineAt) - Date.parse(data.serverTime);
      const tick = () => {
        this.remaining.set(Math.max(0, Math.ceil((deadline - performance.now()) / 1000)));
        if (!this.remaining() && !this.busy()) {
          window.clearInterval(this.timer);
          void this.submit(true);
        } else if (this.pending.size && !this.saving && !this.busy()) {
          void this.save(data.submissionId);
        }
      };
      this.timer = window.setInterval(tick, 1000);
      tick();
    } catch {
      this.error.set('Không thể bắt đầu. Kiểm tra thời gian mở đề và tải lại trang.');
    } finally {
      this.busy.set(false);
    }
  }

  select(question: Question, optionId: string, checked: boolean) {
    const selected = this.answers[question.id] ?? [];
    this.answers[question.id] = question.type !== 'MULTIPLE_CHOICE' ? [optionId]
      : checked ? [...selected, optionId] : selected.filter(id => id !== optionId);
    this.pending.add(question.id);
    this.saveStatus.set('Đang lưu…');
  }

  private save(id: string) {
    const answers = Array.from(this.pending, questionId => ({ questionId, selectedOptionIds: this.answers[questionId] }));
    this.pending.clear();
    this.saving = firstValueFrom(this.http.put(`${this.base}/submissions/${id}/answers`, { answers }))
      .then(() => { if (!this.pending.size) this.saveStatus.set('Đã lưu'); })
      .catch(() => {
        answers.forEach(answer => this.pending.add(answer.questionId));
        this.saveStatus.set('Chưa lưu được. Đang thử lại…');
      })
      .finally(() => { this.saving = undefined; });
    return this.saving;
  }

  async submit(expired = false) {
    const attempt = this.attempt();
    if (!attempt || this.busy() || (!expired && !confirm('Nộp bài và kết thúc lượt thi?'))) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.saving;
      if (this.pending.size) await this.save(attempt.submissionId);
      if (this.pending.size && this.remaining()) {
        this.error.set('Chưa lưu đủ câu trả lời. Kiểm tra kết nối và nộp lại.');
        return;
      }
      await firstValueFrom(this.http.post(`${this.base}/submissions/${attempt.submissionId}/submit`, {}));
      window.clearInterval(this.timer);
      this.pending.clear();
      this.attempt.set(null);
      this.review(attempt.submissionId);
    } catch {
      this.error.set('Chưa nhận được xác nhận nộp bài. Hãy thử lại hoặc kiểm tra kết quả.');
    } finally {
      this.busy.set(false);
    }
  }

  review(id: string) {
    this.error.set('');
    this.http.get<{ data: Result }>(`${this.base}/submissions/${id}`).subscribe({
      next: response => this.result.set(response.data),
      error: () => this.error.set('Không tải được kết quả. Hãy tải lại trang.'),
    });
  }
}

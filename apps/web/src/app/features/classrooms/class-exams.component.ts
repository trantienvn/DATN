import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { apiErrorCode, type Chapter } from './classroom.models';
import type { Question } from './question.models';

interface Exam {
  id: string;
  title: string;
  durationMinutes: number;
  status: 'DRAFT' | 'PENDING_CONFIRM' | 'CONFIRMED';
  questionCount: number;
  questions: Question[];
}

interface Assignment {
  id: string;
  examId: string;
  title: string;
  openAt: string;
  closeAt: string;
  effectiveStatus: 'PENDING_CONFIRM' | 'ACTIVE' | 'CLOSED';
}

interface Page<T> { data: T[]; pagination: { totalPages: number }; }

const MAX_QUESTIONS = 100;

@Component({
  selector: 'app-class-exams',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './class-exams.component.html',
  styleUrl: './class-exams.component.css',
})
export class ClassExamsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;
  readonly classroomId = input.required<string>();
  readonly chapters = input<Chapter[]>([]);

  readonly view = signal<'list' | 'edit' | 'preview'>('list');
  readonly exams = signal<Exam[]>([]);
  readonly assignments = signal<Assignment[]>([]);
  readonly bank = signal<Question[]>([]);
  readonly current = signal<Exam | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');

  readonly title = signal('');
  readonly duration = signal(45);
  readonly selected = signal<string[]>([]);
  readonly chapterFilter = signal('');
  readonly difficultyFilter = signal('');

  readonly assigning = signal('');
  readonly openAt = signal('');
  readonly closeAt = signal('');

  readonly assignedExamIds = computed(() => new Set(this.assignments().map(item => item.examId)));
  readonly visibleQuestions = computed(() => this.bank().filter(question =>
    (!this.chapterFilter() || question.chapterId === this.chapterFilter()) &&
    (!this.difficultyFilter() || question.difficulty === this.difficultyFilter())));
  readonly canSave = computed(() => this.title().trim().length > 0 && this.duration() >= 5 && this.duration() <= 300 &&
    this.selected().length > 0 && this.selected().length <= MAX_QUESTIONS);

  readonly examStatus = { DRAFT: 'Nháp', PENDING_CONFIRM: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận' };
  readonly assignmentStatus = { PENDING_CONFIRM: 'Chờ xác nhận', ACTIVE: 'Đã giao', CLOSED: 'Đã đóng' };
  readonly difficulty = { EASY: 'Dễ', MEDIUM: 'Trung bình', HARD: 'Khó' };

  ngOnInit() { void this.load(); }

  async load() {
    this.loading.set(true);
    try {
      const [exams, assignments] = await Promise.all([
        this.all<Exam>('exams'),
        firstValueFrom(this.http.get<{ data: Assignment[] }>(`${this.base}/assignments`, { params: { classroomId: this.classroomId() } })),
      ]);
      this.exams.set(exams);
      this.assignments.set(assignments.data);
    } catch {
      this.error.set('Không tải được danh sách đề thi. Hãy tải lại trang.');
    } finally {
      this.loading.set(false);
    }
  }

  async edit(exam: Exam | null) {
    this.error.set('');
    this.current.set(exam);
    this.title.set(exam?.title ?? '');
    this.duration.set(exam?.durationMinutes ?? 45);
    this.selected.set(exam?.questions.map(question => question.id) ?? []);
    this.chapterFilter.set('');
    this.difficultyFilter.set('');
    this.view.set('edit');
    try {
      this.bank.set(await this.all<Question>('questions', { status: 'APPROVED' }));
    } catch {
      this.error.set('Không tải được ngân hàng câu hỏi.');
    }
  }

  preview(exam: Exam) {
    this.current.set(exam);
    this.view.set('preview');
  }

  toggle(id: string, checked: boolean) {
    this.selected.update(ids => checked ? [...ids, id] : ids.filter(item => item !== id));
  }

  save() {
    const exam = this.current();
    const body = { title: this.title().trim(), durationMinutes: this.duration(), questionIds: this.selected() };
    return this.run(async () => {
      await firstValueFrom(exam
        ? this.http.patch(`${this.base}/exams/${exam.id}`, body)
        : this.http.post(`${this.base}/exams`, { ...body, classroomId: this.classroomId() }));
      this.view.set('list');
    });
  }

  confirmExam(exam: Exam) {
    return this.run(() => firstValueFrom(this.http.post(`${this.base}/exams/${exam.id}/confirm`, {})));
  }

  startAssign(exam: Exam) {
    const now = new Date();
    this.openAt.set(toLocalInput(now));
    this.closeAt.set(toLocalInput(new Date(now.getTime() + 7 * 86_400_000)));
    this.error.set('');
    this.assigning.set(exam.id);
  }

  assign(exam: Exam) {
    const open = new Date(this.openAt()), close = new Date(this.closeAt());
    if (!(close.getTime() > Date.now() && close.getTime() - open.getTime() >= exam.durationMinutes * 60_000)) {
      this.error.set(`Giờ đóng phải ở tương lai và cách giờ mở ít nhất ${exam.durationMinutes} phút.`);
      return;
    }
    return this.run(async () => {
      await firstValueFrom(this.http.post(`${this.base}/assignments`, {
        examId: exam.id, classroomId: this.classroomId(), openAt: open.toISOString(), closeAt: close.toISOString(),
      }));
      this.assigning.set('');
    });
  }

  confirmAssignment(assignment: Assignment) {
    return this.run(() => firstValueFrom(this.http.post(`${this.base}/assignments/${assignment.id}/confirm`, {})));
  }

  value(event: Event) { return (event.target as HTMLInputElement).value; }
  checked(event: Event) { return (event.target as HTMLInputElement).checked; }

  private async run(action: () => Promise<unknown>) {
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
      await this.load();
    } catch (error) {
      const messages: Record<string, string> = {
        CONFLICT: 'Trạng thái đề hoặc bài giao đã thay đổi. Hãy tải lại trang.',
        UNPROCESSABLE_ENTITY: 'Thông tin chưa hợp lệ. Mọi câu hỏi phải đã duyệt và thuộc lớp này.',
      };
      this.error.set(messages[apiErrorCode(error)] ?? 'Không thực hiện được. Vui lòng thử lại.');
    } finally {
      this.busy.set(false);
    }
  }

  private async all<T>(path: string, params: Record<string, string> = {}) {
    const items: T[] = [];
    for (let page = 1, total = 1; page <= total; page += 1) {
      const response = await firstValueFrom(this.http.get<Page<T>>(`${this.base}/${path}`, {
        params: { classroomId: this.classroomId(), limit: 100, page, ...params },
      }));
      items.push(...response.data);
      total = response.pagination.totalPages;
    }
    return items;
  }
}

/** Định dạng cho input datetime-local (giờ địa phương, đến phút). */
function toLocalInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, PercentPipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import type { UserRole } from '../../core/auth/auth.models';
import { ClassroomsApi, type Statistics } from './classrooms.api';
import type { ApiErrorResponse, Classroom } from './classroom.models';
import type { DocumentItem, Question } from './question.models';

@Component({
  selector: 'app-classrooms',
  standalone: true,
  imports: [DatePipe, PercentPipe],
  templateUrl: './classrooms.component.html',
  styleUrl: './classrooms.component.css',
})
export class ClassroomsComponent {
  readonly session = inject(SessionService);
  private readonly api = inject(ClassroomsApi);
  private readonly router = inject(Router);
  readonly role = this.session.user()?.role ?? 'STUDENT';
  readonly isTeacher = computed(() => this.role === 'TEACHER');
  readonly roleLabel = computed(() => this.isTeacher() ? 'Giảng viên' : 'Sinh viên');
  readonly classrooms = signal<Classroom[]>([]);
  readonly classroom = signal<Classroom | null>(null);
  readonly students = signal<{ id: string; fullName: string; email: string; joinedAt: string }[]>([]);
  readonly chapters = signal<{ id: string; classroomId: string; name: string; orderIndex: number }[]>([]);
  readonly activeTab = signal<'students' | 'chapters' | 'questions' | 'documents' | 'statistics'>('chapters');
  readonly assignments = signal<{ id: string; title: string }[]>([]);
  readonly stats = signal<Statistics | null>(null);
  readonly selectedAssignment = signal('');
  readonly questions = signal<Question[]>([]);
  readonly documents = signal<DocumentItem[]>([]);
  readonly questionStatus = signal('');
  readonly questionDialog = signal(false);
  readonly editingQuestion = signal<Question | null>(null);
  readonly questionContent = signal('');
  readonly questionType = signal<Question['type']>('SINGLE_CHOICE');
  readonly questionDifficulty = signal<Question['difficulty']>('MEDIUM');
  readonly questionOptions = signal<{ content: string; isCorrect: boolean }[]>([{ content: '', isCorrect: true }, { content: '', isCorrect: false }]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly mainDialog = signal(false);
  readonly chapterDialog = signal(false);
  readonly createdClassroom = signal<Classroom | null>(null);
  readonly copied = signal(false);
  readonly error = signal('');
  readonly dialogError = signal('');
  readonly className = signal('');
  readonly joinCode = signal('');
  readonly chapterName = signal('');
  private classroomId = '';

  constructor() {
    const id = inject(ActivatedRoute).snapshot.paramMap.get('id');
    if (id) {
      this.classroomId = id;
      this.loadDetail();
    } else {
      this.loadClassrooms();
    }
  }

  private loadClassrooms(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.list().subscribe({
      next: (response) => { this.classrooms.set(response.data); this.loading.set(false); },
      error: (error: ApiErrorResponse) => { this.error.set(this.message(error)); this.loading.set(false); },
    });
  }

  private loadDetail(): void {
    this.api.get(this.classroomId).subscribe({
      next: ({ data }) => {
        this.classroom.set(data);
        this.activeTab.set(this.isTeacher() ? 'students' : 'chapters');
        if (this.isTeacher()) { this.loadStudents(); this.loadQuestions(); this.loadDocuments(); }
        this.loadChapters();
      },
      error: (error: ApiErrorResponse) => {
        this.error.set(this.message(error));
        void this.router.navigate([`/${this.role.toLowerCase()}/classrooms`]);
      },
    });
  }

  private loadStudents(): void {
    this.api.students(this.classroomId).subscribe({
      next: ({ data }) => this.students.set(data),
      error: (error: ApiErrorResponse) => this.error.set(this.message(error)),
    });
  }

  loadQuestions(): void {
    if (!this.classroomId) return;
    const status = this.questionStatus();
    this.api.questions(this.classroomId, { limit: 100, ...(status ? { status } : {}) }).subscribe({ next: ({ data }) => this.questions.set(data), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  showStatistics() {
    this.activeTab.set('statistics');
    this.stats.set(null);
    this.api.assignments(this.classroomId).subscribe({
      next: ({ data }) => {
        this.assignments.set(data);
        if (data.length) this.loadStatistics(data[0].id);
      },
      error: () => this.error.set('Không tải được danh sách bài thi.'),
    });
  }

  loadStatistics(id: string) {
    this.selectedAssignment.set(id);
    this.stats.set(null);
    this.api.statistics(id).subscribe({
      next: ({ data }) => { if (this.selectedAssignment() === id) this.stats.set(data); },
      error: () => this.error.set('Không tải được thống kê.'),
    });
  }

  editQuestion(id: string) {
    this.api.question(id).subscribe({
      next: ({ data }) => this.openQuestionDialog(data),
      error: () => this.error.set('Không tải được câu hỏi.'),
    });
  }

  private loadDocuments(): void {
    if (!this.classroomId) return;
    this.api.documents(this.classroomId).subscribe({ next: ({ data }) => this.documents.set(data), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  openQuestionDialog(question?: Question): void {
    this.editingQuestion.set(question ?? null); this.questionContent.set(question?.content ?? ''); this.questionType.set(question?.type ?? 'SINGLE_CHOICE'); this.questionDifficulty.set(question?.difficulty ?? 'MEDIUM'); this.questionOptions.set(question?.options?.map((option) => ({ content: option.content, isCorrect: option.isCorrect })) ?? [{ content: '', isCorrect: true }, { content: '', isCorrect: false }]); this.dialogError.set(''); this.questionDialog.set(true);
  }
  changeQuestionType(event: Event): void { this.questionType.set(this.inputValue(event) as Question['type']); this.resetOptions(); }
  changeQuestionDifficulty(event: Event): void { this.questionDifficulty.set(this.inputValue(event) as Question['difficulty']); }
  resetOptions(): void { this.questionOptions.set(this.questionType() === 'TRUE_FALSE' ? [{ content: 'Đúng', isCorrect: true }, { content: 'Sai', isCorrect: false }] : [{ content: '', isCorrect: true }, { content: '', isCorrect: false }]); }
  addOption(): void { if (this.questionType() !== 'TRUE_FALSE' && this.questionOptions().length < 6) this.questionOptions.update((items) => [...items, { content: '', isCorrect: false }]); }
  removeOption(index: number): void { if (this.questionType() !== 'TRUE_FALSE' && this.questionOptions().length > 2) this.questionOptions.update((items) => items.filter((_, i) => i !== index)); }
  updateOption(index: number, content: string): void { this.questionOptions.update((items) => items.map((option, i) => i === index ? { ...option, content } : option)); }
  toggleOption(index: number): void { this.questionOptions.update((items) => items.map((option, i) => this.questionType() === 'SINGLE_CHOICE' || this.questionType() === 'TRUE_FALSE' ? { ...option, isCorrect: i === index } : i === index ? { ...option, isCorrect: !option.isCorrect } : option)); }
  saveQuestion(): void {
    const input = { classroomId: this.classroomId, content: this.questionContent().trim(), type: this.questionType(), difficulty: this.questionDifficulty(), options: this.questionOptions() };
    this.saving.set(true); this.dialogError.set('');
    const request = this.editingQuestion() ? this.api.updateQuestion(this.editingQuestion()!.id, {
      content: input.content, options: input.options, difficulty: input.difficulty,
    }) : this.api.createQuestion(input);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({ next: ({ data }) => { this.questions.update((items) => this.editingQuestion() ? items.map((item) => item.id === data.id ? data : item) : [data, ...items]); this.questionDialog.set(false); }, error: (error: ApiErrorResponse) => this.dialogError.set(this.message(error)) });
  }
  deleteQuestion(question: Question): void { if (!confirm('Bạn có chắc muốn xóa câu hỏi này?')) return; this.api.deleteQuestion(question.id).subscribe({ next: () => this.questions.update((items) => items.filter((item) => item.id !== question.id)), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) }); }

  approveQuestion(question: Question): void {
    this.api.approveQuestion(question.id).subscribe({ next: ({ data }) => this.questions.update((items) => items.map((item) => item.id === data.id ? data : item)), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  uploadDocument(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.api.uploadDocument(this.classroomId, file).subscribe({ next: ({ data }) => this.documents.update((items) => [data, ...items]), error: (error: ApiErrorResponse) => this.error.set(this.message(error)) });
  }

  private loadChapters(): void {
    this.api.chapters(this.classroomId).subscribe({
      next: ({ data }) => this.chapters.set(data),
      error: (error: ApiErrorResponse) => this.error.set(this.message(error)),
    });
  }

  openMainDialog(): void {
    this.dialogError.set('');
    this.className.set('');
    this.joinCode.set('');
    this.createdClassroom.set(null);
    this.mainDialog.set(true);
  }

  closeDialog(): void { this.mainDialog.set(false); this.chapterDialog.set(false); }
  setTab(tab: 'students' | 'chapters' | 'questions' | 'documents'): void { this.activeTab.set(tab); if (tab === 'questions') this.loadQuestions(); }
  inputValue(event: Event): string { return (event.target as HTMLInputElement).value; }
  initials(value: string): string { return value.split(' ').map((part) => part[0]).join('').slice(-2).toUpperCase(); }

  private mapError(error: ApiErrorResponse, action: 'join' | 'general'): string {
    if (action === 'join' && error.error?.code === 'NOT_FOUND') return 'Không tìm thấy lớp học với mã này. Hãy kiểm tra lại mã tham gia.';
    if (action === 'join' && error.error?.code === 'CONFLICT') return 'Bạn đã tham gia lớp học này rồi.';
    if (action === 'join' && error.error?.code === 'FORBIDDEN') return 'Tài khoản của bạn không hoạt động nên không thể tham gia lớp.';
    const messages: Record<string, string> = {
      FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
      NOT_FOUND: 'Không tìm thấy lớp học.',
      UNPROCESSABLE_ENTITY: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
    };
    return messages[error.error?.code ?? ''] ?? 'Không thể kết nối đến máy chủ. Vui lòng thử lại.';
  }

  private message(error: ApiErrorResponse): string { return this.mapError(error, 'general'); }

  createClassroom(): void {
    if (!this.className().trim()) return;
    this.saving.set(true); this.dialogError.set('');
    this.api.create(this.className().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: ({ data }) => { this.createdClassroom.set(data); this.classrooms.update((list) => [data, ...list]); },
      error: (error: ApiErrorResponse) => this.dialogError.set(this.message(error)),
    });
  }

  joinClassroom(): void {
    this.saving.set(true); this.dialogError.set('');
    this.api.join(this.joinCode().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => { this.mainDialog.set(false); this.joinCode.set(''); this.loadClassrooms(); },
      error: (error: ApiErrorResponse) => this.dialogError.set(this.mapError(error, 'join')),
    });
  }

  async copyCreatedCode(): Promise<void> {
    const code = this.createdClassroom()?.joinCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
    } catch {
      this.dialogError.set('Không thể sao chép tự động. Vui lòng chọn và sao chép mã.');
    }
  }

  async copyJoinCode(): Promise<void> {
    const code = this.classroom()?.joinCode;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
    } catch {
      this.error.set('Không thể sao chép tự động. Vui lòng chọn và sao chép mã.');
    }
  }

  showCreatedClassroom(): void {
    const created = this.createdClassroom();
    if (!created) return;
    this.mainDialog.set(false);
    this.classroomId = created.id;
    void this.router.navigate([`/${this.role.toLowerCase()}/classrooms/${created.id}`]);
    this.loadDetail();
  }

  openClassroom(classroom: Classroom): void {
    this.classroomId = classroom.id;
    void this.router.navigate([`/${this.role.toLowerCase()}/classrooms/${classroom.id}`]);
    this.loadDetail();
  }

  backToList(): void {
    this.classroom.set(null);
    void this.router.navigate([`/${this.role.toLowerCase()}/classrooms`]);
    this.loadClassrooms();
  }

  addChapter(): void {
    if (!this.chapterName().trim()) return;
    this.saving.set(true); this.dialogError.set('');
    this.api.addChapter(this.classroomId, this.chapterName().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: ({ data }) => { this.chapters.update((items) => [...items, data].sort((a, b) => a.orderIndex - b.orderIndex)); this.chapterDialog.set(false); this.chapterName.set(''); },
      error: (error: ApiErrorResponse) => this.dialogError.set(this.message(error)),
    });
  }
}

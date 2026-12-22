import { DatePipe, PercentPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

interface Statistics {
  enrolled: number;
  submitted: number;
  notSubmitted: number;
  average: number | null;
  min: number | null;
  max: number | null;
  distribution: Record<string, number>;
  topWrongQuestions: { questionId: string; content: string; wrongRate: number }[];
}

interface ResultRow {
  studentId: string;
  fullName: string;
  email: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED';
  score: number | null;
  submittedAt: string | null;
}

const BUCKETS = ['0-2', '2-4', '4-6', '6-8', '8-10'];

@Component({
  selector: 'app-class-results',
  standalone: true,
  imports: [DatePipe, PercentPipe],
  template: `
    <section class="panel">
      <header>
        <h2>Kết quả bài thi</h2>
        <select aria-label="Bài thi" (change)="select(value($event))">
          @for (item of assignments(); track item.id) { <option [value]="item.id">{{ item.title }}</option> }
          @empty { <option value="">Chưa giao đề</option> }
        </select>
      </header>
      @if (error()) { <p class="error-message" role="alert">{{ error() }}</p> }
      @if (stats(); as summary) {
        <dl>
          <div><dt>Đã nộp</dt><dd>{{ summary.submitted }}/{{ summary.enrolled }}</dd></div>
          <div><dt>Chưa nộp</dt><dd>{{ summary.notSubmitted }}</dd></div>
          <div><dt>Trung bình</dt><dd>{{ summary.average ?? '–' }}</dd></div>
          <div><dt>Thấp nhất</dt><dd>{{ summary.min ?? '–' }}</dd></div>
          <div><dt>Cao nhất</dt><dd>{{ summary.max ?? '–' }}</dd></div>
        </dl>

        <h3 id="chart-title">Phân bố điểm (số sinh viên theo khoảng điểm)</h3>
        <ul class="chart" aria-labelledby="chart-title">
          @for (bar of bars(); track bar.label) {
            <li [title]="bar.count + ' sinh viên trong khoảng ' + bar.label + ' điểm'">
              <span class="count">{{ bar.count }}</span>
              <span class="bar" [style.height.%]="bar.percent"></span>
              <span class="label">{{ bar.label }}</span>
            </li>
          }
        </ul>

        <h3>Câu hỏi có tỉ lệ sai cao nhất</h3>
        <ul class="wrong">
          @for (question of summary.topWrongQuestions; track question.questionId) {
            <li><strong>{{ question.wrongRate | percent }}</strong> {{ question.content }}</li>
          } @empty { <li>Chưa có bài được chấm.</li> }
        </ul>
      }

      @if (selected()) {
        <h3>Kết quả từng sinh viên</h3>
        <div class="scroll">
          <table>
            <thead><tr><th>Sinh viên</th><th>Email</th><th>Trạng thái</th><th>Nộp lúc</th><th class="number">Điểm</th></tr></thead>
            <tbody>
              @for (row of rows(); track row.studentId) {
                <tr>
                  <td>{{ row.fullName }}</td>
                  <td>{{ row.email }}</td>
                  <td>{{ statusLabel[row.status] }}</td>
                  <td>{{ row.submittedAt ? (row.submittedAt | date:'HH:mm dd/MM/yyyy') : '–' }}</td>
                  <td class="number">{{ row.score ?? '–' }}</td>
                </tr>
              } @empty { <tr><td colspan="5">{{ loadingRows() ? 'Đang tải…' : 'Lớp chưa có sinh viên.' }}</td></tr> }
            </tbody>
          </table>
        </div>
        @if (totalPages() > 1) {
          <nav aria-label="Trang kết quả">
            <button class="btn-text-action" type="button" [disabled]="page() === 1" (click)="loadRows(page() - 1)">Trang trước</button>
            <span>{{ page() }}/{{ totalPages() }}</span>
            <button class="btn-text-action" type="button" [disabled]="page() === totalPages()" (click)="loadRows(page() + 1)">Trang sau</button>
          </nav>
        }
      }
    </section>
  `,
  styles: `
    .panel { margin-top:20px; padding:20px; border:1px solid var(--color-border); background:var(--color-surface); font-size:13px; }
    header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px; margin-bottom:16px; }
    h2 { margin:0; font-size:15px; }
    h3 { margin:28px 0 12px; font-size:13px; }
    select { max-width:100%; height:40px; padding:0 10px; border:1px solid #d1d5db; border-radius:6px; background:#fff; color:var(--color-text); }
    dl { display:flex; flex-wrap:wrap; gap:12px 36px; margin:0; padding:16px; background:var(--color-bg); }
    dt { color:var(--color-text-secondary); font-size:12px; }
    dd { margin:4px 0 0; font-size:20px; font-weight:600; }
    ul { margin:0; padding:0; list-style:none; }
    .chart { display:flex; max-width:480px; height:190px; border-bottom:1px solid var(--color-border); margin-bottom:54px; }
    .chart li { position:relative; display:flex; flex:1; flex-direction:column; align-items:center; justify-content:flex-end; }
    .bar { width:24px; border-radius:4px 4px 0 0; background:var(--color-primary); }
    .count { margin-bottom:5px; font-size:12px; font-weight:600; }
    .label { position:absolute; top:calc(100% + 6px); color:var(--color-text-secondary); font-size:12px; }
    .wrong li { padding:9px 0; border-top:1px solid var(--color-border-subtle); }
    .scroll { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; }
    th, td { padding:10px 12px 10px 0; border-bottom:1px solid var(--color-border-subtle); text-align:left; white-space:nowrap; }
    th { color:var(--color-text-secondary); font-size:12px; font-weight:600; }
    .number { padding-right:0; text-align:right; font-variant-numeric:tabular-nums; }
    nav { display:flex; align-items:center; gap:14px; margin-top:14px; }
    .btn-text-action, .error-message { font-size:12px; }
  `,
})
export class ClassResultsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/assignments`;
  readonly classroomId = input.required<string>();
  readonly assignments = signal<{ id: string; title: string }[]>([]);
  readonly selected = signal('');
  readonly stats = signal<Statistics | null>(null);
  readonly rows = signal<ResultRow[]>([]);
  readonly loadingRows = signal(false);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly error = signal('');
  readonly statusLabel = { NOT_STARTED: 'Chưa làm', IN_PROGRESS: 'Đang làm', SUBMITTED: 'Đã nộp', GRADED: 'Đã chấm' };
  readonly bars = computed(() => {
    const counts = BUCKETS.map(label => ({ label, count: this.stats()?.distribution[label] ?? 0 }));
    const highest = Math.max(1, ...counts.map(item => item.count));
    // Chừa 15% chiều cao cho nhãn số phía trên cột cao nhất.
    return counts.map(item => ({ ...item, percent: item.count / highest * 85 }));
  });

  ngOnInit() {
    this.http.get<{ data: { id: string; title: string; status: string }[] }>(this.base, { params: { classroomId: this.classroomId() } }).subscribe({
      next: ({ data }) => {
        // Bài chờ xác nhận chưa mở cho sinh viên nên chưa có kết quả.
        const assigned = data.filter(item => item.status !== 'PENDING_CONFIRM');
        this.assignments.set(assigned);
        if (assigned.length) this.select(assigned[0].id);
      },
      error: () => this.error.set('Không tải được danh sách bài thi.'),
    });
  }

  select(id: string) {
    if (!id) return;
    this.selected.set(id);
    this.stats.set(null);
    this.rows.set([]);
    this.totalPages.set(1);
    this.error.set('');
    this.http.get<{ data: Statistics }>(`${this.base}/${id}/statistics`).subscribe({
      next: ({ data }) => { if (this.selected() === id) this.stats.set(data); },
      error: () => this.error.set('Không tải được thống kê.'),
    });
    this.loadRows(1);
  }

  loadRows(page: number) {
    const id = this.selected();
    this.loadingRows.set(true);
    this.http.get<{ data: ResultRow[]; pagination: { totalPages: number } }>(`${this.base}/${id}/results`, { params: { page, limit: 50 } }).subscribe({
      next: ({ data, pagination }) => {
        if (this.selected() !== id) return;
        this.rows.set(data);
        this.page.set(page);
        this.totalPages.set(pagination.totalPages);
        this.loadingRows.set(false);
      },
      error: () => { this.loadingRows.set(false); this.error.set('Không tải được kết quả sinh viên.'); },
    });
  }

  value(event: Event) { return (event.target as HTMLSelectElement).value; }
}

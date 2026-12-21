import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { finalize, type Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse, PublicUser, UserRole } from '../../core/auth/auth.models';
import { SessionService } from '../../core/auth/session.service';
import { apiErrorCode } from '../classrooms/classroom.models';

@Component({
  standalone: true,
  imports: [DatePipe],
  template: `
    <header>
      <div><h1>Tài khoản</h1><p>{{ users().length }} tài khoản. Khóa tài khoản có hiệu lực ngay với phiên đang đăng nhập.</p></div>
      <button class="btn-primary" type="button" (click)="open(null)">Thêm tài khoản</button>
    </header>
    @if (error()) { <p class="error-message" role="alert">{{ error() }}</p> }

    @if (formOpen()) {
      <form class="card" (submit)="$event.preventDefault(); save()">
        <h2>{{ editing() ? 'Sửa tài khoản' : 'Tài khoản mới' }}</h2>
        <div class="fields">
          <label>Họ tên<input required maxlength="200" [value]="fullName()" (input)="fullName.set(value($event))" /></label>
          <label>Email<input type="email" required [value]="email()" (input)="email.set(value($event))" /></label>
          <label>Vai trò
            <select [disabled]="isSelf(editing())" (change)="role.set(asRole(value($event)))">
              @for (item of roles; track item) { <option [value]="item" [selected]="role() === item">{{ roleLabel[item] }}</option> }
            </select>
          </label>
          <label>{{ editing() ? 'Mật khẩu mới (bỏ trống nếu giữ nguyên)' : 'Mật khẩu' }}
            <input type="password" autocomplete="new-password" minlength="8" [required]="!editing()" [value]="password()" (input)="password.set(value($event))" placeholder="Ít nhất 8 ký tự" />
          </label>
        </div>
        <button class="btn-primary" type="submit" [disabled]="busy()">{{ busy() ? 'Đang lưu…' : 'Lưu' }}</button>
        <button class="btn-quiet" type="button" (click)="formOpen.set(false)">Hủy</button>
      </form>
    }

    <div class="filters">
      <input type="search" aria-label="Tìm theo tên hoặc email" placeholder="Tìm theo tên hoặc email" [value]="query()" (input)="query.set(value($event))" />
      <select aria-label="Lọc theo vai trò" (change)="roleFilter.set(value($event))">
        <option value="">Tất cả vai trò</option>
        @for (item of roles; track item) { <option [value]="item">{{ roleLabel[item] }}</option> }
      </select>
    </div>
    <div class="card scroll">
      <table>
        <thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th>Ngày tạo</th><th></th></tr></thead>
        <tbody>
          @for (user of visible(); track user.id) {
            <tr>
              <td>{{ user.fullName }}</td>
              <td>{{ user.email }}</td>
              <td>{{ roleLabel[user.role] }}</td>
              <td [class.locked]="!user.isActive">{{ user.isActive ? 'Hoạt động' : 'Đã khóa' }}</td>
              <td>{{ user.createdAt | date:'dd/MM/yyyy' }}</td>
              <td class="actions">
                <button class="btn-text-action" type="button" (click)="open(user)">Sửa</button>
                @if (!isSelf(user)) {
                  <button class="btn-text-action" [class.danger]="user.isActive" type="button" [disabled]="busy()" (click)="toggle(user)">{{ user.isActive ? 'Khóa' : 'Mở khóa' }}</button>
                }
              </td>
            </tr>
          } @empty { <tr><td colspan="6">Không có tài khoản phù hợp.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    :host { display:block; max-width:1130px; margin:auto; padding:36px 24px; font-size:13px; }
    header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:14px; margin-bottom:22px; }
    h1 { margin:0; font-size:24px; }
    h2 { margin:0 0 14px; font-size:15px; }
    p { margin:6px 0 0; color:var(--color-text-secondary); }
    form { padding:20px; margin-bottom:20px; }
    .fields { display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); align-items:end; gap:16px; margin-bottom:18px; }
    label { font-size:12px; font-weight:600; }
    input, select { width:100%; height:40px; padding:0 10px; border:1px solid #d1d5db; border-radius:6px; background:#fff; color:var(--color-text); font-weight:400; }
    label input, label select { display:block; margin-top:6px; }
    .filters { display:grid; grid-template-columns:minmax(0, 320px) 190px; gap:12px; margin-bottom:14px; }
    .scroll { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; }
    th, td { padding:12px 14px; border-bottom:1px solid var(--color-border-subtle); text-align:left; white-space:nowrap; }
    th { color:var(--color-text-secondary); font-size:12px; }
    .locked { color:var(--color-danger); }
    .actions { text-align:right; }
    .btn-text-action, .btn-quiet, .error-message { font-size:12px; }
    .error-message { margin-bottom:14px; color:var(--color-danger); }
  `,
})
export class UsersComponent {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);
  private readonly base = `${environment.apiBaseUrl}/users`;
  readonly roles: UserRole[] = ['ADMIN', 'TEACHER', 'STUDENT'];
  readonly roleLabel = { ADMIN: 'Quản trị viên', TEACHER: 'Giảng viên', STUDENT: 'Sinh viên' };
  readonly users = signal<PublicUser[]>([]);
  readonly query = signal('');
  readonly roleFilter = signal('');
  readonly visible = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.users().filter(user => (!this.roleFilter() || user.role === this.roleFilter()) &&
      `${user.fullName} ${user.email}`.toLowerCase().includes(query));
  });
  readonly formOpen = signal(false);
  readonly editing = signal<PublicUser | null>(null);
  readonly fullName = signal('');
  readonly email = signal('');
  readonly role = signal<UserRole>('STUDENT');
  readonly password = signal('');
  readonly busy = signal(false);
  readonly error = signal('');

  constructor() {
    this.http.get<ApiResponse<PublicUser[]>>(this.base).subscribe({
      next: ({ data }) => this.users.set(data),
      error: () => this.error.set('Không tải được danh sách tài khoản. Hãy tải lại trang.'),
    });
  }

  open(user: PublicUser | null) {
    this.editing.set(user);
    this.fullName.set(user?.fullName ?? '');
    this.email.set(user?.email ?? '');
    this.role.set(user?.role ?? 'STUDENT');
    this.password.set('');
    this.error.set('');
    this.formOpen.set(true);
  }

  save() {
    const user = this.editing();
    const body = {
      fullName: this.fullName().trim(),
      email: this.email().trim(),
      role: this.role(),
      ...(this.password() ? { password: this.password() } : {}),
    };
    this.send(user
      ? this.http.patch<ApiResponse<PublicUser>>(`${this.base}/${user.id}`, body)
      : this.http.post<ApiResponse<PublicUser>>(this.base, body));
  }

  toggle(user: PublicUser) {
    if (user.isActive && !confirm(`Khóa tài khoản ${user.email}?`)) return;
    this.send(this.http.patch<ApiResponse<PublicUser>>(`${this.base}/${user.id}`, { isActive: !user.isActive }));
  }

  // Quản trị viên không tự khóa hoặc tự đổi vai trò, tránh mất quyền truy cập.
  isSelf(user: PublicUser | null) { return !!user && user.id === this.session.user()?.id; }
  asRole(value: string) { return value as UserRole; }
  value(event: Event) { return (event.target as HTMLInputElement).value; }

  private send(request: Observable<ApiResponse<PublicUser>>) {
    this.busy.set(true);
    this.error.set('');
    request.pipe(finalize(() => this.busy.set(false))).subscribe({
      next: ({ data }) => {
        this.users.update(items => items.some(item => item.id === data.id)
          ? items.map(item => item.id === data.id ? data : item)
          : [...items, data]);
        this.formOpen.set(false);
      },
      error: (error: unknown) => {
        const messages: Record<string, string> = {
          CONFLICT: 'Email đã được dùng cho tài khoản khác.',
          UNPROCESSABLE_ENTITY: 'Thông tin chưa hợp lệ. Kiểm tra email và mật khẩu (ít nhất 8 ký tự).',
        };
        this.error.set(messages[apiErrorCode(error)] ?? 'Không lưu được tài khoản. Vui lòng thử lại.');
      },
    });
  }
}

import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '../../core/auth/session.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="page">
      <section class="card">
        <div class="brand-mark">T</div>
        <p class="eyebrow">NỀN TẢNG HỌC TẬP SỐ</p>
        <h1>Chào mừng trở lại</h1>
        <p class="subtitle">Đăng nhập để tiếp tục đến không gian học tập của bạn.</p>

        <form (ngSubmit)="submit()" #loginForm="ngForm">
          <label for="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autocomplete="username"
            [(ngModel)]="email"
            required
            email
            placeholder="name@example.com"
          />

          <div class="password-row">
            <label for="password">Mật khẩu</label>
            <span>Ít nhất 8 ký tự</span>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            autocomplete="current-password"
            [(ngModel)]="password"
            required
            placeholder="Nhập mật khẩu"
          />

          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }

          <button type="submit" [disabled]="loginForm.invalid || loading()">
            @if (loading()) { Đang đăng nhập... } @else { Đăng nhập <span>→</span> }
          </button>
        </form>

        <div class="divider"><span>THÔNG TIN ĐĂNG NHẬP DEMO</span></div>
        <div class="demo-account">
          <span>Quản trị viên</span><code>admin&#64;aoe.local / Admin123!</code>
        </div>
        <div class="demo-account">
          <span>Giảng viên</span><code>teacher&#64;aoe.local / Teacher123!</code>
        </div>
        <div class="demo-account">
          <span>Học sinh</span><code>student1&#64;aoe.local / Student123!</code>
        </div>
      </section>
      <footer>© 2026 Hệ thống thi trực tuyến · Học tập thông minh hơn mỗi ngày</footer>
    </main>
  `,
  styles: [
    `
      :host { display: block; min-height: 100vh; }
      .page { min-height: 100vh; display: grid; place-items: center; padding: 40px 20px 24px; background: radial-gradient(ellipse at 18% 15%, #e6eeff 0, transparent 34%), radial-gradient(ellipse at 90% 85%, #e0f4f1 0, transparent 32%), #f5f7fb; }
      .card { width: min(100%, 448px); padding: 40px 42px 32px; border: 1px solid #e6eaf2; border-radius: 18px; background: rgba(255,255,255,.96); box-shadow: 0 24px 70px rgba(33,55,92,.10); }
      .brand-mark { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 13px; background: #3158d5; color: white; font-weight: 700; font-size: 21px; box-shadow: 0 8px 18px #3158d544; }
      .eyebrow { margin: 28px 0 9px; color: #4c68c5; font-size: 10px; font-weight: 700; letter-spacing: .16em; }
      h1 { margin: 0; color: #172b4d; font-size: 25px; letter-spacing: -.04em; }
      .subtitle { margin: 9px 0 27px; color: #75829a; font-size: 13px; line-height: 1.7; }
      label { display: block; margin-bottom: 8px; color: #344563; font-size: 12px; font-weight: 600; }
      input { width: 100%; height: 46px; padding: 0 13px; border: 1px solid #dce2ec; border-radius: 8px; outline: none; color: #172b4d; font-size: 13px; transition: border .15s, box-shadow .15s; }
      input:focus { border-color: #5272dc; box-shadow: 0 0 0 3px #5272dc1a; }
      input::placeholder { color: #a7b0bf; }
      .password-row { display: flex; align-items: center; justify-content: space-between; margin-top: 19px; }
      .password-row span { margin-bottom: 8px; color: #a0aaba; font-size: 10px; }
      button { display: flex; width: 100%; height: 47px; align-items: center; justify-content: center; gap: 10px; margin-top: 23px; border: 0; border-radius: 8px; background: #3158d5; color: white; font-weight: 600; font-size: 13px; cursor: pointer; box-shadow: 0 7px 16px #3158d533; }
      button:hover:not(:disabled) { background: #2749bf; }
      button:disabled { cursor: not-allowed; opacity: .6; }
      button span { font-size: 18px; }
      .error { margin: 12px 0 0; color: #c24149; font-size: 12px; }
      .divider { display: flex; align-items: center; gap: 12px; margin: 26px 0 15px; color: #9aa5b5; font-size: 9px; font-weight: 600; letter-spacing: .1em; white-space: nowrap; }
      .divider::before, .divider::after { height: 1px; flex: 1; background: #edf0f5; content: ''; }
      .demo-account { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid #f0f2f6; color: #65738a; font-size: 10px; }
      .demo-account:last-child { border: 0; }
      code { color: #455778; font-family: inherit; font-size: 10px; }
      footer { margin-top: 23px; color: #98a3b5; font-size: 10px; text-align: center; }
      @media (max-width: 500px) { .card { padding: 32px 24px 25px; } .demo-account { align-items: flex-start; flex-direction: column; } }
    `,
  ],
})
export class LoginComponent {
  email = '';
  password = '';
  readonly loading = signal(false);
  readonly error = signal('');

  constructor(
    private readonly session: SessionService,
    private readonly router: Router,
  ) {}

  submit(): void {
    this.error.set('');
    this.loading.set(true);
    this.session.login(this.email, this.password).subscribe({
      next: (user) => {
        this.loading.set(false);
        const returnUrl = this.router.parseUrl(this.router.url).queryParams['returnUrl'] as
          | string
          | undefined;
        if (returnUrl && returnUrl.startsWith('/')) {
          void this.router.navigateByUrl(returnUrl);
        } else {
          this.session.navigateByRole(user.user.role);
        }
      },
      error: (err: { error?: { error?: { message?: string } } }) => {
        this.loading.set(false);
        this.error.set(err.error?.error?.message ?? 'Đăng nhập thất bại. Vui lòng thử lại.');
      },
    });
  }
}

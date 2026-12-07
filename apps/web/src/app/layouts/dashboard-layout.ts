import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '../core/auth/session.service';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <a class="brand" [routerLink]="['/', role().toLowerCase()]" aria-label="Trang chủ">
          <span class="brand-mark">T</span><span>Trắc Nghiệm<span class="brand-dot">.</span></span>
        </a>
        <div class="side-label">KHÔNG GIAN LÀM VIỆC</div>
        <a class="nav-item" routerLink="classrooms"><span class="nav-icon">▦</span>Lớp học</a>
        <div class="side-bottom">
          <div class="user-avatar">{{ initials() }}</div>
          <div class="user-info"><strong>{{ session.user()?.fullName ?? roleLabel() }}</strong><span>{{ roleLabel() }}</span></div>
          <button class="logout" type="button" (click)="session.logout()" aria-label="Đăng xuất">↗</button>
        </div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="breadcrumb">{{ roleLabel() }} <span>/</span> Lớp học</div>
          <div class="top-actions"><span class="status-dot"></span><span>Hệ thống hoạt động</span></div>
        </header>
        <section class="content">
          <div class="classroom-link"><span>Lớp học</span><a [routerLink]="['/', role().toLowerCase(), 'classrooms']">Mở danh sách lớp học</a></div>
          <div class="welcome">
            <div><p class="eyebrow">THỨ HAI, 07 THÁNG 12, 2026</p><h1>{{ greeting() }}</h1><p class="subtitle">Chào mừng bạn đến với không gian học tập và khảo thí.</p></div>
            <div class="welcome-art"><span>✦</span><i>✧</i><b>◌</b></div>
          </div>
          <div class="section-heading"><div><h2>Không gian của bạn</h2><p>Các công cụ sẽ sớm được cập nhật tại đây.</p></div><span class="tag">BẢN XEM TRƯỚC</span></div>
          <div class="cards">
            <article class="feature-card"><div class="feature-icon blue">⌘</div><span class="card-kicker">QUẢN LÝ</span><h3>{{ primaryTitle() }}</h3><p>{{ primaryDescription() }}</p><span class="coming">SẮP RA MẮT <span>→</span></span></article>
            <article class="feature-card"><div class="feature-icon mint">▤</div><span class="card-kicker">HỌC TẬP</span><h3>{{ secondaryTitle() }}</h3><p>{{ secondaryDescription() }}</p><span class="coming">SẮP RA MẮT <span>→</span></span></article>
            <article class="feature-card assistant"><div class="feature-icon violet">✳</div><span class="card-kicker">AI ASSISTANT</span><h3>Trợ lý AI</h3><p>Đang trong quá trình phát triển để hỗ trợ bạn tốt hơn.</p><span class="coming">SẮP RA MẮT <span>→</span></span></article>
          </div>
          <div class="notice"><div class="notice-icon">i</div><div><strong>Nền tảng đang được hoàn thiện</strong><p>Đây là phiên bản nền tảng ban đầu. Các tính năng lớp học và bài thi sẽ được bổ sung trong những phiên bản tiếp theo.</p></div></div>
          <footer>© 2026 Trắc Nghiệm <span>·</span> Nền tảng học tập thông minh</footer>
        </section>
      </main>
    </div>
  `,
  styles: [
    `
      :host { display:block; min-height:100vh; color:#263754; }
      .shell { display:grid; grid-template-columns:246px 1fr; min-height:100vh; background:#f5f7fb; }
      .sidebar { position:fixed; inset:0 auto 0 0; display:flex; width:246px; flex-direction:column; padding:27px 18px 18px; border-right:1px solid #e9edf3; background:#fff; }
      .brand { display:flex; align-items:center; gap:11px; padding:0 5px; color:#20314f; font-size:14px; font-weight:700; text-decoration:none; letter-spacing:-.03em; }
      .brand-mark { display:grid; width:32px; height:32px; place-items:center; border-radius:9px; background:#3158d5; color:white; font-size:16px; }
      .brand-dot { color:#4169e1; }
      .side-label { margin:49px 9px 13px; color:#9aa6b8; font-size:9px; font-weight:600; letter-spacing:.12em; }
      .nav-item { display:flex; align-items:center; gap:11px; margin-top:29px; padding:11px 12px; border-radius:7px; color:#5b6a82; font-size:12px; text-decoration:none; }
      .nav-item:hover { background:#eef2ff; color:#3158d5; font-weight:600; }
      .nav-item:focus-visible { outline:3px solid #8aa2ec; outline-offset:2px; }
      .nav-icon { font-size:17px; }
      .side-bottom { display:flex; align-items:center; gap:10px; margin-top:auto; padding:14px 4px 4px; border-top:1px solid #eef0f4; }
      .user-avatar { display:grid; width:33px; height:33px; place-items:center; border-radius:50%; background:#dfe8ff; color:#3158d5; font-size:11px; font-weight:700; }
      .user-info { display:flex; min-width:0; flex:1; flex-direction:column; gap:3px; }
      .user-info strong { overflow:hidden; color:#344563; font-size:10px; text-overflow:ellipsis; white-space:nowrap; }
      .user-info span { color:#96a1b1; font-size:9px; }
      .logout { border:0; background:none; color:#8b97a9; font-size:17px; cursor:pointer; }
      .main { grid-column:2; min-width:0; }
      .topbar { display:flex; height:62px; align-items:center; justify-content:space-between; padding:0 40px; border-bottom:1px solid #eaedf3; background:#fff; }
      .breadcrumb { color:#64738c; font-size:11px; }.breadcrumb span { margin:0 8px; color:#bdc5d2; }
      .top-actions { display:flex; align-items:center; gap:7px; color:#78869a; font-size:10px; }.status-dot { width:7px; height:7px; border-radius:50%; background:#29b887; }
      .content { max-width:1180px; margin:0 auto; padding:36px 40px; }
      .classroom-link { display:flex; align-items:center; justify-content:space-between; margin:0 0 20px; padding:13px 15px; border:1px solid #e3e8f0; background:#fff; color:#455670; font-size:11px; }
      .classroom-link a { color:#3158d5; font-weight:600; text-decoration:none; }
      .classroom-link a:focus-visible { outline:3px solid #8aa2ec; outline-offset:3px; }
      .welcome { position:relative; display:flex; min-height:157px; align-items:center; justify-content:space-between; overflow:hidden; padding:25px 31px; border:1px solid #e4eaf5; border-radius:12px; background:linear-gradient(108deg,#f5f7ff 0%,#eef3ff 57%,#eaf1ff 100%); }
      .eyebrow { margin:0 0 9px; color:#6c7db0; font-size:9px; font-weight:600; letter-spacing:.13em; }
      h1 { margin:0; color:#203456; font-size:24px; letter-spacing:-.04em; }.subtitle { margin:8px 0 0; color:#7c8aa1; font-size:11px; }
      .welcome-art { position:relative; display:grid; width:125px; height:112px; place-items:center; color:#829beb; font-size:50px; opacity:.8; }
      .welcome-art::before { position:absolute; width:86px; height:86px; border:1px solid #b9c8fb; border-radius:50%; content:''; }.welcome-art span { z-index:1; }.welcome-art i { position:absolute; top:9px; right:8px; font-size:22px; font-style:normal; }.welcome-art b { position:absolute; bottom:5px; left:4px; font-size:19px; }
      .section-heading { display:flex; align-items:center; justify-content:space-between; margin:33px 0 16px; }.section-heading h2 { margin:0; color:#273a59; font-size:14px; }.section-heading p { margin:6px 0 0; color:#929db0; font-size:10px; }.tag { padding:6px 9px; border:1px solid #dfe6fa; border-radius:4px; color:#6279c6; background:#f6f8ff; font-size:8px; font-weight:600; letter-spacing:.08em; }
      .cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px; }.feature-card { position:relative; min-height:180px; padding:19px 18px 16px; border:1px solid #e9edf3; border-radius:10px; background:#fff; }.feature-icon { display:grid; width:33px; height:33px; place-items:center; margin-bottom:17px; border-radius:8px; font-size:15px; }.blue { color:#4668ce; background:#edf2ff; }.mint { color:#209b83; background:#e8f8f4; }.violet { color:#8b60c4; background:#f3edfc; }.card-kicker { position:absolute; top:23px; right:17px; color:#9aa5b6; font-size:8px; letter-spacing:.1em; }.feature-card h3 { margin:0; color:#344563; font-size:12px; }.feature-card p { min-height:31px; margin:7px 0 14px; color:#8995a8; font-size:10px; line-height:1.6; }.coming { color:#a0aabc; font-size:8px; font-weight:600; letter-spacing:.08em; }.coming span { margin-left:5px; color:#7189d6; font-size:13px; }.assistant { background:linear-gradient(135deg,#fff 0,#fbf9ff 100%); }
      .notice { display:flex; gap:12px; margin-top:21px; padding:15px 17px; border:1px solid #e8ecf5; border-radius:8px; background:#fff; }.notice-icon { display:grid; width:20px; height:20px; flex:0 0 20px; place-items:center; border-radius:50%; background:#eef2ff; color:#5772cc; font-family:serif; font-size:12px; font-weight:700; }.notice strong { color:#4c5c76; font-size:10px; }.notice p { margin:5px 0 0; color:#8c98aa; font-size:10px; line-height:1.6; }
      footer { margin-top:33px; color:#a0aaba; font-size:9px; } footer span { margin:0 5px; }
      @media(max-width:850px) { .shell { grid-template-columns:68px 1fr; }.sidebar { width:68px; padding:20px 12px; }.brand { padding:0 5px; }.brand>span:last-child,.side-label,.nav-item:not(.active) { display:none; }.nav-item { justify-content:center; margin-top:30px; padding:12px 0; font-size:0; }.side-bottom { justify-content:center; flex-wrap:wrap; }.user-info,.logout { display:none; }.main { grid-column:2; }.content { padding:25px 22px; }.topbar { padding:0 22px; } }
      @media(max-width:620px) { .cards { grid-template-columns:1fr; }.feature-card { min-height:160px; }.welcome { min-height:140px; padding:20px; }.welcome-art { width:75px; }.welcome-art::before { width:65px; height:65px; }.welcome-art span { font-size:38px; }.content { padding:20px 14px; }.topbar { padding:0 14px; } }
    `,
  ],
})
export class DashboardLayoutComponent {
  readonly role = input.required<'ADMIN' | 'TEACHER' | 'STUDENT'>();
  readonly roleLabel = computed(() => ({ ADMIN: 'Quản trị viên', TEACHER: 'Giảng viên', STUDENT: 'Học sinh' })[this.role()]);
  readonly greeting = computed(() => ({ ADMIN: 'Xin chào, quản trị viên', TEACHER: 'Xin chào, giảng viên', STUDENT: 'Xin chào, học sinh' })[this.role()]);
  readonly primaryTitle = computed(() => ({ ADMIN: 'Quản lý người dùng', TEACHER: 'Lớp học của tôi', STUDENT: 'Lớp học của tôi' })[this.role()]);
  readonly primaryDescription = computed(() => ({ ADMIN: 'Quản trị tài khoản và phân quyền hệ thống.', TEACHER: 'Theo dõi lớp học và quản lý nội dung giảng dạy.', STUDENT: 'Truy cập lớp học và theo dõi tiến độ học tập.' })[this.role()]);
  readonly secondaryTitle = computed(() => ({ ADMIN: 'Cấu hình hệ thống', TEACHER: 'Ngân hàng câu hỏi', STUDENT: 'Bài thi của tôi' })[this.role()]);
  readonly secondaryDescription = computed(() => ({ ADMIN: 'Thiết lập nền tảng và các tùy chọn chung.', TEACHER: 'Tạo và quản lý câu hỏi cho các lớp học.', STUDENT: 'Xem các bài kiểm tra và kết quả học tập.' })[this.role()]);
  readonly initials = computed(() => {
    const fullName = this.session.user()?.fullName ?? this.roleLabel();
    return fullName.split(' ').map((part) => part[0]).join('').slice(-2).toUpperCase();
  });

  constructor(readonly session: SessionService) {}
}

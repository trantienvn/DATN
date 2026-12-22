import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight, Bot, BookOpen, Info, LayoutDashboard, LucideAngularModule, Sparkles } from 'lucide-angular';
import { SessionService } from '../core/auth/session.service';
import type { UserRole } from '../core/auth/auth.models';

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  templateUrl: './dashboard-home.component.html',
  styleUrl: './dashboard-home.component.css',
})
export class DashboardHomeComponent {
  protected readonly ArrowRightIcon = ArrowRight;
  protected readonly BotIcon = Bot;
  protected readonly ManageIcon = LayoutDashboard;
  protected readonly StudyIcon = BookOpen;
  protected readonly InfoIcon = Info;
  protected readonly SparklesIcon = Sparkles;
  private readonly session = inject(SessionService);
  readonly role = computed<UserRole>(() => this.session.user()?.role ?? 'STUDENT');
  readonly greeting = computed(() => ({ ADMIN: 'Xin chào, quản trị viên', TEACHER: 'Xin chào, giảng viên', STUDENT: 'Xin chào, học sinh' })[this.role()]);
  readonly primaryTitle = computed(() => ({ ADMIN: 'Quản lý người dùng', TEACHER: 'Lớp học của tôi', STUDENT: 'Lớp học của tôi' })[this.role()]);
  readonly primaryDescription = computed(() => ({ ADMIN: 'Quản trị tài khoản và phân quyền hệ thống.', TEACHER: 'Theo dõi lớp học và quản lý nội dung giảng dạy.', STUDENT: 'Truy cập lớp học và theo dõi tiến độ học tập.' })[this.role()]);
  readonly secondaryTitle = computed(() => ({ ADMIN: 'Cấu hình hệ thống', TEACHER: 'Ngân hàng câu hỏi', STUDENT: 'Bài thi của tôi' })[this.role()]);
  readonly secondaryDescription = computed(() => ({ ADMIN: 'Thiết lập nền tảng và các tùy chọn chung.', TEACHER: 'Tạo và quản lý câu hỏi cho các lớp học.', STUDENT: 'Xem các bài kiểm tra và kết quả học tập.' })[this.role()]);
}

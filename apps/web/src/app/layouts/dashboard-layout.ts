import { isPlatformBrowser } from '@angular/common';
import { Component, computed, DestroyRef, HostListener, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Bot, ClipboardCheck, GraduationCap, LayoutDashboard, LogOut, LucideAngularModule, Users, X, type LucideIconData } from 'lucide-angular';
import { SessionService } from '../core/auth/session.service';

const NAV_STORAGE_KEY = 'icourses.navOpen';
const MOBILE_MEDIA_QUERY = '(max-width: 850px)';

interface NavItem {
  label: string;
  icon: LucideIconData;
  link: string[];
  exact: boolean;
}

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, LucideAngularModule],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.css',
})
export class DashboardLayoutComponent {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly session = inject(SessionService);

  protected readonly LogOutIcon = LogOut;
  protected readonly CloseIcon = X;

  readonly role = input.required<'ADMIN' | 'TEACHER' | 'STUDENT'>();
  readonly roleLabel = computed(() => ({ ADMIN: 'Quản trị viên', TEACHER: 'Giảng viên', STUDENT: 'Học sinh' })[this.role()]);
  readonly initials = computed(() => {
    const fullName = this.session.user()?.fullName ?? this.roleLabel();
    return fullName.split(' ').map((part) => part[0]).join('').slice(-2).toUpperCase();
  });

  readonly navItems = computed<NavItem[]>(() => {
    const prefix = this.role().toLowerCase();
    const items: NavItem[] = [
      { label: 'Tổng quan', icon: LayoutDashboard, link: ['/', prefix], exact: true },
    ];
    if (this.role() === 'ADMIN') {
      items.push({ label: 'Tài khoản', icon: Users, link: ['/', prefix, 'users'], exact: false });
    } else {
      items.push({ label: 'Lớp học', icon: GraduationCap, link: ['/', prefix, 'classrooms'], exact: false });
    }
    if (this.role() === 'TEACHER') {
      items.push({ label: 'Trợ lý AI', icon: Bot, link: ['/', prefix, 'ai-assistant'], exact: false });
    }
    if (this.role() === 'STUDENT') {
      items.push({ label: 'Bài thi', icon: ClipboardCheck, link: ['/', prefix, 'assignments'], exact: false });
    }
    return items;
  });

  readonly isMobile = signal(this.checkMobileViewport());
  readonly desktopNavOpen = signal(this.readDesktopPreference());
  readonly mobileNavOpen = signal(false);
  readonly isNavOpen = computed(() => (this.isMobile() ? this.mobileNavOpen() : this.desktopNavOpen()));
  readonly sectionLabel = signal(this.resolveBreadcrumb());

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.sectionLabel.set(this.resolveBreadcrumb());
        this.mobileNavOpen.set(false);
      });
  }

  @HostListener('window:resize')
  onResize(): void {
    const mobile = this.checkMobileViewport();
    this.isMobile.set(mobile);
    if (!mobile && this.mobileNavOpen()) {
      this.mobileNavOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.mobileNavOpen()) {
      this.mobileNavOpen.set(false);
    }
  }

  toggleNav(): void {
    if (this.isMobile()) {
      this.mobileNavOpen.update((open) => !open);
      return;
    }
    const next = !this.desktopNavOpen();
    this.desktopNavOpen.set(next);
    if (this.isBrowser) {
      localStorage.setItem(NAV_STORAGE_KEY, String(next));
    }
  }

  closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }

  private checkMobileViewport(): boolean {
    return this.isBrowser && window.matchMedia(MOBILE_MEDIA_QUERY).matches;
  }

  private readDesktopPreference(): boolean {
    if (!this.isBrowser) {
      return true;
    }
    return localStorage.getItem(NAV_STORAGE_KEY) !== 'false';
  }

  private resolveBreadcrumb(): string {
    let current: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let label = 'Tổng quan';
    while (current) {
      const candidate = current.data?.['breadcrumb'];
      if (typeof candidate === 'string' && candidate.length > 0) {
        label = candidate;
      }
      current = current.firstChild;
    }
    return label;
  }
}

import { isPlatformBrowser } from '@angular/common';
import { computed, Injectable, PLATFORM_ID, signal, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { map, Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { ApiResponse, LoginResponse, PublicUser, UserRole } from './auth.models';

const TOKEN_KEY = 'aoe.accessToken';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly tokenState = signal<string | null>(
    this.isBrowser ? sessionStorage.getItem(TOKEN_KEY) : null,
  );
  private readonly userState = signal<PublicUser | null>(null);

  readonly token = this.tokenState.asReadonly();
  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.tokenState() !== null);

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${environment.apiBaseUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(
        tap(({ data }) => {
          if (this.isBrowser) {
            sessionStorage.setItem(TOKEN_KEY, data.accessToken);
          }
          this.tokenState.set(data.accessToken);
          this.userState.set(data.user);
        }),
        map(({ data }) => data),
      );
  }

  loadCurrentUser(): Observable<PublicUser> {
    return this.http
      .get<ApiResponse<PublicUser>>(`${environment.apiBaseUrl}/auth/me`)
      .pipe(
        tap(({ data }) => this.userState.set(data)),
        map(({ data }) => data),
      );
  }

  navigateByRole(role: UserRole): void {
    const destination = {
      ADMIN: '/admin',
      TEACHER: '/teacher',
      STUDENT: '/student',
    }[role];
    void this.router.navigate([destination]);
  }

  logout(): void {
    this.tokenState.set(null);
    this.userState.set(null);
    if (this.isBrowser) {
      sessionStorage.removeItem(TOKEN_KEY);
    }
    void this.router.navigate(['/login']);
  }
}

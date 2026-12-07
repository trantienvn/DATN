import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import type { UserRole } from './auth.models';
import { SessionService } from './session.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);

  if (session.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

export const roleGuard: CanActivateFn = (route) => {
  const session = inject(SessionService);
  const router = inject(Router);
  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  const user = session.user();

  if (user && allowedRoles?.includes(user.role)) {
    return true;
  }

  if (session.isAuthenticated() && !user) {
    return session.loadCurrentUser().pipe(
      map((loadedUser) => {
        if (allowedRoles?.includes(loadedUser.role)) {
          return true;
        }
        return router.createUrlTree([
          { ADMIN: '/admin', TEACHER: '/teacher/classrooms', STUDENT: '/student/classrooms' }[loadedUser.role],
        ]);
      }),
    );
  }

  return router.createUrlTree(['/login']);
};

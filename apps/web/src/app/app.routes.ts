import type { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guards';
import { LoginComponent } from './features/login/login.component';
import { AdminLayoutComponent } from './layouts/admin/admin-layout.component';
import { TeacherLayoutComponent } from './layouts/teacher/teacher-layout.component';
import { StudentLayoutComponent } from './layouts/student/student-layout.component';
import { ClassroomsComponent } from './features/classrooms/classrooms.component';

export const appRoutes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
  },
  {
    path: 'teacher',
    component: TeacherLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TEACHER'] },
  },
  {
    path: 'teacher/classrooms',
    component: ClassroomsComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TEACHER'] },
  },
  {
    path: 'teacher/classrooms/:id',
    component: ClassroomsComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TEACHER'] },
  },
  {
    path: 'student',
    component: StudentLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['STUDENT'] },
  },
  {
    path: 'student/classrooms',
    component: ClassroomsComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['STUDENT'] },
  },
  {
    path: 'student/classrooms/:id',
    component: ClassroomsComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['STUDENT'] },
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];

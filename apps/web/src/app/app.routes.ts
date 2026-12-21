import type { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guards';
import { LoginComponent } from './features/login/login.component';
import { AdminLayoutComponent } from './layouts/admin/admin-layout.component';
import { TeacherLayoutComponent } from './layouts/teacher/teacher-layout.component';
import { StudentLayoutComponent } from './layouts/student/student-layout.component';
import { DashboardHomeComponent } from './layouts/dashboard-home.component';
import { ClassroomsComponent } from './features/classrooms/classrooms.component';
import { AiAssistantComponent } from './features/ai-assistant/ai-assistant.component';

export const appRoutes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: '', component: DashboardHomeComponent, data: { breadcrumb: 'Tổng quan' } },
      {
        path: 'users',
        loadComponent: () => import('./features/users/users.component').then(module => module.UsersComponent),
        data: { breadcrumb: 'Tài khoản' },
      },
    ],
  },
  {
    path: 'teacher',
    component: TeacherLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['TEACHER'] },
    children: [
      { path: '', component: DashboardHomeComponent, data: { breadcrumb: 'Tổng quan' } },
      { path: 'classrooms', component: ClassroomsComponent, data: { breadcrumb: 'Lớp học' } },
      { path: 'classrooms/:id', component: ClassroomsComponent, data: { breadcrumb: 'Chi tiết lớp học' } },
      { path: 'ai-assistant', component: AiAssistantComponent, data: { breadcrumb: 'Trợ lý AI' } },
    ],
  },
  {
    path: 'student',
    component: StudentLayoutComponent,
    canActivate: [authGuard, roleGuard],
    data: { roles: ['STUDENT'] },
    children: [
      { path: '', component: DashboardHomeComponent, data: { breadcrumb: 'Tổng quan' } },
      { path: 'classrooms', component: ClassroomsComponent, data: { breadcrumb: 'Lớp học' } },
      { path: 'classrooms/:id', component: ClassroomsComponent, data: { breadcrumb: 'Chi tiết lớp học' } },
      {
        path: 'assignments',
        loadComponent: () => import('./features/assignments/assignments.component').then(module => module.AssignmentsComponent),
        data: { breadcrumb: 'Bài thi' },
      },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: '**', redirectTo: 'login' },
];

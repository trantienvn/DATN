import { Component } from '@angular/core';
import { DashboardLayoutComponent } from '../dashboard-layout';

@Component({
  selector: 'app-teacher-layout',
  standalone: true,
  imports: [DashboardLayoutComponent],
  template: '<app-dashboard-layout [role]="\'TEACHER\'" />',
})
export class TeacherLayoutComponent {}

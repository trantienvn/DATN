import { Component } from '@angular/core';
import { DashboardLayoutComponent } from '../dashboard-layout';

@Component({
  selector: 'app-student-layout',
  standalone: true,
  imports: [DashboardLayoutComponent],
  template: '<app-dashboard-layout [role]="\'STUDENT\'" />',
})
export class StudentLayoutComponent {}

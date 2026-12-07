import { Component } from '@angular/core';
import { DashboardLayoutComponent } from '../dashboard-layout';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [DashboardLayoutComponent],
  template: '<app-dashboard-layout [role]="\'ADMIN\'" />',
})
export class AdminLayoutComponent {}

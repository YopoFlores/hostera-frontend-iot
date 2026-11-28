import { Routes } from '@angular/router';

/** Lazy-loaded routes of the Monitoring workspace. */
export const monitoringRoutes: Routes = [
  {
    path: '',
    title: 'Smart monitoring',
    loadComponent: () =>
      import('./views/monitoring-dashboard/monitoring-dashboard.component').then(
        (m) => m.MonitoringDashboardComponent,
      ),
  },
];

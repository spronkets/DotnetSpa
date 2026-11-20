import { Component } from '@angular/core';
import { RouterLink, type Routes } from '@angular/router';

@Component({
  imports: [RouterLink],
  template: '<h1>Page not found</h1><a routerLink="/dashboard">Back to dashboard</a>',
})
export class NotFoundComponent {}

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  { path: '**', component: NotFoundComponent },
];

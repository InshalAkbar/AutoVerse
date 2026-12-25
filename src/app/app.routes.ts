import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'AUTOVERSE — BEYOND THE LIMITS.',
    loadComponent: () =>
      import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full',
  },
];
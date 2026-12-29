import { Routes } from '@angular/router';
import { LESSONS } from './lessons';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: LESSONS[0].path },
  ...LESSONS.map(({ path, load, children }) => ({
    path,
    loadComponent: load,
    loadChildren: children,
  })),
  {
    path: 'labs',
    loadChildren: () => import('./labs/labs.routes').then((m) => m.labRoutes),
  },
];

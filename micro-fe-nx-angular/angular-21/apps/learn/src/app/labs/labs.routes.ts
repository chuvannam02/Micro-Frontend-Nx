import { Route, Routes } from '@angular/router';
import { LabPage as LabPageLoader } from './lab';
import { LabBrief } from './lab-brief';
import { LabList } from './lab-list';
import { LabPage } from './lab-page';
import { LABS } from './labs';

const load = (page: LabPageLoader): Partial<Route> =>
  typeof page === 'function'
    ? { loadComponent: page }
    : { loadChildren: page.routes };

/** Mọi thứ về lab nằm trong một phần tải trễ, bài học không phải tải theo. */
export const labRoutes: Routes = [
  { path: '', component: LabList },
  ...LABS.map((lab) => ({
    path: lab.path,
    component: LabPage,
    data: { lab },
    providers: lab.providers,
    children: [
      { path: '', component: LabBrief },
      { path: 'solution', ...load(lab.solution) },
      { path: 'my-work', ...load(lab.myWork) },
    ],
  })),
];

import { Routes } from '@angular/router';
import { SectionLayout } from '../../layout/section-layout';
import { PhotosPage } from './photos-page';
import { ReportsPage } from './reports-page';

/** Every page with a title is in the navigation of the section. */
export default [
  {
    path: '',
    component: SectionLayout,
    data: { section: 'Moderation' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'photos' },
      { path: 'photos', title: 'Photos', component: PhotosPage },
      { path: 'reports', title: 'Reports', component: ReportsPage },
    ],
  },
] satisfies Routes;

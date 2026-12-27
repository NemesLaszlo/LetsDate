import { Routes } from '@angular/router';
import { SectionLayout } from '../../layout/section-layout';
import { UsersPage } from './users-page';

/** Every page with a title is in the navigation of the section, as soon as there is more than one. */
export default [
  {
    path: '',
    component: SectionLayout,
    data: { section: 'Administration' },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'users' },
      { path: 'users', title: 'Users', component: UsersPage },
    ],
  },
] satisfies Routes;

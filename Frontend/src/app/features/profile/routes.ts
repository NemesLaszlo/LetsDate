import { Routes } from '@angular/router';
import { canLeaveGuard } from '../../core/guards';
import { ProfilePage } from './profile-page';

export default [
  { path: '', title: 'Your profile', component: ProfilePage, canDeactivate: [canLeaveGuard] },
] satisfies Routes;

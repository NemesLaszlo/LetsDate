import { Routes } from '@angular/router';
import place from '@material-symbols/svg-400/outlined/location_on.svg';
import filter from '@material-symbols/svg-400/outlined/tune.svg';
import { provideIcons } from '../../shared/icons';
import { MemberPage } from './member-page';
import { MembersPage } from './members-page';

export default [
  {
    path: '',
    providers: [provideIcons({ filter, place })],
    children: [
      { path: '', pathMatch: 'full', title: 'Members', component: MembersPage },
      // Its title is the name of the member.
      { path: ':id', component: MemberPage },
    ],
  },
] satisfies Routes;

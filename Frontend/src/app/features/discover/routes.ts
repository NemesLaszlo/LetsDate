import { Routes } from '@angular/router';
import pass from '@material-symbols/svg-400/outlined/close.svg';
import filter from '@material-symbols/svg-400/outlined/tune.svg';
import undo from '@material-symbols/svg-400/outlined/undo.svg';
import { provideIcons } from '../../shared/icons';
import { DiscoverPage } from './discover-page';

export default [
  {
    path: '',
    title: 'Discover',
    component: DiscoverPage,
    providers: [provideIcons({ filter, pass, undo })],
  },
] satisfies Routes;

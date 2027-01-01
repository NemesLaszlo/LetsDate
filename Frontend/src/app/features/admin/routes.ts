import { AreaPageRoute, areaRoutes } from '../../layout/area-routes';
import { administration } from '../../layout/areas';

const placeholder: AreaPageRoute = {
  loadComponent: () => import('../../layout/placeholder-page').then((m) => m.PlaceholderPage),
};

export default areaRoutes(administration, {
  users: { loadComponent: () => import('./users-page').then((m) => m.UsersPage) },
  audit: placeholder,
  errors: placeholder,
  logs: placeholder,
  status: placeholder,
  questions: placeholder,
  settings: placeholder,
});

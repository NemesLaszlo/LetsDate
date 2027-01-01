import { AreaPageRoute, areaRoutes } from '../../layout/area-routes';
import { moderation } from '../../layout/areas';

const placeholder: AreaPageRoute = {
  loadComponent: () => import('../../layout/placeholder-page').then((m) => m.PlaceholderPage),
};

export default areaRoutes(moderation, {
  photos: { loadComponent: () => import('./photos-page').then((m) => m.PhotosPage) },
  reports: placeholder,
  members: placeholder,
});

import { Route, Routes } from '@angular/router';
import { forbiddenPage, permissionGuard, withUser } from '../core/guards';
import { AreaLayout } from './area-layout';
import { Area, firstOpenPage } from './areas';

/** What a page shows: one component, or `children` when it has pages of its own, such as a list and its details. */
export type AreaPageRoute = Pick<Route, 'children' | 'loadComponent'>;

/**
 * The routes of an area, each behind the permission of its page. The address of the area itself leads to the first page that
 * the person may open. It does not compile while `pages` misses one of them.
 */
export function areaRoutes<A extends Area>(
  area: A,
  pages: Record<A['pages'][number]['path'], AreaPageRoute>,
): Routes {
  const contents: Record<string, AreaPageRoute> = pages;
  const toFirstPage = withUser((user, router) => {
    const first = firstOpenPage(user, [area]);
    return first ? router.createUrlTree([first]) : forbiddenPage(router);
  });
  return [
    {
      path: '',
      component: AreaLayout,
      data: { area },
      children: [
        { path: '', pathMatch: 'full', canActivate: [toFirstPage], children: [] },
        ...area.pages.map(({ path, title, permission }) => ({
          path,
          title,
          canActivate: [permissionGuard(permission)],
          ...contents[path],
        })),
      ],
    },
  ];
}

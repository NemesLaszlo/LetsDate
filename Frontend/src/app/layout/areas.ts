import { SignedInUser } from '../api/account-api';
import { Permission } from '../core/permissions';
import { IconName } from '../shared/icons';

export interface AreaPage {
  /** Below the path of the area. */
  path: string;
  title: string;
  /** Whoever holds it may open the page, directly or through a permission that includes it. */
  permission: Permission;
}

/** A group of pages for people with special permissions, behind one entry in the menu of the own picture. */
export interface Area {
  path: string;
  title: string;
  icon: IconName;
  pages: readonly AreaPage[];
}

// Each page is one entry here, and its component is in the routes of the feature (see area-routes.ts). The guards, the menus
// and the first page of each person follow from the entry.

export const administration = {
  path: '/admin',
  title: 'Administration',
  icon: 'admin',
  pages: [
    { path: 'users', title: 'Users', permission: 'UserReader' },
    { path: 'audit', title: 'Audit', permission: 'AuditReader' },
    { path: 'errors', title: 'API errors', permission: 'ErrorAuditReader' },
    { path: 'logs', title: 'Log files', permission: 'LogFilesReader' },
    { path: 'status', title: 'Status', permission: 'StatusReader' },
    { path: 'questions', title: 'Questions and interests', permission: 'ProfileCatalogAdmin' },
    { path: 'settings', title: 'Settings', permission: 'SuperAdmin' },
  ],
} as const satisfies Area;

export const moderation = {
  path: '/moderation',
  title: 'Moderation',
  icon: 'moderation',
  pages: [
    { path: 'photos', title: 'Photos', permission: 'PhotoModerator' },
    { path: 'reports', title: 'Reports', permission: 'Moderator' },
    { path: 'members', title: 'Members', permission: 'Moderator' },
  ],
} as const satisfies Area;

export const areas: readonly Area[] = [administration, moderation];

export function openPages(area: Area, user: SignedInUser | null): AreaPage[] {
  return area.pages.filter(({ permission }) => user?.permissions.includes(permission));
}

/** The address of the first page of these areas that the user may open. */
export function firstOpenPage(
  user: SignedInUser | null,
  among: readonly Area[] = areas,
): string | undefined {
  return among.flatMap((area) =>
    openPages(area, user).map(({ path }) => `${area.path}/${path}`),
  )[0];
}

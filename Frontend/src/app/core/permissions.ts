/** The headings in the list of permissions, in the order in which they are shown. */
export const permissionGroups = ['Accounts', 'Monitoring', 'Members'] as const;

export interface PermissionText {
  group: (typeof permissionGroups)[number];
  name: string;
  /** What it allows, in one sentence. */
  text: string;
}

/**
 * Every permission of the application, with its name for people. A new one is one more entry here; the guards, the menus and
 * the list of checkboxes know it from then on. Only the server knows which permission includes which others.
 */
const texts = {
  Public: {
    group: 'Accounts',
    name: 'Basic access',
    text: 'Use every page that needs no other permission, as everybody can.',
  },
  UserReader: {
    group: 'Accounts',
    name: 'See users',
    text: 'Open the page Users with all accounts and their permissions.',
  },
  UserAdmin: {
    group: 'Accounts',
    name: 'Manage users',
    text: 'Disable, enable and delete accounts that have only basic access, and create links for a new password.',
  },
  SuperAdmin: {
    group: 'Accounts',
    name: 'Administrator',
    text: 'Do everything, also what nobody else can: give permissions and change the settings.',
  },
  AuditReader: {
    group: 'Monitoring',
    name: 'Audit',
    text: 'Open and export the audit, which says who changed what.',
  },
  ErrorAuditReader: {
    group: 'Monitoring',
    name: 'API errors',
    text: 'Open and export the list of requests that failed.',
  },
  LogFilesReader: {
    group: 'Monitoring',
    name: 'Log files',
    text: 'Open the log files of the server.',
  },
  StatusReader: {
    group: 'Monitoring',
    name: 'Status',
    text: 'See whether the server and everything it needs are working.',
  },
  PhotoModerator: {
    group: 'Members',
    name: 'Approve photos',
    text: 'Approve and reject the photos of members.',
  },
  Moderator: {
    group: 'Members',
    name: 'Moderator',
    text: 'Handle reports, approve photos, clear texts and suspend members.',
  },
  ProfileCatalogAdmin: {
    group: 'Members',
    name: 'Questions and interests',
    text: 'Edit the questions and interests that members can choose for their profile.',
  },
} satisfies Record<string, PermissionText>;

export type Permission = keyof typeof texts;

/** Everybody who is signed in has it. */
export const everybody: Permission = 'Public';

/** Undefined for a permission that the server knows and this file does not. */
export function permissionText(permission: string): PermissionText | undefined {
  return (texts as Partial<Record<string, PermissionText>>)[permission];
}

export function permissionName(permission: string): string {
  return permissionText(permission)?.name ?? permission;
}

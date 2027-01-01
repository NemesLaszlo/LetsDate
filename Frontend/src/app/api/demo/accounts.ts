import type { Permission } from '../../core/permissions';
import { UserAccount } from '../users-api';
import { me, others, portraitOf } from './people';
import { stored } from './permissions';

interface DemoAccount extends UserAccount {
  permissions: Permission[];
  hasProfile: boolean;
}

/** An account for each kind of work, without a dating profile. Signing in with its name shows what this permission opens. */
const staff: [userName: string, permission: Permission][] = [
  ['support', 'UserAdmin'],
  ['user.reader', 'UserReader'],
  ['auditor', 'AuditReader'],
  ['error.reader', 'ErrorAuditReader'],
  ['log.reader', 'LogFilesReader'],
  ['operator', 'StatusReader'],
  ['photo.team', 'PhotoModerator'],
  ['moderator', 'Moderator'],
  ['editor', 'ProfileCatalogAdmin'],
];

const given = new Map<string, Permission[]>([
  ['anna', ['SuperAdmin']],
  ['klara', ['Moderator']],
  ...staff.map(([userName, permission]): [string, Permission[]] => [userName, [permission]]),
]);

export function accounts(): DemoAccount[] {
  const [mine, ...members] = [me, ...others].map((person) => ({
    id: person.id,
    userName: person.userName,
    displayName: person.knownAs,
    photoUrl: portraitOf(person),
    hasProfile: true,
  }));
  const withoutProfile = staff.map(([userName], index) => ({
    id: `s${index + 1}`,
    userName,
    displayName: userName,
    photoUrl: null,
    hasProfile: false,
  }));
  return [mine, ...withoutProfile, ...members].map((account) => ({
    ...account,
    permissions: given.get(account.userName) ?? [],
  }));
}

export function accountOf(userName: string): DemoAccount | undefined {
  return accounts().find((one) => one.userName === userName);
}

export function give(userName: string, permissions: readonly string[]): void {
  given.set(userName, stored(permissions));
}

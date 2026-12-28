import { Permission } from '../../core/permissions';
import { PermissionInfo } from '../users-api';

/** What each permission includes directly, in the order of the server. */
const direct: [name: Permission, includes: Permission[]][] = [
  ['Public', []],
  ['UserReader', ['Public']],
  ['UserAdmin', ['UserReader']],
  ['AuditReader', ['Public']],
  ['ErrorAuditReader', ['Public']],
  ['LogFilesReader', ['Public']],
  ['StatusReader', ['Public']],
  ['PhotoModerator', ['Public']],
  ['Moderator', ['PhotoModerator']],
  ['ProfileCatalogAdmin', ['Public']],
];
const names: Permission[] = [...direct.map(([name]) => name), 'SuperAdmin'];

function allIncluded(permission: Permission): Permission[] {
  if (permission === 'SuperAdmin') return names.filter((name) => name !== 'SuperAdmin');
  const includes = direct.find(([name]) => name === permission)?.[1] ?? [];
  const all = includes.flatMap((one) => [one, ...allIncluded(one)]);
  return names.filter((name) => all.includes(name));
}

export const permissionInfos: PermissionInfo[] = names.map((name) => ({
  name,
  includes: allIncluded(name),
}));

/** Everything that somebody with these permissions may do, as the server tells the signed-in user. */
export function held(given: readonly Permission[]): string[] {
  const all = ['Public', ...given, ...given.flatMap(allIncluded)];
  return names.filter((name) => all.includes(name));
}

/** What the server stores: not what another permission of the list includes, and not what everybody has. */
export function stored(given: readonly string[]): Permission[] {
  const chosen = names.filter((name) => given.includes(name) && name !== 'Public');
  const included = chosen.flatMap(allIncluded);
  return chosen.filter((name) => !included.includes(name));
}

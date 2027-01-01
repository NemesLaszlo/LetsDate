import { PermissionInfo } from '../../api/users-api';

// `all` is the list of the server. Its `includes` name every included permission, also those through several steps.

/** These permissions and everything that they include, in the order of the server. */
export function withIncluded(chosen: readonly string[], all: readonly PermissionInfo[]): string[] {
  return all
    .map(({ name }) => name)
    .filter(
      (name) =>
        chosen.includes(name) ||
        all.some((one) => chosen.includes(one.name) && one.includes.includes(name)),
    );
}

/** Takes a permission away, and with it those that include it, because they would give it back. */
export function without(
  chosen: readonly string[],
  taken: string,
  all: readonly PermissionInfo[],
): string[] {
  const includesTaken = (name: string) =>
    all.some((one) => one.name === name && one.includes.includes(taken));
  return chosen.filter((name) => name !== taken && !includesTaken(name));
}

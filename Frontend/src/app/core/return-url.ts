/** The page to go to after signing in. Only a path of this application counts, never another site. */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value) return '/members';
  try {
    const url = new URL(value, location.origin);
    const samePlace = url.origin === location.origin && value.startsWith('/');
    return samePlace ? url.pathname + url.search + url.hash : '/members';
  } catch {
    return '/members';
  }
}

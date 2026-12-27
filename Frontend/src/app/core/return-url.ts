import { homePath } from './app-info';

/**
 * The page to go to after signing in. Only a path of this application counts, never another site. The result is checked and
 * not only the input: the browser shortens "/.//evil.example" to "//evil.example", and that is the address of another site.
 */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value?.startsWith('/')) return homePath;
  try {
    const url = new URL(value, location.origin);
    const path = url.pathname + url.search + url.hash;
    const staysHere = url.origin === location.origin && !/^\/[/\\]/.test(path);
    return staysHere ? path : homePath;
  } catch {
    return homePath;
  }
}

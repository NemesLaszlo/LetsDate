import { Injectable } from '@angular/core';

const prefix = 'letsdate.account.';

/**
 * What the browser remembers for the signed-in account from one visit to the next. `Session` forgets all of it as soon as
 * nobody is signed in, because somebody else may use the same browser.
 */
@Injectable({ providedIn: 'root' })
export class AccountMemory {
  /** Undefined when there is nothing. The caller checks what is in it, because people can change it. */
  read(userId: string, name: string): object | undefined {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key(userId, name)) ?? 'null');
      return typeof value === 'object' && value !== null ? value : undefined;
    } catch {
      return undefined;
    }
  }

  write(userId: string, name: string, value: object): void {
    try {
      localStorage.setItem(key(userId, name), JSON.stringify(value));
    } catch {
      // A browser that stores nothing starts every visit anew.
    }
  }

  forget(): void {
    try {
      Object.keys(localStorage)
        .filter((one) => one.startsWith(prefix))
        .forEach((one) => localStorage.removeItem(one));
    } catch {
      // It has stored nothing either.
    }
  }
}

function key(userId: string, name: string): string {
  return `${prefix}${userId}.${name}`;
}

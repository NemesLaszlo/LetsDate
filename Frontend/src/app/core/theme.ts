import { DOCUMENT, inject, Injectable, signal } from '@angular/core';

export type ThemeChoice = 'system' | 'light' | 'dark';
const key = 'letsdate.theme';

/** Light or dark: as the system says, or as chosen here. The colors are in src/theme/_tokens.scss. */
@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly document = inject(DOCUMENT);
  private readonly current = signal<ThemeChoice>(this.read());
  readonly choice = this.current.asReadonly();

  constructor() {
    this.apply(this.current());
  }

  choose(choice: ThemeChoice): void {
    this.current.set(choice);
    this.apply(choice);
    try {
      localStorage.setItem(key, choice);
    } catch {
      // A browser that stores nothing still changes the theme until the page is closed.
    }
  }

  private apply(choice: ThemeChoice): void {
    const root = this.document.documentElement;
    if (choice === 'system') delete root.dataset['theme'];
    else root.dataset['theme'] = choice;
  }

  private read(): ThemeChoice {
    try {
      const value = localStorage.getItem(key);
      return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
      return 'system';
    }
  }
}

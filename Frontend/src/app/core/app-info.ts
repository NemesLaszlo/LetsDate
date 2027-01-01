import { Injectable, signal } from '@angular/core';

/** The page where people start, and where they get to when an address leads nowhere. */
export const homePath = '/discover';

/** What the application is called. Titles, texts and the bar read it here, because administrators can change it. */
@Injectable({ providedIn: 'root' })
export class AppInfo {
  readonly name = signal('LetsDate');
  /** The address of the picture next to the name. */
  readonly logo = signal('favicon.svg');
}

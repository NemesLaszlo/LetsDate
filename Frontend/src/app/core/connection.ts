import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';

export type ConnectionState = 'connected' | 'reconnecting' | 'offline';

/**
 * Whether the application reaches the server. Today it knows only whether the browser has a network. The chat connection
 * will report its state here with `report`, so that every page reads it from one place.
 */
@Injectable({ providedIn: 'root' })
export class Connection {
  private readonly hub = signal<ConnectionState>('connected');
  private readonly network = signal(true);

  readonly state = computed<ConnectionState>(() => (this.network() ? this.hub() : 'offline'));

  constructor() {
    const window = inject(DOCUMENT).defaultView;
    if (!window) return;
    const update = () => this.network.set(window.navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    });
  }

  report(state: ConnectionState): void {
    this.hub.set(state);
  }
}

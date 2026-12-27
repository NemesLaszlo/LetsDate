import { Component, computed, DOCUMENT, inject, input, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { Connection } from '../../core/connection';
import { safeReturnUrl } from '../../core/return-url';
import { StatePanel } from '../../shared/states/state-panel';

/** Shown when the application cannot start, because the server does not answer, or a page cannot be loaded. */
@Component({
  selector: 'app-server-error-page',
  imports: [MatButton, StatePanel],
  template: `
    <section class="panel">
      <h1 class="visually-hidden">Server error</h1>
      <app-state-panel
        [icon]="offline() ? 'offline' : 'error'"
        [heading]="heading()"
        [text]="text()"
      >
        <button matButton="outlined" type="button" [disabled]="trying()" (click)="retry()">
          Try again
        </button>
      </app-state-panel>
    </section>
  `,
})
export class ServerErrorPage {
  private readonly document = inject(DOCUMENT);
  private readonly connection = inject(Connection);
  readonly returnUrl = input<string>();
  protected readonly trying = signal(false);

  protected readonly offline = computed(() => this.connection.state() === 'offline');
  protected readonly heading = computed(() =>
    this.offline() ? 'You are offline' : 'The server does not answer',
  );
  protected readonly text = computed(() =>
    this.offline() ? 'Check your connection and try again.' : 'Try again in a few minutes.',
  );

  /** Loads the whole application again, because its files may be what is missing. Without a server, this page stays. */
  protected async retry(): Promise<void> {
    this.trying.set(true);
    try {
      await fetch(this.document.baseURI, { method: 'HEAD', cache: 'no-store' });
      this.document.location.assign(safeReturnUrl(this.returnUrl()));
    } catch {
      this.trying.set(false);
    }
  }
}

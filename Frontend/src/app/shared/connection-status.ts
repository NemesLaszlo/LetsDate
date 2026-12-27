import { Component, inject } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { Connection } from '../core/connection';

/** Says when the application does not reach the server. While all is well, it shows nothing. */
@Component({
  selector: 'app-connection-status',
  imports: [MatIcon],
  template: `
    @switch (connection.state()) {
      @case ('offline') {
        <span class="small"><mat-icon svgIcon="offline" />Offline</span>
      }
      @case ('reconnecting') {
        <span class="small"><mat-icon svgIcon="refresh" />Reconnecting</span>
      }
    }
  `,
  styles: `
    span {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      padding: 0.25rem 0.625rem;
      border-radius: 8px;
      background: var(--mat-sys-surface-variant);
      color: var(--mat-sys-on-surface);
    }
    mat-icon {
      width: 18px;
      height: 18px;
    }
  `,
  host: { role: 'status' },
})
export class ConnectionStatus {
  protected readonly connection = inject(Connection);
}

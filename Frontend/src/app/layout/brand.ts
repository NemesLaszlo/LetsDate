import { Component, inject } from '@angular/core';
import { AppInfo } from '../core/app-info';

/** The picture and the name of the application. */
@Component({
  selector: 'app-brand',
  template: `
    <img [src]="info.logo()" alt="" height="26" />
    <span>{{ info.name() }}</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.625rem;
      font-weight: 600;
      color: var(--mat-sys-on-surface);
    }
  `,
})
export class Brand {
  protected readonly info = inject(AppInfo);
}

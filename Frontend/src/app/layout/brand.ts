import { Component } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `
    <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
      <rect width="32" height="32" rx="7" />
      <path d="M8 8h4v12h7v4H8z" />
      <circle cx="22" cy="11" r="3" />
    </svg>
    <span>LetsDate</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 0.625rem;
      font-weight: 600;
      color: var(--mat-sys-on-surface);
    }
    rect {
      fill: var(--app-brand);
    }
    path,
    circle {
      fill: #fff;
    }
  `,
})
export class Brand {}

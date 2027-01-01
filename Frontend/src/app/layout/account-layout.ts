import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Brand } from './brand';

/** The frame of the pages before the application: sign in, register, first setup, complete the profile. */
@Component({
  selector: 'app-account-layout',
  imports: [Brand, RouterOutlet],
  template: `
    <header><app-brand /></header>
    <main id="main" tabindex="-1"><router-outlet /></main>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 28rem);
      justify-content: center;
      align-content: start;
      gap: 1.25rem;
      min-height: 100dvh;
      padding: 1.5rem 1rem 2.5rem;
    }
    @media (min-width: 720px) {
      :host {
        padding-top: 4rem;
      }
    }
  `,
})
export class AccountLayout {}

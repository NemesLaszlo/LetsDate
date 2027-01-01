import { Component, computed, input, output } from '@angular/core';
import { SignInProvider } from '../../api/account-api';

const names: Record<SignInProvider, string> = { microsoft: 'Microsoft', google: 'Google' };

/**
 * "Sign in with Google", as the providers want it: their logo without a change, these words, and their colors.
 * https://developers.google.com/identity/branding-guidelines
 * https://learn.microsoft.com/entra/identity-platform/howto-add-branding-in-apps
 */
@Component({
  selector: 'app-provider-button',
  template: `
    <button type="button" [class]="provider()" [disabled]="disabled()" (click)="pressed.emit()">
      <img [src]="'sign-in/' + provider() + '.svg'" alt="" width="20" height="20" />
      Sign in with {{ name() }}
    </button>
  `,
  styles: `
    :host {
      display: grid;
    }
    button {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.75rem;
      height: 44px;
      padding: 0 0.75rem;
      border: 1px solid;
      border-radius: 8px;
      font: inherit;
      font-size: 0.9375rem;
      font-weight: 600;
      cursor: pointer;

      &:disabled {
        opacity: 0.6;
        cursor: default;
      }
    }
    .microsoft {
      background: var(--app-microsoft);
      border-color: var(--app-microsoft-edge);
      color: var(--app-microsoft-text);
    }
    .google {
      background: var(--app-google);
      border-color: var(--app-google-edge);
      color: var(--app-google-text);
    }
  `,
})
export class ProviderButton {
  readonly provider = input.required<SignInProvider>();
  readonly disabled = input(false);
  readonly pressed = output();
  protected readonly name = computed(() => names[this.provider()]);
}

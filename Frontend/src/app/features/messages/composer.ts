import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { Component, computed, output, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';

/** Where a message is written. Enter sends, Shift and Enter start a new line. */
@Component({
  selector: 'app-composer',
  imports: [CdkTextareaAutosize, MatFormField, MatIcon, MatIconButton, MatInput, MatLabel],
  template: `
    <form (submit)="send($event)">
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Message</mat-label>
        <textarea
          matInput
          cdkTextareaAutosize
          cdkAutosizeMinRows="1"
          cdkAutosizeMaxRows="6"
          maxlength="2000"
          [value]="text()"
          (input)="text.set($any($event.target).value)"
          (keydown.enter)="enter($event)"
        ></textarea>
      </mat-form-field>
      <button
        matIconButton
        type="submit"
        aria-label="Send"
        disabledInteractive
        [disabled]="!canSend()"
      >
        <mat-icon svgIcon="send" />
      </button>
    </form>
  `,
  styles: `
    :host {
      display: block;
      border-top: 1px solid var(--mat-sys-outline-variant);
      padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
    }
    form {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: end;
      gap: 0.5rem;
    }
    button {
      height: 48px;
      width: 48px;
      background: var(--app-action);
      color: var(--app-on-action);
    }
    button[aria-disabled='true'] {
      background: var(--mat-sys-surface-variant);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Composer {
  readonly written = output<string>();
  protected readonly text = signal('');
  protected readonly canSend = computed(() => this.text().trim().length > 0);

  protected enter(event: Event): void {
    const key = event as KeyboardEvent;
    // While a character is being composed (Japanese, for example), Enter only accepts it.
    if (key.shiftKey || key.isComposing) return;
    this.send(event);
  }

  protected send(event: Event): void {
    event.preventDefault();
    if (!this.canSend()) return;
    this.written.emit(this.text().trim());
    this.text.set('');
  }
}

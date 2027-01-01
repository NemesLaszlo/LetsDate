import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import type { Resource } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { AppError, toAppError } from '../../core/http/app-error';
import { Loading } from './loading';
import { StatePanel } from './state-panel';

const headings: Partial<Record<AppError['kind'], [string, string]>> = {
  offline: ['No connection to the server', 'offline'],
  notFound: ['Not found', 'search'],
  forbidden: ['No permission', 'error'],
  unavailable: ['Not available at the moment', 'error'],
};

/**
 * What a page shows while it has no data: loading, the error, or that the server cannot be reached.
 *
 *     <app-load-state [of]="members" />
 *     @if (members.hasValue()) { ... }
 */
@Component({
  selector: 'app-load-state',
  imports: [Loading, MatButton, StatePanel],
  template: `
    @if (error(); as failed) {
      <app-state-panel
        role="alert"
        [heading]="failed.heading"
        [text]="failed.text"
        [icon]="failed.icon"
      >
        @if (failed.canRetry) {
          <button matButton="outlined" type="button" (click)="retry()">Try again</button>
        }
      </app-state-panel>
    } @else if (of().isLoading() && !of().hasValue() && !hasOld()) {
      <app-loading />
    }
  `,
  // With nothing to say, it takes no place, also not in a grid with gaps.
  styles: ':host:empty { display: none; }',
})
export class LoadState {
  readonly of = input.required<Resource<unknown> & { reload(): boolean }>();

  /** An older value is still on the page while the next one loads (see `lastValue`). */
  readonly hasOld = input(false, { transform: booleanAttribute });

  /** Somebody pressed "Try again", for whatever else the page has to load once more. */
  readonly retried = output();

  protected readonly error = computed(() => {
    const thrown = this.of().error();
    if (!thrown) return null;
    const { kind, text } = toAppError(thrown);
    const [heading, icon] = headings[kind] ?? ['This page could not be loaded', 'error'];
    return {
      heading,
      icon,
      text,
      canRetry: kind !== 'notFound' && kind !== 'forbidden',
    };
  });

  protected retry(): void {
    this.of().reload();
    this.retried.emit();
  }
}

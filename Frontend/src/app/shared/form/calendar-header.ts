import { Component } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCalendarHeader } from '@angular/material/datepicker';
import { MatIcon } from '@angular/material/icon';

/**
 * The top of every calendar. That of Material names its button "Choose month and year", without the text that is visible on
 * it, so somebody who controls the browser by voice cannot press what they read (WCAG 2.5.3).
 */
@Component({
  selector: 'app-calendar-header',
  imports: [MatButton, MatIcon, MatIconButton],
  template: `
    <button
      matButton
      type="button"
      [attr.aria-label]="periodButtonText + ', ' + periodButtonLabel"
      (click)="currentPeriodClicked()"
    >
      {{ periodButtonText }}
    </button>
    <button
      matIconButton
      type="button"
      disabledInteractive
      [disabled]="!previousEnabled()"
      [attr.aria-label]="prevButtonLabel"
      (click)="previousClicked()"
    >
      <mat-icon svgIcon="previous" />
    </button>
    <button
      matIconButton
      type="button"
      disabledInteractive
      [disabled]="!nextEnabled()"
      [attr.aria-label]="nextButtonLabel"
      (click)="nextClicked()"
    >
      <mat-icon svgIcon="next" />
    </button>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      padding: 0.5rem 0.5rem 0;
    }
    button:first-child {
      margin-right: auto;
    }
  `,
})
export class CalendarHeader extends MatCalendarHeader<Date> {}

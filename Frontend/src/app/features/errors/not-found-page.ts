import { Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { homePath } from '../../core/app-info';
import { StatePanel } from '../../shared/states/state-panel';

@Component({
  selector: 'app-not-found-page',
  imports: [MatButton, RouterLink, StatePanel],
  template: `
    <h1 class="visually-hidden">Not found</h1>
    <app-state-panel
      heading="This page does not exist"
      text="The address may be wrong, or the page was removed."
    >
      <a matButton="outlined" [routerLink]="homePath">Go to the start page</a>
    </app-state-panel>
  `,
})
export class NotFoundPage {
  protected readonly homePath = homePath;
}

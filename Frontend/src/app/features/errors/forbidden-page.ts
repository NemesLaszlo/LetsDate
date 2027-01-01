import { Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { homePath } from '../../core/app-info';
import { StatePanel } from '../../shared/states/state-panel';

@Component({
  selector: 'app-forbidden-page',
  imports: [MatButton, RouterLink, StatePanel],
  template: `
    <h1 class="visually-hidden">No permission</h1>
    <app-state-panel
      heading="You may not open this"
      text="Your account does not have the permission for this page. An administrator can give it to you."
      icon="error"
    >
      <a matButton="outlined" [routerLink]="homePath">Go to the start page</a>
    </app-state-panel>
  `,
})
export class ForbiddenPage {
  protected readonly homePath = homePath;
}

import { Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { StatePanel } from '../../shared/states/state-panel';

/** One member at a time, with "Like" and "Pass". For now it only has its place; when it is built, it becomes the start page. */
@Component({
  selector: 'app-discover-page',
  imports: [MatButton, RouterLink, StatePanel],
  template: `
    <h1>Discover</h1>
    <app-state-panel heading="Nobody new right now" text="All members are in the list.">
      <a matButton="outlined" routerLink="/members">Look at members</a>
    </app-state-panel>
  `,
})
export class DiscoverPage {}

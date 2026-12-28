import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StatePanel } from '../shared/states/state-panel';

/** Stands for a page that is not built yet. Its address, its permission and its entry in the menus already work. */
@Component({
  selector: 'app-placeholder-page',
  imports: [StatePanel],
  template: `
    <h1>{{ title }}</h1>
    <app-state-panel heading="Not ready yet" text="This page is still being built." />
  `,
})
export class PlaceholderPage {
  protected readonly title = inject(ActivatedRoute).snapshot.title;
}

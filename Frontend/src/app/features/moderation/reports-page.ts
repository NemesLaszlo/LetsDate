import { Component } from '@angular/core';
import { StatePanel } from '../../shared/states/state-panel';

/** What members reported. For now it only has its place. */
@Component({
  selector: 'app-reports-page',
  imports: [StatePanel],
  template: `
    <h1>Reports</h1>
    <app-state-panel heading="No open reports" />
  `,
})
export class ReportsPage {}

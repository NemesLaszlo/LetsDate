import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PageFocus } from './core/page-focus';
import { Theme } from './core/theme';
import { VisibleArea } from './core/visible-area';
import { registerIcons } from './shared/icons';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {
  constructor() {
    registerIcons();
    // Applies the chosen colors, also on the pages without a user menu.
    inject(Theme);
    inject(PageFocus).start();
    inject(VisibleArea);
  }
}

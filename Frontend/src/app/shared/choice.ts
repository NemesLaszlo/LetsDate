import { booleanAttribute, Directive, inject, input } from '@angular/core';
import { MatMenuItem } from '@angular/material/menu';

/** One of several choices in a menu: `<button mat-menu-item appChoice [chosen]="…">`. The chosen one gets a check mark. */
@Directive({
  selector: '[mat-menu-item][appChoice]',
  host: { class: 'choice', '[attr.aria-checked]': 'chosen()' },
})
export class ChoiceItem {
  readonly chosen = input.required({ transform: booleanAttribute });

  constructor() {
    // The item writes its role by itself, so the attribute alone would be replaced.
    inject(MatMenuItem).role = 'menuitemradio';
  }
}

import { booleanAttribute, Component, input } from '@angular/core';
import { Picture } from './picture';

/** The small round picture of a person next to the name. */
@Component({
  selector: 'app-avatar',
  imports: [Picture],
  template: `
    <app-picture [url]="photoUrl()" [name]="name()" />
    @if (online()) {
      <span class="online" role="img" aria-label="Online"></span>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: inline-block;
      flex: none;
      width: var(--avatar-size);
      height: var(--avatar-size);
    }
    app-picture {
      border-radius: 50%;
    }
    .online {
      position: absolute;
      right: 0;
      bottom: 0;
      width: max(10px, 24%);
      height: max(10px, 24%);
      border-radius: 50%;
      background: var(--app-online);
      border: 2px solid var(--mat-sys-surface);
    }
  `,
  host: { '[style.--avatar-size.px]': 'size()' },
})
export class Avatar {
  readonly name = input.required<string>();
  readonly photoUrl = input<string | null>(null);
  readonly online = input(false, { transform: booleanAttribute });
  readonly size = input(40);
}

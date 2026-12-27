import { booleanAttribute, Component, computed, input } from '@angular/core';

/** The photo of a person, or the first letter of the name. The name is always written next to it, so the photo has no text. */
@Component({
  selector: 'app-avatar',
  template: `
    @if (photoUrl(); as url) {
      <img [src]="url" alt="" />
    } @else {
      <span class="letter" aria-hidden="true">{{ letter() }}</span>
    }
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
    img,
    .letter {
      width: 100%;
      height: 100%;
      border-radius: 50%;
    }
    .letter {
      display: grid;
      place-items: center;
      background: var(--mat-sys-surface-variant);
      color: var(--mat-sys-on-surface-variant);
      font-weight: 600;
      font-size: calc(var(--avatar-size) * 0.42);
      line-height: 1;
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
  protected readonly letter = computed(() => this.name().trim().charAt(0).toUpperCase());
}

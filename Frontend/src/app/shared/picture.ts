import { Component, computed, input } from '@angular/core';

/** The square photo of a person, or the first letter of the name. */
@Component({
  selector: 'app-picture',
  template: `
    <!-- A new element for each address: the old one would show the photo before until the next has arrived. -->
    @for (address of addresses(); track address) {
      <img [src]="address" [alt]="alt()" loading="lazy" />
    } @empty {
      <span aria-hidden="true" [attr.data-letter]="letter()"></span>
    }
  `,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      aspect-ratio: 1;
      container-type: inline-size;
      background: var(--app-picture-back, var(--mat-sys-surface-variant));
    }
    img {
      width: 100%;
    }
    // Drawn here, because the letter is a picture and not a part of the name of a button around it.
    span::before {
      content: attr(data-letter);
    }
    span {
      display: grid;
      place-items: center;
      height: 100%;
      font-size: 42cqi;
      line-height: 1;
      font-weight: 600;
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class Picture {
  readonly url = input.required<string | null>();
  readonly name = input.required<string>();
  /** Only where the name is not written next to it. */
  readonly alt = input('');
  protected readonly addresses = computed(() => {
    const url = this.url();
    return url ? [url] : [];
  });
  protected readonly letter = computed(() => this.name().trim().charAt(0).toUpperCase());
}

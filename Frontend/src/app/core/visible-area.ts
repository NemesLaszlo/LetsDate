import { DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';

/**
 * The part of the page that the on-screen keyboard leaves free. Browsers do not make the page smaller for the keyboard, they
 * only lay it over the page. A page that has something at the bottom edge, such as the field for a message, takes its height
 * from `--app-visible-height`.
 */
@Injectable({ providedIn: 'root' })
export class VisibleArea {
  private readonly current = signal(0);
  /** In pixels. Pages read it to do something when the keyboard opens or closes. */
  readonly height = this.current.asReadonly();

  constructor() {
    const document = inject(DOCUMENT);
    const viewport = document.defaultView?.visualViewport;
    if (!viewport) return;
    const update = () => {
      // Somebody who zooms in looks at a part of the page, which must not change its layout.
      if (viewport.scale > 1.01) return;
      const style = document.documentElement.style;
      style.setProperty('--app-visible-height', `${viewport.height}px`);
      style.setProperty('--app-visible-top', `${viewport.offsetTop}px`);
      this.current.set(viewport.height);
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    inject(DestroyRef).onDestroy(() => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
    });
  }
}

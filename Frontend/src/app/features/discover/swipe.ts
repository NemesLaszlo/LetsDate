import { Directive, ElementRef, inject, output } from '@angular/core';

export type Side = 'left' | 'right';

export interface Drag {
  /** How far the finger is from where it started, in pixels. */
  x: number;
  /** The same, where -1 and 1 are far enough to count. */
  share: number;
}

const atRest: Drag = { x: 0, share: 0 };
/** Before that, it can still be a tap or the start of scrolling. */
const slop = 10;

/** The side to which something goes that is let go here, or null when it comes back. `speed` is in pixels per millisecond. */
export function sideOf({ x, share }: Drag, speed: number): Side | null {
  const isFlick = Math.abs(x) >= 40 && Math.abs(speed) >= 0.5 && Math.sign(speed) === Math.sign(x);
  if (Math.abs(share) < 1 && !isFlick) return null;
  return x < 0 ? 'left' : 'right';
}

/**
 * Follows a finger that is dragged sideways. Up and down belongs to the browser, which scrolls and then cancels the pointer.
 * With a mouse, people select text instead.
 */
@Directive({
  selector: '[appSwipe]',
  host: {
    '[style.touch-action]': '"pan-y pinch-zoom"',
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'end($event)',
    '(pointercancel)': 'drop()',
    // The device was turned.
    '(window:resize)': 'drop()',
  },
})
export class Swipe {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private finger: { id: number; x: number; y: number; isDrag: boolean; path: Point[] } | null =
    null;

  /** While the finger moves, and at rest when it is let go or the drag is dropped. */
  readonly dragged = output<Drag>();
  readonly swiped = output<Side>();

  protected start({ isPrimary, pointerType, pointerId, clientX, clientY }: PointerEvent): void {
    this.drop();
    // Somebody who has zoomed in moves the page to see the rest of it.
    const isZoomed = (window.visualViewport?.scale ?? 1) > 1.01;
    if (!isPrimary || pointerType === 'mouse' || isZoomed) return;
    this.finger = { id: pointerId, x: clientX, y: clientY, isDrag: false, path: [] };
  }

  protected move({ pointerId, clientX, clientY, timeStamp }: PointerEvent): void {
    const finger = this.finger;
    if (finger?.id !== pointerId) return;
    const x = clientX - finger.x;
    if (!finger.isDrag) {
      const y = clientY - finger.y;
      if (Math.hypot(x, y) < slop) return;
      if (Math.abs(x) <= Math.abs(y)) {
        this.finger = null;
        return;
      }
      finger.isDrag = true;
      this.element.setPointerCapture(pointerId);
    }
    finger.path.push({ x, time: timeStamp });
    this.dragged.emit(this.dragOf(x));
  }

  protected end({ pointerId, timeStamp }: PointerEvent): void {
    const finger = this.finger;
    if (finger?.id !== pointerId) return;
    const last = finger.path.at(-1);
    const side = last && sideOf(this.dragOf(last.x), speedOf(finger.path, timeStamp));
    this.drop();
    if (side) this.swiped.emit(side);
  }

  protected drop(): void {
    if (this.finger?.isDrag) this.dragged.emit(atRest);
    this.finger = null;
  }

  private dragOf(x: number): Drag {
    // A third of the width, but on a large screen not further than a thumb reaches.
    const enough = Math.min(this.element.clientWidth, 560) / 3;
    return { x, share: x / enough };
  }
}

interface Point {
  x: number;
  time: number;
}

/** In the last tenth of a second before the finger was lifted. */
function speedOf(path: readonly Point[], now: number): number {
  const recent = path.filter(({ time }) => now - time <= 100);
  const [first, last] = [recent.at(0), recent.at(-1)];
  return first && last && last.time > first.time
    ? (last.x - first.x) / (last.time - first.time)
    : 0;
}

import { TestBed } from '@angular/core/testing';
import { VisibleArea } from './visible-area';

describe('VisibleArea', () => {
  const style = document.documentElement.style;
  const viewport = Object.assign(new EventTarget(), { height: 740, offsetTop: 0, scale: 1 });
  const change = (values: Partial<typeof viewport>) => {
    Object.assign(viewport, values);
    viewport.dispatchEvent(new Event('resize'));
  };

  beforeEach(() => {
    vi.stubGlobal('visualViewport', viewport);
    Object.assign(viewport, { height: 740, offsetTop: 0, scale: 1 });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the on-screen keyboard, but not somebody who zooms in', () => {
    const area = TestBed.inject(VisibleArea);
    expect(area.height()).toBe(740);
    change({ height: 400, offsetTop: 30 });
    expect(area.height()).toBe(400);
    expect(style.getPropertyValue('--app-visible-height')).toBe('400px');
    expect(style.getPropertyValue('--app-visible-top')).toBe('30px');
    change({ height: 200, scale: 2 });
    expect(area.height()).toBe(400);
  });

  it('stops when the application ends', () => {
    const area = TestBed.inject(VisibleArea);
    TestBed.resetTestingModule();
    change({ height: 300 });
    expect(area.height()).toBe(740);
  });
});

import { sideOf } from './swipe';

describe('sideOf', () => {
  it.each([
    [-130, -1.1, 0, 'left'],
    [130, 1.1, 0, 'right'],
    [110, 0.9, 0, null],
    // A flick needs less way
    [50, 0.4, 0.8, 'right'],
    [-50, -0.4, -0.8, 'left'],
    [30, 0.25, 0.8, null],
    // Back to the middle again
    [50, 0.4, -0.8, null],
  ])('dragged by %i pixels, %d of the way, at speed %d: %s', (x, share, speed, side) => {
    expect(sideOf({ x, share }, speed)).toBe(side);
  });
});

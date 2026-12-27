import { numberIn } from './number-in';

describe('numberIn', () => {
  it.each([
    ['5', 5],
    ['1', 1],
    ['10', 10],
    ['0', 3],
    ['11', 3],
    ['2.5', 3],
    ['text', 3],
    ['', 3],
    [undefined, 3],
  ])('reads %j', (text, expected) => expect(numberIn(text, 1, 10, 3)).toBe(expected));
});

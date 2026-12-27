import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps a path of the application', () => {
    expect(safeReturnUrl('/messages/mark?tab=1#end')).toBe('/messages/mark?tab=1#end');
  });

  it.each([
    [undefined],
    [''],
    ['https://example.com/'],
    ['//example.com'],
    ['/\\example.com'],
    ['javascript:alert(1)'],
    ['members'],
  ])('replaces %j', (value) => expect(safeReturnUrl(value)).toBe('/members'));
});

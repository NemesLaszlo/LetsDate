import { homePath } from './app-info';
import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('keeps a path of the application', () => {
    expect(safeReturnUrl('/messages/mark?tab=1#end')).toBe('/messages/mark?tab=1#end');
    expect(safeReturnUrl('/members?next=//example.com')).toBe('/members?next=//example.com');
  });

  it.each([
    [undefined],
    [''],
    ['https://example.com/'],
    ['//example.com'],
    ['/\\example.com'],
    ['javascript:alert(1)'],
    ['members'],
    // The browser shortens these to an address that starts with two slashes.
    ['/.//evil.example'],
    ['/x/..//evil.example'],
    ['/%2e//evil.example'],
    ['/./\\evil.example'],
  ])('replaces %j', (value) => expect(safeReturnUrl(value)).toBe(homePath));
});

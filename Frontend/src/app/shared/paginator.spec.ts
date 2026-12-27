import { TestBed } from '@angular/core/testing';
import { registerIcons } from './icons';
import { pagesToShow, Paginator } from './paginator';

describe('pagesToShow', () => {
  it.each([
    [1, 3, [1, 2, 3]],
    [1, 9, [1, 2, 3, null, 9]],
    [2, 9, [1, 2, 3, null, 9]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
    [9, 9, [1, null, 7, 8, 9]],
  ])('on page %i of %i', (page, count, expected) =>
    expect(pagesToShow(page, count)).toEqual(expected),
  );
});

describe('Paginator', () => {
  function show(page: number, total: number) {
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(Paginator);
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('total', total);
    const changes: number[] = [];
    fixture.componentInstance.pageChange.subscribe((value) => changes.push(value));
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const press = (label: string) =>
      element.querySelector<HTMLElement>(`[aria-label="${label}"]`)?.click();
    return { element, changes, press };
  }

  it('is not there when everything fits on one page', () => {
    expect(show(1, 10).element.querySelector('nav')).toBeNull();
  });

  it('goes to a page, but not to the current one or past the ends', () => {
    const { element, changes, press } = show(3, 30);
    press('Page 1');
    press('Previous page');
    press('Page 3');
    press('Next page');
    expect(changes).toEqual([1, 2]);
    expect(element.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('3');
  });
});

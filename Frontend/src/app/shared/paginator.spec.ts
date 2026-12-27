import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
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

@Component({
  imports: [Paginator],
  template: `<app-paginator [page]="+page()" [pageSize]="10" [total]="+total()" />`,
})
class Page {
  readonly page = input('1');
  readonly total = input('0');
}

describe('Paginator', () => {
  async function open(url: string) {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', component: Page }], withComponentInputBinding())],
    });
    TestBed.runInInjectionContext(registerIcons);
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();
    const element = harness.routeNativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    const press = async (label: string) => {
      element.querySelector<HTMLElement>(`[aria-label="${label}"]`)?.click();
      await harness.fixture.whenStable();
      return router.url;
    };
    return { element, router, press };
  }

  it('is not there when everything fits on one page', async () => {
    const { element } = await open('/?total=10');
    expect(element.querySelector('nav')).toBeNull();
  });

  it('changes the page in the address and keeps the rest of it', async () => {
    const { element, press } = await open('/?total=30&page=3&minAge=30');
    expect(element.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('3');
    expect(await press('Next page')).toBe('/?total=30&page=3&minAge=30');
    expect(await press('Previous page')).toBe('/?total=30&page=2&minAge=30');
    expect(await press('Page 1')).toBe('/?total=30&minAge=30');
  });

  it('leads from a page past the end to the last one', async () => {
    const { router } = await open('/?total=30&page=9');
    expect(router.url).toBe('/?total=30&page=3');
  });

  it('stays where it is while the list is empty', async () => {
    const { router } = await open('/?total=0&page=9');
    expect(router.url).toBe('/?total=0&page=9');
  });
});

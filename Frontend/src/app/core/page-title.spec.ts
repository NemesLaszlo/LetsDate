import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PageTitle } from './page-title';

@Component({ template: '' })
class MemberPage {
  constructor() {
    inject(PageTitle).set('Mark');
  }
}
@Component({ template: '' })
class Page {}

it('keeps the title that a page set when only a tab in the address changes', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'members', title: 'Members', component: Page },
        { path: 'members/:id', component: MemberPage },
      ]),
      { provide: TitleStrategy, useExisting: PageTitle },
    ],
  });
  const title = () => {
    TestBed.tick();
    return TestBed.inject(Title).getTitle();
  };
  const harness = await RouterTestingHarness.create('/members');
  expect(title()).toBe('Members · LetsDate');
  await harness.navigateByUrl('/members/m2');
  expect(title()).toBe('Mark · LetsDate');
  await harness.navigateByUrl('/members/m2?tab=photos');
  expect(title()).toBe('Mark · LetsDate');
  await harness.navigateByUrl('/members');
  expect(title()).toBe('Members · LetsDate');
});

import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SectionLayout } from './section-layout';

@Component({ template: 'Content' })
class Page {}

describe('SectionLayout', () => {
  async function open(children: Routes): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'admin',
            component: SectionLayout,
            data: { section: 'Administration' },
            children,
          },
        ]),
      ],
    });
    const harness = await RouterTestingHarness.create('/admin/users');
    await harness.fixture.whenStable();
    return harness.routeNativeElement!;
  }
  const users = { path: 'users', title: 'Users', component: Page };

  it('lists every page with a title, and marks the open one', async () => {
    const element = await open([
      { path: '', pathMatch: 'full', redirectTo: 'users' },
      users,
      { path: 'users/:id', title: 'User', component: Page },
      { path: 'audit', title: 'Audit', component: Page },
    ]);
    const links = [...element.querySelectorAll('nav[aria-label="Administration"] a')];
    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
      ['Users', '/admin/users'],
      ['Audit', '/admin/audit'],
    ]);
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual(['page', null]);
  });

  it('has no navigation while there is only one page', async () => {
    const element = await open([users]);
    expect(element.querySelector('nav')).toBeNull();
    expect(element.textContent).toContain('Content');
  });
});

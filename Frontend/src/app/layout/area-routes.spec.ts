import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AccountApi, SignedInUser } from '../api/account-api';
import { Permission } from '../core/permissions';
import { AreaPageRoute, areaRoutes } from './area-routes';
import { administration } from './areas';

@Component({ template: 'Content' })
class Page {}

const page: AreaPageRoute = { loadComponent: () => Promise.resolve(Page) };

describe('areaRoutes', () => {
  /** Opens the address and returns the one where it leads to, with what is on the page. */
  async function open(url: string, ...permissions: Permission[]) {
    const user: SignedInUser = {
      id: 'm1',
      userName: 'anna',
      email: null,
      displayName: 'Anna',
      photoUrl: null,
      permissions: ['Public', ...permissions],
      profileComplete: true,
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'forbidden', component: Page },
          {
            path: 'admin',
            children: areaRoutes(administration, {
              users: page,
              audit: page,
              errors: page,
              logs: page,
              status: page,
              questions: page,
              settings: page,
            }),
          },
        ]),
        { provide: AccountApi, useValue: { me: () => of(user) } },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
    const element = harness.routeNativeElement!;
    return {
      address: TestBed.inject(Router).lastSuccessfulNavigation()?.finalUrl?.toString(),
      links: [...element.querySelectorAll('nav[aria-label="Administration"] a')],
      text: element.textContent,
    };
  }

  it('lists only the pages that the person may open, and marks the open one', async () => {
    const { links } = await open('/admin/logs', 'LogFilesReader', 'AuditReader');
    expect(links.map((link) => [link.textContent?.trim(), link.getAttribute('href')])).toEqual([
      ['Audit', '/admin/audit'],
      ['Log files', '/admin/logs'],
    ]);
    expect(links.map((link) => link.getAttribute('aria-current'))).toEqual([null, 'page']);
  });

  it('has no navigation for somebody with only one page', async () => {
    const { links, text } = await open('/admin/status', 'StatusReader');
    expect(links).toEqual([]);
    expect(text).toContain('Administration');
    expect(text).toContain('Content');
  });

  it.each<[string, Permission[], string]>([
    ['/admin', ['UserReader', 'AuditReader'], '/admin/users'],
    ['/admin', ['StatusReader'], '/admin/status'],
    ['/admin', ['PhotoModerator'], '/forbidden'],
    ['/admin/audit', ['StatusReader'], '/forbidden'],
    ['/admin/settings', ['UserReader'], '/forbidden'],
  ])('leads from %s with %s to %s', async (url, permissions, expected) => {
    expect((await open(url, ...permissions)).address).toBe(expected);
  });
});

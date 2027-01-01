import { LiveAnnouncer } from '@angular/cdk/a11y';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { PermissionInfo } from '../../api/users-api';
import { PermissionMatrix } from './permission-matrix';

const available: PermissionInfo[] = [
  { name: 'Public', includes: [] },
  { name: 'UserReader', includes: ['Public'] },
  { name: 'UserAdmin', includes: ['Public', 'UserReader'] },
  { name: 'AuditReader', includes: ['Public'] },
  { name: 'SuperAdmin', includes: ['Public', 'UserReader', 'UserAdmin', 'AuditReader', 'New'] },
  { name: 'New', includes: ['Public'] },
];

@Component({
  imports: [PermissionMatrix],
  template: `<app-permission-matrix [available]="available" [(value)]="chosen" />`,
})
class Host {
  readonly available = available;
  readonly chosen = signal<readonly string[]>([]);
}

describe('PermissionMatrix', () => {
  const announce = vi.fn<LiveAnnouncer['announce']>(() => Promise.resolve());

  async function show(chosen: string[]) {
    announce.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: LiveAnnouncer, useValue: { announce } }],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.chosen.set(chosen);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    return {
      element: fixture.nativeElement as HTMLElement,
      chosen: fixture.componentInstance.chosen,
      box: (name: string) =>
        loader.getHarness(MatCheckboxHarness.with({ label: new RegExp(`^${name}`) })),
      ticked: async () =>
        (await loader.getAllHarnesses(MatCheckboxHarness.with({ checked: true }))).length,
    };
  }

  it('shows the permissions in groups, also one without a text', async () => {
    const { element, box } = await show([]);
    await box('Basic access');
    const groups = [...element.querySelectorAll('fieldset')].map((group) => [
      group.querySelector('legend')?.textContent,
      ...[...group.querySelectorAll('.name')].map((name) => name.textContent),
    ]);
    expect(groups).toEqual([
      ['Accounts', 'Basic access', 'See users', 'Manage users', 'Administrator'],
      ['Monitoring', 'Audit'],
      ['Other', 'New'],
    ]);
  });

  it('keeps the one that everybody has', async () => {
    const { box, chosen } = await show([]);
    const everybody = await box('Basic access');
    expect(await everybody.isChecked()).toBe(true);
    expect(await everybody.isDisabled()).toBe(true);
    await everybody.toggle();
    expect(await everybody.isChecked()).toBe(true);
    expect(chosen()).toEqual([]);
  });

  it('shows what a stored permission includes', async () => {
    const { ticked, box } = await show(['UserAdmin']);
    expect(await (await box('See users')).isChecked()).toBe(true);
    expect(await ticked()).toBe(3);
  });

  it('ticks what a permission includes, and says so', async () => {
    const { box, chosen } = await show([]);
    await (await box('Manage users')).check();
    expect(chosen()).toEqual(['UserReader', 'UserAdmin']);
    expect(await (await box('See users')).isChecked()).toBe(true);
    expect(announce).toHaveBeenCalledExactlyOnceWith('Also ticked: See users');
  });

  it('unticks what includes a permission, and leaves the rest', async () => {
    const { box, chosen } = await show(['SuperAdmin']);
    await (await box('See users')).uncheck();
    expect(chosen()).toEqual(['AuditReader', 'New']);
    expect(announce).toHaveBeenCalledExactlyOnceWith('Also unticked: Manage users, Administrator');
  });

  it('says nothing when only one checkbox changes', async () => {
    const { box, chosen } = await show([]);
    await (await box('Audit')).check();
    expect(chosen()).toEqual(['AuditReader']);
    expect(announce).not.toHaveBeenCalled();
  });
});

import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { Role } from '../../api/account-api';
import { RolesDialog } from './roles-dialog';

@Component({ template: '' })
class Page {}

describe('RolesDialog', () => {
  it('returns the chosen roles and keeps the ones that it does not offer', async () => {
    const dialog = TestBed.inject(MatDialog).open<RolesDialog, unknown, Role[]>(RolesDialog, {
      data: { displayName: 'Klara', roles: ['Member', 'Moderator'] },
    });
    const closed = firstValueFrom(dialog.afterClosed());
    const loader = TestbedHarnessEnvironment.documentRootLoader(TestBed.createComponent(Page));
    const [moderator, admin] = await loader.getAllHarnesses(MatCheckboxHarness);
    expect(await moderator.isChecked()).toBe(true);
    await moderator.uncheck();
    await admin.check();
    await (await loader.getHarness(MatButtonHarness.with({ text: 'Save roles' }))).click();
    expect(await closed).toEqual(['Member', 'Admin']);
  });
});

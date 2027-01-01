import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { UserAccount, UsersApi } from '../../api/users-api';
import { AppError } from '../../core/http/app-error';
import { Session } from '../../core/session';
import { PermissionsDialog } from './permissions-dialog';

const mark: UserAccount = {
  id: 'm2',
  userName: 'mark',
  displayName: 'Mark',
  photoUrl: null,
  permissions: ['PhotoModerator'],
};

describe('PermissionsDialog', () => {
  const setPermissions = vi.fn<UsersApi['setPermissions']>();
  const refresh = vi.fn<Session['refresh']>(() => Promise.resolve());
  const close = vi.fn<(saved?: boolean) => void>();

  async function show(user: UserAccount) {
    [setPermissions, refresh, close].forEach((mock) => mock.mockClear());
    setPermissions.mockReturnValue(of(undefined));
    const permissions = () =>
      of([
        { name: 'Public', includes: [] },
        { name: 'PhotoModerator', includes: ['Public'] },
        { name: 'Moderator', includes: ['Public', 'PhotoModerator'] },
      ]);
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: user },
        { provide: MatDialogRef, useValue: { close } },
        { provide: UsersApi, useValue: { permissions, setPermissions } },
        { provide: Session, useValue: { userId: () => 'm1', refresh } },
      ],
    });
    const fixture = TestBed.createComponent(PermissionsDialog);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    await (await loader.getHarness(MatCheckboxHarness.with({ label: /^Moderator/ }))).check();
    await (await loader.getHarness(MatButtonHarness.with({ text: 'Save permissions' }))).click();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('saves what is ticked and closes', async () => {
    await show(mark);
    expect(setPermissions).toHaveBeenCalledExactlyOnceWith('m2', ['PhotoModerator', 'Moderator']);
    expect(close).toHaveBeenCalledExactlyOnceWith(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('asks again who is signed in after a change of the own account', async () => {
    await show({ ...mark, id: 'm1' });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('stays open with the reason when the server refuses', async () => {
    const refused = new AppError('conflict', 'This is the last administrator.');
    setPermissions.mockReset();
    const shown = show(mark);
    setPermissions.mockReturnValue(throwError(() => refused));
    expect((await shown).querySelector('[role="alert"]')?.textContent).toContain(refused.message);
    expect(close).not.toHaveBeenCalled();
  });
});

import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { registerIcons } from '../../shared/icons';
import { Session } from '../../core/session';
import { DeleteAccountDialog } from './delete-account-dialog';

it('cannot be closed while the account is deleted', async () => {
  let finish: () => void = () => undefined;
  const deleteAccount = vi.fn(() => new Promise<void>((done) => (finish = done)));
  TestBed.configureTestingModule({
    providers: [{ provide: Session, useValue: { deleteAccount } }],
  });
  TestBed.runInInjectionContext(registerIcons);
  const dialog = TestBed.inject(MatDialog).open<DeleteAccountDialog, unknown, boolean>(
    DeleteAccountDialog,
  );
  const closed = vi.fn();
  dialog.afterClosed().subscribe(closed);
  const settle = async () => {
    TestBed.tick();
    await new Promise((done) => setTimeout(done, 20));
    TestBed.tick();
  };
  await settle();
  const element = document.querySelector<HTMLElement>('app-delete-account-dialog')!;
  const cancel = [...element.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === 'Cancel',
  )!;
  expect(dialog.disableClose).toBe(false);

  const password = element.querySelector('input')!;
  password.value = 'secret';
  password.dispatchEvent(new Event('input'));
  await settle();
  element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  await settle();
  expect(deleteAccount).toHaveBeenCalledExactlyOnceWith('secret');
  expect(dialog.disableClose).toBe(true);
  expect(cancel.disabled).toBe(true);
  cancel.click();
  await settle();
  expect(closed).not.toHaveBeenCalled();

  finish();
  await vi.waitFor(() => expect(closed).toHaveBeenCalledExactlyOnceWith(true));
});

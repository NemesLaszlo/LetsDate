import { TestBed } from '@angular/core/testing';
import { Dialogs } from '../../shared/dialog/dialogs';
import { registerIcons } from '../../shared/icons';
import { Session } from '../../core/session';
import { Toasts } from '../../shared/toasts';
import { DeleteAccountDialog } from './delete-account-dialog';

it('cannot be closed while the account is deleted', async () => {
  let finish: () => void = () => undefined;
  const done = vi.fn();
  const deleteAccount = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  TestBed.configureTestingModule({
    providers: [
      { provide: Session, useValue: { deleteAccount } },
      { provide: Toasts, useValue: { done } },
    ],
  });
  TestBed.runInInjectionContext(registerIcons);
  const closed = vi.fn();
  void TestBed.inject(Dialogs).open<boolean>(DeleteAccountDialog, {}).then(closed);
  const settle = async () => {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve, 20));
    TestBed.tick();
  };
  await settle();
  const element = document.querySelector<HTMLElement>('app-delete-account-dialog')!;
  const cancel = [...element.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === 'Cancel',
  )!;

  const password = element.querySelector('input')!;
  password.value = 'secret';
  password.dispatchEvent(new Event('input'));
  await settle();
  element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  // At once, before Angular has rendered anything
  document.body.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 27, bubbles: true }));
  await settle();
  expect(deleteAccount).toHaveBeenCalledExactlyOnceWith('secret');
  expect(cancel.disabled).toBe(true);
  cancel.click();
  await settle();
  expect(closed).not.toHaveBeenCalled();
  expect(done).not.toHaveBeenCalled();

  finish();
  await vi.waitFor(() => expect(closed).toHaveBeenCalledExactlyOnceWith(true));
  expect(done).toHaveBeenCalledExactlyOnceWith('Your account was deleted');
});

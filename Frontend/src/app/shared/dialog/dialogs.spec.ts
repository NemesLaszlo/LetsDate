import { ApplicationRef, Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { Dialogs } from './dialogs';

let dialog: MatDialogRef<Question, string>;

@Component({ template: '' })
class Question {
  constructor() {
    dialog = inject<MatDialogRef<Question, string>>(MatDialogRef);
  }
}

describe('Dialogs', () => {
  const escape = () =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 27, bubbles: true }));

  async function ask(): Promise<Promise<string | undefined>[]> {
    const answer = TestBed.inject(Dialogs).open<string>(Question, {});
    await TestBed.inject(ApplicationRef).whenStable();
    // In a list, because an async function would wait for the answer itself.
    return [answer];
  }

  it('gives the result of the dialog', async () => {
    const [answer] = await ask();
    dialog.close('yes');
    expect(await answer).toBe('yes');
  });

  it('gives nothing after Escape', async () => {
    const [answer] = await ask();
    escape();
    expect(await answer).toBeUndefined();
  });

  it('keeps the result when Escape follows while the dialog closes', async () => {
    const [answer] = await ask();
    dialog.close('yes');
    escape();
    expect(await answer).toBe('yes');
  });
});

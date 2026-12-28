import { Location } from '@angular/common';
import { SpyLocation } from '@angular/common/testing';
import { ApplicationRef, Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { Dialogs } from './dialogs';
import { stayOpenWhile } from './stay-open';

let dialog: MatDialogRef<Question, string>;
let isBusy: boolean;

@Component({ template: '' })
class Question {
  constructor() {
    dialog = inject<MatDialogRef<Question, string>>(MatDialogRef);
    stayOpenWhile(() => isBusy);
  }
}

describe('Dialogs', () => {
  beforeEach(() => {
    isBusy = false;
    TestBed.configureTestingModule({ providers: [{ provide: Location, useClass: SpyLocation }] });
  });
  const goBack = () => (TestBed.inject(Location) as SpyLocation).simulateUrlPop('/before');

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

  it('is canceled by the back button', async () => {
    const [answer] = await ask();
    goBack();
    expect(await answer).toBeUndefined();
  });

  it('is closed only by a result while it is busy', async () => {
    const [answer] = await ask();
    isBusy = true;
    escape();
    goBack();
    dialog.close();
    dialog.close('saved');
    expect(await answer).toBe('saved');
  });

  it('can be canceled again after it was busy', async () => {
    const [answer] = await ask();
    isBusy = true;
    dialog.close();
    isBusy = false;
    dialog.close();
    expect(await answer).toBeUndefined();
  });
});

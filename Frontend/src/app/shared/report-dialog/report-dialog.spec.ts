import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatCheckboxHarness } from '@angular/material/checkbox/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { of, Subject, throwError } from 'rxjs';
import { ReportSubject, SafetyApi } from '../../api/safety-api';
import { AppError } from '../../core/http/app-error';
import { registerIcons } from '../icons';
import { Toasts } from '../toasts';
import { Reports } from './reports';

@Component({ template: '' })
class Page {}

describe('Reports', () => {
  const photo: ReportSubject = { kind: 'Photo', photoId: 'p1' };

  async function open(blockable?: string, subject = photo) {
    const report = vi.fn<SafetyApi['report']>(() => of(undefined));
    const block = vi.fn<SafetyApi['block']>(() => of(undefined));
    const done = vi.fn<Toasts['done']>();
    TestBed.configureTestingModule({
      providers: [
        { provide: SafetyApi, useValue: { report, block } },
        { provide: Toasts, useValue: { done } },
      ],
    });
    TestBed.runInInjectionContext(registerIcons);
    const loader = TestbedHarnessEnvironment.documentRootLoader(TestBed.createComponent(Page));
    const answer = TestBed.inject(Reports).open(subject, blockable);
    const dialog = await loader.getHarness(MatDialogHarness);
    const press = async (text: string) =>
      (await dialog.getHarness(MatButtonHarness.with({ text }))).click();
    const choose = async (text: string) =>
      (await dialog.getHarness(MatSelectHarness)).clickOptions({ text });
    const alsoBlock = async () => (await dialog.getHarness(MatCheckboxHarness)).check();
    return { report, block, done, answer, dialog, press, choose, alsoBlock };
  }

  it('sends what is reported, why, and the text', async () => {
    const { report, block, done, answer, dialog, press, choose } = await open('m2');
    expect(await dialog.getTitleText()).toBe('Report this photo');
    await press('Send report');
    expect(report).not.toHaveBeenCalled();

    await choose('Fake profile');
    await (await dialog.getHarness(MatInputHarness)).setValue(' A picture from a catalog. ');
    await press('Send report');
    expect(await answer).toBe(false);
    expect(report).toHaveBeenCalledExactlyOnceWith({
      kind: 'Photo',
      photoId: 'p1',
      reason: 'FakeProfile',
      text: 'A picture from a catalog.',
    });
    expect(block).not.toHaveBeenCalled();
    expect(done).toHaveBeenCalledExactlyOnceWith('Your report was sent');
  });

  it('blocks only after the answer to the report', async () => {
    const { report, block, answer, press, choose, alsoBlock } = await open('m2');
    const reported = new Subject<void>();
    report.mockReturnValue(reported);
    await choose('Under 18');
    await alsoBlock();
    await press('Send report');
    expect(report).toHaveBeenCalledOnce();
    expect(block).not.toHaveBeenCalled();
    reported.next();
    reported.complete();
    expect(await answer).toBe(true);
    expect(block).toHaveBeenCalledExactlyOnceWith('m2');
  });

  it('does not block when the report fails, and lets the person try again', async () => {
    const { report, block, answer, dialog, press, choose, alsoBlock } = await open('m2');
    report.mockReturnValueOnce(throwError(() => new AppError('tooMany', 'Not so many.')));
    await choose('Under 18');
    await alsoBlock();
    await press('Send report');
    expect(block).not.toHaveBeenCalled();
    expect(await dialog.getText()).toContain('Not so many.');
    await press('Send report');
    expect(await answer).toBe(true);
    expect(report).toHaveBeenCalledTimes(2);
  });

  it('offers a block that failed again, without another report', async () => {
    const { report, block, done, answer, dialog, press, choose, alsoBlock } = await open('m2');
    block.mockReturnValueOnce(throwError(() => new AppError('server', 'It broke.')));
    await choose('Harassment or threats');
    await alsoBlock();
    await press('Send report');
    expect(await dialog.getTitleText()).toBe('Your report was sent');
    expect(await dialog.getText()).toContain('It broke.');
    await press('Block this person');
    expect(await answer).toBe(true);
    expect(report).toHaveBeenCalledOnce();
    expect(block).toHaveBeenCalledTimes(2);
    expect(done).toHaveBeenCalledExactlyOnceWith(
      'Your report was sent, and this person is blocked',
    );
  });

  it('is not blocked when the person closes the dialog instead', async () => {
    const { block, done, answer, press, choose, alsoBlock } = await open('m2');
    block.mockReturnValue(throwError(() => new AppError('server')));
    await choose('Something else');
    await alsoBlock();
    await press('Send report');
    await press('Close');
    expect(await answer).toBe(false);
    expect(done).not.toHaveBeenCalled();
  });

  it('has no box for a person who cannot be blocked', async () => {
    const { answer, dialog, press } = await open(undefined, { kind: 'Message', messageId: 'x' });
    expect(await dialog.getTitleText()).toBe('Report this message');
    expect(await dialog.getHarnessOrNull(MatCheckboxHarness)).toBeNull();
    await press('Cancel');
    expect(await answer).toBe(false);
  });
});

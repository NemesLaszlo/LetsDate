import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { ConfirmService } from './confirm.service';

@Component({ template: '' })
class Page {}

describe('ConfirmService', () => {
  const question = { title: 'Delete it?', text: 'It is gone.', confirm: 'Delete', danger: true };

  async function ask() {
    const loader = TestbedHarnessEnvironment.documentRootLoader(TestBed.createComponent(Page));
    const answer = TestBed.inject(ConfirmService).ask(question);
    return { answer, dialog: await loader.getHarness(MatDialogHarness) };
  }

  it('asks with the given texts', async () => {
    const { answer, dialog } = await ask();
    expect(await dialog.getRole()).toBe('alertdialog');
    expect(await dialog.getTitleText()).toBe('Delete it?');
    const confirm = await dialog.getHarness(MatButtonHarness.with({ text: 'Delete' }));
    expect(await (await confirm.host()).hasClass('danger')).toBe(true);
    await confirm.click();
    expect(await answer).toBe(true);
  });

  it('means no when it is canceled or closed', async () => {
    const first = await ask();
    await (await first.dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();
    expect(await first.answer).toBe(false);
    const second = await ask();
    await second.dialog.close();
    expect(await second.answer).toBe(false);
  });
});

import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormRoot, required } from '@angular/forms/signals';
import { AppError } from '../../core/http/app-error';
import { registerIcons } from '../icons';
import { FormError } from './form-error';
import { submission } from './submission';
import { TextField } from './text-field';

const send = vi.fn<(value: { name: string; details: { city: string } }) => Promise<void>>();

@Component({
  imports: [FormError, FormRoot, TextField],
  template: `
    <form [formRoot]="form">
      <app-form-error [form]="form" />
      <app-text-field label="Name" [field]="form.name" />
      <app-text-field label="City" [field]="form.details.city" />
    </form>
  `,
})
class Page {
  readonly model = signal({ name: 'Anna', details: { city: 'Szeged' } });
  readonly form = form(this.model, (path) => required(path.name, { message: 'Enter a name.' }), {
    submission: submission(send),
  });
}

describe('submission', () => {
  async function submit(change: (page: Page) => void = () => undefined) {
    TestBed.runInInjectionContext(registerIcons);
    const fixture = TestBed.createComponent(Page);
    const element = fixture.nativeElement as HTMLElement;
    document.body.append(element);
    change(fixture.componentInstance);
    await fixture.whenStable();
    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    const errors = [...element.querySelectorAll('mat-error')]
      .map((one) => one.textContent?.trim())
      .filter(Boolean);
    const formError = element.querySelector('app-form-error')?.textContent?.trim();
    return { fixture, element, errors, formError };
  }

  beforeEach(() => {
    send.mockReset().mockResolvedValue();
  });

  it('sends the value', async () => {
    const { errors } = await submit();
    expect(send).toHaveBeenCalledExactlyOnceWith({ name: 'Anna', details: { city: 'Szeged' } });
    expect(errors).toEqual([]);
  });

  it('does not send an invalid form and goes to the first wrong field', async () => {
    const { element, errors } = await submit((page) =>
      page.model.update((m) => ({ ...m, name: '' })),
    );
    expect(send).not.toHaveBeenCalled();
    expect(errors).toEqual(['Enter a name.']);
    expect(document.activeElement).toBe(element.querySelector('input'));
  });

  it('puts the errors of the server at their fields, also in a group', async () => {
    send.mockRejectedValue(
      new AppError('invalid', null, { fields: { name: 'Taken.', city: 'Unknown.' } }),
    );
    const { errors, formError } = await submit();
    expect(errors).toEqual(['Taken.', 'Unknown.']);
    expect(formError).toBe('');
  });

  it('shows every other error above the form', async () => {
    send.mockRejectedValue(new AppError('invalid', 'No.', { fields: { other: 'Not here.' } }));
    const { errors, formError } = await submit();
    expect(errors).toEqual([]);
    expect(formError).toBe('No.');
  });

  it.each([
    ['server', {}],
    ['invalid', { fields: { name: 'Taken.', city: 'Unknown.' } }],
  ] as const)('sends the same values again after the error "%s"', async (kind, more) => {
    send.mockRejectedValueOnce(new AppError(kind, null, more));
    const { fixture, element, formError, errors } = await submit();
    expect([formError, ...errors].join('')).not.toBe('');
    element.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(send).toHaveBeenCalledTimes(2);
    expect(element.querySelector('app-form-error')?.textContent?.trim()).toBe('');
    expect(element.querySelector('mat-error')).toBeNull();
  });

  it('names the request when the server failed', async () => {
    send.mockRejectedValue(new AppError('server', 'It broke.', { requestId: 'abc' }));
    expect((await submit()).formError).toContain('Request: abc');
  });
});

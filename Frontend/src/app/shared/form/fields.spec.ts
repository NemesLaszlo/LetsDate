import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { email, form, maxDate, min, required, validate } from '@angular/forms/signals';
import {
  MatDatepickerInputHarness,
  MatDateRangeInputHarness,
} from '@angular/material/datepicker/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { registerIcons } from '../icons';
import { DateField } from './date-field';
import { DateRangeField } from './date-range-field';
import { NumberField } from './number-field';
import { SelectField } from './select-field';
import { TextField } from './text-field';

@Component({
  imports: [DateField, DateRangeField, NumberField, SelectField, TextField],
  template: `
    <app-text-field label="Email" type="email" hint="Work or private" [field]="form.email" />
    <app-text-field label="Password" type="password" [field]="form.password" />
    <app-number-field label="Age" [field]="form.age" />
    <app-select-field label="Color" [choices]="colors" [field]="form.color" />
    <app-date-field label="Birthday" [field]="form.day" />
    <app-date-range-field label="Active" [from]="form.from" [to]="form.to" />
  `,
})
class Page {
  protected readonly colors = [
    { value: 'red', label: 'Red' },
    { value: 'blue', label: 'Blue' },
  ];
  readonly model = signal({
    email: '',
    password: 'secret',
    age: 20 as number | null,
    color: '',
    day: null as Date | null,
    from: null as Date | null,
    to: null as Date | null,
  });
  readonly form = form(this.model, (path) => {
    required(path.email, { message: 'Enter your email.' });
    email(path.email, { message: 'This is not an email.' });
    min(path.age, 18, { message: 'At least 18.' });
    required(path.color, { message: 'Choose a color.' });
    maxDate(path.day, new Date(2008, 0, 1), { message: 'Too young.' });
    validate(path.to, ({ value, valueOf }) => {
      const [from, to] = [valueOf(path.from), value()];
      return from && to && to < from ? { kind: 'order', message: 'Wrong order.' } : undefined;
    });
  });
}

describe('form fields', () => {
  let fixture: ComponentFixture<Page>;
  let loader: HarnessLoader;
  const field = (label: string) =>
    loader.getHarness(MatFormFieldHarness.with({ floatingLabelText: new RegExp(`^${label}`) }));
  const errors = async (label: string) =>
    (await (await field(label)).getTextErrors()).filter(Boolean);

  beforeEach(() => {
    TestBed.runInInjectionContext(registerIcons);
    fixture = TestBed.createComponent(Page);
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  it('shows the text of the rule that is broken, but only after the field was used', async () => {
    const input = (await (await field('Email')).getControl(MatInputHarness))!;
    expect(await errors('Email')).toEqual([]);
    expect(await (await field('Email')).getTextHints()).toEqual(['Work or private']);
    await input.focus();
    await input.blur();
    expect(await errors('Email')).toEqual(['Enter your email.']);
    await input.setValue('anna');
    expect(await errors('Email')).toEqual(['This is not an email.']);
    await input.setValue('anna@example.com');
    expect(await errors('Email')).toEqual([]);
    expect(fixture.componentInstance.model().email).toBe('anna@example.com');
  });

  it('shows and hides a password', async () => {
    const input = (await (await field('Password')).getControl(MatInputHarness))!;
    const element = fixture.nativeElement as HTMLElement;
    expect(await input.getType()).toBe('password');
    element.querySelector<HTMLElement>('[aria-label="Show password"]')?.click();
    expect(await input.getType()).toBe('text');
    element.querySelector<HTMLElement>('[aria-label="Hide password"]')?.click();
    expect(await input.getType()).toBe('password');
  });

  it('reads a number', async () => {
    const input = (await (await field('Age')).getControl(MatInputHarness))!;
    await input.setValue('17');
    await input.blur();
    expect(fixture.componentInstance.model().age).toBe(17);
    expect(await errors('Age')).toEqual(['At least 18.']);
  });

  it('chooses from a list', async () => {
    const select = (await (await field('Color')).getControl(MatSelectHarness))!;
    await select.open();
    await select.clickOptions({ text: 'Blue' });
    expect(fixture.componentInstance.model().color).toBe('blue');
    expect(await select.getValueText()).toBe('Blue');
  });

  it('reads a typed day and applies the rule', async () => {
    const input = (await (await field('Birthday')).getControl(MatDatepickerInputHarness))!;
    await input.setValue('4/23/1990');
    await input.blur();
    expect(fixture.componentInstance.model().day).toEqual(new Date(1990, 3, 23));
    await input.setValue('4/23/2015');
    await input.blur();
    expect(await errors('Birthday')).toEqual(['Too young.']);
  });

  it('explains a text that is not a date, although no rule of the form does', async () => {
    const input = (await (await field('Birthday')).getControl(MatDatepickerInputHarness))!;
    await input.setValue('tomorrow');
    await input.blur();
    expect(await errors('Birthday')).toEqual(['Enter a date like 4/23/1990.']);
  });

  it('names the button of the calendar by what is written on it', async () => {
    const input = (await (await field('Birthday')).getControl(MatDatepickerInputHarness))!;
    await input.setValue('4/23/1990');
    await input.openCalendar();
    const button = document.querySelector('app-calendar-header button');
    expect(button?.textContent?.trim()).toBe('APR 1990');
    expect(button?.getAttribute('aria-label')).toBe('APR 1990, Choose month and year');
  });

  it('reads two days', async () => {
    const range = await loader.getHarness(MatDateRangeInputHarness);
    const [start, end] = [await range.getStartInput(), await range.getEndInput()];
    await start.setValue('5/10/2026');
    await end.setValue('5/2/2026');
    await end.blur();
    expect(fixture.componentInstance.model().from).toEqual(new Date(2026, 4, 10));
    expect(fixture.componentInstance.model().to).toEqual(new Date(2026, 4, 2));
    expect(await errors('Active')).toEqual(['Wrong order.']);
  });
});

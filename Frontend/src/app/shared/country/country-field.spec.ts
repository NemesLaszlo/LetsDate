import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { MatFormFieldHarness } from '@angular/material/form-field/testing';
import { CountryField } from './country-field';

@Component({
  imports: [CountryField, FormField],
  template: `<app-country-field label="Country" [formField]="form.country" />`,
})
class Page {
  readonly model = signal({ country: 'HU' });
  readonly form = form(this.model, (path) => required(path.country, { message: 'Missing.' }));
}

@Component({
  imports: [CountryField, FormField],
  template: `<app-country-field withAny label="Country" [formField]="form.country" />`,
})
class FilterPage extends Page {}

describe('CountryField', () => {
  async function show(component: typeof Page = Page) {
    const fixture = TestBed.createComponent(component);
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const field = await loader.getHarness(MatAutocompleteHarness);
    const type = async (text: string) => {
      await field.focus();
      await field.clear();
      await field.enterText(text);
    };
    return {
      page: fixture.componentInstance,
      frame: await loader.getHarness(MatFormFieldHarness),
      field,
      type,
      country: () => fixture.componentInstance.model().country,
    };
  }

  it('shows the name and gives the form the code', async () => {
    const { field, type, country } = await show();
    expect(await field.getValue()).toBe('Hungary');
    await type('aus');
    expect(country()).toBe('');
    await field.selectOption({ text: 'Austria' });
    expect(country()).toBe('AT');
    expect(await field.getValue()).toBe('Austria');
  });

  it('takes a name that was typed or filled in by the browser', async () => {
    const { field, type, country } = await show();
    await type("cote d'ivoire");
    expect(country()).toBe('CI');
    await field.blur();
    expect(await field.getValue()).toBe('Côte d’Ivoire');
  });

  it('takes the only country that fits when the field is left', async () => {
    const { field, type, country } = await show();
    await type('slovak');
    expect(country()).toBe('');
    await field.blur();
    expect(country()).toBe('SK');
    expect(await field.getValue()).toBe('Slovakia');
  });

  it('keeps the text and says what is wrong when it is no country', async () => {
    const { page, frame, field, type, country } = await show();
    await type('Atlantis');
    expect(await frame.hasErrors()).toBe(false);
    await field.blur();
    expect(country()).toBe('');
    expect(await field.getValue()).toBe('Atlantis');
    expect(await frame.getTextErrors()).toEqual(['Missing.']);

    page.form().reset({ country: 'HU' });
    expect(await field.getValue()).toBe('Hungary');
    expect(await frame.hasErrors()).toBe(false);
  });

  it('offers "Any country" in a filter, also when it is typed', async () => {
    const { page, field, type, country } = await show(FilterPage);
    await field.focus();
    const options = await field.getOptions();
    expect(options).toHaveLength(250);
    expect(await options[0].getText()).toBe('Any country');
    await options[0].click();
    expect(country()).toBe('Any');
    expect(await field.getValue()).toBe('Any country');

    await type('austria');
    expect(country()).toBe('AT');
    await type('any c');
    await field.blur();
    expect(country()).toBe('Any');
    page.form().reset({ country: 'HU' });
    expect(await field.getValue()).toBe('Hungary');
  });

  it('offers all countries first, and none is chosen by the Enter key', async () => {
    const { field } = await show();
    await field.focus();
    expect((await field.getOptions()).length).toBe(249);
    const active = async () => (await field.host()).getAttribute('aria-activedescendant');
    expect(await active()).toBeNull();
    await field.clear();
    await field.enterText('pol');
    // Material looks at the new options a moment later.
    await new Promise((done) => setTimeout(done));
    expect(await active()).not.toBeNull();
  });
});

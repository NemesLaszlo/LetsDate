import {
  booleanAttribute,
  Component,
  computed,
  effect,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';
import { MatAutocomplete, MatAutocompleteTrigger } from '@angular/material/autocomplete';
import { MatOption } from '@angular/material/core';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { errorText } from '../form/error-text';
import {
  countryCode,
  countryName,
  countryOrAnyCode,
  countryOrAnyName,
  findCountries,
  findCountriesOrAny,
} from './countries';

/**
 * A country, found by typing and chosen from a list. The form gets the two letters of the country, and nothing as long as the
 * text is not the name of one. With `withAny`, it also offers "Any country", whose value is `anyCountry`.
 *
 *     <app-country-field label="Country" [formField]="form.country" />
 */
@Component({
  selector: 'app-country-field',
  imports: [
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatOption,
  ],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" hideRequiredMarker>
      <mat-label>{{ label() }}</mat-label>
      <input
        #box
        matInput
        [autocomplete]="withAny() ? 'off' : 'country-name'"
        [value]="text()"
        [required]="required()"
        [matAutocomplete]="list"
        (focus)="search.set('')"
        (input)="type(box.value)"
        (blur)="leave()"
      />
      <!-- The first one is only chosen by the Enter key when it was searched for. -->
      <mat-autocomplete
        #list="matAutocomplete"
        [autoActiveFirstOption]="search() !== ''"
        (optionSelected)="choose($event.option.value)"
      >
        @for (country of found(); track country.code) {
          <mat-option [value]="country.name">{{ country.name }}</mat-option>
        }
      </mat-autocomplete>
      <mat-error>{{ error() }}</mat-error>
    </mat-form-field>
  `,
})
export class CountryField implements FormValueControl<string> {
  readonly value = model('');
  readonly label = input.required<string>();
  readonly withAny = input(false, { transform: booleanAttribute });

  // Filled by the form
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touched = input(false);
  readonly required = input(false, { transform: booleanAttribute });
  readonly touch = output();

  /** What stands in the field. It stays as it was typed while it means the same country, or none. */
  protected readonly text = linkedSignal<string, string>({
    source: this.value,
    computation: (code, before) =>
      before && this.codeOf(before.value) === code ? before.value : this.nameOf(code),
  });
  /** What was typed since the field has the focus. Without it, the list has all countries. */
  protected readonly search = signal('');
  protected readonly found = computed(() =>
    this.withAny() ? findCountriesOrAny(this.search()) : findCountries(this.search()),
  );
  protected readonly error = computed(() => errorText([this], 'Choose a country from the list.'));
  private readonly control = viewChild.required(MatInput);

  constructor() {
    // Material reads this by itself only from a form that knows the input.
    effect(() => {
      const control = this.control();
      control.errorState = this.touched() && this.errors().length > 0;
      control.stateChanges.next();
    });
  }

  focus(options?: FocusOptions): void {
    this.control().focus(options);
  }

  reset(): void {
    this.text.set(this.nameOf(this.value()));
  }

  protected type(text: string): void {
    this.search.set(text);
    this.text.set(text);
    this.value.set(this.codeOf(text));
  }

  protected choose(name: string): void {
    this.search.set('');
    this.text.set(name);
    this.value.set(this.codeOf(name));
  }

  /** A text that fits only one country means this one. */
  protected leave(): void {
    const [first, ...others] = this.found();
    if (!this.value() && this.search() && first && others.length === 0) this.choose(first.name);
    else if (this.value()) this.reset();
    this.touch.emit();
  }

  private nameOf(code: string): string {
    return this.withAny() ? countryOrAnyName(code) : countryName(code);
  }

  private codeOf(name: string): string {
    return this.withAny() ? countryOrAnyCode(name) : countryCode(name);
  }
}

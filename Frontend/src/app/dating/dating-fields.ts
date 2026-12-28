import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { CountryField } from '../shared/country/country-field';
import { DateField } from '../shared/form/date-field';
import { SelectField } from '../shared/form/select-field';
import { TextField } from '../shared/form/text-field';
import { DatingDetails, genders, latestBirthDate } from './dating-details';

/** The profile fields that registration and "complete your profile" ask for. */
@Component({
  selector: 'app-dating-fields',
  imports: [CountryField, DateField, FormField, SelectField, TextField],
  template: `
    <app-text-field label="Name others see" autocomplete="given-name" [field]="details().knownAs" />
    <div class="pair">
      <app-date-field
        label="Date of birth"
        autocomplete="bday"
        startView="multi-year"
        [startAt]="latest"
        [field]="details().birthDate"
      />
      <app-select-field label="Gender" [choices]="genders" [field]="details().gender" />
    </div>
    <div class="pair">
      <app-text-field label="City" autocomplete="address-level2" [field]="details().city" />
      <app-country-field label="Country" [formField]="details().country" />
    </div>
  `,
  styles: `
    :host,
    .pair {
      display: grid;
      gap: 1rem;
      grid-template-columns: minmax(0, 1fr);
      align-items: start;
    }
    @media (min-width: 480px) {
      .pair {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
  `,
})
export class DatingFields {
  readonly details = input.required<FieldTree<DatingDetails>>();
  protected readonly genders = genders;
  protected readonly latest = latestBirthDate();
}

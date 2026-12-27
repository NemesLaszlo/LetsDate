import { Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { ProfileDetails } from '../../api/models';
import { DateField } from '../../shared/form/date-field';
import { SelectField } from '../../shared/form/select-field';
import { TextField } from '../../shared/form/text-field';
import { genders, latestBirthDate } from './account-rules';

/** The profile fields that registration and "complete your profile" ask for. */
@Component({
  selector: 'app-details-fields',
  imports: [DateField, SelectField, TextField],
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
      <app-text-field label="Country" autocomplete="country-name" [field]="details().country" />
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
export class DetailsFields {
  readonly details = input.required<FieldTree<ProfileDetails>>();
  protected readonly genders = genders;
  protected readonly latest = latestBirthDate();
}

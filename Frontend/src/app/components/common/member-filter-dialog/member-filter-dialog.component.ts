import { Component, computed, inject, linkedSignal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  required,
  validate,
} from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MultiSelectFieldComponent } from '@components/common/multi-select-field/multi-select-field.component';
import { Gender, LookingFor, MemberFilter } from '../../../api/members-api';
import { genders, minimumAge } from '../../../dating/dating-details';
import {
  countFilters,
  maximumAge,
  maximumInterests,
  noFilter,
} from '../../../dating/member-filter/member-filter';
import { CountryField } from '../../../shared/country/country-field';
import { NumberField } from '../../../shared/form/number-field';
import { Choice, SelectField } from '../../../shared/form/select-field';
import { submission } from '../../../shared/form/submission';
import { factChoices } from '../../../shared/profile-view/facts';
import { LoadState } from '../../../shared/states/load-state';
import { MemberFilterDialogData } from './member-filter-dialog-data';

interface Fields {
  country: string;
  gender: Gender | 'all' | '';
  minAge: number | null;
  maxAge: number | null;
  lookingFor: LookingFor | '';
  interests: string[];
}

const ageText = `Enter an age from ${minimumAge} to ${maximumAge}.`;

/** The filters of the member list and of Discover. Closes with the new filter, or with nothing. */
@Component({
  selector: 'app-member-filter-dialog',
  imports: [
    CountryField,
    FormField,
    FormRoot,
    LoadState,
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MultiSelectFieldComponent,
    NumberField,
    SelectField,
  ],
  templateUrl: './member-filter-dialog.component.html',
  styleUrl: './member-filter-dialog.component.scss',
})
export class MemberFilterDialogComponent {
  private readonly dialogRef =
    inject<MatDialogRef<MemberFilterDialogComponent, MemberFilter>>(MatDialogRef);
  private readonly data = inject<MemberFilterDialogData>(MAT_DIALOG_DATA);

  protected readonly options = this.data.options;
  protected readonly genders: Choice<Gender | 'all'>[] = [
    ...genders,
    { value: 'all', label: 'Everyone' },
  ];
  protected readonly answers: Choice<LookingFor | ''>[] = [
    { value: '', label: 'Any answer' },
    ...Object.entries(factChoices.lookingFor).map(([value, label]) => ({
      value: value as LookingFor,
      label,
    })),
  ];
  protected readonly maximumInterests = maximumInterests;
  protected readonly canReset = countFilters(this.data.filter) > 0;

  // The fields appear together with the options, so nobody has typed yet when these arrive.
  private readonly model = linkedSignal<Fields>(() => this.toFields(this.data.filter));
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.country, { message: 'Choose a country from the list.' });
      for (const age of [path.minAge, path.maxAge]) {
        required(age, { message: ageText });
        min(age, minimumAge, { message: ageText });
        max(age, maximumAge, { message: ageText });
      }
      validate(path.maxAge, ({ value, valueOf }) => {
        const from = valueOf(path.minAge);
        const to = value();
        return from !== null && to !== null && to < from
          ? { kind: 'order', message: 'This must not be lower than the first age.' }
          : undefined;
      });
      maxLength(path.interests, maximumInterests, { message: `Choose up to ${maximumInterests}.` });
    },
    { submission: submission(async (fields: Fields) => this.apply(fields)) },
  );

  protected readonly interests = computed<Choice<string>[]>(() =>
    this.options.interests().map(({ id, name }) => ({ value: id, label: name })),
  );

  protected reset(): void {
    this.dialogRef.close(noFilter);
  }

  /** Leaves out what the administrators have switched off since: nobody could see that it still filters. */
  private toFields({ country, gender, lookingFor, interests, ...ages }: MemberFilter): Fields {
    const start = this.options.start();
    const known = this.options.interests().map(({ id }) => id);
    return {
      ...ages,
      country: country ?? start?.country ?? '',
      gender: gender ?? start?.gender ?? '',
      lookingFor: (this.options.hasLookingFor() && lookingFor) || '',
      interests: interests.filter((id) => known.includes(id)),
    };
  }

  /** The address names only what differs from the start. */
  private apply({ country, gender, minAge, maxAge, lookingFor, interests }: Fields): void {
    const start = this.options.start();
    this.dialogRef.close({
      country: country === start?.country ? undefined : country,
      gender: !gender || gender === start?.gender ? undefined : gender,
      minAge: minAge ?? noFilter.minAge,
      maxAge: maxAge ?? noFilter.maxAge,
      lookingFor: lookingFor || undefined,
      interests,
    });
  }
}

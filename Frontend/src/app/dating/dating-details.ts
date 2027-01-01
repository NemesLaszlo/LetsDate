import { apply, maxDate, maxLength, minDate, required, schema } from '@angular/forms/signals';
import { OwnFields } from '../api/account-api';
import { Gender } from '../api/members-api';
import { isoDay } from '../core/local-day';
import { Choice } from '../shared/form/select-field';

/** What LetsDate asks for on top of an account. */
export interface DatingDetails {
  knownAs: string;
  birthDate: Date | null;
  gender: Gender | '';
  city: string;
  /** The two letters of ISO 3166-1. */
  country: string;
}

export const emptyDatingDetails: DatingDetails = {
  knownAs: '',
  birthDate: null,
  gender: '',
  city: '',
  country: '',
};

// The same limits as on the server, which checks them again.
export const minimumAge = 18;

export const genders: Choice<Gender>[] = [
  { value: 'Female', label: 'Female' },
  { value: 'Male', label: 'Male' },
];

/** The latest date of birth of somebody who is old enough. */
export function latestBirthDate(today = new Date()): Date {
  return new Date(today.getFullYear() - minimumAge, today.getMonth(), today.getDate());
}

/** Where somebody lives, also on the own profile. */
export const placeRules = schema<Pick<DatingDetails, 'city' | 'country'>>((path) => {
  required(path.city, { message: 'Enter your city.' });
  maxLength(path.city, 100, { message: 'Use at most 100 characters.' });
  required(path.country, { message: 'Choose your country from the list.' });
});

/** The name that others see, also on the own profile. */
export const nameRules = schema<Pick<DatingDetails, 'knownAs'>>((path) => {
  required(path.knownAs, { message: 'Enter the name that others see.' });
  maxLength(path.knownAs, 50, { message: 'Use at most 50 characters.' });
});

export const datingRules = schema<DatingDetails>((path) => {
  apply(path, nameRules);
  required(path.birthDate, { message: 'Enter your date of birth, like 4/23/1990.' });
  minDate(path.birthDate, new Date(1900, 0, 1), { message: 'Enter a date after 1900.' });
  maxDate(path.birthDate, () => latestBirthDate(), {
    message: `You must be at least ${minimumAge} years old.`,
  });
  required(path.gender, { message: 'Choose your gender.' });
  apply(path, placeRules);
});

/** The details as the server reads them: the date of birth is a day without a time zone. */
export function toOwnFields(details: DatingDetails): OwnFields {
  return { ...details, birthDate: details.birthDate && isoDay(details.birthDate) };
}

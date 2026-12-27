import {
  email,
  maxDate,
  maxLength,
  minDate,
  minLength,
  pattern,
  required,
  schema,
} from '@angular/forms/signals';
import { Credentials, Gender, ProfileDetails } from '../../api/models';
import { Choice } from '../../shared/form/select-field';

// The same limits as on the server, which checks them again.
export const minimumAge = 18;
const minimumPassword = 10;

export const emptyDetails: ProfileDetails = {
  knownAs: '',
  birthDate: null,
  gender: '',
  city: '',
  country: '',
};

export const genders: Choice<Gender | ''>[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];

/** The latest date of birth of somebody who is old enough. */
export function latestBirthDate(today = new Date()): Date {
  return new Date(today.getFullYear() - minimumAge, today.getMonth(), today.getDate());
}

/** User name, email and password of a new account. */
export const newAccountRules = schema<Credentials & { email: string }>((path) => {
  required(path.userName, { message: 'Enter a user name.' });
  minLength(path.userName, 3, { message: 'Use at least 3 characters.' });
  maxLength(path.userName, 40, { message: 'Use at most 40 characters.' });
  pattern(path.userName, /^[\p{L}\p{N}._-]*$/u, {
    message: 'Use only letters, numbers, dots, hyphens and underscores.',
  });
  required(path.email, { message: 'Enter your email address.' });
  email(path.email, { message: 'Enter a full address, like name@example.com.' });
  required(path.password, { message: 'Enter a password.' });
  minLength(path.password, minimumPassword, {
    message: `Use at least ${minimumPassword} characters.`,
  });
});

/** The fields that every member has. */
export const detailsRules = schema<ProfileDetails>((path) => {
  required(path.knownAs, { message: 'Enter the name that others see.' });
  maxLength(path.knownAs, 40, { message: 'Use at most 40 characters.' });
  required(path.birthDate, { message: 'Enter your date of birth, like 4/23/1990.' });
  minDate(path.birthDate, new Date(1900, 0, 1), { message: 'Enter a date after 1900.' });
  maxDate(path.birthDate, () => latestBirthDate(), {
    message: `You must be at least ${minimumAge} years old.`,
  });
  required(path.gender, { message: 'Choose your gender.' });
  required(path.city, { message: 'Enter your city.' });
  required(path.country, { message: 'Enter your country.' });
});

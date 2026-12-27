import { email, maxLength, minLength, pattern, required, schema } from '@angular/forms/signals';
import { NewAccount } from '../../api/account-api';

// The same limits as on the server, which checks them again.
export const minimumPassword = 10;

/** User name, email and password of a new account. */
export const newAccountRules = schema<NewAccount>((path) => {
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

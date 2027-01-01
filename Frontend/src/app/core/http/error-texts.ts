import { ErrorCode } from '../../api/error-code';

/**
 * What a person reads for each error of the server: what happened, and what to do next where that is not obvious. The server
 * sends a text as well, which is for people who use the API without these pages.
 */
export const errorTexts: Record<ErrorCode, string> = {
  Unexpected: 'Something went wrong. Try again.',
  InvalidInput: 'Some of the values are not valid.',
  LoginRequired: 'Please sign in again.',
  Forbidden: 'You do not have permission to do this.',
  NotFound: 'This does not exist, or it is not here any more.',
  ServerBusy: 'Too much is going on at the moment. Try again in a few seconds.',

  WrongPassword:
    'The user name or the password is wrong. After several wrong tries, wait 15 minutes.',
  InvalidToken: 'This link was used before or is too old. Ask for a new one.',
  EmailNotConfirmed: 'Confirm your email address first. The link is in the email you got.',
  UserNameTaken: 'This user name is taken.',
  EmailTaken: 'Another account has this email address.',
  TooManyRequests: 'Too many attempts. Wait a moment and try again.',

  ProfileIncomplete: 'Complete your profile first.',
  MemberSuspended: 'Your profile is suspended.',
  ProfileChanged:
    'The moderators have cleared the texts of your profile since you opened this page. Reload it to go on.',
  MemberTooYoung: 'You must be at least 18 years old.',
  PhotoLimitReached: 'You have as many photos as you can have. Delete one first.',
  FileTooLarge: 'This file is too large. Choose a smaller one.',
  NotAPicture: 'This file is not a picture that can be used. Choose another one.',
  FileStoreUnavailable: 'Photos cannot be reached at the moment. Try again in a few minutes.',

  ConversationClosed: 'You can no longer write in this conversation.',
  ChatNotAllowed: 'You can write when you both like each other.',
  RateLimited: 'You did this very often in a short time. Wait a while and try again.',
  DailyLimitReached: 'You started many new conversations today. Try again tomorrow.',

  AlreadySettled: 'Somebody else has already settled this.',
};

/** Undefined for a code that this version of the pages does not know. */
export function errorText(code: string | null): string | undefined {
  return code && Object.hasOwn(errorTexts, code) ? errorTexts[code as ErrorCode] : undefined;
}

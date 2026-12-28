import type { ErrorResponseDto } from './generated';

/** Of the accounts, which the description of the API does not have yet. */
type AccountErrorCode =
  | 'WrongPassword'
  | 'InvalidToken'
  | 'EmailNotConfirmed'
  | 'UserNameTaken'
  | 'EmailTaken'
  | 'TooManyRequests';

/**
 * The errors that the server tells apart. A new one comes with the generated client, and the build then fails until it has a
 * text in `core/http/error-texts.ts`.
 */
export type ErrorCode = ErrorResponseDto['error'] | AccountErrorCode;

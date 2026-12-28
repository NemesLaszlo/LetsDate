/**
 * The errors that the server tells apart, by their names in `Backend/Common/ErrorCode.cs`. The build fails when one of them
 * has no text in `core/http/error-texts.ts`.
 */
export type ErrorCode =
  | 'Unexpected'
  | 'InvalidInput'
  | 'LoginRequired'
  | 'Forbidden'
  | 'NotFound'
  | 'ServerBusy'
  // Accounts
  | 'WrongPassword'
  | 'InvalidToken'
  | 'EmailNotConfirmed'
  | 'UserNameTaken'
  | 'EmailTaken'
  | 'TooManyRequests'
  // Members and photos
  | 'ProfileIncomplete'
  | 'MemberSuspended'
  | 'MemberTooYoung'
  | 'PhotoLimitReached'
  | 'FileTooLarge'
  | 'NotAPicture'
  | 'FileStoreUnavailable'
  // Conversations
  | 'ConversationClosed'
  | 'ChatNotAllowed'
  | 'RateLimited'
  | 'DailyLimitReached'
  // Moderation
  | 'AlreadySettled';

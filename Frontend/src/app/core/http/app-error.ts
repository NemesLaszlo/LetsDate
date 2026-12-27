import { HttpErrorResponse } from '@angular/common/http';

export type ErrorKind =
  | 'offline'
  | 'invalid'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'tooMany'
  | 'server'
  | 'unexpected';

const texts: Record<ErrorKind, string> = {
  offline: 'The server cannot be reached. Check your connection and try again.',
  invalid: 'Some of the values are not valid.',
  unauthorized: 'Please sign in again.',
  forbidden: 'You do not have permission to do this.',
  notFound: 'This does not exist, or it was deleted.',
  conflict: 'Somebody else changed this in the meantime. Reload the page and try again.',
  tooMany: 'Too many attempts. Wait a moment and try again.',
  server: 'The server has a problem. Try again in a few minutes.',
  unexpected: 'Something went wrong. Try again.',
};

/** The only kind of error that pages see. They show its `text`. */
export class AppError extends Error {
  readonly kind: ErrorKind;
  /** Texts for single fields, by the name of the field in the request. */
  readonly fields: Record<string, string>;
  /** Finds the request in the log of the server. */
  readonly requestId: string | null;

  constructor(
    kind: ErrorKind,
    message?: string | null,
    more: { fields?: Record<string, string>; requestId?: string | null; cause?: unknown } = {},
  ) {
    super(message || texts[kind], { cause: more.cause });
    this.name = 'AppError';
    this.kind = kind;
    this.fields = more.fields ?? {};
    this.requestId = more.requestId ?? null;
  }

  /** What the page shows: the message, and the number of the request where somebody may have to look it up. */
  get text(): string {
    if (!this.requestId || ownMistakes.includes(this.kind)) return this.message;
    return `${this.message} Request: ${this.requestId}`;
  }
}

/** Errors that the person can put right. Nobody has to look for them in the log. */
const ownMistakes: ErrorKind[] = ['invalid', 'unauthorized', 'tooMany'];

/** Turns anything that was thrown into an `AppError`. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  // A resource wraps values that are not an Error.
  if (error instanceof Error && error.cause instanceof AppError) return error.cause;
  if (!(error instanceof HttpErrorResponse)) {
    return new AppError('unexpected', null, { cause: error });
  }

  const kind = kindOf(error.status);
  const body = readBody(error.error);
  // A text about an error inside the server helps nobody who uses the page.
  const message = kind === 'server' || kind === 'offline' ? null : body.message;
  return new AppError(kind, message, {
    fields: body.fields,
    requestId: body.requestId,
    cause: error,
  });
}

function kindOf(status: number): ErrorKind {
  switch (status) {
    case 0:
    case 502:
    case 503:
    case 504:
      return 'offline';
    case 400:
    case 422:
      return 'invalid';
    case 401:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'notFound';
    case 409:
      return 'conflict';
    case 429:
      return 'tooMany';
    default:
      return status >= 500 ? 'server' : 'unexpected';
  }
}

/** Reads the error body of the server: `{ requestId, error, message, details }`. */
function readBody(body: unknown): {
  message: string | null;
  requestId: string | null;
  fields: Record<string, string>;
} {
  if (!isRecord(body)) return { message: null, requestId: null, fields: {} };
  const fields: Record<string, string> = {};
  if (isRecord(body['details'])) {
    for (const [name, value] of Object.entries(body['details'])) {
      const text: unknown = Array.isArray(value) ? value[0] : value;
      if (typeof text === 'string') fields[name.charAt(0).toLowerCase() + name.slice(1)] = text;
    }
  }
  return { message: textOf(body['message']), requestId: textOf(body['requestId']), fields };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textOf(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

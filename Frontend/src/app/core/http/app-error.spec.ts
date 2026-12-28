import { HttpErrorResponse } from '@angular/common/http';
import { AppError, ErrorKind, toAppError } from './app-error';
import { errorText, errorTexts } from './error-texts';

const response = (status: number, error: unknown = null) =>
  toAppError(new HttpErrorResponse({ status, error }));

describe('toAppError', () => {
  it.each<[number, ErrorKind]>([
    [0, 'offline'],
    [400, 'invalid'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'notFound'],
    [409, 'conflict'],
    [413, 'invalid'],
    [418, 'unexpected'],
    [422, 'invalid'],
    [429, 'tooMany'],
    [500, 'server'],
    [503, 'offline'],
  ])('reads the status %i as "%s"', (status, kind) => {
    const error = response(status);
    expect(error.kind).toBe(kind);
    expect(error.message).not.toBe('');
  });

  it('has its own text for a code, and that of the server for one that it does not know', () => {
    const error = response(409, { error: 'PhotoLimitReached', message: 'Limit: 6.' });
    expect(error.code).toBe('PhotoLimitReached');
    expect(error.text).toBe(errorTexts.PhotoLimitReached);

    const newer = response(400, { error: 'SomethingNew', message: 'Not on Sundays.' });
    expect(newer.code).toBeNull();
    expect(newer.text).toBe('Not on Sundays.');
  });

  it('tells a service that is away from a server that is away', () => {
    const error = response(503, { requestId: 'abc', error: 'FileStoreUnavailable' });
    expect(error.kind).toBe('unavailable');
    expect(error.text).toBe(`${errorTexts.FileStoreUnavailable} Request: abc`);
    // A proxy in front of the server has no code of ours.
    expect(response(503, { error: 'Service Unavailable' }).kind).toBe('offline');
  });

  it.each<[number, boolean]>([
    [400, false],
    [401, false],
    [403, false],
    [404, false],
    [409, false],
    [413, false],
    [429, false],
    [418, true],
    [500, true],
  ])('names the request after the status %i: %s', (status, named) => {
    expect(response(status, { requestId: 'abc' }).text.includes('Request: abc')).toBe(named);
  });

  it('reads the texts for single fields', () => {
    const error = response(400, {
      error: 'InvalidInput',
      details: { UserName: ['Taken.', 'Too short.'], email: 'Not valid.', other: 5 },
    });
    expect(error.fields).toEqual({ userName: 'Taken.', email: 'Not valid.' });
  });

  it('does not show the text of an error inside the server', () => {
    const error = response(500, { requestId: 'abc', message: 'NullReferenceException at line 5' });
    expect(error.message).not.toContain('NullReference');
    expect(error.requestId).toBe('abc');
  });

  it.each([['a page of a proxy'], [null], [[1, 2]], [{ message: 5, details: 'text' }]])(
    'survives the body %j',
    (body) => expect(response(400, body).fields).toEqual({}),
  );

  it('keeps an AppError, also inside another error', () => {
    const error = new AppError('conflict');
    expect(toAppError(error)).toBe(error);
    expect(toAppError(new Error('wrapped', { cause: error }))).toBe(error);
    expect(toAppError('text').kind).toBe('unexpected');
  });
});

describe('errorText', () => {
  it('has a sentence for every code', () => {
    for (const [code, text] of Object.entries(errorTexts)) {
      expect(text, code).toMatch(/^[A-Z].*\.$/);
    }
  });

  it.each([null, '', 'constructor', 'SomethingNew'])('has none for %j', (code) => {
    expect(errorText(code)).toBeUndefined();
  });
});

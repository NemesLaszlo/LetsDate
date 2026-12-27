import { HttpErrorResponse } from '@angular/common/http';
import { AppError, ErrorKind, toAppError } from './app-error';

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

  it('takes the text, the fields and the request from the body of the server', () => {
    const error = response(400, {
      requestId: 'abc',
      error: 'InvalidInput',
      message: 'The user name is taken.',
      details: { UserName: ['Taken.', 'Too short.'], email: 'Not valid.', other: 5 },
    });
    expect(error.message).toBe('The user name is taken.');
    expect(error.requestId).toBe('abc');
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

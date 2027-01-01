import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Session } from '../session';
import { AppError } from './app-error';
import { errorInterceptor } from './error-interceptor';

describe('errorInterceptor', () => {
  const ended = vi.fn();
  let failure: unknown;

  function fail(status: number) {
    TestBed.inject(HttpClient)
      .get('/api/members')
      .subscribe({ error: (error: unknown) => (failure = error) });
    TestBed.inject(HttpTestingController)
      .expectOne('/api/members')
      .flush(null, { status, statusText: 'Failed' });
  }

  beforeEach(() => {
    ended.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Session, useValue: { ended } },
      ],
    });
  });

  it('turns a failed request into an AppError', () => {
    fail(404);
    expect(failure).toBeInstanceOf(AppError);
    expect((failure as AppError).kind).toBe('notFound');
    expect(ended).not.toHaveBeenCalled();
  });

  it.each([
    ['its JSON', '{"requestId":"abc","error":"ServerBusy"}', 'ServerBusy'],
    ['the status, when there is none', '<h1>Bad gateway</h1>', null],
  ])('reads the error of a file that cannot be loaded: %s', async (_name, text, code) => {
    TestBed.inject(HttpClient)
      .get('/api/file', { responseType: 'blob' })
      .subscribe({ error: (error: unknown) => (failure = error) });
    failure = undefined;
    TestBed.inject(HttpTestingController)
      .expectOne('/api/file')
      .flush(new Blob([text]), { status: 503, statusText: 'Failed' });
    await vi.waitFor(() => expect(failure).toBeInstanceOf(AppError));
    expect(failure).toMatchObject({ kind: code ? 'unavailable' : 'offline', code });
  });

  it('ends the session when the server does not know the user any more', () => {
    fail(401);
    expect(ended).toHaveBeenCalledOnce();
  });
});

import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { AccountApi, SignedInUser } from '../api/account-api';
import { AccountMemory } from './account-memory';
import { AppError } from './http/app-error';
import { Session } from './session';

const anna: SignedInUser = {
  id: 'm1',
  userName: 'anna',
  email: null,
  displayName: 'Anna',
  photoUrl: null,
  permissions: ['Public', 'PhotoModerator'],
  profileComplete: true,
};

describe('Session', () => {
  const me = vi.fn<() => Observable<SignedInUser | null>>();
  const deleteAccount = vi.fn<() => Observable<void>>();
  let session: Session;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    me.mockReset().mockReturnValue(of(anna));
    deleteAccount.mockReset().mockReturnValue(of(undefined));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AccountApi, useValue: { me, deleteAccount, signOut: () => of(undefined) } },
      ],
    });
    session = TestBed.inject(Session);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true) as never;
  });
  const signInPage = (returnUrl?: string) => [['/sign-in'], { queryParams: { returnUrl } }];

  it('asks the server only once, and again after a failure', async () => {
    me.mockReturnValueOnce(throwError(() => new AppError('offline')));
    await expect(session.load()).rejects.toThrow();
    expect(await session.load()).toEqual(anna);
    expect(await session.load()).toEqual(anna);
    expect(me).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['signOut', () => session.signOut()],
    ['deleteAccount', () => session.deleteAccount('secret')],
  ])('leads to the sign-in page after %s', async (_name, leave) => {
    await session.load();
    await leave();
    expect(session.user()).toBeNull();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(...signInPage());
  });

  it('leads there and back when the server ends the session, once for many requests', async () => {
    await session.load();
    session.ended();
    session.ended();
    expect(session.user()).toBeNull();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(...signInPage('/'));
  });

  describe('forgets what the browser remembers for the account', () => {
    beforeEach(() => {
      localStorage.clear();
      localStorage.setItem('letsdate.theme', 'dark');
      TestBed.inject(AccountMemory).write('m1', 'filter', { minAge: '30' });
    });

    it.each([
      ['after signing out', () => session.signOut()],
      ['after the account was deleted', () => session.deleteAccount('secret')],
      ['when the server ends the session', () => session.ended()],
    ])('%s', async (_name, leave) => {
      await session.load();
      expect(localStorage).toHaveLength(2);
      await leave();
      expect(Object.keys(localStorage)).toEqual(['letsdate.theme']);
    });

    it('when the session has ended before the start', async () => {
      me.mockReturnValue(of(null));
      await session.load();
      expect(Object.keys(localStorage)).toEqual(['letsdate.theme']);
    });

    it('but not when the server does not answer', async () => {
      me.mockReturnValue(throwError(() => new AppError('offline')));
      await expect(session.load()).rejects.toThrow();
      expect(localStorage).toHaveLength(2);
    });
  });

  it('stays when the account could not be deleted', async () => {
    await session.load();
    deleteAccount.mockReturnValue(throwError(() => new AppError('invalid')));
    await expect(session.deleteAccount('wrong')).rejects.toThrow();
    expect(session.user()).toEqual(anna);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('takes over a new photo, but nobody who signed out in the meantime', async () => {
    await session.load();
    me.mockReturnValue(of({ ...anna, photoUrl: '/new.jpg' }));
    await session.refresh();
    expect(session.user()?.photoUrl).toBe('/new.jpg');

    const late = new Subject<SignedInUser>();
    me.mockReturnValue(late);
    const refreshed = session.refresh();
    await session.signOut();
    late.next(anna);
    await refreshed;
    expect(session.user()).toBeNull();
  });

  it('knows what the user may do, and nothing while nobody is signed in', async () => {
    expect(session.has('Public')).toBe(false);
    await session.load();
    expect(session.has('PhotoModerator')).toBe(true);
    expect(session.has('Moderator')).toBe(false);
  });

  it('keeps the user when "refresh" fails', async () => {
    await session.load();
    me.mockReturnValue(throwError(() => new AppError('offline')));
    await session.refresh();
    expect(session.user()).toEqual(anna);
    expect(session.userId()).toBe('m1');
  });
});

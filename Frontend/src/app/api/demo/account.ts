import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import {
  AccountApi,
  Credentials,
  NewAccount,
  SignedInUser,
  SignInOptions,
  SignInProvider,
} from '../account-api';
import { accountOf } from './accounts';
import { me, person } from './people';
import { held } from './permissions';
import { answer, answerData, changeScenario, scenario } from './scenario';

function signedIn(userName: string): SignedInUser {
  const { id, displayName, photoUrl, permissions, hasProfile } = accountOf(userName)!;
  const { incomplete = !hasProfile, permissions: others } = scenario();
  return {
    id,
    userName,
    email: `${userName}@example.com`,
    displayName,
    photoUrl: incomplete ? null : photoUrl,
    permissions: held(others ?? permissions),
    profileComplete: !incomplete,
  };
}

@Injectable()
export class DemoAccountApi extends AccountApi {
  private readonly document = inject(DOCUMENT);

  options(): Observable<SignInOptions> {
    return answerData(() => ({
      methods: ['local', 'microsoft', 'google'],
      registrationOpen: true,
      setupNeeded: false,
      ...scenario().options,
    }));
  }

  me(): Observable<SignedInUser | null> {
    return answer(() => {
      const { user } = scenario();
      return user ? signedIn(user) : null;
    });
  }

  signIn({ userName, password }: Credentials): Observable<SignedInUser> {
    if (password === 'wrong') {
      return throwError(() => new AppError('invalid', 'The user name or the password is wrong.'));
    }
    // The conversations and likes of the demo are those of "Anna", so every other member name signs in as her.
    const account = accountOf(userName.trim().toLowerCase());
    return this.enter({ user: account?.hasProfile === false ? account.userName : me.userName });
  }

  startSignIn(_provider: SignInProvider, returnUrl: string): void {
    changeScenario({ user: me.userName, incomplete: true, permissions: [] });
    this.document.location.assign(returnUrl);
  }

  register({ userName }: NewAccount): Observable<SignedInUser> {
    if (person(userName.toLowerCase())) {
      return throwError(
        () => new AppError('invalid', null, { fields: { userName: 'This user name is taken.' } }),
      );
    }
    return this.enter({ permissions: [] });
  }

  setUp(): Observable<SignedInUser> {
    return this.enter({ incomplete: true, options: { setupNeeded: false } });
  }

  completeProfile(): Observable<SignedInUser> {
    return this.enter({ incomplete: false });
  }

  signOut(): Observable<void> {
    return answer(() =>
      changeScenario({ user: undefined, incomplete: undefined, permissions: undefined }),
    );
  }

  deleteAccount(password: string): Observable<void> {
    if (password === 'wrong') {
      return throwError(
        () => new AppError('invalid', null, { fields: { password: 'This password is wrong.' } }),
      );
    }
    return this.signOut();
  }

  private enter(change: Parameters<typeof changeScenario>[0]): Observable<SignedInUser> {
    return answer(() => {
      const { user = me.userName } = { ...scenario(), ...change };
      changeScenario({ ...change, user });
      return signedIn(user);
    });
  }
}

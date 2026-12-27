import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import {
  AccountApi,
  Credentials,
  NewAccount,
  OwnFields,
  Role,
  SignedInUser,
} from '../api/account-api';

export function canModerate(user: SignedInUser | null): boolean {
  return !!user && (user.roles.includes('Moderator') || user.roles.includes('Admin'));
}

export function isAdministrator(user: SignedInUser | null): boolean {
  return !!user && user.roles.includes('Admin' satisfies Role);
}

/** Who is signed in. The session itself is a cookie that scripts cannot read. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(AccountApi);
  private readonly router = inject(Router);
  private readonly current = signal<SignedInUser | null>(null);
  private loading: Promise<SignedInUser | null> | null = null;

  readonly user = this.current.asReadonly();
  /** Changes when somebody else signs in, and is undefined when nobody is. What belongs to one person starts again with it. */
  readonly userId = computed(() => this.current()?.id);
  readonly canModerate = computed(() => canModerate(this.current()));
  readonly isAdministrator = computed(() => isAdministrator(this.current()));

  /** Asks the server once who is signed in. After a failure, the next call asks again. */
  load(): Promise<SignedInUser | null> {
    this.loading ??= firstValueFrom(this.api.me()).then(
      (user) => {
        this.current.set(user);
        return user;
      },
      (error: unknown) => {
        this.loading = null;
        throw error;
      },
    );
    return this.loading.then(() => this.current());
  }

  /** Asks again after something changed that the frame shows, for example the main photo. */
  async refresh(): Promise<void> {
    try {
      const user = await firstValueFrom(this.api.me());
      // Somebody who signed out in the meantime stays signed out.
      if (!this.current()) return;
      if (user) this.current.set(user);
      else this.ended();
    } catch {
      // The old picture stays; the next page says what is wrong.
    }
  }

  signIn(credentials: Credentials): Promise<void> {
    return this.enter(this.api.signIn(credentials));
  }

  register(account: NewAccount, ownFields: OwnFields): Promise<void> {
    return this.enter(this.api.register(account, ownFields));
  }

  setUp(account: NewAccount): Promise<void> {
    return this.enter(this.api.setUp(account));
  }

  completeProfile(ownFields: OwnFields): Promise<void> {
    return this.enter(this.api.completeProfile(ownFields));
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.api.signOut(), { defaultValue: undefined });
    await this.leave();
  }

  async deleteAccount(password: string): Promise<void> {
    await firstValueFrom(this.api.deleteAccount(password), { defaultValue: undefined });
    await this.leave();
  }

  /** The server says that nobody is signed in any more. */
  ended(): void {
    if (this.current()) void this.leave(this.router.url);
  }

  private async enter(request: Observable<SignedInUser>): Promise<void> {
    this.current.set(await firstValueFrom(request));
  }

  /** The only way out: whoever is gone gets to the sign-in page, whatever page or dialog was open. */
  private async leave(returnUrl?: string): Promise<void> {
    this.current.set(null);
    await this.router.navigate(['/sign-in'], { queryParams: { returnUrl } });
  }
}

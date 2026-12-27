import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import { AccountApi } from '../api/account-api';
import {
  Credentials,
  ProfileDetails,
  Provider,
  Registration,
  Role,
  Setup,
  SignedInUser,
} from '../api/models';

export function canModerate(user: SignedInUser | null): boolean {
  return !!user && (user.roles.includes('Moderator') || user.roles.includes('Admin'));
}

/** Who is signed in. The session itself is a cookie that scripts cannot read. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(AccountApi);
  private readonly router = inject(Router);
  private readonly current = signal<SignedInUser | null>(null);
  private loading: Promise<SignedInUser | null> | null = null;

  readonly user = this.current.asReadonly();
  readonly canModerate = computed(() => canModerate(this.current()));

  hasRole(role: Role): boolean {
    return this.current()?.roles.includes(role) ?? false;
  }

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

  signIn(credentials: Credentials): Promise<void> {
    return this.enter(this.api.signIn(credentials));
  }

  signInWith(provider: Provider, returnUrl: string): Promise<void> {
    return this.enter(this.api.signInWith(provider, returnUrl));
  }

  register(registration: Registration): Promise<void> {
    return this.enter(this.api.register(registration));
  }

  setUp(setup: Setup): Promise<void> {
    return this.enter(this.api.setUp(setup));
  }

  completeProfile(details: ProfileDetails): Promise<void> {
    return this.enter(this.api.completeProfile(details));
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.api.signOut(), { defaultValue: undefined });
    this.current.set(null);
  }

  /** The server says that nobody is signed in any more. */
  ended(): void {
    if (!this.current()) return;
    this.current.set(null);
    void this.router.navigate(['/sign-in'], { queryParams: { returnUrl: this.router.url } });
  }

  async deleteAccount(password: string): Promise<void> {
    await firstValueFrom(this.api.deleteAccount(password), { defaultValue: undefined });
    this.current.set(null);
  }

  private async enter(request: Observable<SignedInUser>): Promise<void> {
    this.current.set(await firstValueFrom(request));
  }
}

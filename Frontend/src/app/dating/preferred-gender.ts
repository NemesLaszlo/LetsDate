import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ProfileApi } from '../api/profile-api';
import { Session } from '../core/session';
import { Gender } from '../api/members-api';

/** Whom the list of members shows without a filter: the other gender. Undefined until the own profile is there. */
@Injectable({ providedIn: 'root' })
export class PreferredGender {
  private readonly session = inject(Session);
  private readonly api = inject(ProfileApi);
  private readonly profile = rxResource({
    params: () => this.session.userId(),
    stream: () => this.api.get(),
  });

  readonly gender = computed<Gender | undefined>(() => {
    if (!this.profile.hasValue()) return undefined;
    return this.profile.value().gender === 'Female' ? 'Male' : 'Female';
  });
}

import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ProfileCatalogApiService } from '@services/api/profile-catalog-api.service';
import { forkJoin } from 'rxjs';
import { Gender } from '../../api/members-api';
import { ProfileApi } from '../../api/profile-api';

/** Whom the server lists without a filter. */
export interface FilterStart {
  country: string;
  gender: Gender;
}

/**
 * What the filter offers and what it starts with. Each page with the filter provides its own, so that a new country in the
 * own profile or a new interest is there at the next visit.
 */
@Injectable()
export class MemberFilterOptionsService {
  private readonly profileApi = inject(ProfileApi);
  private readonly profileCatalogApiService = inject(ProfileCatalogApiService);

  readonly loaded = rxResource({
    stream: () =>
      forkJoin({
        profile: this.profileApi.get(),
        catalog: this.profileCatalogApiService.get(),
      }),
  });

  /** That of the signed-in user. */
  readonly profile = computed(() =>
    this.loaded.hasValue() ? this.loaded.value().profile : undefined,
  );
  private readonly catalog = computed(() =>
    this.loaded.hasValue() ? this.loaded.value().catalog : undefined,
  );

  /** Undefined until the own profile is there. */
  readonly start = computed<FilterStart | undefined>(() => {
    const profile = this.profile();
    if (!profile) return undefined;
    return { country: profile.country, gender: profile.gender === 'Female' ? 'Male' : 'Female' };
  });
  readonly interests = computed(() => this.catalog()?.interests ?? []);
  readonly hasLookingFor = computed(
    () => this.catalog()?.parts.some(({ part }) => part === 'LookingFor') ?? false,
  );
}

import { Observable } from 'rxjs';
import type { InterestDto, ProfileCatalogDto } from '../../api/generated';

export type Interest = InterestDto;

/** What a profile can have. Administrators add interests and switch parts off; what is off is missing here. */
export type ProfileCatalog = Pick<ProfileCatalogDto, 'interests' | 'parts'>;

export abstract class ProfileCatalogApiService {
  abstract get(): Observable<ProfileCatalog>;
}

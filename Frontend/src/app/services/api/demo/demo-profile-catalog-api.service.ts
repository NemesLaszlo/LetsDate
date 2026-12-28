import { Injectable } from '@angular/core';
import {
  ProfileCatalog,
  ProfileCatalogApiService,
} from '@services/api/profile-catalog-api.service';
import { Observable } from 'rxjs';
import { answerData } from '../../../api/demo/scenario';
import { interests } from './data/interests';

const lookingFor: ProfileCatalog['parts'][number] = {
  part: 'LookingFor',
  choices: ['LongTerm', 'ShortTerm', 'Friendship', 'NotSure'],
};

@Injectable()
export class DemoProfileCatalogApiService extends ProfileCatalogApiService {
  get(): Observable<ProfileCatalog> {
    return answerData(() => ({ interests: [...interests], parts: [lookingFor] }));
  }
}

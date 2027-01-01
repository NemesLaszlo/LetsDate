import { inject, Injectable } from '@angular/core';
import {
  ProfileCatalog,
  ProfileCatalogApiService,
} from '@services/api/profile-catalog-api.service';
import { Observable } from 'rxjs';
import { profileCatalogGetRequest } from '../../../api/generated/@angular/common.gen';
import { Server } from '../../../api/server/server';

@Injectable()
export class ServerProfileCatalogApiService extends ProfileCatalogApiService {
  private readonly server = inject(Server);

  get(): Observable<ProfileCatalog> {
    return this.server.send(profileCatalogGetRequest());
  }
}

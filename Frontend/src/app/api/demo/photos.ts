import { Injectable } from '@angular/core';
import { PhotosApi } from '../photos-api';
import { drawings } from './people';

@Injectable()
export class DemoPhotosApi extends PhotosApi {
  /** Drawings look right at every size. */
  url(id: string): string {
    return drawings.get(id) ?? '';
  }
}

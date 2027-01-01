import { Injectable } from '@angular/core';
import { PhotosApi, PhotoSize } from '../photos-api';

@Injectable()
export class ServerPhotosApi extends PhotosApi {
  url(id: string, size: PhotoSize): string {
    return `/api/photos/${id}/${size}`;
  }
}

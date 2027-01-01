import { inject, Pipe, PipeTransform } from '@angular/core';
import { PhotosApi, PhotoSize } from '../api/photos-api';

/** The address of a photo: `<app-picture [url]="member.mainPhotoId | photoUrl: 'Card'" />`. */
@Pipe({ name: 'photoUrl' })
export class PhotoUrlPipe implements PipeTransform {
  private readonly api = inject(PhotosApi);

  transform(id: string | null, size: PhotoSize): string | null {
    return id && this.api.url(id, size);
  }
}

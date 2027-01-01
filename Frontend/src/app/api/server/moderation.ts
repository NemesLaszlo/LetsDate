import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  moderationGetSummaryRequest,
  moderationPhotosApproveRequest,
  moderationPhotosListRequest,
  moderationPhotosRejectRequest,
} from '../generated/@angular/common.gen';
import { ModerationApi, OpenWork, PhotoToReview } from '../moderation-api';
import { Page } from '../page';
import { PhotoSize } from '../photos-api';
import { part, toPage } from './convert';
import { Server } from './server';

const photosAtOnce = 24;

@Injectable()
export class ServerModerationApi extends ModerationApi {
  private readonly server = inject(Server);

  openWork(): Observable<OpenWork> {
    return this.server.send(moderationGetSummaryRequest());
  }

  waitingPhotos(): Observable<Page<PhotoToReview>> {
    const query = { state: 'Pending', ...part(1, photosAtOnce) } as const;
    return this.server
      .send(moderationPhotosListRequest({ query }))
      .pipe(map((answer) => toPage(answer, photosAtOnce, (photo): PhotoToReview => photo)));
  }

  photoUrl(id: string, size: PhotoSize): string {
    return `/api/moderation/photos/${id}/${size}`;
  }

  approvePhoto(id: string): Observable<void> {
    return this.server.done(moderationPhotosApproveRequest({ path: { id } }));
  }

  rejectPhoto(id: string, reason: string): Observable<void> {
    return this.server.done(moderationPhotosRejectRequest({ path: { id }, body: { reason } }));
  }
}

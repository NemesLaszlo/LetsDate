import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ModerationApi, OpenWork, PhotoToReview } from '../moderation-api';
import { Page } from '../page';
import { drawings, isVisible, others } from './people';
import { answer, answerData, pageOf, scenario } from './scenario';

@Injectable()
export class DemoModerationApi extends ModerationApi {
  private waiting: PhotoToReview[] = others
    .filter(isVisible)
    .filter((one) => one.photos.length > 1)
    .slice(0, 5)
    .map(({ id: memberId, knownAs, photos: [, { id }] }) => ({ id, memberId, knownAs }));

  openWork(): Observable<OpenWork> {
    return answer(() => ({
      pendingPhotos: scenario().empty ? 0 : this.waiting.length,
      openReports: 0,
    }));
  }

  waitingPhotos(): Observable<Page<PhotoToReview>> {
    return answerData(() => pageOf(this.waiting, 1, 24));
  }

  photoUrl(id: string): string {
    return drawings.get(id) ?? '';
  }

  approvePhoto(id: string): Observable<void> {
    return this.settle(id);
  }

  rejectPhoto(id: string): Observable<void> {
    return this.settle(id);
  }

  private settle(id: string): Observable<void> {
    return answer(() => {
      this.waiting = this.waiting.filter((photo) => photo.id !== id);
    });
  }
}

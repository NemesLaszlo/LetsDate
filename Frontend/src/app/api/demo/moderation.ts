import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ModerationApi, OpenWork, PhotoToReview } from '../moderation-api';
import { drawings, isVisible, others } from './people';
import { answer, answerData, scenario } from './scenario';

@Injectable()
export class DemoModerationApi extends ModerationApi {
  private waiting: PhotoToReview[] = others
    .filter(isVisible)
    .filter((one) => one.photos.length > 1)
    .slice(0, 5)
    .map(({ id: memberId, knownAs, photos: [, { id }] }) => ({
      id,
      url: drawings.get(id) ?? '',
      memberId,
      knownAs,
    }));

  openWork(): Observable<OpenWork> {
    return answer(() => ({
      pendingPhotos: scenario().empty ? 0 : this.waiting.length,
      openReports: 0,
    }));
  }

  photos(): Observable<PhotoToReview[]> {
    return answerData(() => (scenario().empty ? [] : [...this.waiting]));
  }

  reviewPhoto(id: string): Observable<void> {
    return answer(() => {
      this.waiting = this.waiting.filter((photo) => photo.id !== id);
    });
  }
}

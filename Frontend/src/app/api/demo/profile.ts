import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Member } from '../members-api';
import { ProfileApi, ProfileTexts } from '../profile-api';
import { me } from './people';
import { answer, answerData, scenario } from './scenario';

@Injectable()
export class DemoProfileApi extends ProfileApi {
  get(): Observable<Member> {
    return answerData(() => ({ ...me, photos: scenario().empty ? [] : [...me.photos] }));
  }

  save(texts: ProfileTexts): Observable<void> {
    return answer(() => {
      Object.assign(me, texts);
    });
  }

  setMainPhoto(id: string): Observable<void> {
    return answer(() => {
      me.photos = me.photos.map((photo) => ({ ...photo, isMain: photo.id === id }));
      me.photoUrl = me.photos.find((photo) => photo.isMain)?.url ?? null;
    });
  }

  deletePhoto(id: string): Observable<void> {
    return answer(() => {
      me.photos = me.photos.filter((photo) => photo.id !== id);
    });
  }
}

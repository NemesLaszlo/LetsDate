import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { OwnMember, OwnPhoto, ProfileApi, ProfileTexts } from '../profile-api';
import { me } from './people';
import { answer, answerData, scenario } from './scenario';

@Injectable()
export class DemoProfileApi extends ProfileApi {
  get(): Observable<OwnMember> {
    return answerData(() => ({ ...me, photos: scenario().empty ? [] : [...me.photos] }));
  }

  save(texts: ProfileTexts): Observable<void> {
    return answer(() => {
      Object.assign(me, texts);
    });
  }

  setMainPhoto(id: string): Observable<void> {
    return answer(() => {
      // The first photo is the main one.
      const isMain = (photo: OwnPhoto) => photo.id === id;
      me.photos = [...me.photos.filter(isMain), ...me.photos.filter((photo) => !isMain(photo))];
      me.mainPhotoId = id;
    });
  }

  deletePhoto(id: string): Observable<void> {
    return answer(() => {
      me.photos = me.photos.filter((photo) => photo.id !== id);
    });
  }
}

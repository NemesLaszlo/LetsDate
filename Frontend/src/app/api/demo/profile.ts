import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppError } from '../../core/http/app-error';
import { OwnMember, OwnPhoto, ProfileApi, ProfileDetails } from '../profile-api';
import { me } from './people';
import { answer, answerData, changeScenario, scenario } from './scenario';

function ownPhotos(): OwnPhoto[] {
  const { empty, ownPhoto } = scenario();
  if (empty || ownPhoto === 'none') return [];
  if (!ownPhoto) return [...me.photos];
  const rejectReason = ownPhoto === 'Rejected' ? 'Your face cannot be seen.' : null;
  return [{ ...me.photos[0], state: ownPhoto, rejectReason }];
}

/** The first approved one, as at the server. */
function mainOf(photos: readonly OwnPhoto[]): string | null {
  return photos.find(({ state }) => state === 'Approved')?.id ?? null;
}

function own(): OwnMember {
  const photos = ownPhotos();
  return { ...me, photos, mainPhotoId: mainOf(photos) };
}

function setPhotos(photos: readonly OwnPhoto[]): void {
  me.photos = photos;
  me.mainPhotoId = mainOf(photos);
}

/** What "Clear the texts" of a moderator does. */
function clearTexts(): void {
  Object.assign(me, {
    knownAs: 'Member',
    city: '',
    aboutMe: '',
    facts: { ...me.facts, work: null },
    answers: [],
    revision: me.revision + 1,
  });
}

@Injectable()
export class DemoProfileApi extends ProfileApi {
  get(): Observable<OwnMember> {
    return answerData(own);
  }

  save(details: ProfileDetails): Observable<OwnMember> {
    return answer(() => {
      if (scenario().textsCleared) {
        clearTexts();
        changeScenario({ textsCleared: false });
      }
      if (details.revision !== me.revision) {
        throw new AppError('conflict', null, { code: 'ProfileChanged' });
      }
      Object.assign(me, details);
      return own();
    });
  }

  orderPhotos(ids: readonly string[]): Observable<void> {
    return answer(() =>
      setPhotos([...me.photos].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))),
    );
  }

  deletePhoto(id: string): Observable<void> {
    return answer(() => setPhotos(me.photos.filter((photo) => photo.id !== id)));
  }
}

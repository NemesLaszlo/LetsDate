import { OwnPhoto, PhotoState } from '../../api/profile-api';
import { whyNotShown } from './own-visibility';

const photo = (state: PhotoState, rejectReason: string | null = null): OwnPhoto => ({
  id: state,
  state,
  rejectReason,
});

describe('whyNotShown', () => {
  it('says nothing to somebody with an approved photo', () => {
    expect(whyNotShown([photo('Rejected'), photo('Approved')])).toBeNull();
  });

  it.each([
    ['has no photo', [], 'Nobody sees you here yet, because you have no photo.'],
    [
      'waits, also beside a rejected one',
      [photo('Rejected', 'Blurred.'), photo('Pending')],
      'Nobody sees you here until your photo is approved.',
    ],
    [
      'was rejected',
      [photo('Rejected', 'Blurred.')],
      'Nobody sees you here, because your photo was not approved: Blurred.',
    ],
    [
      'was rejected without a reason',
      [photo('Rejected')],
      'Nobody sees you here, because your photo was not approved.',
    ],
  ])('%s', (_name, photos, text) => {
    expect(whyNotShown(photos)?.text).toBe(text);
  });
});

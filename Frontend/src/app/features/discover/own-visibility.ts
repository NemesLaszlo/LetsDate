import { OwnPhoto } from '../../api/profile-api';

export interface Notice {
  text: string;
  /** What the link to the own photos says. */
  link: string;
}

/** Why the user is not on Discover, which needs an approved photo. Null for somebody who is. */
export function whyNotShown(photos: readonly OwnPhoto[]): Notice | null {
  if (photos.some(({ state }) => state === 'Approved')) return null;
  if (photos.length === 0) {
    return { text: 'Nobody sees you here yet, because you have no photo.', link: 'Add a photo' };
  }
  if (photos.some(({ state }) => state === 'Pending')) {
    return { text: 'Nobody sees you here until your photo is approved.', link: 'Your photos' };
  }
  const reason = photos.find(({ rejectReason }) => rejectReason)?.rejectReason;
  return {
    text: `Nobody sees you here, because your photo was not approved${reason ? `: ${reason}` : '.'}`,
    link: 'Choose another photo',
  };
}

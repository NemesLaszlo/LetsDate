import { Interest } from '@services/api/profile-catalog-api.service';

const names = [
  'Astronomy',
  'Baking',
  'Board games',
  'Camping',
  'Cats',
  'Chess',
  'Climbing',
  'Coffee',
  'Cooking',
  'Crafts',
  'Cycling',
  'Dancing',
  'Dogs',
  'Drawing and painting',
  'Gardening',
  'Hiking',
  'Languages',
  'Live music',
  'Movies',
  'Museums',
  'Photography',
  'Playing an instrument',
  'Podcasts',
  'Puzzles',
  'Reading',
  'Road trips',
  'Running',
  'Singing',
  'Skiing',
  'Swimming',
  'Team sports',
  'Technology',
  'Theater',
  'Travel',
  'Trying new restaurants',
  'TV series',
  'Video games',
  'Volunteering',
  'Writing',
  'Yoga',
];

/** With ids that look like those of the server, because the address of a page only takes such ones. */
export const interests: readonly Interest[] = names.map((name, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  name,
}));

export function interestsNamed(wanted: readonly string[]): Interest[] {
  return interests.filter(({ name }) => wanted.includes(name));
}

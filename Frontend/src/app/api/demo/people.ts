import { interestsNamed } from '@services/api/demo/data/interests';
import { AppError } from '../../core/http/app-error';
import { Gender, Member } from '../members-api';
import { OwnMember, OwnPhoto } from '../profile-api';
import { Portrait } from './portraits';
import { photosOf, profileOf } from './profiles';

/** Everything about somebody. `visible` in members.ts leaves out what other members do not get. */
export interface Person extends OwnMember, Pick<Member, 'likedByMe' | 'likesMe'> {
  userName: string;
  online: boolean;
}

type Row = [
  userName: string,
  gender: Gender,
  age: number,
  city: string,
  country: string,
  activeMinutesAgo: number,
  portrait: Portrait | null,
];

/** One moment for all, so that the order of the members is always the same. */
const started = Date.now();
const minute = 60_000;
const day = 24 * 60 * minute;

// Invented people. "Anna" is the one who is signed in.
const rows: Row[] = [
  [
    'anna',
    'Female',
    31,
    'Szeged',
    'HU',
    0,
    { skin: 'light', hair: 'bob', hairColor: 'chestnut', clothes: 'navy', background: 'stone' },
  ],
  [
    'mark',
    'Male',
    34,
    'Budapest',
    'HU',
    0,
    {
      skin: 'fair',
      hair: 'side',
      hairColor: 'brown',
      clothes: 'green',
      background: 'sky',
      beard: true,
    },
  ],
  [
    'julia',
    'Female',
    29,
    'Vienna',
    'AT',
    4,
    { skin: 'light', hair: 'long', hairColor: 'blond', clothes: 'rust', background: 'sage' },
  ],
  [
    'daniel',
    'Male',
    38,
    'Pécs',
    'HU',
    0,
    {
      skin: 'tan',
      hair: 'short',
      hairColor: 'black',
      clothes: 'gray',
      background: 'clay',
      glasses: true,
    },
  ],
  [
    'nora',
    'Female',
    27,
    'Budapest',
    'HU',
    0,
    { skin: 'brown', hair: 'curly', hairColor: 'black', clothes: 'sand', background: 'slate' },
  ],
  [
    'peter',
    'Male',
    45,
    'Brno',
    'CZ',
    95,
    { skin: 'fair', hair: 'crop', hairColor: 'gray', clothes: 'navy', background: 'stone' },
  ],
  [
    'elena',
    'Female',
    36,
    'Bratislava',
    'SK',
    180,
    { skin: 'tan', hair: 'bun', hairColor: 'black', clothes: 'white', background: 'sage' },
  ],
  [
    'samuel',
    'Male',
    30,
    'Berlin',
    'DE',
    0,
    { skin: 'dark', hair: 'crop', hairColor: 'black', clothes: 'rust', background: 'sky' },
  ],
  [
    'klara',
    'Female',
    41,
    'Munich',
    'DE',
    420,
    {
      skin: 'light',
      hair: 'bob',
      hairColor: 'auburn',
      clothes: 'green',
      background: 'clay',
      glasses: true,
    },
  ],
  [
    'adam',
    'Male',
    26,
    'Győr',
    'HU',
    1500,
    { skin: 'light', hair: 'curly', hairColor: 'chestnut', clothes: 'gray', background: 'slate' },
  ],
  [
    'sofia',
    'Female',
    33,
    'Ljubljana',
    'SI',
    2900,
    { skin: 'fair', hair: 'long', hairColor: 'brown', clothes: 'navy', background: 'stone' },
  ],
  [
    'thomas',
    'Male',
    52,
    'Salzburg',
    'AT',
    4300,
    {
      skin: 'fair',
      hair: 'bald',
      hairColor: 'gray',
      clothes: 'sand',
      background: 'sage',
      beard: true,
    },
  ],
  [
    'mira',
    'Female',
    24,
    'Szeged',
    'HU',
    5800,
    { skin: 'brown', hair: 'bun', hairColor: 'brown', clothes: 'rust', background: 'sky' },
  ],
  ['gabriel', 'Male', 35, 'Debrecen', 'HU', 7300, null],
  [
    'lena',
    'Female',
    38,
    'Hamburg',
    'DE',
    9000,
    { skin: 'light', hair: 'side', hairColor: 'blond', clothes: 'gray', background: 'clay' },
  ],
  [
    'oliver',
    'Male',
    29,
    'Miskolc',
    'HU',
    11000,
    { skin: 'light', hair: 'short', hairColor: 'auburn', clothes: 'navy', background: 'sage' },
  ],
  [
    'amara',
    'Female',
    32,
    'Budapest',
    'HU',
    14000,
    {
      skin: 'dark',
      hair: 'curly',
      hairColor: 'black',
      clothes: 'green',
      background: 'stone',
      glasses: true,
    },
  ],
  [
    'david',
    'Male',
    43,
    'Budapest',
    'HU',
    18000,
    { skin: 'tan', hair: 'side', hairColor: 'gray', clothes: 'white', background: 'slate' },
  ],
];

/** The addresses of all photos by their ids. */
export const drawings = new Map<string, string>();

/** Everybody else is called like their user name. */
const longName = new Map([['david', 'David-Alexander von Hohenberg-Lindenthal the Elder']]);

function toPerson(
  [userName, gender, age, city, country, minutes, portrait]: Row,
  index: number,
): Person {
  const photos = photosOf(userName, portrait).map((drawing, number): OwnPhoto => {
    const id = `${userName}-${number + 1}`;
    drawings.set(id, drawing);
    const state = userName === 'anna' && number === 2 ? 'Pending' : 'Approved';
    return { id, state, rejectReason: null };
  });
  const { aboutMe, facts, answers, interests } = profileOf(userName, index);
  return {
    id: `m${index + 1}`,
    userName,
    knownAs: longName.get(userName) ?? userName.charAt(0).toUpperCase() + userName.slice(1),
    gender,
    age,
    city,
    country,
    mainPhotoId: photos[0]?.id ?? null,
    photos,
    revision: 1,
    online: minutes === 0,
    lastActiveAt: new Date(started - minutes * minute),
    createdAt: new Date(started - (30 + ((index * 53) % 400)) * day),
    likedByMe: ['mark', 'samuel', 'nora'].includes(userName),
    likesMe: ['mark', 'adam', 'gabriel', 'nora'].includes(userName),
    aboutMe,
    facts,
    // The text of a question is as good as an id here.
    answers: answers.map((one) => ({ questionId: one.question, ...one })),
    interests: interestsNamed(interests),
  };
}

/** The address of the main photo, for the accounts, which have no ids of photos. */
export function portraitOf({ mainPhotoId }: Person): string | null {
  return (mainPhotoId && drawings.get(mainPhotoId)) ?? null;
}

export const people: Person[] = rows.map(toPerson);
export const me = people[0];
export const others = people.slice(1);

export function person(userName: string): Person | undefined {
  return people.find((one) => one.userName === userName);
}

/** Peter closed the conversation, and "Anna" blocked Thomas, so that both sides of a block can be seen. */
export const blockedMe = new Set(['peter']);
export const blockedByMe = new Set(['thomas']);

export function isVisible({ userName }: Person): boolean {
  return !blockedMe.has(userName) && !blockedByMe.has(userName);
}

export function anyPerson(id: string): Person {
  const found = people.find((one) => one.id === id);
  if (!found) {
    throw new AppError('notFound', 'This member does not exist, or is not here any more.');
  }
  return found;
}

/** Somebody who blocked the user, or was blocked, looks as if they did not exist. */
export function visiblePerson(id: string): Person {
  const found = anyPerson(id);
  return isVisible(found) ? found : anyPerson('');
}

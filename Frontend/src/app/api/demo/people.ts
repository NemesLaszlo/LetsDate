import { AppError } from '../../core/http/app-error';
import type { Gender } from '../../dating/dating-details';
import { Role } from '../account-api';
import { Member, Photo } from '../members-api';
import { drawPlace, drawPortrait, Portrait } from './portraits';

export interface Person extends Member {
  userName: string;
  roles: Role[];
  /** Likes the signed-in user. */
  likesMe: boolean;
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
    'female',
    31,
    'Szeged',
    'Hungary',
    0,
    { skin: 'light', hair: 'bob', hairColor: 'chestnut', clothes: 'navy', background: 'stone' },
  ],
  [
    'mark',
    'male',
    34,
    'Budapest',
    'Hungary',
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
    'female',
    29,
    'Vienna',
    'Austria',
    4,
    { skin: 'light', hair: 'long', hairColor: 'blond', clothes: 'rust', background: 'sage' },
  ],
  [
    'daniel',
    'male',
    38,
    'Graz',
    'Austria',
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
    'female',
    27,
    'Prague',
    'Czechia',
    0,
    { skin: 'brown', hair: 'curly', hairColor: 'black', clothes: 'sand', background: 'slate' },
  ],
  [
    'peter',
    'male',
    45,
    'Brno',
    'Czechia',
    95,
    { skin: 'fair', hair: 'crop', hairColor: 'gray', clothes: 'navy', background: 'stone' },
  ],
  [
    'elena',
    'female',
    36,
    'Bratislava',
    'Slovakia',
    180,
    { skin: 'tan', hair: 'bun', hairColor: 'black', clothes: 'white', background: 'sage' },
  ],
  [
    'samuel',
    'male',
    30,
    'Berlin',
    'Germany',
    0,
    { skin: 'dark', hair: 'crop', hairColor: 'black', clothes: 'rust', background: 'sky' },
  ],
  [
    'klara',
    'female',
    41,
    'Munich',
    'Germany',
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
    'male',
    26,
    'Warsaw',
    'Poland',
    1500,
    { skin: 'light', hair: 'curly', hairColor: 'chestnut', clothes: 'gray', background: 'slate' },
  ],
  [
    'sofia',
    'female',
    33,
    'Ljubljana',
    'Slovenia',
    2900,
    { skin: 'fair', hair: 'long', hairColor: 'brown', clothes: 'navy', background: 'stone' },
  ],
  [
    'thomas',
    'male',
    52,
    'Salzburg',
    'Austria',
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
    'female',
    24,
    'Zagreb',
    'Croatia',
    5800,
    { skin: 'brown', hair: 'bun', hairColor: 'brown', clothes: 'rust', background: 'sky' },
  ],
  ['gabriel', 'male', 35, 'Cluj-Napoca', 'Romania', 7300, null],
  [
    'lena',
    'female',
    38,
    'Hamburg',
    'Germany',
    9000,
    { skin: 'light', hair: 'side', hairColor: 'blond', clothes: 'gray', background: 'clay' },
  ],
  [
    'oliver',
    'male',
    29,
    'Copenhagen',
    'Denmark',
    11000,
    { skin: 'light', hair: 'short', hairColor: 'auburn', clothes: 'navy', background: 'sage' },
  ],
  [
    'amara',
    'female',
    32,
    'Vienna',
    'Austria',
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
    'male',
    43,
    'Budapest',
    'Hungary',
    18000,
    { skin: 'tan', hair: 'side', hairColor: 'gray', clothes: 'white', background: 'slate' },
  ],
];

const introductions = [
  'I work as a landscape architect and spend most weekends outside, usually on a bike or with a sketchbook.\n\nI like quiet mornings, good bread and people who ask a second question.',
  'Teacher during the week, amateur cook on Sundays. I moved here two years ago and still find streets I have never walked.',
  'I repair old radios, play the viola badly and read far too many crime novels. Ask me about any of the three.',
];
const lookingFor = [
  'Somebody curious, who likes to plan a trip as much as going on it. Age and distance matter less than a good conversation.',
  'A calm person with a sense of humor. I would like to start with a coffee and see where it goes.',
];
const interests = [
  'Cycling, drawing, markets, documentaries, learning Italian',
  'Cooking, long walks, board games, choir',
  'Radios, chamber music, hiking, crime novels',
];

function toPerson(
  [userName, gender, age, city, country, minutes, portrait]: Row,
  index: number,
): Person {
  const photoUrl = portrait && drawPortrait(portrait);
  const photos: Photo[] = photoUrl
    ? [
        { id: `${userName}-1`, url: photoUrl, isMain: true, isApproved: true },
        {
          id: `${userName}-2`,
          url: drawPlace('#c9d3d8', '#7f8f88', '#5d6f66'),
          isMain: false,
          isApproved: true,
        },
        {
          id: `${userName}-3`,
          url: drawPlace('#e2cdb9', '#a37f68', '#7a5d4c'),
          isMain: false,
          isApproved: userName !== 'anna',
        },
      ]
    : [];
  return {
    id: `m${index + 1}`,
    userName,
    knownAs: userName.charAt(0).toUpperCase() + userName.slice(1),
    gender,
    age,
    city,
    country,
    photoUrl,
    photos,
    online: minutes === 0,
    lastActive: new Date(started - minutes * minute),
    created: new Date(Date.now() - (30 + ((index * 53) % 400)) * day),
    introduction: introductions[index % introductions.length],
    lookingFor: lookingFor[index % lookingFor.length],
    interests: interests[index % interests.length],
    liked: ['mark', 'samuel', 'nora'].includes(userName),
    likesMe: ['mark', 'adam', 'gabriel', 'nora'].includes(userName),
    roles:
      userName === 'anna'
        ? ['Member', 'Moderator', 'Admin']
        : userName === 'klara'
          ? ['Member', 'Moderator']
          : ['Member'],
  };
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

import { Member } from '../members-api';
import { drawPlace, drawPortrait, Portrait } from './portraits';

export type ProfileTexts = Pick<Member, 'aboutMe' | 'facts' | 'answers' | 'interests'>;

const profiles: ProfileTexts[] = [
  {
    aboutMe:
      'I work as a landscape architect and spend most weekends outside, usually on a bike or with a sketchbook.\n\nI like quiet mornings, good bread and people who ask a second question.',
    facts: {
      heightCm: 168,
      work: 'Landscape architect',
      education: 'Master',
      lookingFor: 'LongTerm',
      smoking: 'Never',
      languages: ['hu', 'en', 'it'],
    },
    answers: [
      {
        question: 'How I like to spend a day off',
        answer: 'A slow breakfast, then the train to wherever the next one goes. I bring pencils.',
      },
      {
        question: 'Something I am learning right now',
        answer: 'Italian, mostly by reading menus out loud.',
      },
    ],
    interests: ['Cycling', 'Drawing and painting', 'Languages', 'Photography'],
  },
  {
    aboutMe:
      'Teacher during the week, amateur cook on Sundays. I moved here two years ago and still find streets I have never walked.',
    facts: {
      heightCm: 183,
      work: 'Teacher',
      education: 'Bachelor',
      lookingFor: 'LongTerm',
      drinking: 'Sometimes',
      smoking: 'Never',
      children: 'WantSomeday',
      pets: 'Dog',
      languages: ['en', 'de'],
    },
    answers: [
      {
        question: 'A dish I cook well',
        answer: 'Mushroom paprikash. My grandmother would find two mistakes in it.',
      },
      {
        question: 'A good first meeting, the way I see it',
        answer: 'Coffee to go, a long walk, and no phone on the table because there is no table.',
      },
      {
        question: 'Something that always makes me laugh',
        answer: 'The excuses of eleven-year-olds. Last week a goose ate the homework.',
      },
    ],
    interests: ['Cooking', 'Hiking', 'Board games', 'Dogs', 'Live music'],
  },
  {
    aboutMe:
      'I repair old radios, play the viola badly and read far too many crime novels. Ask me about any of the three.',
    facts: { work: 'Sound engineer', lookingFor: 'NotSure', drinking: 'Never', pets: 'Cat' },
    answers: [
      {
        question: 'A sound or smell that feels like home',
        answer: 'Warm dust on a radio that has just come back to life.',
      },
    ],
    interests: ['Technology', 'Live music', 'Reading'],
  },
];

/** What a profile can look like at its edges, each once. */
const special: Record<string, ProfileTexts> = {
  // Nothing written at all
  adam: { aboutMe: '', facts: {}, answers: [], interests: [] },
  // Everything as long as it can be
  david: {
    aboutMe:
      'I have restored wooden boats for almost twenty years, first for others and then in a workshop of my own by the river. It is slow work, and I like that about it. In winter I teach evening classes, in summer I sail, and in between I try to answer letters. I would like to meet somebody who writes them as well.',
    facts: {
      heightCm: 191,
      work: 'Boat builder, evening-class teacher and part-time ferryman',
      education: 'Vocational',
      lookingFor: 'NotSure',
      drinking: 'Sometimes',
      smoking: 'Sometimes',
      children: 'NotSure',
      pets: 'Both',
      languages: ['hu', 'en', 'de', 'hr', 'uk'],
    },
    answers: [
      {
        question: 'Something I am good at that people do not expect',
        answer:
          'Baking. After a day of sanding planks, a cake that is ready within one hour feels like magic, and nobody at the harbor has ever complained about it.',
      },
      {
        question: 'Early bird or night owl, and what that looks like',
        answer:
          'Early, without any talent for it: I am on the water at five, say the first word at seven, and fall asleep during every movie after nine.',
      },
      {
        question: 'A trip I still want to take',
        answer: 'Hungary-to-the-sea-along-the-Danube-in-a-boat-that-I-built-myself',
      },
    ],
    interests: [
      'Playing an instrument',
      'Drawing and painting',
      'Trying new restaurants',
      'Swimming',
      'Road trips',
    ],
  },
};

export function profileOf(userName: string, index: number): ProfileTexts {
  return special[userName] ?? profiles[index % profiles.length];
}

/** How many photos somebody has. Everybody else has three. */
const counts: Record<string, number> = { mark: 6, daniel: 1 };

/** The drawings of a person: the portrait first, then places and other portraits in turns. */
export function photosOf(userName: string, portrait: Portrait | null): string[] {
  if (!portrait) return [];
  const { clothes, background } = portrait;
  return [
    drawPortrait(portrait),
    drawPlace('#c9d3d8', '#7f8f88', '#5d6f66'),
    drawPortrait({
      ...portrait,
      clothes: clothes === 'sand' ? 'navy' : 'sand',
      background: background === 'sage' ? 'clay' : 'sage',
    }),
    drawPlace('#e2cdb9', '#a37f68', '#7a5d4c'),
    drawPlace('#b9c4cf', '#6d7f92', '#46566a'),
    drawPortrait({
      ...portrait,
      clothes: clothes === 'gray' ? 'white' : 'gray',
      background: background === 'stone' ? 'slate' : 'stone',
    }),
  ].slice(0, counts[userName] ?? 3);
}

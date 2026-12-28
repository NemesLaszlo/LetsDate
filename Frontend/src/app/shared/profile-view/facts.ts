import { MemberFacts } from '../../api/members-api';

/** What the short facts are called. The texts for the choices are used wherever one is shown or picked. */
export const factLabels: Record<keyof MemberFacts, string> = {
  heightCm: 'Height',
  work: 'Work',
  education: 'Education',
  lookingFor: 'Looking for',
  drinking: 'Drinking',
  smoking: 'Smoking',
  children: 'Children',
  pets: 'Pets',
  languages: 'Languages',
};

const habits = { Never: 'Never', Sometimes: 'Sometimes', Often: 'Often' };

export const factChoices = {
  education: {
    HighSchool: 'High school',
    Vocational: 'Trade school',
    Bachelor: "Bachelor's degree",
    Master: "Master's degree",
    Doctorate: 'Doctorate',
    Other: 'Other',
  },
  lookingFor: {
    LongTerm: 'A long-term relationship',
    ShortTerm: 'Short-term dating',
    Friendship: 'New friends',
    NotSure: 'Not sure yet',
  },
  drinking: habits,
  smoking: habits,
  children: {
    Have: 'Have children',
    WantSomeday: 'Want children someday',
    DoNotWant: 'Do not want children',
    NotSure: 'Not sure yet',
  },
  pets: { Dog: 'Dog', Cat: 'Cat', Both: 'Dog and cat', Other: 'Other pets', None: 'No pets' },
} satisfies { [K in keyof MemberFacts]?: Record<NonNullable<MemberFacts[K]> & string, string> };

/** A short fact, ready to be shown. */
export interface Fact {
  part: keyof MemberFacts;
  label: string;
  text: string;
  /** The text alone does not say what it is about: "Never" needs "Smoking" in front of it. */
  needsLabel: boolean;
}

const unclear: readonly string[] = [...Object.values(habits), 'Not sure yet', 'Other'];

const languages = new Intl.DisplayNames('en', { type: 'language' });

/** The facts that are filled in, always in the same order. */
export function factsOf(facts: MemberFacts): Fact[] {
  const { education, lookingFor, drinking, smoking, children, pets } = factChoices;
  const texts: Record<keyof MemberFacts, string | null | undefined> = {
    heightCm: facts.heightCm ? height(facts.heightCm) : null,
    work: facts.work,
    education: facts.education && education[facts.education],
    lookingFor: facts.lookingFor && lookingFor[facts.lookingFor],
    drinking: facts.drinking && drinking[facts.drinking],
    smoking: facts.smoking && smoking[facts.smoking],
    children: facts.children && children[facts.children],
    pets: facts.pets && pets[facts.pets],
    languages: facts.languages?.map((code) => languages.of(code) ?? code).join(', '),
  };
  return (Object.keys(factLabels) as (keyof MemberFacts)[]).flatMap((part) => {
    const text = texts[part];
    if (!text) return [];
    return [{ part, label: factLabels[part], text, needsLabel: unclear.includes(text) }];
  });
}

/** "180 cm (5 ft 11 in)" */
function height(centimeters: number): string {
  const inches = Math.round(centimeters / 2.54);
  return `${centimeters} cm (${Math.floor(inches / 12)} ft ${inches % 12} in)`;
}

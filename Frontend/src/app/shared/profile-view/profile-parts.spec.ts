import { factsOf } from './facts';
import { takeTurns } from './take-turns';

describe('factsOf', () => {
  const texts = (facts: Parameters<typeof factsOf>[0]) =>
    factsOf(facts).map(({ label, text, needsLabel }) => (needsLabel ? `${label}: ${text}` : text));

  it('shows what is filled in, in one order', () => {
    expect(
      texts({
        languages: ['hu', 'no', 'zh'],
        pets: 'Both',
        children: 'WantSomeday',
        smoking: null,
        lookingFor: 'LongTerm',
        education: 'Vocational',
        work: 'Gardener',
        heightCm: 180,
      }),
    ).toEqual([
      '180 cm (5 ft 11 in)',
      'Gardener',
      'Trade school',
      'A long-term relationship',
      'Want children someday',
      'Dog and cat',
      'Hungarian, Norwegian, Chinese',
    ]);
    expect(texts({ work: '', languages: [] })).toEqual([]);
  });

  it('says what an answer is about when the text alone does not', () => {
    expect(
      texts({
        education: 'Other',
        lookingFor: 'NotSure',
        drinking: 'Never',
        smoking: 'Never',
        children: 'NotSure',
        pets: 'Other',
      }),
    ).toEqual([
      'Education: Other',
      'Looking for: Not sure yet',
      'Drinking: Never',
      'Smoking: Never',
      'Children: Not sure yet',
      'Other pets',
    ]);
  });

  it.each([
    [120, '120 cm (3 ft 11 in)'],
    [183, '183 cm (6 ft 0 in)'],
    [230, '230 cm (7 ft 7 in)'],
  ])('has %i cm in feet and inches', (heightCm, text) =>
    expect(texts({ heightCm })).toEqual([text]),
  );
});

describe('takeTurns', () => {
  const show = (answers: string[], photos: number[]) =>
    takeTurns(answers, photos).map((block) =>
      block.kind === 'answer' ? block.answer : block.photos,
    );

  it.each<[string, string[], number[], (string | number[])[]]>([
    ['as many of both', ['a', 'b'], [1, 2], ['a', [1], 'b', [2]]],
    ['more photos', ['a', 'b'], [1, 2, 3, 4], ['a', [1], 'b', [2, 3, 4]]],
    ['more answers', ['a', 'b', 'c'], [1], ['a', [1], 'b', 'c']],
    ['only answers', ['a', 'b'], [], ['a', 'b']],
    ['only photos', [], [1, 2], [[1, 2]]],
    ['nothing', [], [], []],
  ])('with %s', (_, answers, photos, expected) => expect(show(answers, photos)).toEqual(expected));
});

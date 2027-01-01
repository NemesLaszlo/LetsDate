import { countries, countryCode, countryName, findCountries } from './countries';

describe('countries', () => {
  const found = (text: string) => findCountries(text).map(({ name }) => name);

  it('has a name for every code of the list, and each code once', () => {
    expect(countries).toHaveLength(249);
    expect(new Set(countries.map(({ code }) => code)).size).toBe(249);
    expect(countries.filter(({ code, name }) => code === name || !name)).toEqual([]);
  });

  it('is in the order of the names', () => {
    const names = countries.map(({ name }) => name);
    expect(names[0]).toBe('Afghanistan');
    // Not behind "Zimbabwe"
    expect(names.indexOf('Åland Islands')).toBeLessThan(names.indexOf('Albania'));
  });

  it.each([
    ['HU', 'Hungary'],
    ['US', 'United States'],
    ['', ''],
    ['hungary', ''],
  ])('names "%s"', (code, name) => expect(countryName(code)).toBe(name));

  it.each([
    ['Hungary', 'HU'],
    [' hungary ', 'HU'],
    ["cote d'ivoire", 'CI'],
    ['Curacao', 'CW'],
    ['Hung', ''],
    ['', ''],
  ])('reads "%s"', (name, code) => expect(countryCode(name)).toBe(code));

  it('finds what begins with the text before what has it in a later word', () => {
    expect(found('hung')).toEqual(['Hungary']);
    expect(found('united')).toEqual(['United Arab Emirates', 'United Kingdom', 'United States']);
    expect(found('guinea')).toEqual([
      'Guinea',
      'Guinea-Bissau',
      'Equatorial Guinea',
      'Papua New Guinea',
    ]);
  });

  it('knows the short names', () => {
    expect(found('uk')).toEqual(['United Kingdom', 'Ukraine']);
    expect(found('USA')).toEqual(['United States']);
    expect(found('at')[0]).toBe('Austria');
  });

  it('offers all of them without a text and none for nonsense', () => {
    expect(findCountries('  ')).toBe(countries);
    expect(found('atlantis')).toEqual([]);
  });
});

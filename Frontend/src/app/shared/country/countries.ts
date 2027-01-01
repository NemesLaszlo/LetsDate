/** The countries and territories of ISO 3166-1. The server has the same list and stores the two letters. */
const codes =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG ' +
  'CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL ' +
  'GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA ' +
  'LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP ' +
  'NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV ' +
  'SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';

export interface Country {
  code: string;
  name: string;
}

/** What a filter has in place of a country when people can be from everywhere. */
export const anyCountry = 'Any';
const anyCountryName = 'Any country';

const names = new Intl.DisplayNames('en', { type: 'region' });

/** What people also type for a country. The two letters of the list work as well. */
const otherNames: Record<string, string> = { GB: 'uk', US: 'usa' };

/** The browser knows the names, so only the codes are in the application. */
export const countries: readonly Country[] = codes
  .split(' ')
  .map((code) => ({ code, name: names.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const searched = countries.map((country) => ({
  country,
  name: simple(country.name),
  short: [country.code.toLowerCase(), otherNames[country.code]],
}));

/** "Hungary" for "HU", and nothing for something else than two letters. */
export function countryName(code: string): string {
  return /^[A-Z]{2}$/.test(code) ? (names.of(code) ?? code) : '';
}

/** The same for a filter. */
export function countryOrAnyName(code: string): string {
  return code === anyCountry ? anyCountryName : countryName(code);
}

/** The code of the country with exactly this name, no matter how it is capitalized or accented. Empty when there is none. */
export function countryCode(name: string): string {
  const wanted = simple(name);
  return searched.find((one) => one.name === wanted)?.country.code ?? '';
}

/**
 * The countries that fit to what somebody types: first those with this short name, then those that begin with the text, then
 * those with a later word that begins with it.
 */
export function findCountries(text: string): readonly Country[] {
  const wanted = simple(text);
  if (!wanted) return countries;
  const rank = ({ name, short }: (typeof searched)[number]) => {
    if (short.includes(wanted)) return 0;
    if (name.startsWith(wanted)) return 1;
    return name.includes(` ${wanted}`) ? 2 : 3;
  };
  return searched
    .map((one) => ({ country: one.country, rank: rank(one) }))
    .filter((one) => one.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((one) => one.country);
}

/** The code for a filter, which can also have "Any country". */
export function countryOrAnyCode(name: string): string {
  return simple(name) === simple(anyCountryName) ? anyCountry : countryCode(name);
}

/** The countries for a filter, with "Any country" in front as long as the text fits to it. */
export function findCountriesOrAny(text: string): readonly Country[] {
  const found = findCountries(text);
  const fits = simple(anyCountryName).startsWith(simple(text));
  return fits ? [{ code: anyCountry, name: anyCountryName }, ...found] : found;
}

/** "Cote d'Ivoire" for "Côte d’Ivoire": lower case, without accents, brackets and curly quotes. */
function simple(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f()]/g, '')
    .replace(/’/g, "'")
    .replace(/[\s-]+/g, ' ')
    .trim()
    .toLowerCase();
}

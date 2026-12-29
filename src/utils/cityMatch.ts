import type { BirthCity } from '../data/natalCities.ts';

/**
 * Matches what a visitor typed to a birth city without guessing.
 *
 * Order: exact name, then names that start with the text, then whole-word matches.
 * Only the first tier that finds something is used, so "Salem" can never reach
 * "Jerusalem", and a name shared by several cities always comes back as a choice.
 */
export interface CityMatch {
  tier: 'exact' | 'prefix' | 'word' | 'none';
  /** Set only when the text identifies a single city. */
  city: BirthCity | null;
  /** Cities the visitor has to choose from. US cities come first. */
  options: BirthCity[];
}

const REGIONS: Record<string, string> = {
  alabama: 'al', alaska: 'ak', arizona: 'az', arkansas: 'ar', california: 'ca', colorado: 'co',
  connecticut: 'ct', delaware: 'de', 'district of columbia': 'dc', florida: 'fl', georgia: 'ga',
  hawaii: 'hi', idaho: 'id', illinois: 'il', indiana: 'in', iowa: 'ia', kansas: 'ks', kentucky: 'ky',
  louisiana: 'la', maine: 'me', maryland: 'md', massachusetts: 'ma', michigan: 'mi', minnesota: 'mn',
  mississippi: 'ms', missouri: 'mo', montana: 'mt', nebraska: 'ne', nevada: 'nv', 'new hampshire': 'nh',
  'new jersey': 'nj', 'new mexico': 'nm', 'new york': 'ny', 'north carolina': 'nc', 'north dakota': 'nd',
  ohio: 'oh', oklahoma: 'ok', oregon: 'or', pennsylvania: 'pa', 'rhode island': 'ri', 'south carolina': 'sc',
  'south dakota': 'sd', tennessee: 'tn', texas: 'tx', utah: 'ut', vermont: 'vt', virginia: 'va',
  washington: 'wa', 'west virginia': 'wv', wisconsin: 'wi', wyoming: 'wy',
  alberta: 'ab', 'british columbia': 'bc', manitoba: 'mb', 'new brunswick': 'nb', newfoundland: 'nl',
  'newfoundland and labrador': 'nl', 'nova scotia': 'ns', ontario: 'on', 'prince edward island': 'pe',
  quebec: 'qc', saskatchewan: 'sk', yukon: 'yt', 'northwest territories': 'nt', nunavut: 'nu',
  'new south wales': 'nsw', queensland: 'qld', 'south australia': 'sa', tasmania: 'tas', victoria: 'vic',
  'western australia': 'wa', 'northern territory': 'nt', 'australian capital territory': 'act',
};

const COUNTRIES: Record<string, string> = {
  usa: 'usa', us: 'usa', america: 'usa', 'united states': 'usa', 'united states of america': 'usa',
  canada: 'canada', australia: 'australia',
  uk: 'uk', 'united kingdom': 'uk', 'great britain': 'uk', england: 'uk', scotland: 'uk', wales: 'uk',
  'northern ireland': 'uk',
};

/** Common short forms and the former names printed on older birth records. */
const ALSO_KNOWN_AS: Record<string, string> = {
  nyc: 'New York, NY, USA',
  'new york city': 'New York, NY, USA',
  la: 'Los Angeles, CA, USA',
  sf: 'San Francisco, CA, USA',
  dc: 'Washington, DC, USA',
  philly: 'Philadelphia, PA, USA',
  saigon: 'Ho Chi Minh City, Vietnam',
  'ho chi minh': 'Ho Chi Minh City, Vietnam',
  'ha noi': 'Hanoi, Vietnam',
  bombay: 'Mumbai, India',
  calcutta: 'Kolkata, India',
  madras: 'Chennai, India',
  peking: 'Beijing, China',
  rangoon: 'Yangon, Myanmar',
  kiev: 'Kyiv, Ukraine',
  leningrad: 'Saint Petersburg, Russia',
  pusan: 'Busan, South Korea',
  macao: 'Macau',
};

const LETTERS: Record<string, string> = { ø: 'o', đ: 'd', ð: 'd', ł: 'l', ß: 'ss', æ: 'ae', œ: 'oe', ı: 'i' };

/** Lower case, no accents or punctuation, so "Sao Paulo" finds "São Paulo". */
export function foldPlace(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f.'’‘ʻ`]/g, '')
    .replace(/[øđðłßæœı]/g, (letter) => LETTERS[letter])
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\bst\b/g, 'saint')
    .replace(/\bft\b/g, 'fort');
}

const byLength = (table: Record<string, string>) => Object.entries(table).sort((a, b) => b[0].length - a[0].length);
const REGION_LIST = byLength(REGIONS);
const COUNTRY_LIST = byLength(COUNTRIES);

function swapEnding(text: string, table: [string, string][]): string | null {
  const hit = table.find(([name]) => text.endsWith(` ${name}`));
  return hit ? text.slice(0, -hit[0].length) + hit[1] : null;
}

/** "salem oregon" → "salem or"; "london england" → "london uk". */
function abbreviate(text: string): string {
  const region = swapEnding(text, REGION_LIST);
  if (region) return region;
  const country = COUNTRY_LIST.find(([name]) => text.endsWith(` ${name}`));
  if (!country) return text;
  const place = text.slice(0, -country[0].length - 1);
  return `${swapEnding(place, REGION_LIST) ?? place} ${country[1]}`;
}

/** Every complete way to write one city: "salem", "salem or", "salem or usa", "salem usa". */
function fullNames(label: string): string[] {
  const [city, ...rest] = label.split(', ');
  const other = city.match(/^(.*) \((.*)\)$/);
  const names = other ? [city, other[1], other[2]] : [city];
  return names.flatMap((name) => {
    const steps = [name];
    rest.forEach((part) => steps.push(`${steps[steps.length - 1]} ${part}`));
    if (rest.length > 1) steps.push(`${name} ${rest[rest.length - 1]}`);
    return steps.map(foldPlace);
  });
}

export function createCityFinder(cities: readonly BirthCity[]): (query: string) => CityMatch {
  const usFirst = [...cities].sort((a, b) => Number(b[0].endsWith('USA')) - Number(a[0].endsWith('USA')));
  const index = usFirst.map((city) => ({ city, label: foldPlace(city[0]), names: new Set(fullNames(city[0])) }));
  const byLabel = new Map(cities.map((city) => [city[0], city]));

  return (query) => {
    const typed = foldPlace(query);
    if (!typed) return { tier: 'none', city: null, options: [] };

    const known = byLabel.get(ALSO_KNOWN_AS[typed]);
    if (known) return { tier: 'exact', city: known, options: [] };

    const forms = [...new Set([typed, abbreviate(typed)])];
    const pick = (test: (row: (typeof index)[number]) => boolean) => index.filter(test);

    const exact = pick((row) => forms.some((form) => row.names.has(form)));
    if (exact.length === 1) return { tier: 'exact', city: exact[0].city, options: [] };
    if (exact.length) return { tier: 'exact', city: null, options: exact.map((row) => row.city) };

    const prefix = pick((row) => forms.some((form) => row.label.startsWith(form)));
    if (prefix.length) {
      // "Orlan" can only be an unfinished "Orlando". "Kansas" next to "Kansas City" is a
      // complete word that may mean another place, so the visitor confirms it.
      const unfinished = typed.length >= 3 && /[a-z]/.test(prefix[0].label.charAt(typed.length));
      return prefix.length === 1 && unfinished
        ? { tier: 'prefix', city: prefix[0].city, options: [] }
        : { tier: 'prefix', city: null, options: prefix.map((row) => row.city) };
    }

    // foldPlace leaves only letters, digits, and spaces, so the text is safe inside a RegExp.
    const word = typed.length >= 3 ? pick((row) => new RegExp(`\\b${typed}`).test(row.label)) : [];
    return { tier: word.length ? 'word' : 'none', city: null, options: word.map((row) => row.city) };
  };
}

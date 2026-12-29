import {
  GeoMoon,
  MakeTime,
  RotateVector,
  Rotation_EQJ_ECT,
  SiderealTime,
  e_tilt,
} from 'astronomy-engine';
import { moonPhase as rawMoonPhase, skyPositions } from './sky.ts';

export const SIGNS = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
] as const;
export type ZodiacSignName = (typeof SIGNS)[number];

export type ElementName = 'Fire' | 'Earth' | 'Air' | 'Water';
export type ModalityName = 'Cardinal' | 'Fixed' | 'Mutable';
export type ZodiacSystem = 'Tropical' | 'Sidereal-Lahiri';
export type HouseSystem = 'Placidus' | 'Whole Sign' | 'Equal House';
export type NodeMode = 'True' | 'Mean';

export const SIGN_ELEMENTS: readonly ElementName[] = [
  'Fire', 'Earth', 'Air', 'Water',
  'Fire', 'Earth', 'Air', 'Water',
  'Fire', 'Earth', 'Air', 'Water',
];

export const SIGN_MODALITIES: readonly ModalityName[] = [
  'Cardinal', 'Fixed', 'Mutable',
  'Cardinal', 'Fixed', 'Mutable',
  'Cardinal', 'Fixed', 'Mutable',
  'Cardinal', 'Fixed', 'Mutable',
];

export const SIGN_RULERS: Record<ZodiacSignName, { traditional: string; modern: string | null }> = {
  Aries: { traditional: 'Mars', modern: null },
  Taurus: { traditional: 'Venus', modern: null },
  Gemini: { traditional: 'Mercury', modern: null },
  Cancer: { traditional: 'Moon', modern: null },
  Leo: { traditional: 'Sun', modern: null },
  Virgo: { traditional: 'Mercury', modern: null },
  Libra: { traditional: 'Venus', modern: null },
  Scorpio: { traditional: 'Mars', modern: 'Pluto' },
  Sagittarius: { traditional: 'Jupiter', modern: null },
  Capricorn: { traditional: 'Saturn', modern: null },
  Aquarius: { traditional: 'Saturn', modern: 'Uranus' },
  Pisces: { traditional: 'Jupiter', modern: 'Neptune' },
};

export const MOON_PHASES = [
  'New Moon',
  'Waxing Crescent',
  'First Quarter',
  'Waxing Gibbous',
  'Full Moon',
  'Waning Gibbous',
  'Last Quarter',
  'Waning Crescent',
] as const;

export const ASPECT_DEFS = [
  { name: 'Conjunction', symbol: '☌', angle: 0, orb: 8, color: '#9A5B0C', nature: 'Major' },
  { name: 'Sextile', symbol: '⚹', angle: 60, orb: 4, color: '#10836e', nature: 'Harmonious' },
  { name: 'Square', symbol: '□', angle: 90, orb: 6, color: '#BE3455', nature: 'Dynamic' },
  { name: 'Trine', symbol: '△', angle: 120, orb: 6, color: '#406adc', nature: 'Harmonious' },
  { name: 'Opposition', symbol: '☍', angle: 180, orb: 8, color: '#ad3261', nature: 'Dynamic' },
] as const;

/** Shown separately from the major aspects, with tighter orbs. */
export const MINOR_ASPECT_DEFS = [
  { name: 'Semi-sextile', symbol: '⚺', angle: 30, orb: 1.5, color: '#6E655B', nature: 'Minor' },
  { name: 'Semi-square', symbol: '∠', angle: 45, orb: 1.5, color: '#6E655B', nature: 'Minor' },
  { name: 'Quintile', symbol: 'Q', angle: 72, orb: 1.5, color: '#6E655B', nature: 'Minor' },
  { name: 'Sesquiquadrate', symbol: '⚼', angle: 135, orb: 1.5, color: '#6E655B', nature: 'Minor' },
  { name: 'Biquintile', symbol: 'bQ', angle: 144, orb: 1.5, color: '#6E655B', nature: 'Minor' },
  { name: 'Quincunx', symbol: '⚻', angle: 150, orb: 2.5, color: '#6E655B', nature: 'Minor' },
] as const;

export type AspectDef = (typeof ASPECT_DEFS)[number] | (typeof MINOR_ASPECT_DEFS)[number];

export interface ChartBody {
  body: string;
  category: 'planet' | 'point';
  longitude: number;
  tropicalLongitude: number;
  signIndex: number;
  sign: ZodiacSignName;
  degree: number;
  minute: number;
  degMin: string;
  formatted: string;
  signFirst: string;
  house: number | null;
  retrograde: boolean;
  element: ElementName;
  modality: ModalityName;
}

export interface AnglePoint {
  key: 'ASC' | 'DSC' | 'MC' | 'IC';
  label: string;
  longitude: number;
  signIndex: number;
  sign: ZodiacSignName;
  degree: number;
  minute: number;
  degMin: string;
  formatted: string;
  signFirst: string;
}

export interface ChartHouses {
  system: HouseSystem;
  requestedSystem: HouseSystem;
  fallbackNote: string | null;
  asc: number;
  dsc: number;
  mc: number;
  ic: number;
  vertex: number;
  siderealTime: string;
  cusps: number[];
  angles: {
    asc: AnglePoint;
    dsc: AnglePoint;
    mc: AnglePoint;
    ic: AnglePoint;
  };
}

export interface ChartAspect {
  a: string;
  b: string;
  aLon: number;
  bLon: number;
  type: AspectDef;
  orbDeg: number;
  orbFormatted: string;
  applying: boolean;
}

export interface BalanceSummary {
  elements: Record<ElementName, { count: number; bodies: string[] }>;
  modalities: Record<ModalityName, { count: number; bodies: string[] }>;
  dominantElement: string;
  dominantModality: string;
  signStelliums: { sign: ZodiacSignName; count: number; bodies: string[] }[];
  houseStelliums: { house: number; count: number; bodies: string[] }[];
}

export interface ChartRulerInfo {
  risingSign: ZodiacSignName;
  traditionalRuler: string;
  modernRuler: string | null;
  traditionalPlacement: string;
  modernPlacement: string | null;
}

/** A body that sat in two signs during the birth date, so an unknown time leaves both possible. */
export interface SignChange {
  body: string;
  from: ZodiacSignName;
  to: ZodiacSignName;
}

export interface ChartMetadata {
  birthDate: string;
  birthTime: string;
  unknownTime: boolean;
  utcIso: string;
  tzOffsetMinutes: number;
  tzOffsetLabel: string;
  dstApplied: boolean;
  timeZone: string;
  locationName: string;
  lat: number;
  lon: number;
  zodiacSystem: ZodiacSystem;
  houseSystem: HouseSystem | null;
  requestedHouseSystem: HouseSystem;
  ayanamsaDeg: number;
  nodeMode: NodeMode;
  fallbackNote: string | null;
  /** False when the birth date is outside the Chiron ephemeris (1920–2040). */
  chironIncluded: boolean;
  /** Filled only when the birth time is unknown. */
  signChanges: SignChange[];
  /** Local apparent sidereal time as HH:MM:SS, or null when the birth time is unknown. */
  localSiderealTime: string | null;
}

/** An aspect from a planet to the Ascendant or Midheaven. Angles move a degree every four minutes, so no applying flag. */
export interface AngleAspect {
  angle: 'ASC' | 'MC';
  body: string;
  type: AspectDef;
  orbDeg: number;
  orbFormatted: string;
}

export type ChartShapeName = 'Bundle' | 'Bowl' | 'Bucket' | 'Locomotive' | 'Seesaw' | 'Splash' | 'Splay';

/** Which of Marc Edmund Jones's seven chart shapes the ten planets come closest to. */
export interface ChartShape {
  name: ChartShapeName;
  /** The lone planet of a Bucket, or the leading planet of a Locomotive. */
  keyPlanet: string | null;
}

export interface AspectPattern {
  name: 'Grand Trine' | 'T-Square' | 'Grand Cross' | 'Yod';
  bodies: string[];
  /** The planet the pattern points at (T-Square and Yod). */
  apex: string | null;
}

/** How many of the ten planets sit on each side of the horizon and the meridian. */
export interface Hemispheres {
  above: number;
  below: number;
  east: number;
  west: number;
}

export interface NatalChartInput {
  birthDate: string;
  birthTime: string;
  unknownTime?: boolean;
  locationName: string;
  lat: number;
  lon: number;
  timeZone: string;
  dstChoiceIndex?: number;
  zodiacSystem?: ZodiacSystem;
  houseSystem?: HouseSystem;
  nodeMode?: NodeMode;
}

export interface NatalChartResult {
  meta: ChartMetadata;
  bodies: ChartBody[];
  planets: ChartBody[];
  points: ChartBody[];
  houses: ChartHouses | null;
  aspects: ChartAspect[];
  minorAspects: ChartAspect[];
  angleAspects: AngleAspect[];
  patterns: AspectPattern[];
  shape: ChartShape;
  hemispheres: Hemispheres | null;
  /** Part of Fortune and Vertex. Both need a birth time, so the list is empty without one. */
  calculatedPoints: ChartBody[];
  balance: BalanceSummary;
  bigThree: {
    sun: ChartBody;
    moon: ChartBody;
    rising: AnglePoint | null;
  };
  chartRuler: ChartRulerInfo | null;
  moonPhase: {
    degrees: number;
    name: string;
    illuminationPct: number;
  };
}

const RAD = Math.PI / 180;
const MOON_ORBIT_TILT = 5.1454 * RAD;
export const wrap = (degrees: number) => ((degrees % 360) + 360) % 360;
const signedArc = (degrees: number) => wrap(degrees + 180) - 180;

export function formatLongitudeParts(longitude: number) {
  const angle = wrap(longitude);
  const signIndex = Math.floor(angle / 30);
  const totalMinutes = Math.floor((angle % 30) * 60);
  const degree = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  const sign = SIGNS[signIndex];
  const degMin = `${String(degree).padStart(2, '0')}°${String(minute).padStart(2, '0')}′`;
  return {
    signIndex,
    sign,
    degree,
    minute,
    degMin,
    formatted: `${degMin} ${sign}`,
    signFirst: `${sign} ${degree}°${String(minute).padStart(2, '0')}′`,
  };
}

export function formatOrb(orbDeg: number): string {
  const totalMinutes = Math.round(Math.abs(orbDeg) * 60);
  const deg = Math.floor(totalMinutes / 60);
  const min = totalMinutes % 60;
  return `${deg}°${String(min).padStart(2, '0')}′`;
}

export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(Math.round(offsetMinutes));
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

function julianCenturies(date: Date): number {
  return MakeTime(date).tt / 36525.0;
}

/** Standard Lahiri (Chitrapaksha) Ayanamsa in degrees for Sidereal conversions. */
export function lahiriAyanamsa(date: Date): number {
  const T = julianCenturies(date);
  return 23.857092 + (5028.796195 * T + 1.1054348 * T * T) / 3600;
}

/** Jean Meeus Ch. 47 Mean Ascending Lunar Node (tropical degrees). */
export function meanNorthNode(date: Date): number {
  const T = julianCenturies(date);
  return wrap(
    125.0445479 -
      1934.1362891 * T +
      0.0020754 * T * T +
      (T ** 3) / 467441 -
      (T ** 4) / 60616000
  );
}

/**
 * Osculating True Ascending Lunar Node derived directly from astronomy-engine's
 * geocentric lunar ephemeris (r × v in true ecliptic of date, ECT).
 */
export function trueNorthNode(date: Date): number {
  const dt = 60_000;
  const rot = Rotation_EQJ_ECT(date);
  const r0 = RotateVector(rot, GeoMoon(date));
  const rm = RotateVector(rot, GeoMoon(new Date(date.getTime() - dt)));
  const rp = RotateVector(rot, GeoMoon(new Date(date.getTime() + dt)));
  const vx = rp.x - rm.x;
  const vy = rp.y - rm.y;
  const vz = rp.z - rm.z;
  const hx = r0.y * vz - r0.z * vy;
  const hy = r0.z * vx - r0.x * vz;
  return wrap((Math.atan2(hx, -hy) * 180) / Math.PI);
}

/**
 * Jean Meeus Ch. 47 Mean Lunar Apogee (Mean Black Moon Lilith, tropical degrees). Meeus measures it along
 * the Moon's tilted orbit, so it is projected onto the ecliptic here, a shift of up to 7 arcminutes.
 */
export function meanBlackMoonLilith(date: Date): number {
  const T = julianCenturies(date);
  const meanPerigee =
    83.3532465 +
    4069.0137287 * T -
    0.01032 * T * T -
    (T ** 3) / 80053 +
    (T ** 4) / 18999000;
  const node = meanNorthNode(date);
  const alongOrbit = (meanPerigee + 180 - node) * RAD;
  return wrap(node + Math.atan2(Math.sin(alongOrbit) * Math.cos(MOON_ORBIT_TILT), Math.cos(alongOrbit)) / RAD);
}

export interface ResolvedInstant {
  date: Date;
  tzOffsetMinutes: number;
  tzOffsetLabel: string;
  dstApplied: boolean;
}

function parseExplicitOffset(zone: string): number | null {
  const m = zone.trim().match(/^(?:UTC|GMT)?\s*([+-])(\d{1,2})(?::?(\d{2}))?$/i);
  if (!m) return null;
  const sign = m[1] === '+' ? 1 : -1;
  const hours = Number(m[2]);
  const mins = Number(m[3] || 0);
  if (hours > 14 || mins > 59) return null;
  return sign * (hours * 60 + mins);
}

// Zones renamed in recent tzdata releases, for browsers that still ship the older names.
const FORMER_ZONE_NAMES: Record<string, string> = {
  'Europe/Kyiv': 'Europe/Kiev',
  'America/Ciudad_Juarez': 'America/Ojinaga',
};

/**
 * Resolve a local calendar date + wall clock time into exact UTC instant(s),
 * using the UTC offsets and DST transitions the IANA database records for that date.
 * The database is complete from 1970; earlier local clock changes can be missing.
 * Accepts IANA time zones (e.g. "Asia/Ho_Chi_Minh", "Europe/London", "UTC")
 * as well as explicit numeric offsets (e.g. "+07:00", "-05:00").
 */
export function resolveBirthInstants(day: string, time: string, zone: string): ResolvedInstant[] {
  const cleanDay = day.trim();
  const cleanTime = time.trim();
  const wall = Date.parse(`${cleanDay}T${cleanTime}:00Z`);
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 16) !== `${cleanDay}T${cleanTime}`) {
    throw new Error('Enter a valid calendar date and a time between 00:00 and 23:59.');
  }

  const trimmedZone = zone.trim() || 'UTC';
  if (trimmedZone.toUpperCase() === 'UTC' || trimmedZone.toUpperCase() === 'GMT') {
    return [{ date: new Date(wall), tzOffsetMinutes: 0, tzOffsetLabel: '+00:00', dstApplied: false }];
  }

  const fixedOffset = parseExplicitOffset(trimmedZone);
  if (fixedOffset !== null) {
    return [
      {
        date: new Date(wall - fixedOffset * 60_000),
        tzOffsetMinutes: fixedOffset,
        tzOffsetLabel: formatUtcOffset(fixedOffset),
        dstApplied: false,
      },
    ];
  }

  const clockFor = (timeZone: string) =>
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  let clock: Intl.DateTimeFormat;
  try {
    try {
      clock = clockFor(trimmedZone);
    } catch (error) {
      if (!FORMER_ZONE_NAMES[trimmedZone]) throw error;
      clock = clockFor(FORMER_ZONE_NAMES[trimmedZone]);
    }
  } catch {
    throw new Error('Choose a valid IANA time zone (such as America/New_York or Europe/London) or a fixed offset (such as -05:00).');
  }

  function wallMs(instant: number): number {
    const p = Object.fromEntries(clock.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  }

  const offsets = new Set(
    [-36, 0, 36].map((hours) => {
      const sample = wall + hours * 3_600_000;
      return wallMs(sample) - sample;
    })
  );

  const instants = [...offsets]
    .map((offsetMs) => wall - offsetMs)
    .filter((instant) => wallMs(instant) === wall)
    .sort((a, b) => a - b);

  if (!instants.length) {
    throw new Error('That local time was skipped by a Daylight Saving clock change. Check the time or select “Unknown birth time”.');
  }

  const year = Number(cleanDay.slice(0, 4));
  const janInstant = Date.UTC(year, 0, 1, 12, 0, 0);
  const julInstant = Date.UTC(year, 6, 1, 12, 0, 0);
  const janOffsetMin = Math.round((wallMs(janInstant) - janInstant) / 60_000);
  const julOffsetMin = Math.round((wallMs(julInstant) - julInstant) / 60_000);
  const standardOffsetMin = Math.min(janOffsetMin, julOffsetMin);
  const observesDst = janOffsetMin !== julOffsetMin;

  return instants.map((instant) => {
    const offsetMin = Math.round((wall - instant) / 60_000);
    return {
      date: new Date(instant),
      tzOffsetMinutes: offsetMin,
      tzOffsetLabel: formatUtcOffset(offsetMin),
      dstApplied: observesDst && offsetMin > standardOffsetMin,
    };
  });
}

function makeAnglePoint(key: 'ASC' | 'DSC' | 'MC' | 'IC', label: string, longitude: number): AnglePoint {
  const parts = formatLongitudeParts(longitude);
  return {
    key,
    label,
    longitude: wrap(longitude),
    ...parts,
  };
}

/**
 * Calculate chart angles (ASC, DSC, MC, IC) and 12 house cusps.
 * East longitudes are positive (+E, -W); North latitudes are positive (+N, -S).
 * Correctly applies Sidereal ayanamsa BEFORE Whole Sign flooring.
 */
export function calculateChartHouses(
  date: Date,
  latitude: number,
  longitude: number,
  requestedSystem: HouseSystem,
  zodiacSystem: ZodiacSystem = 'Tropical'
): ChartHouses {
  if (!Number.isFinite(latitude) || Math.abs(latitude) >= 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new Error('Latitude must be between −90° and 90° (excluding poles); longitude must be between −180° and 180°.');
  }

  const time = MakeTime(date);
  // Local apparent sidereal time angle (RAMC): East longitude is positive.
  const theta = (15 * SiderealTime(time) + longitude) * RAD;
  const obliquity = e_tilt(time).tobl * RAD;
  const tanLat = Math.tan(latitude * RAD);

  // Upper meridian ecliptic intersection (Midheaven / MC): atan2 preserves exact quadrant.
  const toEcliptic = (ra: number) => wrap(Math.atan2(Math.sin(ra), Math.cos(ra) * Math.cos(obliquity)) / RAD);
  const tropicalMc = toEcliptic(theta);
  // Eastern horizon ecliptic intersection (Ascendant / ASC). Outside the polar circles atan2 always
  // lands on the eastern horizon; inside them it can return the setting point, which is 180° away.
  let tropicalAsc = wrap(
    Math.atan2(Math.cos(theta), -Math.sin(theta) * Math.cos(obliquity) - tanLat * Math.sin(obliquity)) / RAD
  );
  const ascRightAscension = Math.atan2(
    Math.sin(tropicalAsc * RAD) * Math.cos(obliquity),
    Math.cos(tropicalAsc * RAD)
  );
  if (Math.sin(theta - ascRightAscension) > 0) tropicalAsc = wrap(tropicalAsc + 180);

  // Vertex: where the ecliptic crosses the prime vertical, always taken on the western side.
  const coLatitude = (latitude >= 0 ? 90 - latitude : -90 - latitude) * RAD;
  let tropicalVertex = wrap(
    Math.atan2(-Math.cos(theta), Math.sin(theta) * Math.cos(obliquity) - Math.tan(coLatitude) * Math.sin(obliquity)) / RAD
  );
  const vertexRightAscension = Math.atan2(
    Math.sin(tropicalVertex * RAD) * Math.cos(obliquity),
    Math.cos(tropicalVertex * RAD)
  );
  if (Math.sin(theta - vertexRightAscension) < 0) tropicalVertex = wrap(tropicalVertex + 180);

  const siderealSeconds = Math.floor((wrap(theta / RAD) / 15) * 3600);
  const siderealTime = [siderealSeconds / 3600, (siderealSeconds / 60) % 60, siderealSeconds % 60]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':');

  const ayanamsa = zodiacSystem === 'Sidereal-Lahiri' ? lahiriAyanamsa(date) : 0;
  const shift = (lon: number) => wrap(lon - ayanamsa);

  const asc = shift(tropicalAsc);
  const dsc = wrap(asc + 180);
  const mc = shift(tropicalMc);
  const ic = wrap(mc + 180);

  let effectiveSystem: HouseSystem = requestedSystem;
  let fallbackNote: string | null = null;
  const highLatitudeLimit = 90 - obliquity / RAD;

  if (requestedSystem === 'Placidus' && Math.abs(latitude) >= highLatitudeLimit) {
    effectiveSystem = 'Whole Sign';
    fallbackNote = `Placidus houses cannot be drawn beyond ${highLatitudeLimit.toFixed(1)}° latitude, where parts of the zodiac never rise or set. This chart uses Whole Sign houses instead. Your Ascendant and Midheaven are still calculated for the birth time and place.`;
  }

  let cusps: number[];
  if (effectiveSystem === 'Whole Sign') {
    const start = Math.floor(asc / 30) * 30;
    cusps = Array.from({ length: 12 }, (_, i) => wrap(start + 30 * i));
  } else if (effectiveSystem === 'Equal House') {
    cusps = Array.from({ length: 12 }, (_, i) => wrap(asc + 30 * i));
  } else {
    // Placidus trisection of diurnal / nocturnal semi-arcs via stable bisection.
    function placidusCusp(fraction: number, night: boolean): number {
      let low = 0;
      let high = Math.PI;
      for (let i = 0; i < 46; i++) {
        const arc = (low + high) / 2;
        const tanDeclination = Math.sin(theta + arc) * Math.tan(obliquity);
        const semiDay = Math.acos(-tanLat * tanDeclination);
        const target = night ? Math.PI - fraction * (Math.PI - semiDay) : fraction * semiDay;
        if (arc < target) low = arc;
        else high = arc;
      }
      return toEcliptic(theta + (low + high) / 2);
    }

    const eastTropical = [
      tropicalMc,
      placidusCusp(1 / 3, false),
      placidusCusp(2 / 3, false),
      tropicalAsc,
      placidusCusp(2 / 3, true),
      placidusCusp(1 / 3, true),
    ];
    const circleTropical = [...eastTropical, ...eastTropical.map((v) => wrap(v + 180))];
    // Rotate from [H10..H9] to [H1..H12] and shift to active zodiac framework.
    cusps = [...circleTropical.slice(3), ...circleTropical.slice(0, 3)].map(shift);
  }

  return {
    system: effectiveSystem,
    requestedSystem,
    fallbackNote,
    asc,
    dsc,
    mc,
    ic,
    vertex: shift(tropicalVertex),
    siderealTime,
    cusps,
    angles: {
      asc: makeAnglePoint('ASC', 'Ascendant (ASC)', asc),
      dsc: makeAnglePoint('DSC', 'Descendant (DSC)', dsc),
      mc: makeAnglePoint('MC', 'Midheaven (MC)', mc),
      ic: makeAnglePoint('IC', 'Imum Coeli (IC)', ic),
    },
  };
}

export function houseOfLongitude(longitude: number, cusps: number[]): number {
  const idx = cusps.findIndex((start, i) => wrap(longitude - start) < wrap(cusps[(i + 1) % 12] - start));
  return idx >= 0 ? idx + 1 : 1;
}

function computeRawPositions(date: Date, zodiacSystem: ZodiacSystem, nodeMode: NodeMode) {
  const ayanamsa = zodiacSystem === 'Sidereal-Lahiri' ? lahiriAyanamsa(date) : 0;
  const shift = (lon: number) => wrap(lon - ayanamsa);
  const core = skyPositions(date);

  const northNodeLon = nodeMode === 'True' ? trueNorthNode(date) : meanNorthNode(date);
  const northNodeLater =
    nodeMode === 'True'
      ? trueNorthNode(new Date(date.getTime() + 1_800_000))
      : meanNorthNode(new Date(date.getTime() + 1_800_000));
  const nodeRetrograde = signedArc(northNodeLater - northNodeLon) < 0;
  const southNodeLon = wrap(northNodeLon + 180);
  const lilithLon = meanBlackMoonLilith(date);

  const map = new Map<string, { tropicalLongitude: number; longitude: number; retrograde: boolean; category: 'planet' | 'point' }>();
  for (const item of core) {
    const isChiron = item.body === 'Chiron';
    map.set(item.body, {
      tropicalLongitude: wrap(item.longitude),
      longitude: shift(item.longitude),
      retrograde: item.retrograde,
      category: isChiron ? 'point' : 'planet',
    });
  }
  map.set('North Node', {
    tropicalLongitude: northNodeLon,
    longitude: shift(northNodeLon),
    retrograde: nodeRetrograde,
    category: 'point',
  });
  map.set('South Node', {
    tropicalLongitude: southNodeLon,
    longitude: shift(southNodeLon),
    retrograde: nodeRetrograde,
    category: 'point',
  });
  map.set('Lilith', {
    tropicalLongitude: lilithLon,
    longitude: shift(lilithLon),
    retrograde: false,
    category: 'point',
  });
  return { map, ayanamsa };
}

const ORDERED_BODIES = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars',
  'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto',
  'North Node', 'South Node', 'Lilith', 'Chiron',
] as const;

const ASPECT_BODIES = new Set([
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars',
  'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto',
  'North Node', 'Chiron',
]);

function computeAspects(
  bodies: ChartBody[],
  date: Date,
  zodiacSystem: ZodiacSystem,
  nodeMode: NodeMode,
  defs: readonly AspectDef[] = ASPECT_DEFS
): ChartAspect[] {
  const eligible = bodies.filter((b) => ASPECT_BODIES.has(b.body));
  const futureDate = new Date(date.getTime() + 1_800_000); // +30 minutes for applying/separating
  const { map: futureMap } = computeRawPositions(futureDate, zodiacSystem, nodeMode);

  const aspects: ChartAspect[] = [];
  for (let i = 0; i < eligible.length; i++) {
    const a = eligible[i];
    for (let j = i + 1; j < eligible.length; j++) {
      const b = eligible[j];
      const sepNow = Math.abs(signedArc(a.longitude - b.longitude));
      const matched = defs.find((def) => Math.abs(sepNow - def.angle) <= def.orb);
      if (!matched) continue;

      const orbNow = Math.abs(sepNow - matched.angle);
      const aFut = futureMap.get(a.body)?.longitude ?? a.longitude;
      const bFut = futureMap.get(b.body)?.longitude ?? b.longitude;
      const sepFut = Math.abs(signedArc(aFut - bFut));
      const orbFut = Math.abs(sepFut - matched.angle);

      aspects.push({
        a: a.body,
        b: b.body,
        aLon: a.longitude,
        bLon: b.longitude,
        type: matched,
        orbDeg: orbNow,
        orbFormatted: formatOrb(orbNow),
        applying: orbFut < orbNow,
      });
    }
  }
  return aspects.sort((x, y) => x.orbDeg - y.orbDeg);
}

function computeAngleAspects(planets: ChartBody[], houses: ChartHouses): AngleAspect[] {
  return (['ASC', 'MC'] as const).flatMap((angle) => {
    const longitude = angle === 'ASC' ? houses.asc : houses.mc;
    return planets
      .flatMap((planet) => {
        const separation = Math.abs(signedArc(planet.longitude - longitude));
        const type = ASPECT_DEFS.find((def) => Math.abs(separation - def.angle) <= def.orb);
        if (!type) return [];
        const orbDeg = Math.abs(separation - type.angle);
        return [{ angle, body: planet.body, type, orbDeg, orbFormatted: formatOrb(orbDeg) }];
      })
      .sort((a, b) => a.orbDeg - b.orbDeg);
  });
}

/** Grand Trine, T-Square, Grand Cross and Yod among the ten planets, built from aspects already found. */
export function findAspectPatterns(planets: string[], major: ChartAspect[], minor: ChartAspect[]): AspectPattern[] {
  const linked = new Map<string, string>();
  for (const { a, b, type } of [...major, ...minor]) {
    linked.set(`${a}|${b}`, type.name);
    linked.set(`${b}|${a}`, type.name);
  }
  const has = (a: string, b: string, name: string) => linked.get(`${a}|${b}`) === name;
  const pairs = planets.flatMap((a, i) => planets.slice(i + 1).map((b) => [a, b] as const));
  const oppositions = pairs.filter(([a, b]) => has(a, b, 'Opposition'));

  const crosses = oppositions.flatMap(([a, b], i) =>
    oppositions
      .slice(i + 1)
      .filter(([c, d]) => [a, b].every((x) => has(x, c, 'Square') && has(x, d, 'Square')))
      .map(([c, d]): AspectPattern => ({ name: 'Grand Cross', bodies: [a, b, c, d], apex: null }))
  );
  const insideCross = (bodies: string[]) => crosses.some((cross) => bodies.every((body) => cross.bodies.includes(body)));
  const tSquares = oppositions.flatMap(([a, b]) =>
    planets
      .filter((c) => has(a, c, 'Square') && has(b, c, 'Square') && !insideCross([a, b, c]))
      .map((c): AspectPattern => ({ name: 'T-Square', bodies: [a, b, c], apex: c }))
  );
  const trines = pairs.flatMap(([a, b]) =>
    has(a, b, 'Trine')
      ? planets
          .slice(planets.indexOf(b) + 1)
          .filter((c) => has(a, c, 'Trine') && has(b, c, 'Trine'))
          .map((c): AspectPattern => ({ name: 'Grand Trine', bodies: [a, b, c], apex: null }))
      : []
  );
  const yods = pairs.flatMap(([a, b]) =>
    has(a, b, 'Sextile')
      ? planets
          .filter((c) => has(a, c, 'Quincunx') && has(b, c, 'Quincunx'))
          .map((c): AspectPattern => ({ name: 'Yod', bodies: [a, b, c], apex: c }))
      : []
  );
  return [...crosses, ...tSquares, ...trines, ...yods];
}

/**
 * Match the gaps between the planets to the seven Jones shapes, from the tightest to the loosest.
 * Real charts rarely fit a shape perfectly, so this names the closest one.
 */
export function chartShape(planets: { body: string; longitude: number }[]): ChartShape {
  const gapsAfter = (list: typeof planets) => {
    const sorted = [...list].sort((a, b) => a.longitude - b.longitude);
    return sorted.map((planet, i) => {
      const next = sorted[(i + 1) % sorted.length];
      return { next: next.body, size: wrap(next.longitude - planet.longitude) };
    });
  };
  const gaps = gapsAfter(planets).sort((a, b) => b.size - a.size);
  const [widest, second] = gaps;

  if (widest.size >= 240) return { name: 'Bundle', keyPlanet: null };
  if (widest.size >= 180) return { name: 'Bowl', keyPlanet: null };

  // Bucket: without one planet, the other nine fit in half the circle, and that planet stands well apart.
  for (const handle of planets) {
    const others = planets.filter((planet) => planet !== handle);
    const open = gapsAfter(others).sort((a, b) => b.size - a.size)[0];
    const nearest = Math.min(...others.map((planet) => Math.abs(signedArc(planet.longitude - handle.longitude))));
    if (open.size >= 180 && nearest >= 45) return { name: 'Bucket', keyPlanet: handle.body };
  }

  // The planet right after the gap rises first, so it leads the others across the sky.
  if (widest.size >= 120) return { name: 'Locomotive', keyPlanet: widest.next };

  if (widest.size >= 60 && second.size >= 60) {
    const sorted = [...planets].sort((a, b) => a.longitude - b.longitude).map(({ body }) => body);
    const groupSize = (sorted.indexOf(second.next) - sorted.indexOf(widest.next) + sorted.length) % sorted.length;
    if (Math.min(groupSize, sorted.length - groupSize) >= 2) return { name: 'Seesaw', keyPlanet: null };
  }
  const signsUsed = new Set(planets.map(({ longitude }) => Math.floor(wrap(longitude) / 30))).size;
  return { name: signsUsed >= 8 ? 'Splash' : 'Splay', keyPlanet: null };
}

function countHemispheres(planets: ChartBody[], houses: ChartHouses): Hemispheres {
  const below = planets.filter(({ longitude }) => wrap(longitude - houses.asc) < 180).length;
  const east = planets.filter(({ longitude }) => wrap(longitude - houses.mc) < 180).length;
  return { above: planets.length - below, below, east, west: planets.length - east };
}

function computeBalance(planets: ChartBody[]): BalanceSummary {
  const elements: Record<ElementName, { count: number; bodies: string[] }> = {
    Fire: { count: 0, bodies: [] },
    Earth: { count: 0, bodies: [] },
    Air: { count: 0, bodies: [] },
    Water: { count: 0, bodies: [] },
  };
  const modalities: Record<ModalityName, { count: number; bodies: string[] }> = {
    Cardinal: { count: 0, bodies: [] },
    Fixed: { count: 0, bodies: [] },
    Mutable: { count: 0, bodies: [] },
  };
  const bySign = new Map<ZodiacSignName, string[]>();
  const byHouse = new Map<number, string[]>();

  for (const p of planets) {
    elements[p.element].count += 1;
    elements[p.element].bodies.push(p.body);
    modalities[p.modality].count += 1;
    modalities[p.modality].bodies.push(p.body);
    bySign.set(p.sign, [...(bySign.get(p.sign) ?? []), p.body]);
    if (p.house !== null) {
      byHouse.set(p.house, [...(byHouse.get(p.house) ?? []), p.body]);
    }
  }

  const maxEl = Math.max(...Object.values(elements).map((e) => e.count));
  const dominantElement = (Object.keys(elements) as ElementName[])
    .filter((k) => elements[k].count === maxEl)
    .join(' & ');

  const maxMod = Math.max(...Object.values(modalities).map((m) => m.count));
  const dominantModality = (Object.keys(modalities) as ModalityName[])
    .filter((k) => modalities[k].count === maxMod)
    .join(' & ');

  const signStelliums = [...bySign.entries()]
    .filter(([, list]) => list.length >= 3)
    .map(([sign, list]) => ({ sign, count: list.length, bodies: list }));

  const houseStelliums = [...byHouse.entries()]
    .filter(([, list]) => list.length >= 3)
    .sort((a, b) => a[0] - b[0])
    .map(([house, list]) => ({ house, count: list.length, bodies: list }));

  return {
    elements,
    modalities,
    dominantElement,
    dominantModality,
    signStelliums,
    houseStelliums,
  };
}

/** Compare both ends of the birth date when only the date is known. */
function signChangesAround(noon: Date, zodiacSystem: ZodiacSystem, nodeMode: NodeMode): SignChange[] {
  const signsAt = (hours: number) =>
    computeRawPositions(new Date(noon.getTime() + hours * 3_600_000), zodiacSystem, nodeMode).map;
  const start = signsAt(-12);
  const end = signsAt(12);
  return ORDERED_BODIES.flatMap((body) => {
    const before = start.get(body);
    const after = end.get(body);
    if (!before || !after) return [];
    const from = formatLongitudeParts(before.longitude).sign;
    const to = formatLongitudeParts(after.longitude).sign;
    return from === to ? [] : [{ body, from, to }];
  });
}

/** Part of Fortune (day and night formulas) and Vertex, placed like any other body. */
function computeCalculatedPoints(sun: ChartBody, moon: ChartBody, houses: ChartHouses): ChartBody[] {
  const bornByDay = wrap(sun.longitude - houses.asc) >= 180;
  const fortune = bornByDay
    ? wrap(houses.asc + moon.longitude - sun.longitude)
    : wrap(houses.asc + sun.longitude - moon.longitude);
  const ayanamsa = wrap(sun.tropicalLongitude - sun.longitude);
  return ([['Part of Fortune', fortune], ['Vertex', houses.vertex]] as const).map(([body, longitude]) => {
    const parts = formatLongitudeParts(longitude);
    return {
      body,
      category: 'point',
      longitude,
      tropicalLongitude: wrap(longitude + ayanamsa),
      ...parts,
      house: houseOfLongitude(longitude, houses.cusps),
      retrograde: false,
      element: SIGN_ELEMENTS[parts.signIndex],
      modality: SIGN_MODALITIES[parts.signIndex],
    };
  });
}

export function computeNatalChart(input: NatalChartInput): NatalChartResult {
  const birthYear = Number(input.birthDate.slice(0, 4));
  if (birthYear < 1800 || birthYear > 2100) {
    throw new Error('Enter a birth year between 1800 and 2100.');
  }
  const unknownTime = Boolean(input.unknownTime);
  const zodiacSystem: ZodiacSystem = input.zodiacSystem ?? 'Tropical';
  const requestedHouseSystem: HouseSystem = input.houseSystem ?? 'Placidus';
  const nodeMode: NodeMode = input.nodeMode ?? 'True';
  const effectiveTime = unknownTime ? '12:00' : input.birthTime;

  const candidates = resolveBirthInstants(input.birthDate, effectiveTime, input.timeZone);
  const chosen = candidates[input.dstChoiceIndex ?? 0] ?? candidates[0];
  const date = chosen.date;

  const houses = unknownTime
    ? null
    : calculateChartHouses(date, input.lat, input.lon, requestedHouseSystem, zodiacSystem);

  const { map: rawMap, ayanamsa } = computeRawPositions(date, zodiacSystem, nodeMode);

  const bodies: ChartBody[] = ORDERED_BODIES.filter((name) => rawMap.has(name)).map((name) => {
    const raw = rawMap.get(name)!;
    const parts = formatLongitudeParts(raw.longitude);
    return {
      body: name,
      category: raw.category,
      longitude: raw.longitude,
      tropicalLongitude: raw.tropicalLongitude,
      signIndex: parts.signIndex,
      sign: parts.sign,
      degree: parts.degree,
      minute: parts.minute,
      degMin: parts.degMin,
      formatted: parts.formatted,
      signFirst: parts.signFirst,
      house: houses ? houseOfLongitude(raw.longitude, houses.cusps) : null,
      retrograde: raw.retrograde,
      element: SIGN_ELEMENTS[parts.signIndex],
      modality: SIGN_MODALITIES[parts.signIndex],
    };
  });

  const planets = bodies.filter((b) => b.category === 'planet');
  const points = bodies.filter((b) => b.category === 'point');
  const aspects = computeAspects(bodies, date, zodiacSystem, nodeMode);
  const minorAspects = computeAspects(planets, date, zodiacSystem, nodeMode, MINOR_ASPECT_DEFS);
  const planetNames = planets.map(({ body }) => body);
  const planetAspects = aspects.filter(({ a, b }) => planetNames.includes(a) && planetNames.includes(b));
  const balance = computeBalance(planets);

  const sun = bodies.find((b) => b.body === 'Sun')!;
  const moon = bodies.find((b) => b.body === 'Moon')!;
  const rising = houses ? houses.angles.asc : null;

  let chartRuler: ChartRulerInfo | null = null;
  if (rising) {
    const rulers = SIGN_RULERS[rising.sign];
    const tradBody = bodies.find((b) => b.body === rulers.traditional)!;
    const modBody = rulers.modern ? bodies.find((b) => b.body === rulers.modern) ?? null : null;
    chartRuler = {
      risingSign: rising.sign,
      traditionalRuler: rulers.traditional,
      modernRuler: rulers.modern,
      traditionalPlacement: `${tradBody.body} · ${tradBody.formatted}${tradBody.house ? ` · House ${tradBody.house}` : ''}`,
      modernPlacement: modBody
        ? `${modBody.body} · ${modBody.formatted}${modBody.house ? ` · House ${modBody.house}` : ''}`
        : null,
    };
  }

  const phaseDeg = wrap(rawMoonPhase(date));
  const phaseName = MOON_PHASES[Math.floor(wrap(phaseDeg + 22.5) / 45)];
  const illuminationPct = Math.round((1 - Math.cos(phaseDeg * RAD)) * 50);

  return {
    meta: {
      birthDate: input.birthDate,
      birthTime: unknownTime ? 'Unknown' : input.birthTime,
      unknownTime,
      utcIso: date.toISOString().slice(0, 19) + 'Z',
      tzOffsetMinutes: chosen.tzOffsetMinutes,
      tzOffsetLabel: chosen.tzOffsetLabel,
      dstApplied: chosen.dstApplied,
      timeZone: input.timeZone,
      locationName: input.locationName,
      lat: input.lat,
      lon: input.lon,
      zodiacSystem,
      houseSystem: houses ? houses.system : null,
      requestedHouseSystem,
      ayanamsaDeg: Number(ayanamsa.toFixed(4)),
      nodeMode,
      fallbackNote: houses?.fallbackNote ?? null,
      chironIncluded: rawMap.has('Chiron'),
      signChanges: unknownTime ? signChangesAround(date, zodiacSystem, nodeMode) : [],
      localSiderealTime: houses?.siderealTime ?? null,
    },
    bodies,
    planets,
    points,
    houses,
    aspects,
    minorAspects,
    angleAspects: houses ? computeAngleAspects(planets, houses) : [],
    patterns: findAspectPatterns(planetNames, planetAspects, minorAspects),
    shape: chartShape(planets),
    hemispheres: houses ? countHemispheres(planets, houses) : null,
    calculatedPoints: houses ? computeCalculatedPoints(sun, moon, houses) : [],
    balance,
    bigThree: { sun, moon, rising },
    chartRuler,
    moonPhase: { degrees: phaseDeg, name: phaseName, illuminationPct },
  };
}

import { houseReadings, signReadings } from '../data/chiron-readings';
import { calculateHouses, houseOf, majorAspects, phases, signs, wrap, type HouseSystem } from './natalChart';
import { glyphIcon, natalWheel } from './natalWheel';
import { formatLongitude, moonPhase, skyPositions } from './sky';

export const sampleBirth = {
  day: '1995-08-15', time: '08:00', city: 'New York, NY, USA', system: 'Placidus' as HouseSystem,
};

/** Right-lit when waxing, left-lit when waning. This is a schematic view. */
function moonDisk(phase: number): string {
  const cos = Math.cos(phase * Math.PI / 180);
  const lit = phase <= 180 ? 1 : 0;
  const arc = cos > 0 ? 1 - lit : lit;
  return `<svg aria-hidden="true" viewBox="0 0 48 48" width="48" height="48"><circle cx="24" cy="24" r="23" fill="#25204f"/><path fill="#ffdd9b" d="M24 2A22 22 0 0 ${lit} 24 46A${Math.abs(22 * cos).toFixed(2)} 22 0 0 ${arc} 24 2Z"/></svg>`;
}

/**
 * Shared by the prerendered example and subsequent client calculations. Only
 * generated numeric values and our own catalogs can enter the HTML fragments;
 * visitor-supplied place/time strings are rendered separately as plain text.
 */
export function natalReading(date: Date, lat: number, lon: number, system: HouseSystem | null) {
  const houses = system ? calculateHouses(date, lat, lon, system) : null;
  const positions = skyPositions(date);
  const chiron = positions.find(p => p.body === 'Chiron')!;
  const signIndex = Math.floor(wrap(chiron.longitude) / 30);
  const house = houses ? houseOf(chiron.longitude, houses) : null;
  const signReading = signReadings[signIndex];
  const houseReading = house ? houseReadings[house - 1] : null;
  const aspects = majorAspects(positions);
  const phase = wrap(moonPhase(date));
  const phaseName = phases[Math.floor(wrap(phase + 22.5) / 45)];
  const placement = `Chiron in ${formatLongitude(chiron.longitude)}${house ? ` · House ${house}` : ''}`;
  const notes = [];
  if (!houses) notes.push('Estimated at local noon. The Moon and other positions can vary during the day. No angles or houses are shown.');
  else if (houses.system !== system) notes.push('Placidus is unavailable at this latitude. This chart uses Whole Sign houses instead.');
  const nearCusp = houses?.cusps.some(c => Math.abs(wrap(chiron.longitude - c + 180) - 180) < 0.2);
  if (nearCusp || Math.abs(wrap(chiron.longitude + 15) % 30 - 15) < 0.2) {
    notes.push('Chiron is close to a boundary. A small difference in time or the estimated position could change this reading.');
  }
  const summary = [`AstriZodiac · Tropical positions${houses ? ` · ${houses.system}` : ' · Noon estimate'}`];
  const rows = positions.map(p => {
    const degree = formatLongitude(p.longitude);
    const number = houses ? houseOf(p.longitude, houses) : null;
    const motion = p.retrograde ? 'Retrograde' : 'Direct';
    summary.push(`${p.body}: ${degree}${number ? ` · House ${number}` : ''} · ${motion}`);
    return `<tr${p.body === 'Chiron' ? ' class="natal-chiron-row"' : ''}><th scope="row"><span>${glyphIcon(p.body)}${p.body}</span></th>` +
      `<td>${degree}</td>${number ? `<td>${number}</td>` : ''}<td>${p.retrograde ? '<abbr title="Retrograde" aria-label="Retrograde">R</abbr>' : 'Direct'}</td></tr>`;
  }).join('');
  if (houses) summary.push(`Ascendant: ${formatLongitude(houses.asc)}`, `Midheaven: ${formatLongitude(houses.mc)}`);
  summary.push(`Moon phase: ${phaseName}`);
  const text = {
    placement,
    system: houses ? `${houses.system} houses` : 'Noon estimate',
    notes: notes.join(' '),
    moon: phaseName,
    illumination: `About ${Math.round((1 - Math.cos(phase * Math.PI / 180)) * 50)}% illuminated`,
    asc: houses ? formatLongitude(houses.asc) : '',
    mc: houses ? formatLongitude(houses.mc) : '',
    aspectCount: `${aspects.length} major aspects`,
    signTitle: `Chiron in ${signs[signIndex]}`,
    signWound: signReading.wound,
    signShadow: signReading.shadow,
    signGift: signReading.gift,
    houseTitle: house ? `Chiron in House ${house}` : '',
    houseWound: houseReading?.wound ?? '',
    houseShadow: houseReading?.shadow ?? '',
    houseGift: houseReading?.gift ?? '',
  };
  const html = {
    rows,
    wheel: natalWheel(positions, houses, aspects),
    moonDisk: moonDisk(phase),
    aspects: aspects.map(({ a, b, type, orb }) =>
      `<li><span>${a.body} <b>${type.name}</b> ${b.body}</span><span>${orb.toFixed(1)}°</span></li>`
    ).join(''),
    cusps: houses?.cusps.map((cusp, i) => `<li><b>House ${i + 1}</b><span>${formatLongitude(cusp)}</span></li>`).join('') ?? '',
  };
  return { text, html, summary: summary.join('\n'), hasHouses: !!houses };
}

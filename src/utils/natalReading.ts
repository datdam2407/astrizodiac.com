import { houseReadings, signReadings } from '../data/chiron-readings.ts';
import {
  computeNatalChart,
  formatLongitudeParts,
  type ElementName,
  type ModalityName,
  type NatalChartInput,
  type NatalChartResult,
  type ZodiacSignName,
} from './natalChartEngine.ts';
import { glyphIcon, natalWheel } from './natalWheel.ts';

export { resolveBirthInstants } from './natalChartEngine.ts';

/** The example chart rendered into the HTML before a visitor enters anything. */
export const SAMPLE_BIRTH: NatalChartInput = {
  birthDate: '1996-05-18',
  birthTime: '09:20',
  unknownTime: false,
  locationName: 'New York, NY, USA',
  lat: 40.7128,
  lon: -74.006,
  timeZone: 'America/New_York',
  zodiacSystem: 'Tropical',
  houseSystem: 'Placidus',
  nodeMode: 'True',
};

const SIGN_SUMMARY_TRAITS: Record<ZodiacSignName, { sun: string; moon: string; rising: string }> = {
  Aries: {
    sun: 'direct initiative, pioneering courage, and learning through bold action',
    moon: 'quick emotional honesty, protective warmth, and a need for movement when stressed',
    rising: 'an energetic, straightforward first impression that meets new chapters head-on',
  },
  Taurus: {
    sun: 'steady endurance, sensory appreciation, and building tangible lasting value',
    moon: 'deep loyalty, grounded comfort, and emotional calm rooted in consistency',
    rising: 'a composed, reassuring presence that moves deliberately and values trust',
  },
  Gemini: {
    sun: 'agile curiosity, quick synthesis, and connecting ideas across different worlds',
    moon: 'processing feelings through dialogue, humor, reading, and fresh perspectives',
    rising: 'an inquisitive, conversational demeanor that notices details immediately',
  },
  Cancer: {
    sun: 'intuitive care, emotional intelligence, and protecting what truly matters',
    moon: 'vivid memory, tender empathy, and deep recharge through home and trusted ties',
    rising: 'a perceptive, welcoming approach that senses the emotional climate of any room',
  },
  Leo: {
    sun: 'heartfelt creativity, generous leadership, and authentic self-expression',
    moon: 'warm devotion, pride in loved ones, and thriving where appreciation is mutual',
    rising: 'a magnetic, openhearted presence that brings vitality to shared spaces',
  },
  Virgo: {
    sun: 'discerning craft, practical care, and refining systems so they genuinely help',
    moon: 'finding inner peace through useful routines, clarity, and thoughtful preparation',
    rising: 'an observant, capable demeanor with an eye for subtle improvements',
  },
  Libra: {
    sun: 'relational fairness, aesthetic harmony, and weighing perspectives with grace',
    moon: 'seeking emotional balance, mutual respect, and calm collaborative dialogue',
    rising: 'a diplomatic, poised presence that puts others at ease right away',
  },
  Scorpio: {
    sun: 'fearless depth, strategic focus, and transforming challenges into resilience',
    moon: 'intense loyalty, private emotional depth, and sharp intuitive radar',
    rising: 'a composed, quietly magnetic presence that looks beneath surface appearances',
  },
  Sagittarius: {
    sun: 'expansive curiosity, candor, and pursuing meaning beyond familiar borders',
    moon: 'emotional uplift through adventure, learning, humor, and room to roam',
    rising: 'an upbeat, big-picture presence eager to explore fresh horizons',
  },
  Capricorn: {
    sun: 'patient mastery, self-reliance, and turning long-term ambition into structure',
    moon: 'steady composure, quiet devotion, and feeling safest when responsibilities are clear',
    rising: 'a poised, dependable first impression that earns authority over time',
  },
  Aquarius: {
    sun: 'independent vision, inventive thinking, and questioning outdated conventions',
    moon: 'observing feelings clearly, valuing friendship, and protecting mental freedom',
    rising: 'an original, future-minded presence comfortable standing apart from the crowd',
  },
  Pisces: {
    sun: 'imaginative empathy, artistic intuition, and sensing subtle human currents',
    moon: 'porous compassion, vivid dreams, and restoring balance through quiet reflection',
    rising: 'a gentle, receptive presence that adapts smoothly to shifting environments',
  },
};

export interface ChartNotice {
  title: string;
  text: string;
}

export interface NatalViewInput extends NatalChartInput {
  /** The visitor submitted without a birth time instead of ticking “Unknown birth time”. */
  timeLeftBlank?: boolean;
  /** No birth city was given, so the date is read in UTC. */
  cityMissing?: boolean;
  /** Page named at the end of copied results. */
  sharePath?: string;
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Schematic Moon Phase disk (right-lit waxing, left-lit waning). */
function moonDiskSvg(phaseDeg: number): string {
  const cos = Math.cos((phaseDeg * Math.PI) / 180);
  const lit = phaseDeg <= 180 ? 1 : 0;
  const arc = cos > 0 ? 1 - lit : lit;
  return `<svg aria-hidden="true" viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="22" fill="#1F1A17"/><path fill="#ffdd9b" d="M24 2A22 22 0 0 ${lit} 24 46A${Math.abs(22 * cos).toFixed(2)} 22 0 0 ${arc} 24 2Z"/></svg>`;
}

const GRID_BODIES = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars',
  'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto',
  'North Node', 'Chiron',
] as const;

const SHORT_BODY: Record<string, string> = {
  Sun: 'Sun',
  Moon: 'Mon',
  Mercury: 'Mer',
  Venus: 'Ven',
  Mars: 'Mar',
  Jupiter: 'Jup',
  Saturn: 'Sat',
  Uranus: 'Ura',
  Neptune: 'Nep',
  Pluto: 'Plu',
  'North Node': 'NN',
  Chiron: 'Chi',
};

/** Says plainly what the chart leaves out or replaces, so no fallback goes unnoticed. */
function chartNotices(input: NatalViewInput, { meta }: NatalChartResult): ChartNotice[] {
  const notices: ChartNotice[] = [];
  if (meta.unknownTime) {
    const lead = input.timeLeftBlank ? 'You left the birth time blank, so' : 'Without a birth time,';
    const changes = meta.signChanges.map(({ body, from, to }) =>
      body === 'Moon' || body === 'Sun'
        ? ` The ${body} moved from ${from} to ${to} on this date, so your ${body} sign could be either one.`
        : ` ${body} also moved from ${from} to ${to} that day.`
    );
    notices.push({
      title: 'Birth time unknown',
      text: `${lead} this chart leaves out your Rising sign, Midheaven, and houses. Planets are placed for noon that day, which can put the Moon up to about 8° off.${changes.join('')}`,
    });
  }
  if (input.cityMissing) {
    notices.push({
      title: 'No birth city',
      text: 'Positions use the calendar date in UTC. Add your birth city to use your local date.',
    });
  }
  if (meta.fallbackNote) {
    notices.push({ title: 'Placidus is not available at this latitude', text: meta.fallbackNote });
  }
  if (!meta.chironIncluded) {
    notices.push({
      title: 'Chiron is not in this chart',
      text: 'Our Chiron data covers births from 1920 to 2040. For other years we leave Chiron out instead of estimating it.',
    });
  }
  return notices;
}

function renderAspectGrid(chart: NatalChartResult): string {
  const gridBodies = GRID_BODIES.filter((name) => chart.bodies.some((b) => b.body === name));
  const lookup = new Map<string, NatalChartResult['aspects'][number]>();
  for (const asp of chart.aspects) {
    lookup.set(`${asp.a}|${asp.b}`, asp);
    lookup.set(`${asp.b}|${asp.a}`, asp);
  }
  const headCells = gridBodies.map(
    (b) => `<th scope="col" title="${b}"><span>${glyphIcon(b, 15)}</span><small>${SHORT_BODY[b]}</small></th>`
  ).join('');
  const bodyRows = gridBodies.map((rowBody, r) => {
    const cells = gridBodies.map((colBody, c) => {
      if (c === r) {
        return `<td class="aspect-diag" title="${rowBody}">${glyphIcon(rowBody, 15)}</td>`;
      }
      if (c > r) {
        return '<td class="aspect-empty" aria-hidden="true"></td>';
      }
      const asp = lookup.get(`${rowBody}|${colBody}`);
      if (!asp) return '<td class="aspect-blank">·</td>';
      return `<td class="aspect-hit" style="color:${asp.type.color}" title="${rowBody} ${asp.type.name} ${colBody} · Orb ${asp.orbFormatted} (${asp.applying ? 'Applying' : 'Separating'})"><strong>${asp.type.symbol}</strong><span>${asp.orbFormatted}</span></td>`;
    }).join('');
    return `<tr><th scope="row" title="${rowBody}">${SHORT_BODY[rowBody]}</th>${cells}</tr>`;
  }).join('');
  return `<table class="aspect-matrix" aria-label="Major planetary aspect grid"><thead><tr><th scope="col"><span class="sr-only">Body</span></th>${headCells}</tr></thead><tbody>${bodyRows}</tbody></table>`;
}

function renderBalanceHtml(chart: NatalChartResult): string {
  const { balance } = chart;
  const elements: ElementName[] = ['Fire', 'Earth', 'Air', 'Water'];
  const modalities: ModalityName[] = ['Cardinal', 'Fixed', 'Mutable'];
  const elColors: Record<ElementName, string> = {
    Fire: '#BE3455',
    Earth: '#10836e',
    Air: '#9A5B0C',
    Water: '#406adc',
  };

  const elCards = elements
    .map((el) => {
      const info = balance.elements[el];
      const pct = Math.round((info.count / 10) * 100);
      return `<div class="balance-row">
        <div class="flex items-center justify-between text-sm mb-1">
          <strong class="text-[#1F1A17]">${el}</strong>
          <span class="font-bold tabular-nums" style="color:${elColors[el]}">${info.count}/10</span>
        </div>
        <div class="h-2 rounded-full bg-[#FEF3C7] overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%;background:${elColors[el]}"></div></div>
        <p class="text-xs text-[#524A42] mt-1">${info.bodies.length ? info.bodies.join(', ') : 'None'}</p>
      </div>`;
    })
    .join('');

  const modCards = modalities
    .map((mod) => {
      const info = balance.modalities[mod];
      const pct = Math.round((info.count / 10) * 100);
      return `<div class="balance-row">
        <div class="flex items-center justify-between text-sm mb-1">
          <strong class="text-[#1F1A17]">${mod}</strong>
          <span class="font-bold text-[#B45309] tabular-nums">${info.count}/10</span>
        </div>
        <div class="h-2 rounded-full bg-[#FEF3C7] overflow-hidden"><div class="h-full rounded-full bg-[#D97706]" style="width:${pct}%"></div></div>
        <p class="text-xs text-[#524A42] mt-1">${info.bodies.length ? info.bodies.join(', ') : 'None'}</p>
      </div>`;
    })
    .join('');

  const stelliumItems: string[] = [];
  for (const s of balance.signStelliums) {
    stelliumItems.push(
      `<li><strong>${s.sign} Sign Stellium (${s.count} planets):</strong> ${s.bodies.join(', ')}</li>`
    );
  }
  for (const h of balance.houseStelliums) {
    stelliumItems.push(
      `<li><strong>House ${h.house} Stellium (${h.count} planets):</strong> ${h.bodies.join(', ')}</li>`
    );
  }

  const stelliumHtml = stelliumItems.length
    ? `<ul class="space-y-1.5 text-sm text-[#1F1A17]">${stelliumItems.join('')}</ul>`
    : '<p class="text-sm text-[#524A42]">No Stellium detected (no single zodiac sign or house holds 3 or more of the 10 planets—indicating a more evenly distributed chart).</p>';

  return `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="rounded-2xl bg-[#FFFBEB] border border-[#1F1A17]/8 p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-editorial text-lg font-bold text-[#1F1A17]">Four Elements (10 Planets)</h4>
          <span class="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-xs font-bold text-[#B45309]">Dominant: ${escapeHtml(balance.dominantElement)}</span>
        </div>
        <div class="space-y-3">${elCards}</div>
      </div>
      <div class="rounded-2xl bg-[#FFFBEB] border border-[#1F1A17]/8 p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-editorial text-lg font-bold text-[#1F1A17]">Three Modalities (10 Planets)</h4>
          <span class="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-xs font-bold text-[#B45309]">Dominant: ${escapeHtml(balance.dominantModality)}</span>
        </div>
        <div class="space-y-3">${modCards}</div>
      </div>
    </div>
    <div class="mt-5 rounded-2xl bg-hero-lavender border border-[#B45309]/15 p-5">
      <h4 class="font-editorial text-lg font-bold text-[#1F1A17] mb-2">Stellium Detector (3+ Planets in One Sign or House)</h4>
      ${stelliumHtml}
    </div>
  `;
}

/** Up to four decimals, without zeros that would suggest more precision than a city center has. */
const degrees = (value: number) => `${Number(Math.abs(value).toFixed(4))}°`;

export function buildNatalView(input: NatalViewInput) {
  const chart = computeNatalChart(input);
  const { meta, bodies, houses, aspects, bigThree, chartRuler, moonPhase } = chart;
  const chiron = bodies.find((b) => b.body === 'Chiron') ?? null;
  const signReading = chiron ? signReadings[chiron.signIndex] : null;
  const houseReading = chiron?.house ? houseReadings[chiron.house - 1] : null;
  const notices = chartNotices(input, chart);

  const latLabel = `${degrees(meta.lat)}${meta.lat >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${degrees(meta.lon)}${meta.lon >= 0 ? 'E' : 'W'}`;
  const utcShort = meta.utcIso.slice(0, 16).replace('T', ' ') + ' UTC';
  const metaLine = meta.unknownTime
    ? `${meta.birthDate} · Birth time unknown · ${meta.locationName} · ${meta.zodiacSystem} · Houses omitted · Planets placed for noon (${utcShort})`
    : `${meta.birthDate} · ${meta.birthTime} (UTC${meta.tzOffsetLabel}${meta.dstApplied ? ' DST' : ''} · ${utcShort}) · ${meta.locationName} (${latLabel}, ${lonLabel}) · ${meta.zodiacSystem} · ${meta.houseSystem}`;

  const notes: string[] = [];
  if (meta.zodiacSystem === 'Sidereal-Lahiri') {
    notes.push(`Sidereal (Lahiri Chitrapaksha) active · Ayanamsa ${meta.ayanamsaDeg.toFixed(2)}°.`);
  }
  if (!meta.unknownTime && meta.timeZone.includes('/') && meta.birthDate < '1970-01-01') {
    notes.push(
      `Before 1970, some towns changed their clocks in ways time zone records miss. This chart uses UTC${meta.tzOffsetLabel}; compare that with your birth record.`
    );
  }

  // Planet + Sign + House quick summary formula items
  const quickListHtml = bodies
    .map(
      (b) =>
        `<li${b.body === 'Chiron' ? ' class="quick-chiron"' : ''}>` +
        `<span class="inline-flex items-center gap-1.5 font-bold text-[#1F1A17]">${glyphIcon(b.body, 15)}${b.body}${b.retrograde ? ' <abbr title="Retrograde">R</abbr>' : ''}</span>` +
        `<span class="text-[#524A42] tabular-nums">${b.formatted}${b.house ? ` · <b>House ${b.house}</b>` : ''}</span>` +
        `</li>`
    )
    .join('');

  // Tab 1: Full Planet Positions + Points + 4 Angles Table Rows
  const bodyRowsHtml = bodies
    .map((b) => {
      const rowCls = b.body === 'Chiron' ? ' class="natal-chiron-row"' : '';
      const houseCell = houses ? `<td>House ${b.house}</td>` : '';
      const motionCell = b.retrograde
        ? '<abbr title="Retrograde" aria-label="Retrograde">R</abbr>'
        : 'Direct';
      return `<tr${rowCls}><th scope="row"><span>${glyphIcon(b.body, 18)}${b.body}</span></th><td>${b.formatted}</td>${houseCell}<td>${motionCell}</td></tr>`;
    })
    .join('');

  const angleRowsHtml = houses
    ? [houses.angles.asc, houses.angles.dsc, houses.angles.mc, houses.angles.ic]
        .map(
          (ang) =>
            `<tr class="natal-angle-row"><th scope="row"><span><strong>${ang.key}</strong> ${ang.label.replace(/\s*\([^)]+\)/, '')}</span></th><td>${ang.formatted}</td><td>Angle</td><td>—</td></tr>`
        )
        .join('')
    : '';

  // Tab 2: Aspect Table Rows
  const aspectRowsHtml = aspects.length
    ? aspects
        .map(
          (asp) =>
            `<tr>` +
            `<td class="font-semibold text-[#1F1A17]">${asp.a}</td>` +
            `<td style="color:${asp.type.color}" class="font-bold">${asp.type.symbol} ${asp.type.name}</td>` +
            `<td class="font-semibold text-[#1F1A17]">${asp.b}</td>` +
            `<td class="tabular-nums font-semibold">${asp.orbFormatted}</td>` +
            `<td><span class="px-2 py-0.5 rounded-full text-xs font-semibold ${asp.applying ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#f1f5f9] text-[#524A42]'}">${asp.applying ? 'Applying' : 'Separating'}</span></td>` +
            `</tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="py-4 text-center text-[#524A42]">No major Ptolemaic aspects within standard orbs.</td></tr>';

  // 12 House Cusps list
  const cuspsHtml = houses
    ? houses.cusps
        .map((c, i) => `<li><b>House ${i + 1}</b><span class="tabular-nums">${formatLongitudeParts(c).formatted}</span></li>`)
        .join('')
    : '';

  // Big Three short interpretations
  const sunBrief = `Sun in ${bigThree.sun.sign}${bigThree.sun.house ? ` (House ${bigThree.sun.house})` : ''}: ${SIGN_SUMMARY_TRAITS[bigThree.sun.sign].sun}.`;
  const moonBrief = `Moon in ${bigThree.moon.sign}${bigThree.moon.house ? ` (House ${bigThree.moon.house})` : ''}: ${SIGN_SUMMARY_TRAITS[bigThree.moon.sign].moon}.`;
  const risingBrief = bigThree.rising
    ? `Rising in ${bigThree.rising.sign} (${bigThree.rising.degMin}): ${SIGN_SUMMARY_TRAITS[bigThree.rising.sign].rising}.`
    : 'Enter your birth time to reveal your Ascendant (Rising sign), 12 houses, and Chart Ruler.';

  // Copyable Plain-Text Export
  const copyLines = [
    'AstriZodiac Birth Chart',
    metaLine,
    ...notices.map((notice) => `Note: ${notice.title}. ${notice.text}`),
    '',
    `BIG THREE`,
    `- Sun: ${bigThree.sun.formatted}${bigThree.sun.house ? ` · House ${bigThree.sun.house}` : ''}`,
    `- Moon: ${bigThree.moon.formatted}${bigThree.moon.house ? ` · House ${bigThree.moon.house}` : ''}`,
    `- Rising (ASC): ${bigThree.rising ? bigThree.rising.formatted : 'Unknown birth time'}`,
    ...(chartRuler
      ? [
          `- Chart Ruler: ${chartRuler.traditionalPlacement}${chartRuler.modernPlacement ? ` | Modern: ${chartRuler.modernPlacement}` : ''}`,
        ]
      : []),
    '',
    `PLANETS & POINTS`,
    ...[...bodies, ...chart.calculatedPoints].map(
      (b) => `- ${b.body}: ${b.formatted}${b.house ? ` · House ${b.house}` : ''} · ${b.retrograde ? 'Retrograde (R)' : 'Direct'}`
    ),
    ...(houses
      ? [
          '',
          `ANGLES & ${houses.system.toUpperCase()} HOUSES`,
          `- ASC: ${houses.angles.asc.formatted} | DSC: ${houses.angles.dsc.formatted} | MC: ${houses.angles.mc.formatted} | IC: ${houses.angles.ic.formatted}`,
          ...houses.cusps.map((c, i) => `- House ${i + 1}: ${formatLongitudeParts(c).formatted}`),
        ]
      : []),
    '',
    `ELEMENT & MODALITY BALANCE`,
    `- Elements: Fire ${chart.balance.elements.Fire.count}, Earth ${chart.balance.elements.Earth.count}, Air ${chart.balance.elements.Air.count}, Water ${chart.balance.elements.Water.count} (Dominant: ${chart.balance.dominantElement})`,
    `- Modalities: Cardinal ${chart.balance.modalities.Cardinal.count}, Fixed ${chart.balance.modalities.Fixed.count}, Mutable ${chart.balance.modalities.Mutable.count} (Dominant: ${chart.balance.dominantModality})`,
    ...(chart.balance.signStelliums.length
      ? [`- Sign Stellium: ${chart.balance.signStelliums.map((s) => `${s.sign} (${s.bodies.join(', ')})`).join('; ')}`]
      : []),
    ...(chart.balance.houseStelliums.length
      ? [`- House Stellium: ${chart.balance.houseStelliums.map((h) => `House ${h.house} (${h.bodies.join(', ')})`).join('; ')}`]
      : []),
    '',
    `MAJOR ASPECTS (${aspects.length})`,
    ...aspects.map(
      (asp) => `- ${asp.a} ${asp.type.name} ${asp.b} (orb ${asp.orbFormatted} ${asp.applying ? 'Applying' : 'Separating'})`
    ),
    '',
    `Moon Phase: ${moonPhase.name} (${moonPhase.illuminationPct}% illuminated)`,
    `https://astrizodiac.com${input.sharePath ?? '/chiron-calculator/'}`,
  ];

  return {
    chart,
    hasHouses: Boolean(houses),
    hasChiron: Boolean(chiron),
    notices,
    text: {
      metaLine,
      placement: chiron
        ? `Chiron in ${chiron.formatted}${chiron.house ? ` · House ${chiron.house}` : ''}${chiron.retrograde ? ' (R)' : ''}`
        : `Birth chart for ${meta.birthDate}`,
      systemBadge: houses ? `${meta.zodiacSystem} · ${houses.system}` : `${meta.zodiacSystem} · Time unknown`,
      notes: notes.join(' '),
      sunVal: bigThree.sun.formatted,
      sunMeta: bigThree.sun.house ? `House ${bigThree.sun.house} · ${bigThree.sun.element}` : bigThree.sun.element,
      moonVal: bigThree.moon.formatted,
      moonMeta: bigThree.moon.house ? `House ${bigThree.moon.house} · ${bigThree.moon.element}` : bigThree.moon.element,
      risingVal: bigThree.rising ? bigThree.rising.formatted : 'Time needed',
      risingMeta: chartRuler
        ? `Chart Ruler: ${chartRuler.traditionalRuler}${chartRuler.modernRuler ? ` / ${chartRuler.modernRuler}` : ''}`
        : 'Enter exact birth time',
      rulerDetail: chartRuler
        ? `${chartRuler.traditionalPlacement}${chartRuler.modernPlacement ? ` · Modern: ${chartRuler.modernPlacement}` : ''}`
        : 'Add your birth time to calculate your Ascendant and Chart Ruler.',
      moonPhaseName: moonPhase.name,
      moonIllum: `About ${moonPhase.illuminationPct}% illuminated`,
      asc: houses ? houses.angles.asc.formatted : '—',
      dsc: houses ? houses.angles.dsc.formatted : '—',
      mc: houses ? houses.angles.mc.formatted : '—',
      ic: houses ? houses.angles.ic.formatted : '—',
      aspectCount: `${aspects.length} major aspects`,
      sunBrief,
      moonBrief,
      risingBrief,
      signTitle: chiron ? `Chiron in ${chiron.sign}` : '',
      signWound: signReading?.wound ?? '',
      signShadow: signReading?.shadow ?? '',
      signGift: signReading?.gift ?? '',
      houseTitle: chiron?.house ? `Chiron in House ${chiron.house}` : '',
      houseWound: houseReading?.wound ?? '',
      houseShadow: houseReading?.shadow ?? '',
      houseGift: houseReading?.gift ?? '',
    },
    html: {
      wheel: natalWheel(bodies, houses, aspects, meta),
      moonDisk: moonDiskSvg(moonPhase.degrees),
      quickList: quickListHtml,
      tableRows: bodyRowsHtml + angleRowsHtml,
      aspectGrid: renderAspectGrid(chart),
      aspectRows: aspectRowsHtml,
      balance: renderBalanceHtml(chart),
      cusps: cuspsHtml,
    },
    copyText: copyLines.join('\n'),
  };
}

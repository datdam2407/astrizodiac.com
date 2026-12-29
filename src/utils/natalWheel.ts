import {
  SIGNS,
  wrap,
  type ChartAspect,
  type ChartBody,
  type ChartHouses,
  type ChartMetadata,
} from './natalChartEngine.ts';

// Unified 24x24 single-weight stroke glyphs so Sun–Pluto, Nodes, Lilith, and Chiron share one clean visual voice.
const GLYPHS: Record<string, string> = {
  Sun: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M13.3 12a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',
  Moon: 'M15 2a10 10 0 1 0 0 20C6.3 18.4 6.3 5.6 15 2Z',
  Mercury: 'M6 2Q12 10 18 2 M17 11a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 16v6 M8 19h8',
  Venus: 'M18 8a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M12 14v8 M8 18h8',
  Mars: 'M15.5 14.5a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M14 10L21 3 M14 3h7v7',
  Jupiter: 'M5 9C0 4 11 0 11 7Q11 11 4 16H21 M17 2v20',
  Saturn: 'M4 5h9 M8 2v15 M8 13C14 4 22 9 16 17Q12 23 19 21',
  Uranus: 'M4 3v12 M20 3v12 M4 9h16 M12 3v13 M15 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  Neptune: 'M12 2v20 M6 18h12 M4 4v3a8 8 0 0 0 16 0V4 M2 6l2-2 2 2 M18 6l2-2 2 2 M10 4l2-2 2 2',
  Pluto: 'M15.5 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M4 6a8 8 0 0 0 16 0 M12 14v8 M8 18h8',
  'North Node': 'M7 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M22 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M6.2 15C4.5 9.5 7 4 12 4s7.5 5.5 5.8 11',
  'South Node': 'M7 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M22 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M6.2 9C4.5 14.5 7 20 12 20s7.5-5.5 5.8-11',
  Lilith: 'M16 4a6.5 6.5 0 1 0 0 11.5A5.3 5.3 0 1 1 16 4Z M12 15.5V22 M8.5 19h7',
  Chiron: 'M16 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M12 13V3 M17.5 3.5L12 8.2l5.5 4.8',
  'Part of Fortune': 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M5.7 5.7l12.6 12.6 M18.3 5.7L5.7 18.3',
  Vertex: 'M3 5l4.5 13L12 5 M13.5 11l7.5 8 M21 11l-7.5 8',
  Aries: 'M12 21V10C12 0 1 1 3 9Q4 12 7 10 M12 10C12 0 23 1 21 9Q20 12 17 10',
  Taurus: 'M19 14a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M3 3Q12 12 21 3',
  Gemini: 'M4 3Q12 7 20 3 M4 21Q12 17 20 21 M8 4.5v15 M16 4.5v15',
  Cancer: 'M21 6C16 2 3 4 3 10a3.5 3.5 0 1 0 0-.01 M3 18c5 4 18 2 18-4a3.5 3.5 0 1 0 0 .01',
  Leo: 'M10 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M10 16C10 12 5 11 7 6C10-2 22 3 17 12S17 23 21 17',
  Virgo: 'M2 5q3-4 3 1v11 M5 7q5-8 5-1v11 M10 7q5-8 5-1v8q0 5 6 7 M15 10C23 0 25 16 12 21',
  Libra: 'M3 20h18 M3 15h6a6 6 0 1 1 6 0h6',
  Scorpio: 'M2 5q3-4 3 1v11 M5 7q5-8 5-1v11 M10 7q5-8 5-1v9q0 4 7 4 M19 16l3 3-3 3',
  Sagittarius: 'M3 21L20 4 M10 4h10v10 M4 11l9 9',
  Capricorn: 'M2 5q3-4 3 1v11 M5 8q6-11 6-1v6c0 10 11 9 11 2 0-6-7-6-9-1l-3 5-3 3',
  Aquarius: 'M2 10l5-4 3 4 5-4 3 4 4-3 M2 17l5-4 3 4 5-4 3 4 4-3',
  Pisces: 'M5 3q7 9 0 18 M19 3q-7 9 0 18 M3 12h18',
};

const BODY_TONES: Record<string, { stroke: string; ring: string; bg: string }> = {
  Sun: { stroke: '#92400E', ring: '#EAB308', bg: '#FFFDF2' },
  Moon: { stroke: '#4A4139', ring: '#D4C5A3', bg: '#FFFDF7' },
  Chiron: { stroke: '#B45309', ring: '#D97706', bg: '#FFF7DA' },
  'North Node': { stroke: '#78350F', ring: '#E5C67E', bg: '#FFFFFF' },
  'South Node': { stroke: '#78350F', ring: '#E5C67E', bg: '#FFFFFF' },
  Lilith: { stroke: '#9F1239', ring: '#F3B4C2', bg: '#FFFFFF' },
};
const DEFAULT_TONE = { stroke: '#1F1A17', ring: '#DDD2BC', bg: '#FFFFFF' };

export function glyphIcon(name: string, size = 18): string {
  const d = GLYPHS[name] ?? GLYPHS.Sun;
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}

function escapeXml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Pool adjacent overlapping glyph angles into balanced clusters around their
 * true ecliptic longitudes without changing any planet's actual degree tick.
 */
function labelAngles(values: number[], gap: number): number[] {
  const order = values.map((value, index) => ({ value: wrap(value), index })).sort((a, b) => a.value - b.value);
  for (let start = 0; start < order.length; start++) {
    const sorted = [...order.slice(start), ...order.slice(0, start)];
    const blocks: { mean: number; count: number }[] = [];
    sorted.forEach(({ value }, i) => {
      const next = { mean: wrap(value - sorted[0].value) - i * gap, count: 1 };
      while (blocks.length && blocks[blocks.length - 1].mean > next.mean) {
        const last = blocks.pop()!;
        next.mean = (next.mean * next.count + last.mean * last.count) / (next.count + last.count);
        next.count += last.count;
      }
      blocks.push(next);
    });
    const spread = blocks.flatMap((b) => Array(b.count).fill(b.mean)).map((n, i) => n + i * gap);
    if (spread[spread.length - 1] - spread[0] + gap > 360) continue;
    const result: number[] = [];
    sorted.forEach(({ index }, i) => {
      result[index] = wrap(spread[i] + sorted[0].value);
    });
    return result;
  }
  return values;
}

const ELEMENT_PALETTE = [
  ['#FFF1EF', '#B84250'], // Fire
  ['#EAF8F2', '#1D755F'], // Earth
  ['#FFF6DF', '#966112'], // Air
  ['#EDF6F8', '#1E607A'], // Water
];

const r2 = (n: number) => Math.round(n * 100) / 100;

export function natalWheel(
  bodies: ChartBody[],
  houses: ChartHouses | null,
  aspects: ChartAspect[],
  meta: ChartMetadata
): string {
  const cx = 380;
  const cy = 368;
  const origin = houses?.asc ?? 0;

  function xy(lon: number, radius: number): [number, number] {
    const angle = ((lon - origin) * Math.PI) / 180;
    return [r2(cx - radius * Math.cos(angle)), r2(cy + radius * Math.sin(angle))];
  }

  function line(lon: number, inner: number, outer: number): string {
    const [x1, y1] = xy(lon, inner);
    const [x2, y2] = xy(lon, outer);
    return `M${x1} ${y1}L${x2} ${y2}`;
  }

  function glyph(name: string, lon: number, radius: number, color: string, scale: number): string {
    const [x, y] = xy(lon, radius);
    return `<path d="${GLYPHS[name]}" transform="translate(${x} ${y}) scale(${scale}) translate(-12 -12)" stroke="${color}" stroke-width="1.85"/>`;
  }

  function circlePt(lon: number, radius: number, r: number, fill: string, stroke = 'none', sw = 0): string {
    const [x, y] = xy(lon, radius);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`;
  }

  const latStr = `${Math.abs(meta.lat).toFixed(2)}°${meta.lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(meta.lon).toFixed(2)}°${meta.lon >= 0 ? 'E' : 'W'}`;
  const captionLine1 = meta.unknownTime
    ? `${meta.birthDate} · Birth time unknown · ${meta.locationName} · Planets placed for noon (${meta.utcIso.slice(11, 16)} UTC)`
    : `${meta.birthDate} · ${meta.birthTime} (${meta.tzOffsetLabel}${meta.dstApplied ? ' DST' : ''}) · ${meta.locationName} (${latStr}, ${lonStr})`;
  const captionLine2 = houses
    ? `${meta.zodiacSystem} · ${houses.system}${houses.system === houses.requestedSystem ? '' : ` (${houses.requestedSystem} unavailable)`} · ASC ${houses.angles.asc.formatted} · MC ${houses.angles.mc.formatted} · AstriZodiac.com`
    : `${meta.zodiacSystem} · Houses omitted · AstriZodiac.com`;

  const parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 806" role="img" aria-labelledby="natal-wheel-title" fill="none" stroke-linejoin="round" stroke-linecap="round" font-family="Plus Jakarta Sans, Arial, sans-serif">',
    `<title id="natal-wheel-title">${escapeXml(meta.zodiacSystem)} natal chart for ${escapeXml(meta.birthDate)} (${houses ? `${houses.system} houses` : 'birth time unknown'}) with Sun–Pluto, Lunar Nodes, Lilith${meta.chironIncluded ? ', Chiron' : ''}, and ${aspects.length} major aspects</title>`,
    '<rect width="760" height="806" rx="16" fill="#FFFFFF"/>',
    `<circle cx="${cx}" cy="${cy}" r="306" fill="#FFFFFF"/>`,
  ];

  // Outer 12-Sign Zodiac Ring (r = 256..304)
  SIGNS.forEach((sign, i) => {
    const lon = i * 30;
    const [tint, ink] = ELEMENT_PALETTE[i % 4];
    const p1 = xy(lon, 304);
    const p2 = xy(lon + 30, 304);
    const p3 = xy(lon + 30, 256);
    const p4 = xy(lon, 256);
    parts.push(
      `<g><title>${sign}</title><path fill="${tint}" d="M${p1[0]} ${p1[1]}A304 304 0 0 0 ${p2[0]} ${p2[1]}L${p3[0]} ${p3[1]}A256 256 0 0 1 ${p4[0]} ${p4[1]}Z"/>`,
      glyph(sign, lon + 15, 280, ink, 1.38),
      `<path d="${line(lon, 242, 304)}" stroke="#D6C8A9" stroke-width="1.2"/></g>`
    );
  });

  // 5° Ecliptic Degree Ticks (r = 242..256)
  const ticks = Array.from({ length: 72 }, (_, i) => line(i * 5, i % 2 ? 249 : 243, 256));
  parts.push(`<path d="${ticks.join('')}" stroke="#AE9D7E" stroke-width="1.35"/>`);

  // Structural Concentric Rings
  for (const [radius, color, sw] of [
    [304, '#D9CBAF', 1.6],
    [256, '#D9CBAF', 1.4],
    [242, '#E5DAC3', 1.2],
    [138, '#D9CBAF', 1.5],
  ] as const) {
    parts.push(`<circle cx="${cx}" cy="${cy}" r="${radius}" stroke="${color}" stroke-width="${sw}"/>`);
  }

  // Houses & 4 Cardinal Angles (ASC, DSC, MC, IC with exact degrees/minutes)
  if (houses) {
    const { cusps, angles } = houses;
    const midpoints = cusps.map((lon, i) => wrap(lon + wrap(cusps[(i + 1) % 12] - lon) / 2));
    const numAngles = labelAngles(midpoints, 7);
    cusps.forEach((lon, i) => {
      parts.push(`<path d="${line(lon, 138, 242)}" stroke="#DFD3BC" stroke-width="1.35"/>`);
      const [nx, ny] = xy(numAngles[i], 226);
      parts.push(
        `<text x="${nx}" y="${ny}" dy=".35em" font-size="13.5" font-weight="700" text-anchor="middle" fill="#7D6B52">${i + 1}</text>`
      );
    });

    // Emphasized Horizon (ASC–DSC) and Meridian (MC–IC) Axes
    const axisLines = [
      line(angles.asc.longitude, 138, 312),
      line(angles.dsc.longitude, 138, 312),
      line(angles.mc.longitude, 138, 312),
      line(angles.ic.longitude, 138, 312),
    ];
    parts.push(`<path d="${axisLines.join('')}" stroke="#4A3418" stroke-width="2.2"/>`);

    // 4 Angle Labels outside the outer ring with anti-overlap adjustment for MC/IC
    const angleBadges = [
      { key: 'ASC', lon: angles.asc.longitude, deg: angles.asc.degMin, accent: '#B45309' },
      { key: 'DSC', lon: angles.dsc.longitude, deg: angles.dsc.degMin, accent: '#4A3418' },
      { key: 'MC', lon: angles.mc.longitude, deg: angles.mc.degMin, accent: '#B45309' },
      { key: 'IC', lon: angles.ic.longitude, deg: angles.ic.degMin, accent: '#4A3418' },
    ];
    const badgeLons = labelAngles(
      angleBadges.map((b) => b.lon),
      15
    );
    angleBadges.forEach((b, idx) => {
      const [bx, by] = xy(badgeLons[idx], 338);
      parts.push(
        `<g><title>${b.key} ${b.deg}</title>`,
        `<text x="${bx}" y="${by - 6}" font-size="13" font-weight="800" text-anchor="middle" fill="${b.accent}">${b.key}</text>`,
        `<text x="${bx}" y="${by + 9}" font-size="10.5" font-weight="600" text-anchor="middle" fill="#524A42">${escapeXml(b.deg)}</text>`,
        '</g>'
      );
    });
  }

  // Aspect Lines inside Inner Circle (r = 137)
  for (const asp of aspects) {
    const [x1, y1] = xy(asp.aLon, 137);
    const [x2, y2] = xy(asp.bLon, 137);
    const sw = asp.type.angle === 0 ? 3.2 : asp.orbDeg <= 2 ? 2.2 : 1.5;
    const dash = asp.type.angle === 60 ? ' stroke-dasharray="4 3"' : '';
    parts.push(
      `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${asp.type.color}" stroke-opacity="0.72" stroke-width="${sw}"${dash}><title>${escapeXml(asp.a)} ${asp.type.name} ${escapeXml(asp.b)} (orb ${asp.orbFormatted} ${asp.applying ? 'Applying' : 'Separating'})</title></path>`
    );
  }

  // Spread all 14 bodies (10 Planets + North/South Node + Lilith + Chiron) harmoniously
  const spreadLons = labelAngles(
    bodies.map((b) => b.longitude),
    12.8
  );

  // Exact degree pointers from inner ring (r = 138) to each glyph token (r = 188)
  bodies.forEach((b, i) => {
    const tone = BODY_TONES[b.body] ?? DEFAULT_TONE;
    const [x1, y1] = xy(b.longitude, 138);
    const [x2, y2] = xy(spreadLons[i], 188);
    parts.push(
      `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${b.body === 'Chiron' ? '#D97706' : '#BBA98A'}" stroke-width="1.35"/>`,
      circlePt(b.longitude, 138, 3.2, tone.stroke)
    );
  });

  // Harmonized Planet / Point Glyph Tokens (consistent size, stroke weight, subtle tone accents)
  bodies.forEach((b, i) => {
    const tone = BODY_TONES[b.body] ?? DEFAULT_TONE;
    const lon = spreadLons[i];
    const [gx, gy] = xy(lon, 188);
    const [dx, dy] = xy(lon, 157);
    const ringWidth = b.body === 'Chiron' ? 2.1 : 1.45;
    parts.push(
      `<g><title>${escapeXml(b.body)}: ${escapeXml(b.formatted)}${b.house ? ` · House ${b.house}` : ''}${b.retrograde ? ' (Retrograde)' : ''}</title>`,
      circlePt(lon, 188, 15.5, tone.bg, tone.ring, ringWidth),
      glyph(b.body, lon, 188, tone.stroke, 1.08),
      b.retrograde
        ? `<text x="${r2(gx + 13.5)}" y="${r2(gy + 12.5)}" font-size="9.5" font-weight="800" fill="#BE123C">R</text>`
        : '',
      // Whole degrees only: minutes would be too small to read here and are in the table beside the wheel.
      `<text x="${dx}" y="${dy}" dy=".35em" font-size="12" font-weight="700" text-anchor="middle" fill="#524A42" stroke="#FFFFFF" stroke-width="3.5" paint-order="stroke">${b.degree}°</text>`,
      '</g>'
    );
  });

  // Embedded Verification Metadata Caption Bar (always visible inside downloaded SVG & PNG!)
  parts.push(
    '<rect x="16" y="738" width="728" height="54" rx="10" fill="#FFFBEB" stroke="#E5D9BF" stroke-width="1.2"/>',
    `<text x="380" y="760" font-size="12" font-weight="700" text-anchor="middle" fill="#1F1A17">${escapeXml(captionLine1)}</text>`,
    `<text x="380" y="780" font-size="11" font-weight="600" text-anchor="middle" fill="#524A42">${escapeXml(captionLine2)}</text>`,
    '</svg>'
  );

  return parts.join('');
}

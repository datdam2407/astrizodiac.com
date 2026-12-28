import { signs, wrap, type Aspect, type Houses, type Position } from './natalChart';

// Path glyphs keep the downloadable SVG independent of fonts and emoji support.
const glyphs: Record<string, string> = {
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
  Chiron: 'M16.5 17a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0 M12 12.5V2 M18 2l-6 5 6 5',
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

export function glyphIcon(name: string): string {
  return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`;
}

/**
 * Spread glyphs without changing the planets' actual degree marks. For each
 * possible break in the circle, pool adjacent overlapping labels into blocks
 * centered on their original positions. Stop when the seam is clear as well.
 */
function labelAngles(values: number[], gap: number): number[] {
  const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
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
    const spread = blocks.flatMap(b => Array(b.count).fill(b.mean)).map((n, i) => n + i * gap);
    if (spread[spread.length - 1] - spread[0] + gap > 360) continue;
    const result: number[] = [];
    sorted.forEach(({ index }, i) => result[index] = spread[i] + sorted[0].value);
    return result;
  }
  return values;
}

const elements = [
  ['#fff0ed', '#ba4754'], ['#e7f7f1', '#207863'],
  ['#fff4da', '#946013'], ['#ebedff', '#4654ad'],
];
const rounded = (n: number) => Math.round(n * 100) / 100;

/** All marks are in degrees of tropical longitude, increasing counterclockwise. */
export function natalWheel(positions: Position[], houses: Houses | null, aspects: Aspect[]): string {
  const origin = houses?.asc ?? 0;
  function xy(lon: number, radius: number) {
    const angle = (lon - origin) * Math.PI / 180;
    return [rounded(340 - radius * Math.cos(angle)), rounded(340 + radius * Math.sin(angle))];
  }
  function line(lon: number, inner: number, outer: number) {
    return `M${xy(lon, inner)}L${xy(lon, outer)}`;
  }
  function icon(name: string, lon: number, radius: number, color: string, size: number) {
    return `<path d="${glyphs[name]}" transform="translate(${xy(lon, radius)}) scale(${size}) translate(-12 -12)" stroke="${color}" stroke-width="1.8"/>`;
  }
  function text(value: string, lon: number, radius: number, size: number) {
    const [x, y] = xy(lon, radius);
    return `<text x="${x}" y="${y}" dy=".35em" font-size="${size}" text-anchor="middle" fill="#362d64">${value}</text>`;
  }
  function circle(lon: number, radius: number, r: number, fill: string) {
    const [x, y] = xy(lon, radius);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  }

  const parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 680" role="img" aria-labelledby="natal-wheel-title" fill="none" stroke-linejoin="round" stroke-linecap="round" font-family="Arial, sans-serif" font-weight="600">',
    `<title id="natal-wheel-title">Tropical natal chart with Chiron highlighted, ${houses ? `${houses.system} houses` : 'birth time unknown, houses omitted'} and ${aspects.length} major aspects</title>`,
    circle(0, 0, 301, 'white'),
  ];
  signs.forEach((sign, i) => {
    const lon = i * 30;
    const [tint, ink] = elements[i % 4];
    parts.push(`<g><title>${sign}</title><path fill="${tint}" d="M${xy(lon, 300)}A300 300 0 0 0 ${xy(lon + 30, 300)}L${xy(lon + 30, 252)}A252 252 0 0 1 ${xy(lon, 252)}Z"/>`,
      icon(sign, lon + 15, 276, ink, 1.52), `<path d="${line(lon, 238, 300)}" stroke="#c7c5df"/></g>`);
  });
  const ticks = Array.from({ length: 72 }, (_, i) => line(i * 5, i % 2 ? 245 : 239, 252));
  parts.push(`<path d="${ticks.join('')}" stroke="#908cb0" stroke-width="1.6"/>`);
  for (const radius of [300, 252, 238, 144]) {
    parts.push(`<circle cx="340" cy="340" r="${radius}" stroke="#cac9e3" stroke-width="1.5"/>`);
  }
  if (houses) {
    const { asc, mc, cusps } = houses;
    const numbers = labelAngles(cusps.map((lon, i) => wrap(lon + wrap(cusps[(i + 1) % 12] - lon) / 2)), 7);
    cusps.forEach((lon, i) => {
      parts.push(`<path d="${line(lon, 144, 238)}" stroke="#cbc9df" stroke-width="1.6"/>`, text(String(i + 1), numbers[i], 222, 18));
    });
    const axes = [line(asc, 144, 301), line(asc + 180, 144, 301), line(mc, 144, 301), line(mc + 180, 144, 301)];
    parts.push(`<path d="${axes.join('')}" stroke="#51457e" stroke-width="2.3"/>`, text('ASC', asc, 320, 16));
    const mcLabel = Math.abs(wrap(mc - asc + 180) - 180) < 8 ? asc - 8 : mc;
    parts.push(text('MC', mcLabel, 319, 16));
  }
  for (const { a, b, type } of aspects) {
    const thick = type.angle === 0 ? 5 : 2.4;
    parts.push(`<path d="M${xy(a.longitude, 143)}L${xy(b.longitude, 143)}" stroke="${type.color}" stroke-opacity=".78" stroke-width="${thick}"><title>${a.body} ${type.name} ${b.body}</title></path>`);
  }
  const labels = labelAngles(positions.map(p => p.longitude), 14.5);
  positions.forEach(({ longitude }, i) => {
    parts.push(`<path d="M${xy(longitude, 144)}L${xy(labels[i], 184)}" stroke="#9993b8" stroke-width="1.6"/>`, circle(longitude, 144, 3.5, '#665e8c'));
  });
  positions.forEach(({ body, retrograde }, i) => {
    const highlighted = body === 'Chiron';
    const lon = labels[i];
    parts.push(`<g><title>${highlighted ? '⚷ ' : ''}${body}${retrograde ? ' retrograde' : ''}</title>`,
      circle(lon, 184, highlighted ? 22 : 19, highlighted ? '#5c31f6' : 'white'),
      icon(body, lon, 184, highlighted ? 'white' : '#20174d', 1.45), '</g>');
  });
  parts.push('</svg>');
  return parts.join('');
}

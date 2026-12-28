export interface CalendarEntry {
  utc: string;
  type: string;
  body: string;
  other?: string;
  title: string;
  position: string;
}

const utcStamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
const escapeText = (text: string) => text.replace(/([\\;,])/g, '\\$1').replace(/\r\n|\r|\n/g, '\\n');

// RFC 5545 limits a folded line to 75 octets, including the continuation space.
// Iterate over code points so a degree sign or planet glyph is never split.
function fold(line: string): string {
  if (line.length <= 75 && /^[\x20-\x7e]*$/.test(line)) return line;
  let output = '';
  let bytes = 0;
  for (const character of line) {
    const code = character.codePointAt(0)!;
    const size = code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4;
    if (bytes + size > 75) {
      output += '\r\n ';
      bytes = 1;
    }
    output += character;
    bytes += size;
  }
  return output;
}

export function calendarIcal(entries: CalendarEntry[], now = new Date()): string {
  const stamp = utcStamp(now);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AstriZodiac//Astrology Calendar 2027//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:AstriZodiac 2027',
  ];
  for (const event of entries) {
    // The device calendar localizes these instants. Keep IDs stable across exports and filters.
    const start = utcStamp(new Date(event.utc));
    const id = [start, event.type, event.body, event.other].filter(Boolean).join('-');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${id}@astrizodiac.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${start}`,
      `SUMMARY:${escapeText(event.title)}`,
      `DESCRIPTION:${escapeText(`${event.body}: ${event.position} (tropical zodiac)`)}`,
      'URL:https://astrizodiac.com/astrology-calendar-2027/',
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}

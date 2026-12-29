#!/usr/bin/env node
/**
 * Checks that daily-content-gate.mjs lets good text through and stops the mistakes a model can make.
 * Works on made-up samples: it reads no stored text, writes no file, and calls no API.
 */

import {
  ARCHETYPE_SLUGS,
  ZODIAC_SLUGS,
  findCopyProblem,
  validateAndNormalizeArchetypes,
  validateAndNormalizeHoroscopes,
  validatePeriodReadings,
} from './daily-content-gate.mjs';

/** One paragraph of `words` words that no other sign and field shares. */
const paragraph = (slug, field, words) =>
  `For ${slug}, the ${field} note today is simple: ${'pick one small task and finish it before you start the next one, then rest. '.repeat(20)}`
    .split(' ')
    .slice(0, words)
    .join(' ')
    .replace(/[,.]?$/, '.');

const horoscopes = ZODIAC_SLUGS.map((slug) => ({
  slug,
  cosmicEnergy: 84,
  dailyMood: 'Steady & Clear',
  luckyHour: '11:00 AM UTC',
  powerColor: 'Warm Terracotta',
  headline: `A calm start helps ${slug} choose well.`,
  overview: [paragraph(slug, 'morning', 65), paragraph(slug, 'evening', 65)],
  love: paragraph(slug, 'love', 30),
  career: paragraph(slug, 'work', 30),
  dating: paragraph(slug, 'dating', 30),
}));
const archetypes = ARCHETYPE_SLUGS.map((slug) => ({
  slug,
  theme: 'Quiet Resilience',
  guidance: paragraph(slug, 'guidance', 40),
  focusNote: paragraph(slug, 'focus', 40),
  affirmation: `I bring my ${slug} strengths to one honest talk today.`,
  shadowAlert: 'Watch for the urge to fix everything alone.',
  actionStep: 'Write one sentence about what you need.',
  relationalCue: 'Ask before you offer advice.',
  focusCue: 'Protect the first hour of work.',
  journalPrompts: ['What went well?', 'What felt heavy?', 'What can wait until tomorrow?'],
}));
const periodItems = ZODIAC_SLUGS.map((slug) => ({
  slug,
  headline: `A steady stretch for ${slug}.`,
  overview: [paragraph(slug, 'early', 60), paragraph(slug, 'late', 60)],
  love: paragraph(slug, 'love', 30),
  career: paragraph(slug, 'work', 30),
  action: 'Choose one promise you can keep this week and write it down.',
}));

let failures = 0;
function check(name, passed, detail = '') {
  if (!passed) failures += 1;
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}
function outcome(run) {
  try {
    run();
    return '';
  } catch (err) {
    return err.message;
  }
}

/** Copies the batch and changes one reading. */
function withChange(items, index, change) {
  const copy = structuredClone(items);
  Object.assign(copy[index], change(copy[index]));
  return { items: copy };
}
function rejects(name, items, index, change, expected) {
  const validate = items === archetypes ? validateAndNormalizeArchetypes : validateAndNormalizeHoroscopes;
  const message = outcome(() => validate(withChange(items, index, change)));
  check(`Rejects ${name}`, message.includes(expected), message || 'was accepted');
}

console.log('--- Good text passes');
check('Daily horoscopes', !outcome(() => validateAndNormalizeHoroscopes({ items: horoscopes })));
check('Daily archetypes', !outcome(() => validateAndNormalizeArchetypes({ items: archetypes })));
check('Weekly horoscopes', !outcome(() => validatePeriodReadings({ items: periodItems }, 'weekly')));
check('Monthly horoscopes', !outcome(() => validatePeriodReadings({ items: periodItems }, 'monthly')));
for (const text of [
  'Meet at the café, then share a crème brûlée and a tête-à-tête.',
  'Give it 20 minutes… then decide. Ask yourself: what changed?',
  'Your lucky hour is 11:00 AM UTC.',
  'Curiosity is secure ground today, and accurate notes help.',
]) {
  check(`"${text.slice(0, 44)}…"`, !findCopyProblem(text), findCopyProblem(text));
}

console.log('--- Mistakes are stopped');
rejects('Vietnamese text', horoscopes, 0, () => ({ love: 'Hôm nay bạn nên dành thời gian cho người mình yêu thương.' }), 'not US English');
rejects('another script', horoscopes, 1, ({ love }) => ({ love: `${love} 今日は良い日です` }), 'not US English');
rejects('a local time zone', horoscopes, 2, () => ({ luckyHour: '4:00 PM GMT+8' }), 'time zone');
rejects('a medical claim', horoscopes, 3, ({ career }) => ({ career: `${career} Your illness will be cured.` }), 'medical wording');
rejects('a guarantee', horoscopes, 4, ({ dating }) => ({ dating: `${dating} Intense chemistry is practically guaranteed today.` }), 'certainty');
rejects('a money promise', horoscopes, 5, ({ career }) => ({ career: `${career} Buy a lottery ticket.` }), 'money');
rejects('markdown', horoscopes, 6, ({ headline }) => ({ headline: `**${headline}**` }), 'residue');
rejects('broken punctuation', horoscopes, 7, ({ love }) => ({ love: `${love} Take a walk (slowly.) and rest .. then call.` }), 'punctuation');
rejects('a headline used twice', horoscopes, 8, () => ({ headline: horoscopes[0].headline.toUpperCase() }), 'repeats');
rejects('a paragraph used twice', horoscopes, 9, () => ({ career: horoscopes[1].career }), 'repeats');
rejects('a missing field', horoscopes, 10, () => ({ dating: '' }), 'empty required');
rejects('a medical claim in an archetype', archetypes, 0, ({ guidance }) => ({ guidance: `${guidance} It can diagnose anxiety.` }), 'medical wording');
rejects('a repeated archetype text', archetypes, 1, () => ({ guidance: archetypes[0].guidance }), 'repeats');
check(
  'Rejects a headline from an earlier day',
  outcome(() => validateAndNormalizeHoroscopes({ items: horoscopes }, [horoscopes[3].headline])).includes('an earlier day')
);
check(
  'Rejects a repeated weekly text',
  outcome(() => validatePeriodReadings(withChange(periodItems, 4, () => ({ love: periodItems[2].love })), 'weekly')).includes('repeats')
);
check('Rejects eleven signs', outcome(() => validateAndNormalizeHoroscopes({ items: horoscopes.slice(1) })).includes('missing sign'));

console.log(failures ? `\n${failures} CHECK(S) FAILED` : '\nALL CHECKS PASSED');
process.exit(failures ? 1 : 0);

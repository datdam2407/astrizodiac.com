import type { FaqItem } from '../layouts/BaseLayout.astro';
import type { SiloKey } from '../utils/silos';

export interface HubLink {
  text: string;
  href: string;
}

export type HubCell = string | HubLink;

export interface HubSection {
  heading: string;
  /** Plain paragraphs shown before the table or list. */
  body: string[];
  table?: { caption: string; columns: string[]; rows: HubCell[][] };
  steps?: string[];
  /** Plain paragraphs shown after the table or list. */
  after?: string[];
}

export interface SiloHubCopy {
  readingOrderIntro: string;
  readingOrder: { title: string; href: string; why: string }[];
  sections: HubSection[];
  faqs: FaqItem[];
}

/** Hand-written copy for the four topic hubs. When you edit a hub, move its date in src/config/pageDates.mjs. */
export const SILO_HUB_COPY: Record<SiloKey, SiloHubCopy> = {
  'birth-chart': {
    readingOrderIntro: 'New to charts? Work through these in order. Each step uses what you learned in the one before it.',
    readingOrder: [
      {
        title: 'Cast your free birth chart',
        href: '/birth-chart-calculator/',
        why: 'Enter your birth date, time, and city to see your planets, houses, and aspects in one view. No birth time? The tool hides the houses instead of guessing them.',
      },
      {
        title: 'How to Read Your Birth Chart',
        href: '/birth-chart/how-to-read-your-birth-chart/',
        why: 'The full walkthrough, from the Big Three to aspects and house systems. Keep your own chart open beside it.',
      },
      {
        title: 'Aries Sun vs. Aries Rising',
        href: '/birth-chart/aries-sun-vs-aries-rising/',
        why: 'One sign in two different places. It is the quickest way to see why your Sun sign and your Rising sign are not the same thing.',
      },
      {
        title: 'Find Your 2027 Full Moon House',
        href: '/astrology-guides/find-2027-full-moon-house-in-birth-chart/',
        why: 'Put your chart to work. Find which house each 2027 Full Moon falls in for you.',
      },
    ],
    sections: [
      {
        heading: 'What You Need Before You Start',
        body: [
          'A birth chart needs three details: a date, a time, and a place. Your birth certificate is the best source for the time. A family memory such as “just before breakfast” still helps, because it narrows the range you need to test.',
        ],
        table: {
          caption: 'What each birth detail sets in your chart',
          columns: ['Birth detail', 'What it sets', 'If you don’t have it'],
          rows: [
            ['Date', 'The signs of the Sun and the planets', 'You can’t cast a chart without it'],
            ['Time', 'Your Rising sign, Midheaven, and all 12 houses', 'Read each planet by sign and skip the houses'],
            ['City', 'The time zone and the horizon at your birth', 'Use the nearest large city'],
          ],
        },
        after: [
          'The time matters most because the sky turns quickly. A new sign rises over the horizon about every two hours, so a small error can move your Rising sign. The Moon stays in one sign for about two and a half days. If it changed signs on your birthday, you need the time to know which sign is yours.',
        ],
      },
      {
        heading: 'The Four Layers of a Chart',
        body: ['Every chart, however busy it looks, is built from the same four parts. Learn them one at a time.'],
        table: {
          caption: 'The four parts of a birth chart',
          columns: ['Layer', 'The question it answers', 'Where to learn more'],
          rows: [
            ['Planets', 'What part of life or personality is this?', { text: 'Planets in astrology', href: '/planets/' }],
            ['Signs', 'How does that part act?', { text: 'The 12 zodiac signs', href: '/zodiac-sign/' }],
            ['Houses', 'Where in life does it show up?', { text: 'The 12 houses', href: '/houses/' }],
            [
              'Aspects',
              'Which parts help each other, and which ones argue?',
              { text: 'Step 6 of the chart guide', href: '/birth-chart/how-to-read-your-birth-chart/' },
            ],
          ],
        },
      },
    ],
    faqs: [
      {
        question: 'What is the difference between a birth chart and a horoscope?',
        answer:
          'A birth chart is fixed. It shows the sky at the moment you were born and never changes. A horoscope describes how the sky today, this month, or this year relates to a sign. Astrologers compare the two to write a personal forecast.',
      },
      {
        question: 'Can I read my birth chart without a birth time?',
        answer:
          'Yes, in part. You can still read each planet by sign and most of the aspects. The Rising sign, Midheaven, and houses need a time, and the Moon can be uncertain if it changed signs that day.',
      },
      {
        question: 'Why does my chart look different on another website?',
        answer:
          'The two sites are usually using different settings. Placidus and Whole Sign draw the house lines differently, and a Sidereal chart sits about 24 degrees behind a Tropical one. Check those two settings first, then the time zone.',
      },
      {
        question: 'Is a birth chart scientific?',
        answer:
          'The planet positions are astronomy, and you can check them. The meanings are a symbolic tradition, not proven facts. Use them for reflection, not for medical, legal, or money decisions.',
      },
    ],
  },

  relationships: {
    readingOrderIntro: 'Start with the planets, then move to the situation you are in right now.',
    readingOrder: [
      {
        title: 'Venus and Mars in Relationships',
        href: '/relationships/venus-and-mars-in-relationships/',
        why: 'How you show affection, what you go after, and what you do when you are angry. The other guides build on this one.',
      },
      {
        title: 'Love Compatibility Readings',
        href: '/love-compatibility/',
        why: 'Pick any two signs and open their reading: what draws them together, where they argue, and what helps.',
      },
      {
        title: 'How to Apologize to a Virgo Man',
        href: '/relationships/how-to-apologize-to-a-virgo-man/',
        why: 'A four-step apology with example texts. The steps are written for Virgo, but they work well with most people.',
      },
      {
        title: 'The Tower as Feelings',
        href: '/relationships/the-tower-as-feelings/',
        why: 'What a difficult tarot card can mean when you ask how someone feels about you.',
      },
    ],
    sections: [
      {
        heading: 'Which Planet Answers Your Question?',
        body: [
          'Your Sun sign says little about how you love. Relationship astrology looks at several planets, and each one covers a different part of being close to someone. Begin with the question on your mind.',
        ],
        table: {
          caption: 'Planets and the relationship questions they cover',
          columns: ['Look at', 'When you are asking', 'You notice it in'],
          rows: [
            ['Venus', 'What feels like love to me?', 'Dates, gifts, touch, and shared taste'],
            ['Mars', 'What do I want, and how do I argue?', 'Attraction, pace, and conflict'],
            ['Moon', 'What helps me feel safe?', 'Home life and hard days'],
            ['Mercury', 'How do we talk things through?', 'Texts, plans, and misunderstandings'],
            ['Saturn', 'What am I ready to commit to?', 'Promises, limits, and timing'],
            ['7th house', 'What do I look for in a partner?', 'Long-term partnerships'],
          ],
        },
      },
      {
        heading: 'How to Compare Two Charts',
        body: ['Astrologers call this synastry. You can do a simple version in a few minutes.'],
        steps: [
          'Cast both charts. You need two birth dates; birth times add the houses and the Rising signs.',
          'Compare the two Moon signs. This shows whether you calm down in similar ways after a bad day.',
          'Read each person’s Venus, then each person’s Mars. Note one thing you share and one thing you do differently.',
          'Look for planets that sit close together, within about five degrees. Those themes tend to stand out most.',
          'Talk about what you found. The conversation is worth more than the score.',
        ],
        after: [
          'A chart can’t tell you whether someone is faithful, kind, or coming back. It can’t tell you whether a relationship is safe, either. If you feel afraid or controlled, trust that feeling over any chart, and reach out to someone you trust or a local support line.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What is synastry in astrology?',
        answer:
          'Synastry is the comparison of two birth charts. You look at where one person’s planets fall against the other person’s, such as one person’s Venus sitting close to the other person’s Mars.',
      },
      {
        question: 'Is Venus or Mars more important for love?',
        answer:
          'Neither one is enough alone. Venus describes affection, taste, and what feels loving. Mars describes desire, pace, and how you handle conflict. Couples usually need to understand both.',
      },
      {
        question: 'Do I need my partner’s birth time?',
        answer:
          'Not to begin. You can compare Venus, Mars, Mercury, and Saturn from the date alone. You need a birth time for the houses and the Rising sign, and sometimes for the Moon.',
      },
      {
        question: 'Can astrology tell me whether to stay or leave?',
        answer:
          'No. A chart can give you words for a pattern, but it can’t weigh respect, effort, or safety. Make that decision from how the relationship treats you, and talk to someone you trust or a counselor if you feel stuck.',
      },
    ],
  },

  compatibility: {
    readingOrderIntro: 'Begin with elements, then open your own pair. After that, go past Sun signs.',
    readingOrder: [
      {
        title: 'Zodiac Elements Compatibility Guide',
        href: '/compatibility/zodiac-elements-compatibility-guide/',
        why: 'Fire, Earth, Air, and Water. This is the simplest way to see why some signs relax around each other and others don’t.',
      },
      {
        title: 'All 78 Zodiac Love Pairs',
        href: '/love-compatibility/',
        why: 'Find your two signs and read about their attraction, arguments, and daily life together.',
      },
      {
        title: 'Libra Moon Compatibility',
        href: '/compatibility/libra-moon-compatibility/',
        why: 'An example of matching by Moon sign, which often says more about living together than the Sun does.',
      },
      {
        title: 'Venus and Mars in Relationships',
        href: '/relationships/venus-and-mars-in-relationships/',
        why: 'What to compare next if two Sun signs don’t explain the chemistry.',
      },
    ],
    sections: [
      {
        heading: 'How the Distance Between Two Signs Works',
        body: [
          'The zodiac is a circle of 12 signs. Count the steps between two signs and you know their aspect, which is the angle astrologers read first. Here is Leo with each distance as an example.',
        ],
        table: {
          caption: 'Sign distance, aspect, and typical feel, using Leo as the example',
          columns: ['Steps apart', 'Aspect', 'Example', 'How it tends to feel'],
          rows: [
            ['0', 'Conjunction (0°)', { text: 'Leo and Leo', href: '/love-compatibility/leo-and-leo/' }, 'Familiar, with the same blind spots'],
            ['1', 'Semi-sextile (30°)', { text: 'Leo and Virgo', href: '/love-compatibility/leo-and-virgo/' }, 'Neighbors with different priorities'],
            ['2', 'Sextile (60°)', { text: 'Leo and Libra', href: '/love-compatibility/leo-and-libra/' }, 'Easy to talk and plan together'],
            ['3', 'Square (90°)', { text: 'Leo and Scorpio', href: '/love-compatibility/leo-and-scorpio/' }, 'Friction that asks both to adjust'],
            ['4', 'Trine (120°)', { text: 'Leo and Sagittarius', href: '/love-compatibility/leo-and-sagittarius/' }, 'Same element and a shared pace'],
            ['5', 'Quincunx (150°)', { text: 'Leo and Capricorn', href: '/love-compatibility/leo-and-capricorn/' }, 'Little in common at first'],
            ['6', 'Opposition (180°)', { text: 'Leo and Aquarius', href: '/love-compatibility/leo-and-aquarius/' }, 'Strong pull between two opposite habits'],
          ],
        },
        after: [
          'An easy aspect describes comfort, not success. Plenty of trine couples drift because nothing pushes them, and plenty of square couples last because they learned to talk.',
        ],
      },
      {
        heading: 'Which Compatibility Tool Should You Use?',
        body: [
          'All four tools are free and need no sign-up. The scores come from a fixed formula based on element and aspect, so the same choices always give the same result. Treat a score as a way to start a conversation, not as a measurement of your relationship.',
        ],
        table: {
          caption: 'The four compatibility tools',
          columns: ['Tool', 'Use it for'],
          rows: [
            [{ text: 'Love compatibility', href: '/love-compatibility/' }, 'Dating, marriage, and long-term partners'],
            [{ text: 'Friendship compatibility', href: '/friendship-compatibility/' }, 'Best friends, roommates, and new friends'],
            [{ text: 'Work compatibility', href: '/work-compatibility/' }, 'Coworkers, managers, and business partners'],
            [{ text: 'Pet compatibility', href: '/pet-compatibility/' }, 'You and your dog, cat, or other pet'],
          ],
        },
      },
    ],
    faqs: [
      {
        question: 'Which zodiac signs are the most compatible?',
        answer:
          'Signs that share an element, and signs two steps apart, usually find it easiest. That means Fire with Fire or Air, and Earth with Earth or Water. It describes how quickly two people feel comfortable, not how long they stay together.',
      },
      {
        question: 'Are opposite signs a bad match?',
        answer:
          'No. Opposite signs share a modality, so they move through life in a similar way, and each tends to have what the other one lacks. The pull is often strong. The work is learning to value the other side instead of correcting it.',
      },
      {
        question: 'Does the order of the two signs matter?',
        answer:
          'No. Aries with Leo and Leo with Aries are the same pair, so they share one page and one score. That is why there are 78 pairs instead of 144.',
      },
      {
        question: 'What should I compare besides Sun signs?',
        answer:
          'Compare Moon signs for comfort at home, Venus signs for affection, and Mars signs for desire and conflict. You can find all three with a birth date in our free birth chart tool.',
      },
    ],
  },

  'astrology-guides': {
    readingOrderIntro: 'If you are starting from zero, read these five in order. If you came with a question, use the table further down.',
    readingOrder: [
      {
        title: 'Astrology Basics',
        href: '/astrology-basics/',
        why: 'Short definitions of the words you will meet in every other guide.',
      },
      {
        title: 'What Is a Zodiac Sign?',
        href: '/astrology-guides/what-is-a-zodiac-sign/',
        why: 'What a sign measures, how the circle is split into 12, and why you have more than one sign.',
      },
      {
        title: 'The Big Three: Sun, Moon & Rising',
        href: '/astrology-guides/big-three-sun-moon-rising-explained/',
        why: 'The three placements to learn before anything else in your chart.',
      },
      {
        title: 'Retrograde Meaning in Astrology',
        href: '/astrology-guides/retrograde-meaning-in-astrology/',
        why: 'What a planet is doing when it looks as if it moves backward, with the 2027 dates.',
      },
      {
        title: '2027 Full Moon, New Moon & Eclipse Calendar',
        href: '/astrology-guides/2027-full-moon-new-moon-eclipse-calendar/',
        why: 'Every lunation and eclipse of the year with the exact degree, in UTC and US Eastern Time.',
      },
    ],
    sections: [
      {
        heading: 'Find a Guide by Question',
        body: ['Not sure which guide you need? Start from the question you came with.'],
        table: {
          caption: 'Common questions and the guide that answers each one',
          columns: ['Your question', 'Read this'],
          rows: [
            [
              'Why does my horoscope never sound like me?',
              { text: 'The Big Three', href: '/astrology-guides/big-three-sun-moon-rising-explained/' },
            ],
            ['How does a horoscope get written?', { text: 'What Is a Horoscope?', href: '/astrology-guides/what-is-a-horoscope/' }],
            ['Which planets are retrograde this month?', { text: '2027 astrology calendar', href: '/astrology-calendar-2027/' }],
            [
              'What does an eclipse mean for my sign?',
              { text: 'February 2027 eclipses', href: '/astrology-guides/february-2027-eclipses-aquarius-virgo-guide/' },
            ],
            ['Where do I carry an old hurt?', { text: 'What Is Chiron?', href: '/astrology-guides/what-is-chiron-in-astrology/' }],
            [
              'Which animal rules 2027?',
              { text: 'Year of the Fire Goat', href: '/astrology-guides/chinese-zodiac-2027-year-of-fire-goat/' },
            ],
            ['What does the year look like for my sign?', { text: '2027 horoscopes', href: '/horoscope/2027/' }],
          ],
        },
      },
      {
        heading: 'How We Check Dates and Degrees',
        body: [
          'We calculate planet, Moon, and eclipse positions with Astronomy Engine, an open-source astronomy library. We list times in UTC and US Eastern Time, and you can check any of them against a public almanac.',
          'The meanings are a different kind of statement. They come from a symbolic tradition, and we say so in every guide. Read them as prompts for reflection, not as predictions.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Where should a beginner start with astrology?',
        answer:
          'Read Astrology Basics first, then the Big Three. After that, cast your own chart and pick the guide that matches the question you have. You don’t need to memorize anything before you begin.',
      },
      {
        question: 'What is a transit in astrology?',
        answer:
          'A transit compares where a planet is now with where the planets were when you were born. If Saturn reaches the place your Moon held at birth, astrologers call it Saturn transiting your Moon.',
      },
      {
        question: 'Is astrology a science?',
        answer:
          'No. The positions of the planets are astronomy and can be measured. The meanings are a symbolic tradition, and research has not shown that they predict events. We share them for reflection and entertainment.',
      },
      {
        question: 'How often do you update these guides?',
        answer:
          'We update a guide when something in it changes, such as a date, a link, or an explanation. The date at the top of each page shows the last real edit, so an older date means the text has not changed since then.',
      },
    ],
  },
};

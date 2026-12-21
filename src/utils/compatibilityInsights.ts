/**
 * Astrological Compatibility Synthesis Engine for all 78 unique zodiac sign pairs.
 * Generates differentiated pair-level analysis grounded in:
 * 1. Ptolemaic Aspects (0°, 30°, 60°, 90°, 120°, 150°, 180°)
 * 2. Planetary Rulerships (traditional & modern rulers)
 * 3. Modality Dynamics (Cardinal, Fixed, Mutable)
 * 4. Individual sign strengths, growth edges, polarities, and house themes
 */

export interface SignInput {
  slug: string;
  name: string;
  element: string;
  modality: string;
  rulingPlanet: string;
  house: string;
  polarity: string;
  strengths: string[];
  challenges: string[];
}

export interface PairInsights {
  aspectAngle: string;
  aspectName: string;
  aspectBadge: string;
  aspectAnalysis: string;
  rulerPairLabel: string;
  planetaryDynamic: string;
  modalityPairLabel: string;
  modalityDynamic: string;
  communicationDeepDive: string;
  conflictRepairDeepDive: string;
  keyTakeaways: string[];
  friendshipCustomNote: string;
  workCustomNote: string;
  loveFaqAnswer: string;
  friendshipFaqAnswer: string;
  workFaqAnswer: string;
}

interface PlanetProfile {
  key: string;
  name: string;
  domain: string;
  loveStyle: string;
  conflictTrigger: string;
  workAsset: string;
}

const PLANET_PROFILES: Record<string, PlanetProfile> = {
  Mars: {
    key: 'Mars',
    name: 'Mars',
    domain: 'initiative, courage, and direct desire',
    loveStyle: 'bold pursuit, visible passion, and unfiltered honesty',
    conflictTrigger: 'mixed signals or passive hesitation',
    workAsset: 'rapid execution and decisive momentum',
  },
  Venus: {
    key: 'Venus',
    name: 'Venus',
    domain: 'harmony, sensory pleasure, and relational grace',
    loveStyle: 'steady affection, shared aesthetics, and mutual devotion',
    conflictTrigger: 'harsh tone, haste, or neglected emotional atmosphere',
    workAsset: 'diplomacy, taste, and sustainable relationship-building',
  },
  Mercury: {
    key: 'Mercury',
    name: 'Mercury',
    domain: 'intellect, curiosity, and articulate exchange',
    loveStyle: 'mental chemistry, witty banter, and attentive problem-solving',
    conflictTrigger: 'vague expectations or emotional stonewalling',
    workAsset: 'analytical agility, clear messaging, and rapid synthesis',
  },
  Moon: {
    key: 'Moon',
    name: 'Moon',
    domain: 'emotional memory, intuition, and protective care',
    loveStyle: 'nurturing loyalty, home-centered closeness, and deep attunement',
    conflictTrigger: 'dismissive logic or sudden emotional coldness',
    workAsset: 'psychological insight, team stewardship, and audience empathy',
  },
  Sun: {
    key: 'Sun',
    name: 'Sun',
    domain: 'radiant identity, creative pride, and warm generosity',
    loveStyle: 'wholehearted loyalty, celebration, and proud affection',
    conflictTrigger: 'feeling overlooked, taken for granted, or publicly undermined',
    workAsset: 'charismatic leadership, brand vision, and morale-building',
  },
  Pluto: {
    key: 'Pluto',
    name: 'Pluto',
    domain: 'emotional depth, transformation, and fierce loyalty',
    loveStyle: 'all-in devotion, psychological honesty, and magnetic intimacy',
    conflictTrigger: 'superficiality, broken trust, or power struggles',
    workAsset: 'strategic focus, investigative depth, and crisis resilience',
  },
  Jupiter: {
    key: 'Jupiter',
    name: 'Jupiter',
    domain: 'expansion, philosophy, and optimistic vision',
    loveStyle: 'shared adventure, candid optimism, and room to grow',
    conflictTrigger: 'micromanagement, cynicism, or rigid confinement',
    workAsset: 'big-picture strategy, growth thinking, and inspiring storytelling',
  },
  Saturn: {
    key: 'Saturn',
    name: 'Saturn',
    domain: 'structure, endurance, and long-term mastery',
    loveStyle: 'dependable commitment, actions over promises, and quiet protection',
    conflictTrigger: 'flakiness, broken commitments, or reckless impulsivity',
    workAsset: 'operational rigor, accountability, and durable systems',
  },
  Uranus: {
    key: 'Uranus',
    name: 'Uranus',
    domain: 'originality, autonomy, and future-minded reform',
    loveStyle: 'intellectual friendship first, unconventional respect, and personal freedom',
    conflictTrigger: 'possessiveness, routine stagnation, or forced conformity',
    workAsset: 'breakthrough innovation, systems thinking, and independent perspective',
  },
  Neptune: {
    key: 'Neptune',
    name: 'Neptune',
    domain: 'imagination, compassion, and subtle spiritual resonance',
    loveStyle: 'poetic empathy, romantic idealism, and soulful acceptance',
    conflictTrigger: 'blunt criticism, cynicism, or emotional rigidity',
    workAsset: 'creative intuition, artistic vision, and human-centered design',
  },
};

function getPrimaryPlanet(rulingPlanet: string): PlanetProfile {
  const first = rulingPlanet.split('&')[0].trim();
  return PLANET_PROFILES[first] ?? PLANET_PROFILES.Sun;
}

function getAspectDetails(steps: number, s1: SignInput, s2: SignInput) {
  switch (steps) {
    case 0:
      return {
        angle: '0°',
        name: 'Conjunction',
        badge: '0° Conjunction · Mirror Axis',
        analysis: `Sharing the exact same sign places ${s1.name} and ${s2.name} in a 0° Conjunction—a high-resonance mirror where instincts, humor, and values align almost immediately. Because both partners amplify the same ${s1.element} temperament and ${s1.modality} pacing, the relationship thrives when you consciously divide roles rather than competing for the same lane.`,
      };
    case 1:
      return {
        angle: '30°',
        name: 'Semisextile',
        badge: '30° Semisextile · Adjacent Signs',
        analysis: `Sitting one sign apart in a 30° Semisextile, ${s1.name} and ${s2.name} represent neighboring stages of zodiacal growth—different in element (${s1.element} vs. ${s2.element}) and modality (${s1.modality} vs. ${s2.modality}). Initial curiosity runs high because each partner embodies what the other naturally leaves out, turning patience and translation into your biggest relationship superpower.`,
      };
    case 2:
      return {
        angle: '60°',
        name: 'Sextile',
        badge: '60° Sextile · Cooperative Spark',
        analysis: `Separated by two signs in a 60° Sextile, ${s1.name} (${s1.element}) and ${s2.name} (${s2.element}) enjoy one of astrology's most constructive, low-friction angles. Conversation flows easily, shared goals gain momentum without constant negotiation, and mutual encouragement turns small ideas into real milestones.`,
      };
    case 3:
      return {
        angle: '90°',
        name: 'Square',
        badge: '90° Square · Dynamic Friction',
        analysis: `Positioned 90° apart in a Square aspect, ${s1.name} and ${s2.name} share the same ${s1.modality} drive while operating through contrasting ${s1.element} and ${s2.element} needs. The chemistry feels electric and catalytic: you challenge each other out of complacency, and once you respect each other's timing, you become an unusually resilient team.`,
      };
    case 4:
      return {
        angle: '120°',
        name: 'Trine',
        badge: '120° Trine · Elemental Harmony',
        analysis: `Linked by a classic 120° Trine within the ${s1.element} element, ${s1.name} and ${s2.name} share an effortless baseline rhythm. You understand each other's emotional shorthand without over-explaining, creating warm rapport—just remember to add deliberate novelty so comfort never drifts into autopilot.`,
      };
    case 5:
      return {
        angle: '150°',
        name: 'Quincunx',
        badge: '150° Quincunx · Creative Adjustment',
        analysis: `Connected by a 150° Quincunx (Inconjunct), ${s1.name} (${s1.modality} ${s1.element}) and ${s2.name} (${s2.modality} ${s2.element}) share neither element, modality, nor polarity—creating unmistakable intrigue. This pairing rewards conscious calibration: when neither side expects the other to read minds, your contrasting instincts cover each other's blind spots remarkably well.`,
      };
    default:
      return {
        angle: '180°',
        name: 'Opposition',
        badge: '180° Opposition · Sister Signs',
        analysis: `Sitting directly across the zodiac wheel in a 180° Opposition, ${s1.name} and ${s2.name} are cosmic sister signs sharing the ${s1.modality} modality along a complementary axis. Magnetic attraction comes from recognizing your missing half in the other; lasting fulfillment arrives when you balance “me” and “we” instead of swinging to opposite extremes.`,
      };
  }
}

const MODALITY_ORDER: Record<string, number> = { Cardinal: 0, Fixed: 1, Mutable: 2 };

function getModalityAnalysis(s1: SignInput, s2: SignInput): { label: string; text: string } {
  const m1 = s1.modality;
  const m2 = s2.modality;
  const key =
    (MODALITY_ORDER[m1] ?? 0) <= (MODALITY_ORDER[m2] ?? 0) ? `${m1}-${m2}` : `${m2}-${m1}`;

  const label = m1 === m2 ? `Dual ${m1} (${m1} + ${m2})` : `${m1} + ${m2}`;

  switch (key) {
    case 'Cardinal-Cardinal':
      return {
        label,
        text: `Both ${s1.name} and ${s2.name} are Cardinal initiators wired to take the lead and open new chapters. Decisions happen fast and life rarely stalls, provided you agree upfront on who captains each area instead of dueling for the steering wheel.`,
      };
    case 'Fixed-Fixed':
      return {
        label,
        text: `As a double-Fixed match, ${s1.name} and ${s2.name} bring extraordinary devotion, staying power, and follow-through once trust is earned. The main watch-out is mutual stubbornness—building a cool-down ritual before major disagreements keeps loyalty stronger than pride.`,
      };
    case 'Mutable-Mutable':
      return {
        label,
        text: `With two Mutable signs together, ${s1.name} and ${s2.name} adapt effortlessly to changing schedules, travel, and evolving life chapters. Your playful flexibility keeps things fresh; anchoring key commitments on the calendar prevents plans from staying perpetually open-ended.`,
      };
    case 'Cardinal-Fixed': {
      const cardinal = m1 === 'Cardinal' ? s1.name : s2.name;
      const fixed = m1 === 'Fixed' ? s1.name : s2.name;
      return {
        label,
        text: `${cardinal}'s Cardinal spark initiates fresh plans while ${fixed}'s Fixed persistence turns momentum into lasting stability. Friction surfaces mainly around pacing—${cardinal} wants swift movement while ${fixed} prefers testing the foundation before committing.`,
      };
    }
    case 'Cardinal-Mutable': {
      const cardinal = m1 === 'Cardinal' ? s1.name : s2.name;
      const mutable = m1 === 'Mutable' ? s1.name : s2.name;
      return {
        label,
        text: `${cardinal} supplies clear direction and decisive beginnings, while ${mutable} brings agile problem-solving and creative pivots when circumstances shift. Respecting ${mutable}'s need for breathing room and ${cardinal}'s need for follow-through keeps this duo energized.`,
      };
    }
    default: {
      const fixed = m1 === 'Fixed' ? s1.name : s2.name;
      const mutable = m1 === 'Mutable' ? s1.name : s2.name;
      return {
        label,
        text: `${fixed}'s Fixed steadiness gives the relationship a reliable anchor, while ${mutable}'s Mutable curiosity prevents routine from hardening into rigidity. Harmony flourishes when ${fixed} stays open to small experiments and ${mutable} honors core agreements.`,
      };
    }
  }
}

function lowerFirst(str: string): string {
  const cleaned = str.trim().replace(/[.!?]+$/, '');
  if (!cleaned) return '';
  return cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
}

export function buildPairInsights(
  s1: SignInput,
  s2: SignInput,
  steps: number,
  scores: { love: number; friendship: number; work: number }
): PairInsights {
  const isSameSign = s1.slug === s2.slug;
  const pairTitle = `${s1.name} and ${s2.name}`;
  const aspect = getAspectDetails(steps, s1, s2);
  const p1 = getPrimaryPlanet(s1.rulingPlanet);
  const p2 = getPrimaryPlanet(s2.rulingPlanet);
  const modality = getModalityAnalysis(s1, s2);

  const rulerPairLabel = isSameSign
    ? `Double ${s1.rulingPlanet}`
    : `${s1.rulingPlanet} + ${s2.rulingPlanet}`;

  const planetaryDynamic = isSameSign
    ? `With both partners guided by ${s1.rulingPlanet}, your bond doubles down on ${p1.domain}. In intimacy, you intuitively prize ${p1.loveStyle}, which makes early chemistry unmistakable. Just watch the shared blind spot—both of you react sharply to ${p1.conflictTrigger}, so naming expectations early prevents mirrored frustration.`
    : p1.key === p2.key
    ? `${s1.name} and ${s2.name} share primary rulership under ${p1.name}, giving you a common wavelength around ${p1.domain} even though ${s1.name} expresses it through ${s1.element} (${s1.modality}) and ${s2.name} channels it through ${s2.element} (${s2.modality}). Both value ${p1.loveStyle}, creating quick rapport once you appreciate each other's differing tempo.`
    : `${s1.name} brings ${s1.rulingPlanet}'s emphasis on ${p1.domain}, while ${s2.name} is steered by ${s2.rulingPlanet}'s focus on ${p2.domain}. In romance, ${s1.name} gravitates toward ${p1.loveStyle}, whereas ${s2.name} looks for ${p2.loveStyle}. Blending those two planetary languages gives ${pairTitle} texture that neither sign creates alone.`;

  const s1Strength = lowerFirst(s1.strengths[0] ?? 'authenticity');
  const s2Strength = lowerFirst(s2.strengths[0] ?? 'dedication');
  const s1Challenge = lowerFirst(s1.challenges[0] ?? 'impatience');
  const s2Challenge = lowerFirst(s2.challenges[0] ?? 'overthinking');

  const communicationDeepDive = isSameSign
    ? `Because both partners speak the same ${s1.element} dialect ruled by ${s1.rulingPlanet}, conversations start fast and feel instantly familiar. Channel your shared ${s1Strength} into active listening rather than interrupting each other's train of thought, especially when ${s1Challenge} shows up under stress.`
    : `${s1.name} communicates through ${s1.rulingPlanet} and ${s1.element} (${s1Strength}), while ${s2.name} filters conversations through ${s2.rulingPlanet} and ${s2.element} (${s2Strength}). Under a ${aspect.angle} ${aspect.name}, clear check-ins bridge the gap between ${s1.polarity.split('/')[0].trim()} expression and ${s2.polarity.split('/')[0].trim()} processing.`;

  const conflictRepairDeepDive = isSameSign
    ? `Arguments between two ${s1.name} partners usually ignite over ${p1.conflictTrigger} and intensify if ${s1Challenge} takes over on both sides. Stepping away for 20 minutes and returning with one concrete request cools the heat without bruised pride.`
    : `Tension most often starts when ${s1.name}'s sensitivity to ${p1.conflictTrigger} collides with ${s2.name}'s reaction to ${p2.conflictTrigger}. Repair lands smoothly when ${s1.name} softens ${s1Challenge} and ${s2.name} stays mindful of ${s2Challenge}, returning to shared goals instead of scoring points.`;

  const keyTakeaways = [
    `Geometric Angle: ${pairTitle} form a ${aspect.angle} ${aspect.name} (${s1.element} + ${s2.element}), producing a ${scores.love}% overall romantic alignment.`,
    `Planetary Rulers: ${rulerPairLabel} blends ${p1.domain} with ${isSameSign ? 'mirrored emotional intensity' : p2.domain}.`,
    `Pacing & Modality: ${modality.label} defines how you launch plans, handle change, and negotiate long-term commitments.`,
    `Growth Edge: Pair ${s1.name}'s ${s1Strength} with ${s2.name}'s ${s2Strength} while giving grace around ${isSameSign ? s1Challenge : `${s1Challenge} and ${s2Challenge}`}.`,
  ];

  const friendshipCustomNote = isSameSign
    ? `As friends (${scores.friendship}%), two ${s1.name} signs effortlessly validate each other's instincts—sharing inside jokes, ${s1.house.toLowerCase()} interests, and loyal backup whenever life demands ${s1Strength}.`
    : `In friendship (${scores.friendship}%), ${s1.name}'s ${p1.name}-ruled ${s1Strength} pairs with ${s2.name}'s ${p2.name}-ruled ${s2Strength}. The ${aspect.angle} ${aspect.name} keeps conversations lively while giving each friend a trusted sounding board outside their own habits.`;

  const workCustomNote = isSameSign
    ? `Professionally (${scores.work}%), double ${s1.rulingPlanet} energy accelerates ${p1.workAsset}. Define clear ownership boundaries early so both ${s1.name} teammates amplify results instead of duplicating effort.`
    : `At work (${scores.work}%), ${s1.name} contributes ${p1.workAsset} while ${s2.name} anchors ${p2.workAsset}. Combined with your ${modality.label} rhythm, this pairing excels when ${s1.name} and ${s2.name} play to distinct deliverables rather than micromanaging each other's process.`;

  const loveFaqAnswer = `${pairTitle} score ${scores.love}% in romantic compatibility. Astrologically, they form a ${aspect.angle} ${aspect.name} pairing ${s1.rulingPlanet} (${s1.modality} ${s1.element}) with ${s2.rulingPlanet} (${s2.modality} ${s2.element}), combining ${p1.loveStyle} with ${isSameSign ? 'equal intensity and mutual recognition' : p2.loveStyle}.`;

  const friendshipFaqAnswer = `${pairTitle} earn a ${scores.friendship}% friendship compatibility rating. Their ${modality.label} tempo and ${aspect.angle} ${aspect.name} bond make it natural to share ${s1.name}'s ${s1Strength} alongside ${s2.name}'s ${s2Strength}.`;

  const workFaqAnswer = `In workplace collaboration, ${pairTitle} score ${scores.work}%. ${s1.name} brings ${p1.workAsset} (${s1.rulingPlanet}), while ${s2.name} delivers ${p2.workAsset} (${s2.rulingPlanet})—especially effective when roles match their ${modality.label} strengths.`;

  return {
    aspectAngle: aspect.angle,
    aspectName: aspect.name,
    aspectBadge: aspect.badge,
    aspectAnalysis: aspect.analysis,
    rulerPairLabel,
    planetaryDynamic,
    modalityPairLabel: modality.label,
    modalityDynamic: modality.text,
    communicationDeepDive,
    conflictRepairDeepDive,
    keyTakeaways,
    friendshipCustomNote,
    workCustomNote,
    loveFaqAnswer,
    friendshipFaqAnswer,
    workFaqAnswer,
  };
}

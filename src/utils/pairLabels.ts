import type { SignData } from './compatibilityScore';

const ASPECTS = [
  { angle: '0°', name: 'Conjunction' },
  { angle: '30°', name: 'Semisextile' },
  { angle: '60°', name: 'Sextile' },
  { angle: '90°', name: 'Square' },
  { angle: '120°', name: 'Trine' },
  { angle: '150°', name: 'Quincunx' },
  { angle: '180°', name: 'Opposition' },
];

const joined = (a: string, b: string) => (a === b ? `Both ${a}` : `${a} + ${b}`);

/** Short factual labels for a sign pair. `steps` is the distance between the signs, 0 to 6. */
export function describePair(s1: SignData, s2: SignData, steps: number) {
  return {
    aspect: ASPECTS[steps],
    elements: joined(s1.element, s2.element),
    modalities: joined(s1.modality, s2.modality),
    rulers: joined(s1.rulingPlanet, s2.rulingPlanet),
  };
}

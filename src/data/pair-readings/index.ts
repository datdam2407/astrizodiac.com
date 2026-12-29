import type { PairReading } from './types';
import { aquarius } from './aquarius';
import { aries } from './aries';
import { cancer } from './cancer';
import { capricorn } from './capricorn';
import { gemini } from './gemini';
import { leo } from './leo';
import { libra } from './libra';
import { pisces } from './pisces';
import { sagittarius } from './sagittarius';
import { scorpio } from './scorpio';
import { taurus } from './taurus';
import { virgo } from './virgo';

export type { PairReading } from './types';

/** All 78 sign pairs. Each reading is written on its own; none is filled in from a template. */
export const pairReadings: Record<string, PairReading> = {
  ...aries,
  ...taurus,
  ...gemini,
  ...cancer,
  ...leo,
  ...virgo,
  ...libra,
  ...scorpio,
  ...sagittarius,
  ...capricorn,
  ...aquarius,
  ...pisces,
};

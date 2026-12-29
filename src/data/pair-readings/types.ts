/** One reading, written for this pair of Sun signs only. Slugs follow zodiac order: "aries-and-leo". */
export interface PairReading {
  headline: string;
  /** The short answer to "are they compatible?" Also used in the FAQ. */
  verdict: string;
  /** What draws the two together. */
  spark: string;
  /** Where it goes wrong, told as one recognizable scene. */
  clash: string;
  /** How to talk to each other, with words the reader can borrow. */
  talk: string;
  /** Aspect, rulers, and modality, read for this pair only. */
  sky: string;
  /** Shadow and projection in Jung's sense. */
  jung: string;
  tips: [string, string, string];
  friends: string;
  work: string;
  /** A question people ask about this pair in particular. */
  faq: [question: string, answer: string];
}

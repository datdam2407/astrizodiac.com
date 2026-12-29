import type { TarotToolCard } from '../data/tarot/index';

const DECK_URL = '/data/tarot-tool-cards.json';
/** Shown when the deck cannot be loaded. The next tap tries again. */
export const DECK_ERROR = 'The cards did not load. Check your connection and tap again.';

let deck: Promise<TarotToolCard[]> | null = null;

/** Downloads the 78 cards once. A failed download is forgotten, so the next call starts a new one. */
export function loadTarotDeck(): Promise<TarotToolCard[]> {
  deck ??= fetch(DECK_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`Tarot deck: HTTP ${response.status}`);
      return response.json() as Promise<TarotToolCard[]>;
    })
    .catch((error) => {
      deck = null;
      throw error;
    });
  return deck;
}

/** Starts the download as soon as a visitor reaches for the tool, so the first card turns without a wait. */
export function warmTarotDeck(tool: Element | null): void {
  const start = () => void loadTarotDeck().catch(() => {});
  for (const type of ['pointerenter', 'pointerdown', 'focusin']) {
    tool?.addEventListener(type, start, { once: true, passive: true });
  }
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

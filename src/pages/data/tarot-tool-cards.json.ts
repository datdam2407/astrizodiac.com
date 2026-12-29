import type { APIRoute } from 'astro';
import { tarotToolCards } from '../../data/tarot/index';

export const prerender = true;

/** The deck behind every tarot tool. Pages load it when a visitor starts a reading, see utils/tarotDeck.ts. */
export const GET: APIRoute = () =>
  new Response(JSON.stringify(tarotToolCards), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });

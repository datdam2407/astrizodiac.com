# Indivitualzodiologist (`indivitualzodiologist.com`)

A zero-cost, ultra-fast Astro SSG + Tailwind CSS v4 web application for **Jungian psychological archetypes, daily horoscopes, interactive tarot readings, zodiac compatibility, and angel numbers**.

## Architecture & Performance
- **Framework:** Astro (`output: 'static'`) + Tailwind CSS v4 (`@tailwindcss/vite`) + `@astrojs/sitemap`
- **Zero-JS Reading Pages:** All static editorial pages (horoscopes, zodiac signs, 12 archetypes, daily archetypes, tarot card meanings, angel numbers, astrology guides, sitemap, and legal pages) ship **0 KB of JavaScript**.
- **Deterministic UTC Daily Rotation:** `src/utils/dailyRotation.ts` rotates daily horoscopes and daily archetype readings by UTC date with zero paid APIs.
- **Interactive Client Tools:** Lightweight vanilla JS (no React/Vue/jQuery) powers the 10-question Archetype Quiz, 3D-flip 3-Card Tarot Spread, Yes/No Tarot Oracle, Love & Work 144-pair Compatibility Calculators, and Newsletter Modal.

## Commands

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Build production static bundle into ./dist
npm run preview  # Preview production build locally
```

## Deploying to Cloudflare Pages ($0/mo)
1. Connect this GitHub repository to **Cloudflare Pages**.
2. Build command: `npm run build`
3. Build output directory: `dist`
4. Optional: Trigger a daily UTC Cloudflare Pages Deploy Hook (e.g., via a free GitHub Actions cron workflow at `00:05 UTC`) so daily horoscopes and daily archetypes refresh automatically every morning while keeping reading pages at 0 KB JS.

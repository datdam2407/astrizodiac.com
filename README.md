# AstriZodiac (`astrizodiac.com`)

A static Astro + Tailwind CSS v4 site for **daily horoscopes, birth charts, tarot, zodiac compatibility, Jungian archetypes, and angel numbers**.

## Architecture

- **Framework:** Astro (`output: 'static'`, `trailingSlash: 'always'`), Tailwind CSS v4 (`@tailwindcss/vite`), `@astrojs/sitemap`. Hosted on **Netlify**.
- **Reading pages:** plain HTML and CSS, plus a small analytics helper, Google Tag Manager, and AdSense. Fonts are self-hosted from `src/assets/fonts`.
- **Interactive tools:** vanilla JavaScript with no UI framework. The tarot tools fetch their card data from `/data/tarot-tool-cards.json` the first time someone draws a card.
- **Birth charts:** `src/utils/natalChartEngine.ts` uses `astronomy-engine`, plus `src/data/chiron-ephemeris.json` for Chiron (1920–2040). `src/utils/natalReport.ts` and `src/data/chart-readings.ts` write the house-by-house reading on `/birth-chart-calculator/`.
- **Daily, weekly, and monthly readings:** `scripts/generate-daily-content.mjs` asks Gemini for new text, checks it with `scripts/daily-content-gate.mjs`, and writes `src/data/daily-live.json`. `npm run build` only reads that file and never calls an outside API.
- **Dates:** `src/config/pageDates.mjs` is the one place for publish and edit dates. The visible badge, the JSON-LD, and the sitemap all read from it. Change a date only when the words on the page change.

## Commands

```bash
npm install
npm run dev           # Local dev server
npm run build         # Static site in ./dist
npm run preview       # Serve ./dist locally
npm run seo:audit     # Check titles, dates, links, schema, and sitemap in ./dist (run after a build)
npm run verify:chart  # Check the birth chart engine against known charts
npm run verify:daily  # Check the rules that guard AI-written daily text
```

## Deployment

- Every push to `main` triggers a Netlify build (`npm run build`, publish directory `dist`). Redirects live in `public/_redirects` and `netlify.toml`; headers live in `public/_headers`.
- `netlify/functions/daily-rebuild.mts` runs at `00:05 UTC` and starts the GitHub Actions workflow `.github/workflows/seo-ci-and-refresh.yml`. The workflow writes the new readings, builds, audits, and pushes `daily-live.json`, which triggers the Netlify deploy.
- Secrets: `GEMINI_API_KEY` and `NETLIFY_BUILD_HOOK_URL` in GitHub Actions, `GITHUB_TRIGGER_TOKEN` in Netlify.

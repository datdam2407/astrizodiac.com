---
trigger: always_on
description: "Core technical SEO, SSG consistency, canonical, tracking, and build-gate rules for astrizodiac.com (Astro + Tailwind + Netlify)."
---

# AstriZodiac.com — Technical SEO & Build Invariants

## 1. URL, Trailing Slash & Parameter Hygiene
- Keep `trailingSlash: 'always'` across all Astro routes, canonical tags, XML sitemap URLs, and internal links.
- Never generate internal `<a>` links or sitemap entries containing query parameters (`?s1=...&s2=...`). Interactive compatibility calculators (`/love-compatibility/`, `/friendship-compatibility/`, `/work-compatibility/`, `/pet-compatibility/`) must manage selections in client-side state or redirect/link cleanly to canonical static pair pages (`/love-compatibility/[sign1]-and-[sign2]/`).
- Enforce self-referencing `rel="canonical"` on all indexable static pages; any legacy/parameterized URL variant must canonicalize to its clean static target. Do NOT use `robots.txt` Disallow to block pages that need Google to read `canonical` or `noindex`.
- Maintain strict HTTPS and non-www 301 redirects on Netlify.

## 2. Single Source of Truth for Layout, Assets & SSG Freshness
- Every page MUST inherit the unified Header and Footer from `BaseLayout.astro` (no duplicated/stale legacy navbars missing collections or tools like `Birth Chart Guides`, `Astrology Guides`, `Tarot Birth Card Calculator`, `Magic 8 Ball Online`, `Relationship Astrology`, `Compatibility Guides`).
- Footer MUST consistently include `Contact`, `Disclaimer`, `Privacy Policy`, `Sitemap`, and `llms.txt` across all templates.
- Preserve the standardized `<head>` favicon tags (`/favicon.ico`, `48x48`, `96x96`, `192x192`, `apple-touch-icon.png`) without re-adding `.svg`, keep `site.webmanifest` pointing to `/favicon-192x192.png`, and keep cache headers in `_headers` intact.
- Sync `<lastmod>` in `sitemap.xml` when content/daily pages update. Avoid hardcoding stale dates inside `<title>` of daily pages (`/horoscope/[sign]/`, `/daily-archetypes/[archetype]/`).

## 3. Clean HTML, Mobile-First Tools & Honeypot Safety
- Do NOT remove or break existing GTM/GA4 instrumentation (`related_post_click`, `tool_interaction`, `newsletter_signup`, `result_share_copy`, `scroll_depth`, `social_outbound_click`). If `/about/` or `/privacy-policy/` still states "without trackers", flag it to align copy accurately with live analytics instead of stripping tracking tags.
- Newsletter honeypot anti-spam inputs must never leak visible/snippet text like `"Leave blank: Email Address."` into rendered body text (use accessible hidden handling / `aria-hidden="true"` + `tabindex="-1"` + `data-nosnippet` on helper wrapper, avoiding deceptive hidden-text spam patterns).
- Interactive JS tools (`/daily-tarot/`, `/archetype-quiz/`, `/love-compatibility/`, `/tarot-birth-card-calculator/`, `/magic-8-ball/`) MUST ship meaningful static HTML guidance, instructions, and FAQs on initial render because Googlebot does not click/type to trigger JS.
- Respect Core Web Vitals budgets: LCP <= 2.5s, INP < 200ms, CLS < 0.1. Do not add unnecessary client-side JS to editorial pages.

## 4. Mandatory Verification Gate
- After any layout, routing, schema, or content-structure change, run `npm run build && npm run seo:audit` and verify 0 Critical Issues and 0 Advisory Warnings before declaring completion.

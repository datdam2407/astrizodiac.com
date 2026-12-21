---
trigger: glob
globs: "src/pages/**, src/content/**, src/data/**, public/llms.txt"
description: "Content SEO, anti-cannibalization, de-duplication, E-E-A-T/YMYL, JSON-LD, and AEO guidelines for astrizodiac.com."
---

# AstriZodiac.com — Content, Intent, E-E-A-T & AEO Rules

## 1. Metadata & Brand Consistency
- Write US English content tailored to the site's editorial collections (`birth-chart`, `relationships`, `compatibility`, `astrology-guides`).
- Keep `<title>` tags under 60 characters and consistently end with `| AstriZodiac` (avoid inconsistent brand suffix omission).
- Keep pairing copy consistent sitewide: clarify `"78 unique sign pairs"` (which correspond to 144 ordered combinations) rather than mixing conflicting claims.

## 2. Anti-Duplication & Template QA
- On the 78 static `/love-compatibility/[sign1]-and-[sign2]/` pages, do NOT rely on identical boilerplate blocks copied from 10 element-pair templates. Differentiate analysis using real planetary rulerships, modalities (Cardinal/Fixed/Mutable), and Ptolemaic aspects.
- Prevent duplicated paragraphs inside the same page (e.g., `/horoscope/[sign]/` repeating *Love* inside *Compatibility Guide*, or `/zodiac-sign/[sign]/` repeating consecutive medical astrology sentences).
- Validate dynamically interpolated copy (especially `/daily-archetypes/`) to prevent stray punctuation artifacts like `support. —with` or `presence.) shines`.

## 3. Keyword Cannibalization Boundaries (1 Page = 1 Primary Intent)
- `/horoscope/[sign]/`: focus on daily forecast; summarize evergreen traits briefly and link internally with descriptive anchor text to `/zodiac-sign/[sign]/`.
- `/daily-archetypes/[archetype]/`: focus on daily prompt/reflection; keep canonical archetype definitions, careers, and shadow profiles on `/12-archetypes/[archetype]/`.
- `/love-compatibility/`: act as the interactive calculator hub (`zodiac love compatibility calculator`); do not duplicate full *Aries & Leo* essay copy that belongs on `/love-compatibility/aries-and-leo/`. Differentiate intent clearly from `/friendship-compatibility/` and `/work-compatibility/`.

## 4. Schema (JSON-LD), AEO & E-E-A-T / YMYL
- Output valid JSON-LD (`Organization`, `Article`, `FAQPage`, `BreadcrumbList`) matching visible page content. Do not add Sitelinks Search Box markup unless explicitly requested (not needed at current site scale).
- Structure informational pages for AEO: include concise `Quick Answer & Key Takeaways`, `At a Glance` tables, clear H2/H3 hierarchy, and FAQ blocks. Keep `public/llms.txt` aligned when adding major hubs or tools.
- Never invent fake author credentials. When replacing `"AstriZodiac Editorial Team"`, use only approved author profiles provided by the user.
- Pages touching medical astrology, `Health & Wellness`, `Wealth`, or `Money Habits` (including Tarot `Wealth` sections) must carry/link a clear entertainment & self-reflection YMYL disclaimer.

/**
 * Centralized SEO, Brand Entity, Analytics & Webmaster Configuration
 * Set optional PUBLIC_* environment variables in Cloudflare Pages to enable GA4,
 * Google Search Console, and Bing Webmaster verification without touching code.
 */

export const SEO_CONFIG = {
  siteName: 'AstriZodiac',
  siteUrl: 'https://astrizodiac.com',
  defaultLocale: 'en_US',
  defaultLang: 'en',
  defaultOgImage: '/assets/og-default.jpg',
  logoUrl: 'https://astrizodiac.com/favicon-512x512.png',
  logoWidth: 512,
  logoHeight: 512,
  brandDescription:
    'AstriZodiac is a free editorial self-discovery platform combining Carl Jung’s 12 psychological archetypes, UTC-updated daily horoscopes, the complete 78-card 1909 Rider-Waite-Smith Tarot library, 144-pair zodiac compatibility, and angel number meanings.',
  knowsAbout: [
    'Astrology',
    'Daily Horoscopes',
    'Zodiac Signs',
    'Zodiac Compatibility',
    'Jungian Psychological Archetypes',
    'Rider-Waite-Smith Tarot (1909)',
    'Tarot Card Meanings',
    'Angel Numbers',
    'Numerology',
  ],
  // Official contact & support email across all forms, legal pages & Organization schema:
  contactEmail: 'support@astrizodiac.com',
  // Verified official social profiles for Organization sameAs & Footer:
  sameAs: [
    'https://www.pinterest.com/astrizodiac/',
    'https://www.instagram.com/astrizodiac/',
  ],
  // Google AdSense Publisher / Client ID:
  adsensePublisherId: 'pub-7172223551500704',
  adsenseClientId: 'ca-pub-7172223551500704',
  // Google Analytics 4 Measurement ID (override via PUBLIC_GA4_ID env var if needed):
  ga4MeasurementId: import.meta.env.PUBLIC_GA4_ID || 'G-1HQ6WFT0G1',
  googleSiteVerification: import.meta.env.PUBLIC_GSC_VERIFICATION || '',
  bingSiteVerification: import.meta.env.PUBLIC_BING_VERIFICATION || '',
} as const;

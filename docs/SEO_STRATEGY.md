# Chiến Lược & Kiến Trúc Tối Ưu SEO Toàn Diện — AstriZodiac

Tài liệu này ánh xạ đầy đủ **12 trụ cột SEO** từ cấu trúc thư mục SEO của bạn sang các hạng mục kỹ thuật, nội dung, AI SEO và tự động hóa đã được triển khai trực tiếp trong mã nguồn `astrizodiac.com`.

---

## 1. Nghiên Cứu Từ Khóa (Keyword Research & Clustering)
- **Phân cụm từ khóa (Topic Clustering):** Website được cấu trúc thành 5 cụm chủ đề lớn nhắm tới nhóm từ khóa ý định tìm kiếm (Search Intent) rõ ràng:
  1. **Tarot (Informational + Transactional Free Tool):** 78 trang chi tiết lá bài (`/tarot-card-meanings/[slug]/`), bảng tra cứu in ấn (`/tarot-cheat-sheet/`), rút bài (`/daily-tarot/`, `/yes-no-tarot/`, `/past-lover-tarot-reading/`, `/mysterious-lover-tarot-reading/`).
  2. **Compatibility (Long-tail ít cạnh tranh — Programmatic SEO):** 78 trang cặp cung hoàng đạo riêng biệt (`/love-compatibility/[pair]/`, ví dụ `aries-and-leo`, `taurus-and-scorpio`) + 2 công cụ tính toán (`/love-compatibility/`, `/work-compatibility/`).
  3. **Horoscope & Astrology (Daily Freshness + Evergreen):** 12 trang tử vi hàng ngày xoay vòng theo ngày UTC (`/horoscope/[sign]/`) + 12 trang hồ sơ cung hoàng đạo (`/zodiac-sign/[sign]/`) + 4 trụ cột kiến thức (`/planets/`, `/elements/`, `/modalities/`, `/houses/`).
  4. **Jungian Archetypes (High-Engagement Quiz + Depth Content):** Quiz tương tác (`/archetype-quiz/`) + 12 trang phân tích (`/12-archetypes/[slug]/`) + 12 thông điệp hàng ngày (`/daily-archetypes/[slug]/`).
  5. **Angel Numbers (Featured Snippet Intent):** 11 trang giải mã số thiên thần phổ biến nhất (`/angel-number/[number]/`).

## 2. SEO On-Page (Title, Meta, Headings, URL, Internal Links, Images, Schema, Featured Snippets)
- **Title & Meta Description độc nhất:** Kiểm tra tự động 100% không trùng lặp qua `npm run seo:audit`.
- **Cấu trúc Heading & URL sạch:** 1 thẻ `<h1>` duy nhất mỗi trang, URL kebab-case có trailing-slash đồng bộ hoàn toàn với XML Sitemap.
- **Liên kết nội bộ theo cụm chủ đề (`src/utils/seoLinks.ts`):** Tự động liên kết chéo Lá bài Tarot ↔ Cung hoàng đạo ↔ Nguyên tố ↔ Archetype tương ứng ↔ Cặp đôi tương hợp, đảm bảo **0 trang mồ côi (0 orphan pages)**.
- **SEO Hình ảnh:** Toàn bộ 78 lá bài Rider-Waite (1909) dùng `<picture>` WebP + JPG fallback, có sẵn `alt`, `width`, `height`, `aspect-[2/3.4]` chống CLS (`CLS = 0`), `loading="eager"` cho ảnh Hero và `loading="lazy"` cho lưới thẻ.
- **Đoạn trích nổi bật (Featured Snippets):** Bảng thông số nhanh `<dl>` / `<table>` ("At a Glance") + mục Hỏi đáp `SeoFaqSection.astro` kết hợp `FAQPage` JSON-LD trên các trang Tarot, Cung Hoàng Đạo, Archetype, Cặp Đôi và Số Thiên Thần.

## 3. SEO Kỹ Thuật (Technical SEO & Security)
- **Thu thập & Lập chỉ mục:** `public/robots.txt`, `src/pages/404.astro` (`noindex, follow`), và `@astrojs/sitemap` phân cấp `priority` + `changefreq` + `lastmod` tự động.
- **Canonical chuẩn hóa 100%:** `BaseLayout.astro` chuẩn hóa canonical trailing-slash khớp tuyệt đối với `sitemap-0.xml`, tránh lỗi trùng lặp canonical trên Google Search Console.
- **Chuyển hướng 301 & Bảo mật HTTPS:** `public/_redirects` xử lý các đường dẫn rút gọn, sai chính tả và cặp cung đảo thứ tự bằng `301`; `public/_headers` bật HSTS (`Strict-Transport-Security`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` trên Netlify; chỉ file có mã hash trong `/_astro/*` mới dùng `Cache-Control: immutable`.
- **Tốc độ trang & Mobile:** Static Site Generation (SSG), bật `compressHTML: true`, font tự lưu trên cùng tên miền. Trang đọc nội dung chỉ có một đoạn script đo lường nhỏ, cùng GTM và AdSense.

## 4. SEO Nội Dung & Programmatic SEO
- **Uy tín chuyên môn (E-E-A-T):** Trang `/about/` trình bày rõ phương pháp biên tập (Jungian Archetypes, 1909 Rider-Waite-Smith Public Domain, Chiêm tinh học cổ điển) và cam kết quyền riêng tư.
- **Làm mới nội dung tự động (Content Freshness):** lúc `00:05 UTC`, hàm Netlify `daily-rebuild` gọi `.github/workflows/seo-ci-and-refresh.yml`. Workflow sinh bài bằng Gemini, kiểm bằng `scripts/daily-content-gate.mjs`, rồi đẩy `src/data/daily-live.json` để Netlify build lại. Bài không đạt thì giữ bản cũ; `src/utils/dailyRotation.ts` là nội dung dự phòng.

## 5. SEO Off-Page & Tài Nguyên Thu Hút Liên Kết (Linkable Assets)
- **Tài nguyên thu hút backlink tự nhiên:**
  - `/tarot-cheat-sheet/` — Bảng tra cứu & in PDF 78 lá bài Rider-Waite chuẩn mực (dễ được blogger, Pinterest, Reddit và cộng đồng học Tarot lưu & dẫn link).
  - `/archetype-quiz/`, `/daily-tarot/`, `/yes-no-tarot/`, `/love-compatibility/` — Công cụ miễn phí 100%, không tường phí, cực kỳ phù hợp cho Digital PR và chia sẻ mạng xã hội.

## 6. SEO Địa Phương & Thương Hiệu (Brand Entity)
- Website vận hành mô hình toàn cầu (không cửa hàng vật lý), nên tối ưu thực thể thương hiệu thông qua JSON-LD `Organization` (`@id: #organization`, `logo`, `knowsAbout`, `description`) để xây dựng Knowledge Graph nhất quán.

## 7. SEO Quốc Tế (International SEO)
- `BaseLayout.astro` tự động xuất thẻ `<link rel="alternate" hreflang="en">`, `hreflang="x-default"` và `og:locale="en_US"`, đồng thời hỗ trợ sẵn prop `alternates` khi mở rộng đa ngôn ngữ (ví dụ `/vi/`, `/es/`).

## 8. SEO AI (GEO — AI Search Visibility & Citations)
- **Tệp tri thức cho AI:** Tạo động `/llms.txt` (`src/pages/llms.txt.ts`) và `/llms-full.txt` (`src/pages/llms-full.txt.ts`) tóm tắt có cấu trúc toàn bộ 12 Cung, 12 Archetype, 78 lá Tarot và 11 Số thiên thần.
- **Mở quyền AI Crawler:** `public/robots.txt` cho phép rõ ràng `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`.
- **Dữ liệu có cấu trúc `@graph`:** Liên kết thực thể `Organization` ↔ `WebSite` (`SearchAction`) ↔ `Article` / `WebApplication` ↔ `FAQPage` ↔ `BreadcrumbList`.

## 9. Phân Tích SEO & Công Cụ Đo Lường (GA4, GSC, Bing Webmaster)
Chỉ cần thêm các biến môi trường sau trong **Netlify → Site configuration → Environment variables** (không cần sửa code):
- `PUBLIC_GA4_ID` — Mã đo lường Google Analytics 4 (ví dụ `G-XXXXXXXXXX`)
- `PUBLIC_GSC_VERIFICATION` — Mã xác minh thẻ meta Google Search Console
- `PUBLIC_BING_VERIFICATION` — Mã xác minh thẻ meta Bing Webmaster Tools (`msvalidate.01`)

Sau khi deploy:
1. Gửi `https://astrizodiac.com/sitemap-index.xml` lên **Google Search Console** và **Bing Webmaster Tools**.
2. Kiểm tra định kỳ bằng Ahrefs / Semrush / Screaming Frog hoặc chạy trực tiếp `npm run seo:audit`.

## 10. Tự Động Hóa SEO (SEO Automation)
- **Kiểm toán tự động (`npm run seo:audit`):** Chạy `scripts/seo-audit.mjs` kiểm tra toàn bộ tiêu đề, meta description, H1, canonical khớp sitemap, hreflang, OG image, JSON-LD, ảnh `alt`/`width`/`height`, broken link/anchor và trang mồ côi.
- **CI/CD & Làm mới hàng ngày:** `.github/workflows/seo-ci-and-refresh.yml` tự build + chạy `verify:chart`, `verify:daily` và `seo:audit` trên mỗi commit; mỗi ngày lúc `00:05 UTC` sinh bài mới và đẩy lên `main` để Netlify deploy.

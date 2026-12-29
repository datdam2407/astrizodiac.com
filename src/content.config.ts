import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const articleSchema = z.object({
  title: z.string().max(46, 'Frontmatter title must be 46 characters or fewer so "| AstriZodiac" stays <= 60 chars'),
  description: z.string().min(80).max(160),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  author: z.string().default('AstriZodiac Editorial Team'),
  category: z.string(),
  readTime: z.string().default('6 min read'),
  quickAnswer: z.string().min(40),
  keyTakeaways: z.array(z.string()).min(2).max(6),
  tags: z.array(z.string()).default([]),
  image: z.string().optional(),
  readNext: z
    .object({
      title: z.string(),
      href: z.string(),
      eyebrow: z.string().optional(),
      description: z.string().optional(),
    })
    .optional(),
  faqs: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
  year: z.number().optional(),
  draft: z.boolean().default(false),
});

export const collections = {
  'birth-chart': defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/birth-chart' }),
    schema: articleSchema,
  }),
  relationships: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/relationships' }),
    schema: articleSchema,
  }),
  compatibility: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/compatibility' }),
    schema: articleSchema,
  }),
  'astrology-guides': defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/astrology-guides' }),
    schema: articleSchema,
  }),
};

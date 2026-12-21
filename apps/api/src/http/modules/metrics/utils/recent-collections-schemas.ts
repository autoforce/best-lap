import { z } from 'zod';
import { RECENT_COLLECTIONS_MAX_HOURS, RECENT_COLLECTIONS_MAX_LIMIT } from '@best-lap/core';

export const recentCollectionsQuerySchema = z.object({
  hours: z.coerce.number().int().min(1).max(RECENT_COLLECTIONS_MAX_HOURS).default(24),
  theme: z.string().trim().min(1).optional(),
  provider_id: z.union([z.string().uuid(), z.literal('none')]).optional(),
  q: z.string().trim().max(100).optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  limit: z.coerce.number().int().min(1).max(RECENT_COLLECTIONS_MAX_LIMIT).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  // End of the window; the next pages send the first page's end so new collections do not shift the offsets
  until: z.coerce.date().optional(),
});

export const recentCollectionSchema = z.object({
  collected_at: z.string(),
  score: z.number().nullable(),
  seo: z.number().nullable(),
  lcp: z.number().nullable(),
  fcp: z.number().nullable(),
  tbt: z.number().nullable(),
  cls: z.number().nullable(),
  si: z.number().nullable(),
  page_id: z.string(),
  page_name: z.string(),
  page_path: z.string(),
  channel_id: z.string(),
  channel_name: z.string(),
  channel_domain: z.string(),
  channel_link: z.string(),
  theme: z.string(),
  provider_id: z.string().nullable(),
  provider_name: z.string().nullable(),
});

export const recentCollectionsResponseSchema = z.object({
  window: z.object({ start: z.string(), end: z.string(), hours: z.number() }),
  summary: z.object({
    collections: z.number(),
    channels_collected: z.number(),
    channels_active: z.number(),
    avg_score: z.number().nullable(),
  }),
  per_hour: z.array(z.object({ hour: z.string(), collections: z.number() })),
  total: z.number(),
  items: z.array(recentCollectionSchema),
});

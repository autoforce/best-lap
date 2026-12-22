import { z } from 'zod';
import { dateSchema } from '../docs/utils/date-schema';

export const periodParamsSchema = z.object({ period: z.enum(['hourly', 'daily', 'weekly']) });

export const snapshotsQuerySchema = z.object({
  endDate: dateSchema.optional().describe('Last day of the windows (default: today)'),
  theme: z.string().optional(),
  provider_id: z.uuid().optional(),
});

export const rankingQuerySchema = z.object({
  startDate: dateSchema,
  endDate: dateSchema.optional(),
  provider_id: z.uuid().optional(),
});

export const SERIES_MAX_IDS = 50;

export const seriesQuerySchema = z
  .object({
    group_by: z.enum(['channel', 'theme', 'provider', 'all']),
    ids: z
      .string()
      .optional()
      .describe(`Comma-separated channel ids, themes or provider ids (up to ${SERIES_MAX_IDS}). Required for channels`),
    startDate: dateSchema,
    endDate: dateSchema.optional(),
  })
  .refine((query) => query.group_by !== 'channel' || splitIds(query.ids).length > 0, {
    path: ['ids'],
    message: 'ids is required when group_by is channel',
  })
  .refine((query) => splitIds(query.ids).length <= SERIES_MAX_IDS, {
    path: ['ids'],
    message: `Up to ${SERIES_MAX_IDS} ids`,
  });

export function splitIds(ids: string | undefined): string[] {
  return (ids ?? '').split(',').filter(Boolean);
}

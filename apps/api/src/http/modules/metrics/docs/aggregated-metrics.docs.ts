import { z } from 'zod';
import {
  periodParamsSchema,
  rankingQuerySchema,
  seriesQuerySchema,
  snapshotsQuerySchema,
} from '../utils/aggregated-metrics-schemas';

const average = z.number().nullable();
const errors = {
  400: z.object({ error: z.string(), message: z.string() }),
  500: z.object({ error: z.string() }),
};
const rankedChannels = z.array(
  z.object({
    channel_id: z.string(),
    channel_name: z.string(),
    avg_score: z.number(),
    diff_from_average: z.number(),
  })
);

export const listChannelSnapshotsDocs = {
  schema: {
    description:
      'Home page of each active channel: averages of the last 7 days, score of the 7 days before and the daily score of the last 30 days',
    tags: ['metrics'],
    querystring: snapshotsQuerySchema,
    response: {
      200: z.object({
        snapshots: z.array(
          z.object({
            channel_id: z.string(),
            score: average,
            lcp: average,
            cls: average,
            previous_score: average,
            trend: z.array(z.number()),
          })
        ),
      }),
      ...errors,
    },
  },
};

export const listMetricsSeriesDocs = {
  schema: {
    description:
      'Average metrics over time per channel, theme or provider, or for all active channels together. Each channel weighs the same',
    tags: ['metrics'],
    params: periodParamsSchema,
    querystring: seriesQuerySchema,
    response: {
      200: z.object({
        metrics: z.array(
          z.object({
            group_id: z.string(),
            period_start: z.date(),
            avg_score: average,
            avg_response_time: average,
            avg_fcp: average,
            avg_si: average,
            avg_lcp: average,
            avg_tbt: average,
            avg_cls: average,
            avg_seo: average,
          })
        ),
      }),
      ...errors,
    },
  },
};

export const getChannelRankingDocs = {
  schema: {
    description: 'The 3 best and 3 worst active channels by average home page score over the period',
    tags: ['metrics'],
    params: periodParamsSchema,
    querystring: rankingQuerySchema,
    response: {
      200: z.object({ top: rankedChannels, bottom: rankedChannels, overall_average: average }),
      ...errors,
    },
  },
};

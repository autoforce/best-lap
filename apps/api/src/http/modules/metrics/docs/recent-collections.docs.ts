import { z } from 'zod';
import { recentCollectionsQuerySchema, recentCollectionsResponseSchema } from '../utils/recent-collections-schemas';

export const listRecentCollectionsDocs = {
  schema: {
    description:
      'Collections stored in the last hours (one row per page measurement), with filters by theme, provider and channel name or domain. Failed collections leave no row.',
    tags: ['metrics'],
    querystring: recentCollectionsQuerySchema,
    response: {
      200: recentCollectionsResponseSchema,
      500: z.object({
        error: z.string()
      })
    }
  }
};

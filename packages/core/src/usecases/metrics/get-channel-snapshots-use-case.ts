import { MetricsRepository } from "../../modules";
import { endOfUtcDay, startOfUtcDay } from "../../utils";

export interface GetChannelSnapshotsRequest {
  /** Last day of the windows, YYYY-MM-DD (default: today, UTC) */
  endDate?: string
  theme?: string
  providerId?: string
}

/** Recent performance of the home page of one active channel, for lists */
export interface ChannelSnapshot {
  channel_id: string
  /** Averages of the last 7 days */
  score: number | null
  lcp: number | null
  cls: number | null
  /** Average score of the 7 days before those */
  previous_score: number | null
  /** Daily scores of the last 30 days, oldest first; days without a collection are left out */
  trend: number[]
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * One row per active channel, aggregated in the database. Lists need the summary of thousands of
 * channels, and loading their daily rows to summarize them in memory exhausts the API.
 */
export class GetChannelSnapshotsUseCase {
  constructor(private metricsRepository: MetricsRepository) { }

  async execute({ endDate, theme, providerId }: GetChannelSnapshotsRequest = {}): Promise<ChannelSnapshot[]> {
    const lastDay = endDate ?? new Date().toISOString().slice(0, 10)
    const daysBefore = (days: number) => new Date(startOfUtcDay(lastDay).getTime() - days * DAY_MS)

    const params: unknown[] = [daysBefore(29), endOfUtcDay(lastDay), daysBefore(6), daysBefore(13)]
    const conditions: string[] = []
    if (theme) conditions.push(`AND c.theme = $${params.push(theme)}`)
    if (providerId) conditions.push(`AND c.provider_id = $${params.push(providerId)}`)

    const rows = await this.metricsRepository.query(
      `
      WITH daily AS (
        SELECT c.id AS channel_id, m.bucket AS day,
          AVG(m.avg_score) AS score, AVG(m.avg_lcp) AS lcp, AVG(m.avg_cls) AS cls
        FROM metrics_daily m
        INNER JOIN pages p ON p.id = m.page_id
        INNER JOIN channels c ON c.id = p.channel_id
        WHERE m.bucket BETWEEN $1 AND $2
          AND p.path = '/'
          AND c.active = true
          ${conditions.join('\n          ')}
        GROUP BY c.id, m.bucket
      )
      SELECT channel_id,
        (AVG(score) FILTER (WHERE day >= $3))::float8 AS score,
        (AVG(lcp) FILTER (WHERE day >= $3))::float8 AS lcp,
        (AVG(cls) FILTER (WHERE day >= $3))::float8 AS cls,
        (AVG(score) FILTER (WHERE day >= $4 AND day < $3))::float8 AS previous_score,
        COALESCE(
          array_agg(round(score::numeric, 1)::float8 ORDER BY day) FILTER (WHERE score IS NOT NULL),
          '{}'
        ) AS trend
      FROM daily
      GROUP BY channel_id
      `,
      params
    )

    return rows as ChannelSnapshot[]
  }
}

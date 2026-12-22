import { MetricsRepository } from "../../modules";
import { endOfUtcDay, startOfUtcDay } from "../../utils";
import { METRIC_COLUMNS, metricsSource, type MetricsPeriod } from "./metrics-sql";

export type MetricsSeriesGroup = 'channel' | 'theme' | 'provider' | 'all'

export interface GetMetricsSeriesRequest {
  groupBy: MetricsSeriesGroup
  period: MetricsPeriod
  startDate: string
  endDate?: string
  /** Only these groups (channel ids, themes or provider ids) */
  ids?: string[]
}

export interface MetricsSeriesPoint {
  group_id: string
  period_start: Date
  avg_score: number | null
  avg_response_time: number | null
  avg_fcp: number | null
  avg_si: number | null
  avg_lcp: number | null
  avg_tbt: number | null
  avg_cls: number | null
  avg_seo: number | null
}

const GROUP_KEYS: Record<MetricsSeriesGroup, string> = {
  channel: 'c.id::text',
  theme: 'c.theme',
  provider: 'c.provider_id::text',
  all: `'all'`,
}

/**
 * One series per channel, theme or provider (or a single one for everything), from the home page of
 * the active channels. Each channel weighs the same in every period, however often it was collected.
 */
export class GetMetricsSeriesUseCase {
  constructor(private metricsRepository: MetricsRepository) { }

  async execute({ groupBy, period, startDate, endDate, ids }: GetMetricsSeriesRequest): Promise<MetricsSeriesPoint[]> {
    const key = GROUP_KEYS[groupBy]
    if (!key) throw new Error(`Invalid group: ${groupBy}`)
    // A series per channel for every channel is the response that ran the API out of memory
    if (groupBy === 'channel' && !ids?.length) throw new Error('Channel series need the list of channels')

    const source = metricsSource(period)
    const params: unknown[] = [startOfUtcDay(startDate), endDate ? endOfUtcDay(endDate) : new Date()]
    const idsFilter = ids?.length && groupBy !== 'all' ? `AND ${key} = ANY($${params.push(ids)}::text[])` : ''

    const rows = await this.metricsRepository.query(
      `
      WITH per_channel AS (
        SELECT c.id AS channel_id, ${key} AS group_id, ${source.periodStart} AS period_start,
        ${source.averages}
        FROM ${source.table} m
        INNER JOIN pages p ON p.id = m.page_id
        INNER JOIN channels c ON c.id = p.channel_id
        WHERE ${source.timeColumn} BETWEEN $1 AND $2
          AND p.path = '/'
          AND c.active = true
          ${idsFilter}
        GROUP BY 1, 2, 3
      )
      SELECT group_id, period_start,
        ${METRIC_COLUMNS.map((metric) => `AVG(avg_${metric})::float8 AS avg_${metric}`).join(',\n        ')}
      FROM per_channel
      WHERE group_id <> ''
      GROUP BY group_id, period_start
      ORDER BY group_id, period_start
      `,
      params
    )

    return rows as MetricsSeriesPoint[]
  }
}

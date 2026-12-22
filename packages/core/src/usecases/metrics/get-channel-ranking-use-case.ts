import { MetricsRepository } from "../../modules";
import { endOfUtcDay, startOfUtcDay } from "../../utils";
import { metricsSource, type MetricsPeriod } from "./metrics-sql";

export interface GetChannelRankingRequest {
  period: MetricsPeriod
  startDate: string
  endDate?: string
  providerId?: string
}

export interface RankedChannel {
  channel_id: string
  channel_name: string
  avg_score: number
  diff_from_average: number
}

export interface ChannelRanking {
  top: RankedChannel[]
  /** Worst first; never repeats a channel of `top` */
  bottom: RankedChannel[]
  overall_average: number | null
}

const SIZE = 3

/** Best and worst active channels by the average score of the home page over the period */
export class GetChannelRankingUseCase {
  constructor(private metricsRepository: MetricsRepository) { }

  async execute({ period, startDate, endDate, providerId }: GetChannelRankingRequest): Promise<ChannelRanking> {
    const source = metricsSource(period)
    const params: unknown[] = [startOfUtcDay(startDate), endDate ? endOfUtcDay(endDate) : new Date()]
    const providerFilter = providerId ? `AND c.provider_id = $${params.push(providerId)}` : ''

    // The period start is checked too: a weekly bucket can begin before the range it falls in
    const rows = (await this.metricsRepository.query(
      `
      WITH per_period AS (
        SELECT c.id AS channel_id, c.name AS channel_name, ${source.periodStart} AS period_start,
        ${source.averages}
        FROM ${source.table} m
        INNER JOIN pages p ON p.id = m.page_id
        INNER JOIN channels c ON c.id = p.channel_id
        WHERE ${source.timeColumn} BETWEEN $1 AND $2
          AND ${source.periodStart} >= $1
          AND p.path = '/'
          AND c.active = true
          ${providerFilter}
        GROUP BY 1, 2, 3
      )
      SELECT channel_id, channel_name, AVG(avg_score)::float8 AS avg_score
      FROM per_period
      GROUP BY channel_id, channel_name
      HAVING AVG(avg_score) IS NOT NULL
      ORDER BY avg_score DESC, channel_id
      `,
      params
    )) as Array<{ channel_id: string; channel_name: string; avg_score: number }>

    if (rows.length < 2) return { top: [], bottom: [], overall_average: null }

    const average = rows.reduce((sum, row) => sum + row.avg_score, 0) / rows.length
    const withDiff = (row: (typeof rows)[number]): RankedChannel => ({ ...row, diff_from_average: row.avg_score - average })

    return {
      top: rows.slice(0, SIZE).map(withDiff),
      bottom: rows.slice(Math.max(SIZE, rows.length - SIZE)).reverse().map(withDiff),
      overall_average: average,
    }
  }
}

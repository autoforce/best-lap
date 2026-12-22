import { format, subDays } from 'date-fns'
import type { ChannelSnapshot, PageMetricGrouped } from '@/types/api'
import { computeDelta, readMetric, summarize, type MetricDelta } from '@/lib/metrics'

export interface ChannelPerformanceSnapshot {
  score: number | null
  scoreDelta: MetricDelta | null
  lcp: number | null
  cls: number | null
  trend: number[]
}

/** Snapshots already aggregated by the API, by channel id */
export function indexChannelSnapshots(rows: ChannelSnapshot[]): Map<string, ChannelPerformanceSnapshot> {
  return new Map(
    rows.map((row) => [
      row.channel_id,
      {
        score: row.score,
        scoreDelta: computeDelta('score', row.score, row.previous_score),
        lcp: row.lcp,
        cls: row.cls,
        trend: row.trend,
      },
    ])
  )
}

/**
 * Per-page snapshot for the pages of one channel: score of the last 7 days, change against the 7 days before,
 * and a 30-day daily trend. Expects daily rows covering at least the last 30 days.
 */
export function buildPageSnapshots(
  rows: PageMetricGrouped[],
  now = new Date()
): Map<string, ChannelPerformanceSnapshot> {
  const last7Start = format(subDays(now, 6), 'yyyy-MM-dd')
  const prev7Start = format(subDays(now, 13), 'yyyy-MM-dd')
  const trendStart = format(subDays(now, 29), 'yyyy-MM-dd')

  const byPage = new Map<string, PageMetricGrouped[]>()
  for (const row of rows) {
    const list = byPage.get(row.page_id) ?? []
    list.push(row)
    byPage.set(row.page_id, list)
  }

  const snapshots = new Map<string, ChannelPerformanceSnapshot>()
  for (const [pageId, list] of byPage) {
    list.sort((a, b) => a.period_start.localeCompare(b.period_start))
    const day = (r: PageMetricGrouped) => r.period_start.slice(0, 10)

    const last7 = summarize(list.filter((r) => day(r) >= last7Start))
    const prev7 = summarize(list.filter((r) => day(r) >= prev7Start && day(r) < last7Start))

    snapshots.set(pageId, {
      score: last7.score,
      scoreDelta: computeDelta('score', last7.score, prev7.score),
      lcp: last7.lcp,
      cls: last7.cls,
      trend: list
        .filter((r) => day(r) >= trendStart)
        .map((r) => readMetric(r, 'score'))
        .filter((v): v is number => v !== null),
    })
  }

  return snapshots
}

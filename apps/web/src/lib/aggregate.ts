import type { MetricsSeriesPoint } from '@/types/api'

/** Splits the flat rows of the series endpoint into one list per group, keeping period order */
export function seriesByGroup(points: MetricsSeriesPoint[]): Map<string, MetricsSeriesPoint[]> {
  const groups = new Map<string, MetricsSeriesPoint[]>()
  for (const point of points) {
    const list = groups.get(point.group_id)
    if (list) list.push(point)
    else groups.set(point.group_id, [point])
  }
  return groups
}

import type { RecentCollection } from '@/types/api'

const HOUR_MS = 60 * 60 * 1000

export interface HourBucket {
  /** Start of the hour */
  start: Date
  collections: number
}

/**
 * One bucket per hour of the window, oldest first. The API only returns hours that had collections,
 * so the empty ones are filled with zero: a gap in the chart is a gap in the collection.
 */
export function fillHours(perHour: Array<{ hour: string; collections: number }>, windowStart: string, windowEnd: string): HourBucket[] {
  const counts = new Map(perHour.map((bucket) => [new Date(bucket.hour).getTime(), bucket.collections]))
  const first = Math.floor(new Date(windowStart).getTime() / HOUR_MS) * HOUR_MS
  const last = Math.floor(new Date(windowEnd).getTime() / HOUR_MS) * HOUR_MS
  const buckets: HourBucket[] = []
  for (let time = first; time <= last; time += HOUR_MS) {
    buckets.push({ start: new Date(time), collections: counts.get(time) ?? 0 })
  }
  return buckets
}

export interface CollectionGroup {
  /** Start of the hour, in the viewer's time zone */
  start: Date
  items: RecentCollection[]
}

/** Consecutive collections of the same local hour, keeping the order the API sent them in */
export function groupByHour(items: RecentCollection[]): CollectionGroup[] {
  const groups: CollectionGroup[] = []
  for (const item of items) {
    const start = new Date(item.collected_at)
    start.setMinutes(0, 0, 0)
    const current = groups[groups.length - 1]
    if (current && current.start.getTime() === start.getTime()) current.items.push(item)
    else groups.push({ start, items: [item] })
  }
  return groups
}

const bareAddress = (value: string) =>
  value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')

/**
 * The line under the channel name: the domain when the name is not already the domain,
 * plus the page when it is not the home. Null when there is nothing new to say.
 */
export function collectionSubtitle(item: Pick<RecentCollection, 'channel_name' | 'channel_domain' | 'page_name' | 'page_path'>): string | null {
  const parts: string[] = []
  if (item.channel_domain && bareAddress(item.channel_name) !== bareAddress(item.channel_domain)) parts.push(item.channel_domain)
  if (item.page_path && item.page_path !== '/') parts.push(item.page_name || item.page_path)
  return parts.length ? parts.join(' · ') : null
}

/** Share of active channels with at least one collection in the window (0 to 100) */
export function coverage(collected: number, active: number): number | null {
  if (active <= 0) return null
  return Math.min(100, Math.round((collected / active) * 100))
}

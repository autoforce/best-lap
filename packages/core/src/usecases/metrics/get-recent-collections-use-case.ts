import { MetricsRepository } from "../../modules";

export const RECENT_COLLECTIONS_MAX_HOURS = 168
export const RECENT_COLLECTIONS_MAX_LIMIT = 200

export type RecentCollectionsOrder = 'asc' | 'desc'

export interface GetRecentCollectionsRequest {
  /** Size of the window ending now, in hours (1 to 168, default 24) */
  hours?: number
  theme?: string
  /** A provider id, or "none" for channels without a provider */
  providerId?: string
  /** Part of the channel name or domain */
  search?: string
  order?: RecentCollectionsOrder
  limit?: number
  offset?: number
  now?: Date
}

export interface RecentCollection {
  collected_at: string
  score: number | null
  seo: number | null
  lcp: number | null
  fcp: number | null
  tbt: number | null
  cls: number | null
  si: number | null
  page_id: string
  page_name: string
  page_path: string
  channel_id: string
  channel_name: string
  channel_domain: string
  channel_link: string
  theme: string
  provider_id: string | null
  provider_name: string | null
}

export interface RecentCollectionsResult {
  window: { start: string; end: string; hours: number }
  summary: {
    collections: number
    channels_collected: number
    /** Active channels with at least one page that match the filters */
    channels_active: number
    avg_score: number | null
  }
  /** Collections per hour in the window, oldest first */
  per_hour: Array<{ hour: string; collections: number }>
  total: number
  items: RecentCollection[]
}

const clamp = (value: number | undefined, min: number, max: number, fallback: number) => {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.trunc(value)))
}

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

const toIso = (value: unknown) => (value instanceof Date ? value : new Date(String(value))).toISOString()

/** SQL conditions on the channel (alias c), numbering placeholders after `paramsBefore` existing ones */
function channelFilters(request: GetRecentCollectionsRequest, paramsBefore: number) {
  const conditions: string[] = []
  const params: unknown[] = []
  const placeholder = (value: unknown) => {
    params.push(value)
    return `$${paramsBefore + params.length}`
  }

  if (request.theme) conditions.push(`c.theme = ${placeholder(request.theme)}`)
  if (request.providerId === 'none') conditions.push('c.provider_id IS NULL')
  else if (request.providerId) conditions.push(`c.provider_id = ${placeholder(request.providerId)}`)

  const search = request.search?.trim()
  if (search) {
    // Typed % and _ are literal characters, not wildcards
    const pattern = placeholder(`%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`)
    conditions.push(`(c.name ILIKE ${pattern} OR c.domain ILIKE ${pattern})`)
  }

  return { conditions, params }
}

/**
 * The collections stored in the last hours, one row per page measurement, newest or oldest first.
 * Only successful collections exist in the database: a failed job leaves no row.
 */
export class GetRecentCollectionsUseCase {
  constructor(private metricsRepository: MetricsRepository) { }

  async execute(request: GetRecentCollectionsRequest = {}): Promise<RecentCollectionsResult> {
    const hours = clamp(request.hours, 1, RECENT_COLLECTIONS_MAX_HOURS, 24)
    const limit = clamp(request.limit, 1, RECENT_COLLECTIONS_MAX_LIMIT, 50)
    const offset = clamp(request.offset, 0, Number.MAX_SAFE_INTEGER, 0)
    const order: RecentCollectionsOrder = request.order === 'asc' ? 'asc' : 'desc'
    const end = request.now ?? new Date()
    const start = new Date(end.getTime() - hours * 60 * 60 * 1000)

    // Collection queries: $1 and $2 are the window, channel filters follow
    const inWindow = channelFilters(request, 2)
    const where = ['m.time > $1', 'm.time <= $2', ...inWindow.conditions].join(' AND ')
    const windowParams = [start, end, ...inWindow.params]
    const from = `
      FROM metrics m
      INNER JOIN pages p ON p.id = m.page_id
      INNER JOIN channels c ON c.id = p.channel_id
      LEFT JOIN providers pr ON pr.id = c.provider_id
      WHERE ${where}`

    const direction = order === 'asc' ? 'ASC' : 'DESC'
    const pageParams = [...windowParams, limit, offset]

    // Active channel count: same channel filters, no window parameters
    const scope = channelFilters(request, 0)
    const activeWhere = ['c.active = true', 'EXISTS (SELECT 1 FROM pages ap WHERE ap.channel_id = c.id)', ...scope.conditions].join(' AND ')

    const [rows, totals, perHour, active] = await Promise.all([
      this.metricsRepository.query(
        `SELECT m.time AS collected_at, m.score, m.seo, m.lcp, m.fcp, m.tbt, m.cls, m.si,
          p.id AS page_id, p.name AS page_name, p.path AS page_path,
          c.id AS channel_id, c.name AS channel_name, c.domain AS channel_domain, c.internal_link AS channel_link, c.theme,
          pr.id AS provider_id, pr.name AS provider_name
        ${from}
        ORDER BY m.time ${direction}, m.id ${direction}
        LIMIT $${windowParams.length + 1} OFFSET $${windowParams.length + 2}`,
        pageParams
      ) as Promise<Record<string, unknown>[]>,
      this.metricsRepository.query(
        `SELECT COUNT(*) AS collections, COUNT(DISTINCT c.id) AS channels_collected, AVG(m.score) AS avg_score ${from}`,
        windowParams
      ) as Promise<Record<string, unknown>[]>,
      this.metricsRepository.query(
        `SELECT date_trunc('hour', m.time) AS hour, COUNT(*) AS collections ${from} GROUP BY 1 ORDER BY 1`,
        windowParams
      ) as Promise<Record<string, unknown>[]>,
      this.metricsRepository.query(
        `SELECT COUNT(*) AS channels_active FROM channels c WHERE ${activeWhere}`,
        scope.params
      ) as Promise<Record<string, unknown>[]>,
    ])

    const summaryRow = totals[0] ?? {}
    const collections = toNumber(summaryRow.collections) ?? 0
    const avgScore = toNumber(summaryRow.avg_score)

    return {
      window: { start: start.toISOString(), end: end.toISOString(), hours },
      summary: {
        collections,
        channels_collected: toNumber(summaryRow.channels_collected) ?? 0,
        channels_active: toNumber(active[0]?.channels_active) ?? 0,
        avg_score: avgScore === null ? null : Math.round(avgScore * 10) / 10,
      },
      per_hour: perHour.map((row) => ({ hour: toIso(row.hour), collections: toNumber(row.collections) ?? 0 })),
      total: collections,
      items: rows.map((row) => ({
        collected_at: toIso(row.collected_at),
        score: toNumber(row.score),
        seo: toNumber(row.seo),
        lcp: toNumber(row.lcp),
        fcp: toNumber(row.fcp),
        tbt: toNumber(row.tbt),
        cls: toNumber(row.cls),
        si: toNumber(row.si),
        page_id: String(row.page_id),
        page_name: String(row.page_name ?? ''),
        page_path: String(row.page_path ?? '/'),
        channel_id: String(row.channel_id),
        channel_name: String(row.channel_name ?? ''),
        channel_domain: String(row.channel_domain ?? ''),
        channel_link: String(row.channel_link ?? ''),
        theme: String(row.theme ?? ''),
        provider_id: row.provider_id ? String(row.provider_id) : null,
        provider_name: row.provider_name ? String(row.provider_name) : null,
      })),
    }
  }
}

// Channel types
export interface Channel {
  id: string
  name: string
  domain: string
  internal_link: string
  theme: string
  active: boolean
  is_reference: boolean
  provider_id?: string
  created_at: string
  updated_at: string
  pages?: Page[]
  provider?: Provider
}

export interface CreateChannelInput {
  name: string
  domain: string
  internal_link: string
  theme: string
  active?: boolean
  is_reference?: boolean
  provider_id?: string
}

export interface UpdateChannelInput {
  name?: string
  domain?: string
  internal_link?: string
  theme?: string
  active?: boolean
  is_reference?: boolean
  provider_id?: string
}

// Provider types
export interface Provider {
  id: string
  name: string
  website: string
  slug: string
  description?: string
  created_at: string
  updated_at: string
  pages?: Page[]
}

export interface CreateProviderInput {
  name: string
  website: string
  slug: string
  description?: string
}

export interface UpdateProviderInput {
  name?: string
  website?: string
  slug?: string
  description?: string
}

// Page types
export interface Page {
  id: string
  name: string
  path: string
  channel_id: string
  provider_id?: string
  created_at: string
  updated_at: string
  channel?: Channel
  provider?: Provider
  metrics?: Metric[]
}

export interface CreatePageInput {
  name: string
  path: string
  provider_id?: string
}

export interface UpdatePageInput {
  name?: string
  path?: string
  provider_id?: string
}

// Metric types
export interface Metric {
  id: string
  time: string
  score: number
  seo: number
  response_time: number
  fcp: number
  si: number
  lcp: number
  tbt: number
  cls: number
  page_id: string
  page?: Page
}

export interface AverageMetric {
  period_start: string
  avg_score: number
  avg_seo: number
  avg_response_time: number | string
  avg_fcp: number
  avg_si: number
  avg_lcp: number
  avg_tbt: number
  avg_cls: number
}

/** Recent performance of the home page of one active channel, aggregated by the API */
export interface ChannelSnapshot {
  channel_id: string
  score: number | null
  lcp: number | null
  cls: number | null
  previous_score: number | null
  trend: number[]
}

/** One point of the series of a channel, theme or provider ("all" for every active channel) */
export interface MetricsSeriesPoint extends AverageMetric {
  group_id: string
}

export type MetricsSeriesGroup = 'channel' | 'theme' | 'provider' | 'all'

export interface RankedChannel {
  channel_id: string
  channel_name: string
  avg_score: number
  diff_from_average: number
}

export interface ChannelRanking {
  top: RankedChannel[]
  bottom: RankedChannel[]
  overall_average: number | null
}

export type Period = 'hourly' | 'daily' | 'weekly'

export type PerformanceMetricKey =
  | 'score'
  | 'seo'
  | 'response_time'
  | 'fcp'
  | 'si'
  | 'lcp'
  | 'tbt'
  | 'cls'

// API Response types
export interface ApiResponse<T> {
  data: T
}

export interface ApiError {
  message: string
  statusCode: number
}

// Collection status (freshness of the data shown)
export interface CollectionStatus {
  last_collected_at: string | null
  next_run_at: string | null
  schedule: string
  strategy: 'mobile' | 'desktop'
  queue: {
    waiting: number
    active: number
    delayed: number
    failed: number
  } | null
}

// Trigger Collection types
export interface TriggerCollectionResponse {
  message: string
  jobs_count: number
  channel_id?: string
  page_id?: string
}

// Auth types
export * from './auth'

// Insights (Lighthouse findings, attention items, per-page metrics)
export interface LighthouseFinding {
  id: string
  title: string
  description?: string
  display_value?: string
  score: number | null
  savings_ms?: number
  savings_bytes?: number
  metric_savings?: Record<string, number>
}

export interface FieldData {
  category?: string
  lcp_ms?: number
  cls?: number
  inp_ms?: number
  fcp_ms?: number
  ttfb_ms?: number
  origin_fallback?: boolean
}

export interface PageInsights {
  page_id: string
  page_name: string
  page_path: string
  channel_id: string
  channel_name: string
  theme: string
  collected_at: string
  lighthouse_version?: string
  opportunities: LighthouseFinding[]
  diagnostics: LighthouseFinding[]
  field_data?: FieldData | null
}

export interface CommonOpportunity {
  id: string
  title: string
  description?: string
  channels_affected: number
  pages_affected: number
  avg_savings_ms?: number
  max_savings_ms?: number
  avg_savings_bytes?: number
  top_channels: Array<{ id: string; name: string; savings_ms?: number }>
}

export type AttentionKind = 'theme_regression' | 'regression' | 'entered_poor' | 'stale' | 'no_home'

export interface AttentionItem {
  id: string
  kind: AttentionKind
  severity: 'poor' | 'warn'
  title: string
  detail: string
  channel_id?: string
  channel_name?: string
  theme?: string
  metric?: 'score' | 'lcp' | 'cls'
  current?: number
  baseline?: number
  channels?: Array<{ id: string; name: string }>
}

export interface PageMetricGrouped extends AverageMetric {
  page_id: string
  page_name: string
  page_path: string
}

// Daily page snapshots and the rule-based diagnosis built from them

export interface SnapshotThirdParty {
  entity: string
  category?: string
  /** The site itself or the Autoforce platform */
  own: boolean
  bytes: number
  main_thread_ms: number
  requests: number
}

export interface SnapshotResource {
  audit: string
  key: string
  entity?: string
  own: boolean
  wasted_ms?: number
  wasted_bytes?: number
  total_bytes?: number
  count?: number
}

export interface SnapshotLcp {
  selector?: string
  label?: string
  snippet?: string
  is_image?: boolean
  ttfb_ms?: number
  load_delay_ms?: number
  load_duration_ms?: number
  render_delay_ms?: number
  lazy_loaded?: boolean
  priority_hinted?: boolean
  discoverable?: boolean
}

export interface PageSnapshot {
  page_id: string
  day: string
  collected_at: string
  total_bytes?: number
  request_count?: number
  bytes_by_type: Record<string, number>
  third_parties: SnapshotThirdParty[]
  resources: SnapshotResource[]
  lcp: SnapshotLcp | null
  checks: {
    redirect_ms?: number
    server_response_ms?: number
    compression?: boolean
    dom_elements?: number
    unsized_images?: number
  }
}

export type FixOwner = 'template' | 'tags' | 'content' | 'server'

export interface Recommendation {
  id: string
  owner: FixOwner
  impact: 'high' | 'medium' | 'low'
  title: string
  detail: string
  evidence: string[]
}

export interface SnapshotChange {
  kind: string
  direction: 'worse' | 'better' | 'neutral'
  title: string
  detail?: string
}

export interface PageWeightPoint {
  day: string
  total_bytes: number | null
  request_count: number | null
  bytes_by_type: Record<string, number>
  third_party_ms: number
}

export interface PageDiagnosis {
  current: PageSnapshot | null
  previous: { day: string; collected_at: string } | null
  changes: SnapshotChange[]
  recommendations: Recommendation[]
  history: PageWeightPoint[]
}

export interface GroupResource {
  key: string
  entity?: string
  own: boolean
  audits: string[]
  channels: number
  avg_wasted_ms?: number
  avg_wasted_bytes?: number
  avg_total_bytes?: number
  top_channels: Array<{ id: string; name: string }>
}

export interface GroupThirdParty {
  entity: string
  category?: string
  channels: number
  avg_main_thread_ms: number
  avg_bytes: number
}

export interface GroupDiagnosis {
  channels_with_data: number
  resources: GroupResource[]
  third_parties: GroupThirdParty[]
  lcp: {
    image: number
    lazy_loaded: number
    missing_priority_hint: number
    not_discoverable: number
    avg_ttfb_ms?: number
    avg_load_delay_ms?: number
    avg_load_duration_ms?: number
    avg_render_delay_ms?: number
  }
  weight: {
    avg_total_bytes?: number
    avg_requests?: number
    avg_bytes_by_type: Record<string, number>
    avg_third_party_ms?: number
  }
  recommendations: Recommendation[]
}

// Recent collections (GET /channels/metrics/recent)
export type RecentCollectionsOrder = 'asc' | 'desc'

export interface RecentCollectionsParams {
  hours?: number
  theme?: string
  /** A provider id, or "none" for channels without a provider */
  provider_id?: string
  q?: string
  order?: RecentCollectionsOrder
  limit?: number
  offset?: number
  /** End of the window (ISO); later pages reuse the first page's end */
  until?: string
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

export interface RecentCollectionsResponse {
  window: { start: string; end: string; hours: number }
  summary: {
    collections: number
    channels_collected: number
    channels_active: number
    avg_score: number | null
  }
  per_hour: Array<{ hour: string; collections: number }>
  total: number
  items: RecentCollection[]
}

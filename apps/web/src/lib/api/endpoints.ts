import { api } from './client'
import type {
  Channel,
  CreateChannelInput,
  UpdateChannelInput,
  Provider,
  CreateProviderInput,
  UpdateProviderInput,
  Page,
  CreatePageInput,
  UpdatePageInput,
  Metric,
  AverageMetric,
  ChannelRanking,
  ChannelSnapshot,
  MetricsSeriesGroup,
  MetricsSeriesPoint,
  CollectionStatus,
  AttentionItem,
  CommonOpportunity,
  GroupDiagnosis,
  PageDiagnosis,
  PageInsights,
  PageMetricGrouped,
  Period,
  TriggerCollectionResponse,
  User,
  LoginCredentials,
  LoginResponse,
  CreateUserInput,
  RecentCollectionsParams,
  RecentCollectionsResponse,
} from '@/types/api'

// Channel endpoints
export const channelsApi = {
  getAll: () =>
    api.get<{ channels_count: number; channels: Channel[] }>('/channels'),

  getById: (channelId: string) =>
    api.get<{ channel: Channel }>(`/channels/${channelId}`),

  getByTheme: (theme: string) =>
    api.get<{ channels_count: number; channels: Channel[] }>(
      `/channels/theme/${theme}`
    ),

  create: (data: CreateChannelInput) => api.post<Channel>('/channels', data),

  update: (channelId: string, data: UpdateChannelInput) =>
    api.patch<Channel>(`/channels/${channelId}`, data),

  delete: (channelId: string) => api.delete(`/channels/${channelId}`),

  enable: (channelId: string) =>
    api.patch<Channel>(`/channels/${channelId}/enable`),

  disable: (channelId: string) =>
    api.patch<Channel>(`/channels/${channelId}/disable`),
}

// Provider endpoints
export const providersApi = {
  getAll: () =>
    api.get<{ providers_count: number; providers: Provider[] }>('/providers'),

  getById: (providerId: string) =>
    api.get<{ provider: Provider }>(`/providers/${providerId}`),

  create: (data: CreateProviderInput) => api.post<Provider>('/providers', data),

  update: (providerId: string, data: UpdateProviderInput) =>
    api.patch<Provider>(`/providers/${providerId}`, data),

  delete: (providerId: string) => api.delete(`/providers/${providerId}`),
}

// Page endpoints
export const pagesApi = {
  getByChannel: (channelId: string) =>
    api.get<{ pages: Page[] }>(`/channels/${channelId}/pages`),

  create: (channelId: string, data: CreatePageInput) =>
    api.post<Page>(`/channels/${channelId}/pages`, data),

  update: (channelId: string, pageId: string, data: UpdatePageInput) =>
    api.patch<Page>(`/channels/${channelId}/pages/${pageId}`, data),

  delete: (channelId: string, pageId: string) =>
    api.delete(`/channels/${channelId}/pages/${pageId}`),
}

// Metrics endpoints
export interface DateRangeParams {
  startDate?: string
  endDate?: string
}

export const metricsApi = {
  getRecentCollections: (params: RecentCollectionsParams) =>
    api.get<RecentCollectionsResponse>('/channels/metrics/recent', { params }),

  getRawMetrics: (channelId: string) =>
    api.get<{ page_url: string; theme: string; metrics: Metric[] }>(`/channels/metrics/${channelId}`),

  getChannelAverage: (channelId: string, period: Period, params?: DateRangeParams & { page_id?: string }) =>
    api.get<{ metrics: AverageMetric[] }>(
      `/channels/metrics/${channelId}/average/${period}`,
      { params }
    ),

  getAllAverage: (period: Period, params?: DateRangeParams) =>
    api.get<{ metrics: AverageMetric[] }>(
      `/channels/metrics/average/${period}`,
      { params }
    ),

  getChannelSnapshots: (params: { endDate: string; theme?: string; provider_id?: string }) =>
    api.get<{ snapshots: ChannelSnapshot[] }>('/channels/metrics/snapshots', { params }),

  getSeries: (period: Period, params: DateRangeParams & { group_by: MetricsSeriesGroup; ids?: string }) =>
    api.get<{ metrics: MetricsSeriesPoint[] }>(`/channels/metrics/series/${period}`, { params }),

  getChannelRanking: (period: Period, params: DateRangeParams & { provider_id?: string }) =>
    api.get<ChannelRanking>(`/channels/metrics/ranking/${period}`, { params }),

  getThemeAverage: (theme: string, period: Period, params?: DateRangeParams) =>
    api.get<{ metrics: AverageMetric[] }>(
      `/channels/metrics/theme/${encodeURIComponent(theme)}/average/${period}`,
      { params }
    ),

  getProviderAverage: (providerId: string, period: Period, params?: DateRangeParams) =>
    api.get<{ metrics: AverageMetric[] }>(
      `/channels/metrics/provider/${providerId}/average/${period}`,
      { params }
    ),

  getCollectionStatus: () =>
    api.get<CollectionStatus>('/channels/metrics/status'),

  triggerCollectionAll: () =>
    api.post<TriggerCollectionResponse>('/channels/metrics/collect'),

  triggerCollectionChannel: (channelId: string) =>
    api.post<TriggerCollectionResponse>(`/channels/metrics/${channelId}/collect`),

  triggerCollectionPage: (channelId: string, pageId: string) =>
    api.post<TriggerCollectionResponse>(`/channels/metrics/${channelId}/pages/${pageId}/collect`),
}

// Insights endpoints
export const insightsApi = {
  getAttention: (providerId?: string) =>
    api.get<{ generated_at: string; items: AttentionItem[] }>('/insights/attention', {
      params: providerId ? { provider_id: providerId } : undefined,
    }),

  getCommonOpportunities: (filter: { theme?: string; providerId?: string } = {}) =>
    api.get<{ channels_with_data: number; items: CommonOpportunity[] }>('/insights/opportunities', {
      params: { theme: filter.theme, provider_id: filter.providerId },
    }),

  getChannelInsights: (channelId: string) =>
    api.get<{ pages: PageInsights[] }>(`/insights/channels/${channelId}`),

  getChannelPagesMetrics: (channelId: string, period: Period, params?: DateRangeParams) =>
    api.get<{ metrics: PageMetricGrouped[] }>(`/insights/channels/${channelId}/pages/${period}`, { params }),

  getPageDiagnosis: (pageId: string) => api.get<PageDiagnosis>(`/insights/pages/${pageId}/diagnosis`),

  getGroupDiagnosis: (filter: { theme?: string; providerId?: string } = {}) =>
    api.get<GroupDiagnosis>('/insights/diagnosis', {
      params: { theme: filter.theme, provider_id: filter.providerId },
    }),
}

// Auth endpoints
export const authApi = {
  login: (credentials: LoginCredentials) =>
    api.post<LoginResponse>('/auth/login', credentials),

  me: () => api.get<{ user: User }>('/auth/me'),
}

// User management endpoints
export const usersApi = {
  getAll: () => api.get<{ users: User[] }>('/users'),

  create: (data: CreateUserInput) => api.post<{ user: User }>('/users', data),

  delete: (userId: string) => api.delete(`/users/${userId}`),
}

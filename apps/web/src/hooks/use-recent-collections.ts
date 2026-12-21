import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { metricsApi } from '@/lib/api/endpoints'
import type { RecentCollectionsParams } from '@/types/api'

export const RECENT_COLLECTIONS_QUERY_KEY = 'recent-collections'
export const RECENT_COLLECTIONS_PAGE_SIZE = 50

type Filters = Omit<RecentCollectionsParams, 'limit' | 'offset' | 'until'>
type PageParam = { offset: number; until?: string }

/** Collections of the last hours, loaded in pages of 50 ("Carregar mais") */
export function useRecentCollections(filters: Filters) {
  return useInfiniteQuery({
    queryKey: [RECENT_COLLECTIONS_QUERY_KEY, filters],
    initialPageParam: { offset: 0 } as PageParam,
    queryFn: async ({ pageParam }) => {
      const { data } = await metricsApi.getRecentCollections({
        ...filters,
        limit: RECENT_COLLECTIONS_PAGE_SIZE,
        offset: pageParam.offset,
        until: pageParam.until,
      })
      return data
    },
    getNextPageParam: (lastPage, pages): PageParam | undefined => {
      const loaded = pages.reduce((sum, page) => sum + page.items.length, 0)
      if (lastPage.items.length === 0 || loaded >= lastPage.total) return undefined
      // Same window as the first page: collections stored meanwhile would shift the offsets and repeat rows
      return { offset: loaded, until: pages[0].window.end }
    },
    // Changing a filter keeps the old list on screen until the new one arrives
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  })
}

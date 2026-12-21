import { useEffect, useMemo, useState } from 'react'
import { Loader2, RefreshCw, Search } from 'lucide-react'
import { AppShell } from '@/components/layout/app-shell'
import { CopyLinkButton } from '@/components/layout/copy-link-button'
import { CollectionsSummary } from '@/components/collections/collections-summary'
import { CollectionsPerHour } from '@/components/collections/collections-per-hour'
import { CollectionsTimeline } from '@/components/collections/collections-timeline'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useChannels } from '@/hooks/use-channels'
import { useProviders } from '@/hooks/use-providers'
import { useRecentCollections } from '@/hooks/use-recent-collections'
import { useSearchState } from '@/hooks/use-search-state'
import type { RecentCollectionsOrder } from '@/types/api'

type CollectionsSearch = {
  q?: string
  theme?: string
  provider?: string
  hours?: string
  order?: string
}

const HOUR_OPTIONS = [
  { value: '6', label: '6 h' },
  { value: '12', label: '12 h' },
  { value: '24', label: '24 h' },
  { value: '48', label: '48 h' },
  { value: '168', label: '7 dias' },
] as const

const ORDER_OPTIONS: { value: RecentCollectionsOrder; label: string }[] = [
  { value: 'desc', label: 'Mais recentes' },
  { value: 'asc', label: 'Mais antigas' },
]

const DEFAULT_HOURS = '24'

export function CollectionsPage() {
  const [search, setSearch] = useSearchState<CollectionsSearch>()
  const hours = HOUR_OPTIONS.some((option) => option.value === search.hours) ? search.hours! : DEFAULT_HOURS
  const order: RecentCollectionsOrder = search.order === 'asc' ? 'asc' : 'desc'
  const theme = search.theme ?? 'all'
  const provider = search.provider ?? 'all'

  // The search box updates the URL (and the query) a moment after typing stops
  const [query, setQuery] = useState(search.q ?? '')
  useEffect(() => {
    const timer = setTimeout(() => {
      if ((search.q ?? '') !== query.trim()) setSearch({ q: query.trim() || undefined })
    }, 300)
    return () => clearTimeout(timer)
  }, [query, search.q, setSearch])

  const { data: channels } = useChannels()
  const { data: providers = [] } = useProviders()
  const themes = useMemo(() => Array.from(new Set((channels ?? []).map((channel) => channel.theme))).sort(), [channels])

  const collections = useRecentCollections({
    hours: Number(hours),
    order,
    theme: theme === 'all' ? undefined : theme,
    provider_id: provider === 'all' ? undefined : provider,
    q: search.q || undefined,
  })

  const firstPage = collections.data?.pages[0]
  const items = useMemo(() => collections.data?.pages.flatMap((page) => page.items) ?? [], [collections.data])
  const hasFilters = theme !== 'all' || provider !== 'all' || !!search.q

  const clearFilters = () => {
    setQuery('')
    setSearch({ q: undefined, theme: undefined, provider: undefined })
  }

  return (
    <AppShell
      title="Últimas coletas"
      description="Cada medição gravada na janela escolhida, site a site"
      breadcrumbs={[{ label: 'Últimas coletas' }]}
      action={
        <>
          <CopyLinkButton />
          <Button variant="outline" size="sm" onClick={() => collections.refetch()} disabled={collections.isFetching}>
            {collections.isFetching && !collections.isFetchingNextPage ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            Atualizar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar canal por nome ou domínio..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
              aria-label="Buscar canal"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={theme} onValueChange={(value) => setSearch({ theme: value === 'all' ? undefined : value })}>
              <SelectTrigger className="w-[160px]" aria-label="Tema">
                <SelectValue placeholder="Tema" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os temas</SelectItem>
                {themes.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={provider} onValueChange={(value) => setSearch({ provider: value === 'all' ? undefined : value })}>
              <SelectTrigger className="w-[200px]" aria-label="Provedor">
                <SelectValue placeholder="Provedor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os provedores</SelectItem>
                <SelectItem value="none">Sem provedor</SelectItem>
                {providers.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            label="Janela de tempo"
            value={hours}
            options={HOUR_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
            onChange={(value) => setSearch({ hours: value === DEFAULT_HOURS ? undefined : value })}
          />
          <SegmentedControl
            label="Ordem"
            value={order}
            options={ORDER_OPTIONS}
            onChange={(value) => setSearch({ order: value === 'desc' ? undefined : value })}
          />
        </div>

        {collections.isError ? (
          <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed">
            <p className="text-sm text-destructive">Não foi possível carregar as coletas. Tente atualizar.</p>
          </div>
        ) : collections.isLoading || !firstPage ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Skeleton className="h-[104px]" />
              <Skeleton className="h-[104px]" />
              <Skeleton className="h-[104px]" />
            </div>
            <Skeleton className="h-[150px]" />
            <Skeleton className="h-[400px]" />
          </div>
        ) : (
          <>
            <CollectionsSummary summary={firstPage.summary} hours={firstPage.window.hours} />
            <CollectionsPerHour data={firstPage} />

            <p className="text-xs text-muted-foreground">
              Só aparecem coletas que deram certo: quando o PageSpeed falha, nada é gravado. Canais ativos sem nenhuma coleta na
              janela entram na conta de “sem nenhuma coleta”.
            </p>

            {items.length === 0 ? (
              <div className="flex h-[200px] items-center justify-center rounded-lg border border-dashed">
                <p className="text-sm text-muted-foreground">
                  {hasFilters ? 'Nenhuma coleta nessa janela com esses filtros.' : 'Nenhuma coleta nessa janela.'}
                </p>
              </div>
            ) : (
              <>
                <CollectionsTimeline items={items} perHour={firstPage.per_hour} />
                <div className="flex flex-col items-center gap-2 py-2">
                  <p className="text-xs text-muted-foreground">
                    Mostrando {items.length.toLocaleString('pt-BR')} de {firstPage.total.toLocaleString('pt-BR')} coletas
                  </p>
                  {collections.hasNextPage && (
                    <Button variant="outline" size="sm" onClick={() => collections.fetchNextPage()} disabled={collections.isFetchingNextPage}>
                      {collections.isFetchingNextPage && <Loader2 className="animate-spin" />}
                      Carregar mais
                    </Button>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  )
}

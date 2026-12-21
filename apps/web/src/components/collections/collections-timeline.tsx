import { Link } from '@tanstack/react-router'
import { format, isToday, isYesterday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { RatingBadge } from '@/components/metrics/rating-badge'
import { collectionSubtitle, groupByHour } from '@/lib/collections'
import { formatMetric, rateMetric, type MetricKey } from '@/lib/metrics'
import { cn } from '@/lib/utils'
import type { RecentCollection } from '@/types/api'

function hourLabel(start: Date) {
  const hour = format(start, 'HH:mm')
  if (isToday(start)) return `Hoje, ${hour}`
  if (isYesterday(start)) return `Ontem, ${hour}`
  return format(start, "dd/MM 'às' HH:mm", { locale: ptBR })
}

const RATED_COLUMNS: { key: 'lcp' | 'tbt' | 'cls'; label: string }[] = [
  { key: 'lcp', label: 'LCP' },
  { key: 'tbt', label: 'TBT' },
  { key: 'cls', label: 'CLS' },
]

function MetricCell({ metric, value }: { metric: MetricKey; value: number | null }) {
  const rating = rateMetric(metric, value)
  return (
    <span
      className={cn(
        'tabular-nums',
        rating === 'good' && 'text-good',
        rating === 'warn' && 'text-warn',
        rating === 'poor' && 'text-poor',
        !rating && 'text-muted-foreground'
      )}
    >
      {formatMetric(metric, value)}
    </span>
  )
}

function CollectionRow({ item }: { item: RecentCollection }) {
  const subtitle = collectionSubtitle(item)
  const providerAndTheme = `${item.provider_name ?? 'Sem provedor'} · ${item.theme}`
  return (
    <li className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-2.5 md:grid-cols-[4.5rem_minmax(0,1fr)_12rem_4.5rem_repeat(3,4.5rem)]">
      <time dateTime={item.collected_at} className="text-sm tabular-nums text-muted-foreground">
        {format(new Date(item.collected_at), 'HH:mm:ss')}
      </time>

      <div className="min-w-0">
        <Link
          to="/channels/$channelId"
          params={{ channelId: item.channel_id }}
          className="block truncate text-sm font-medium hover:underline"
          title={item.channel_name}
        >
          {item.channel_name}
        </Link>
        {subtitle && (
          <p className="truncate text-xs text-muted-foreground" title={item.channel_link}>
            {subtitle}
          </p>
        )}
      </div>

      <div
        className="col-start-2 row-start-2 min-w-0 truncate text-xs text-muted-foreground md:col-start-auto md:row-start-auto"
        title={providerAndTheme}
      >
        {providerAndTheme}
      </div>

      <div className="col-start-3 row-span-2 row-start-1 justify-self-end md:col-start-auto md:row-span-1 md:row-start-auto md:justify-self-start">
        <RatingBadge rating={rateMetric('score', item.score)}>{formatMetric('score', item.score)}</RatingBadge>
      </div>

      {RATED_COLUMNS.map((column) => (
        <div key={column.key} className="hidden text-sm md:block">
          <MetricCell metric={column.key} value={item[column.key]} />
        </div>
      ))}
    </li>
  )
}

interface CollectionsTimelineProps {
  items: RecentCollection[]
  /** Totals per hour of the whole window, to tell a complete hour from a partly loaded one */
  perHour: Array<{ hour: string; collections: number }>
}

/** Collections grouped by the hour they happened in, in the order the API returned them */
export function CollectionsTimeline({ items, perHour }: CollectionsTimelineProps) {
  const groups = groupByHour(items)
  const totals = new Map(perHour.map((bucket) => [new Date(bucket.hour).getTime(), bucket.collections]))

  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="hidden grid-cols-[4.5rem_minmax(0,1fr)_12rem_4.5rem_repeat(3,4.5rem)] gap-x-3 border-b bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
        <span>Hora</span>
        <span>Canal</span>
        <span>Provedor · tema</span>
        <span>Score</span>
        {RATED_COLUMNS.map((column) => (
          <span key={column.key}>{column.label}</span>
        ))}
      </div>

      {groups.map((group) => {
        const loaded = group.items.length
        // Hour buckets come from the database in UTC; for whole-hour time zones they match the local hour
        const total = Math.max(loaded, totals.get(group.start.getTime()) ?? loaded)
        return (
        <section key={group.start.getTime()} aria-label={hourLabel(group.start)}>
          <h3 className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 px-4 py-1.5 text-xs font-semibold backdrop-blur">
            <span>{hourLabel(group.start)}</span>
            <span className="font-normal tabular-nums text-muted-foreground">
              {loaded < total
                ? `${loaded.toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')} coletas`
                : `${total.toLocaleString('pt-BR')} ${total === 1 ? 'coleta' : 'coletas'}`}
            </span>
          </h3>
          <ul className="divide-y">
            {group.items.map((item) => (
              <CollectionRow key={`${item.page_id}-${item.collected_at}`} item={item} />
            ))}
          </ul>
        </section>
        )
      })}
    </div>
  )
}

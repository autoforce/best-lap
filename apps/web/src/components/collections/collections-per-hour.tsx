import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { fillHours } from '@/lib/collections'
import type { RecentCollectionsResponse } from '@/types/api'

interface CollectionsPerHourProps {
  data: Pick<RecentCollectionsResponse, 'per_hour' | 'window'>
}

/** One bar per hour of the window; an empty slot means nothing was collected in that hour */
export function CollectionsPerHour({ data }: CollectionsPerHourProps) {
  const buckets = fillHours(data.per_hour, data.window.start, data.window.end)
  const max = Math.max(1, ...buckets.map((bucket) => bucket.collections))
  // Around 6 labels whatever the window size
  const labelEvery = Math.max(1, Math.ceil(buckets.length / 6))
  const multiDay = buckets.length > 25

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Coletas por hora</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex h-24 items-end gap-px" role="img" aria-label="Quantidade de coletas em cada hora da janela">
          {buckets.map((bucket) => {
            const label = `${format(bucket.start, multiDay ? "dd/MM 'às' HH:mm" : 'HH:mm', { locale: ptBR })}: ${bucket.collections.toLocaleString('pt-BR')} ${bucket.collections === 1 ? 'coleta' : 'coletas'}`
            return (
              <div key={bucket.start.getTime()} className="group flex h-full flex-1 items-end" title={label}>
                {bucket.collections > 0 ? (
                  <div
                    className="w-full rounded-t-sm bg-primary/70 transition-colors group-hover:bg-primary"
                    style={{ height: `${Math.max(4, (bucket.collections / max) * 100)}%` }}
                  />
                ) : (
                  <div className="h-1 w-full rounded-sm bg-muted" />
                )}
              </div>
            )
          })}
        </div>
        <div className="mt-1 flex gap-px text-[10px] text-muted-foreground">
          {buckets.map((bucket, index) => (
            <div key={bucket.start.getTime()} className="flex-1 overflow-visible whitespace-nowrap">
              {index % labelEvery === 0 ? format(bucket.start, multiDay ? 'dd/MM' : 'HH:mm', { locale: ptBR }) : ''}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

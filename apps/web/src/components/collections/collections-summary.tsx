import { Card, CardContent } from '@/components/ui/card'
import { RatingBadge } from '@/components/metrics/rating-badge'
import { coverage } from '@/lib/collections'
import { formatMetric, rateMetric } from '@/lib/metrics'
import { cn } from '@/lib/utils'
import type { RecentCollectionsResponse } from '@/types/api'

const number = (value: number) => value.toLocaleString('pt-BR')

interface CollectionsSummaryProps {
  summary: RecentCollectionsResponse['summary']
  hours: number
}

export function CollectionsSummary({ summary, hours }: CollectionsSummaryProps) {
  const share = coverage(summary.channels_collected, summary.channels_active)
  const missing = Math.max(0, summary.channels_active - summary.channels_collected)

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card>
        <CardContent className="space-y-1 p-4">
          <p className="text-sm text-muted-foreground">Coletas</p>
          <p className="text-2xl font-semibold tabular-nums">{number(summary.collections)}</p>
          <p className="text-xs text-muted-foreground">
            nas últimas {hours === 168 ? '7 dias' : `${hours} horas`}, média de{' '}
            {number(Math.round(summary.collections / hours))} por hora
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1 p-4">
          <p className="text-sm text-muted-foreground">Canais coletados</p>
          <p className="text-2xl font-semibold tabular-nums">
            {number(summary.channels_collected)}
            <span className="text-base font-normal text-muted-foreground"> de {number(summary.channels_active)} ativos</span>
          </p>
          <p className={cn('text-xs', missing > 0 ? 'text-warn' : 'text-muted-foreground')}>
            {share === null ? 'Nenhum canal ativo com esses filtros' : missing > 0 ? `${share}% · ${number(missing)} sem nenhuma coleta` : 'Todos os ativos foram coletados'}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1 p-4">
          <p className="text-sm text-muted-foreground">Score médio</p>
          <div className="flex items-center gap-2">
            <p className="text-2xl font-semibold tabular-nums">{formatMetric('score', summary.avg_score)}</p>
            <RatingBadge rating={rateMetric('score', summary.avg_score)} compact />
          </div>
          <p className="text-xs text-muted-foreground">média simples de todas as coletas da janela</p>
        </CardContent>
      </Card>
    </div>
  )
}

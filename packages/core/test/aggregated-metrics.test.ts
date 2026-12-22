import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { GetChannelSnapshotsUseCase } from '../src/usecases/metrics/get-channel-snapshots-use-case'
import { GetMetricsSeriesUseCase } from '../src/usecases/metrics/get-metrics-series-use-case'
import { GetChannelRankingUseCase } from '../src/usecases/metrics/get-channel-ranking-use-case'
import {
  GetAllChannelsMetricsGroupedUseCase,
  GROUPED_METRICS_MAX_ROWS,
  TooManyMetricsRows,
} from '../src/usecases/metrics/get-all-channels-metrics-grouped-use-case'

function setup(rows: unknown[] = []) {
  const calls: Array<{ sql: string; params: unknown[] }> = []
  const repository = {
    query: async (sql: string, params: unknown[]) => {
      calls.push({ sql, params })
      return rows
    },
  }
  return { repository: repository as never, calls }
}

describe('GetChannelSnapshotsUseCase', () => {
  it('uses 30, 7 and 14 day windows that end on the given day, with optional filters', async () => {
    const { repository, calls } = setup()
    await new GetChannelSnapshotsUseCase(repository).execute({ endDate: '2026-12-21', theme: 'auto', providerId: 'prov-1' })

    assert.deepEqual(
      calls[0].params.slice(0, 4).map((d) => (d as Date).toISOString()),
      ['2026-11-22T00:00:00.000Z', '2026-12-21T23:59:59.999Z', '2026-12-15T00:00:00.000Z', '2026-12-08T00:00:00.000Z']
    )
    assert.match(calls[0].sql, /c\.theme = \$5\s+AND c\.provider_id = \$6/)
    assert.deepEqual(calls[0].params.slice(4), ['auto', 'prov-1'])
  })
})

describe('GetMetricsSeriesUseCase', () => {
  it('filters by the requested groups', async () => {
    const { repository, calls } = setup()
    await new GetMetricsSeriesUseCase(repository).execute({
      groupBy: 'theme',
      period: 'daily',
      startDate: '2026-12-01',
      endDate: '2026-12-21',
      ids: ['a', 'b'],
    })
    assert.match(calls[0].sql, /c\.theme = ANY\(\$3::text\[\]\)/)
    assert.deepEqual(calls[0].params[2], ['a', 'b'])
  })

  it('refuses a series for every channel', async () => {
    const { repository, calls } = setup()
    await assert.rejects(
      new GetMetricsSeriesUseCase(repository).execute({ groupBy: 'channel', period: 'daily', startDate: '2026-12-01' })
    )
    assert.equal(calls.length, 0)
  })
})

describe('GetChannelRankingUseCase', () => {
  const rows = (scores: number[]) => scores.map((avg_score, i) => ({ channel_id: `c${i}`, channel_name: `Site ${i}`, avg_score }))
  const run = (scores: number[]) =>
    new GetChannelRankingUseCase(setup(rows(scores)).repository).execute({ period: 'daily', startDate: '2026-12-01' })

  it('returns the best and the worst, with the distance to the average', async () => {
    const ranking = await run([100, 90, 80, 50, 40, 30, 30])
    assert.deepEqual(ranking.top.map((c) => c.channel_id), ['c0', 'c1', 'c2'])
    assert.deepEqual(ranking.bottom.map((c) => c.channel_id), ['c6', 'c5', 'c4'])
    assert.equal(ranking.overall_average, 60)
    assert.equal(ranking.top[0].diff_from_average, 40)
  })

  it('never lists a channel twice and needs at least two', async () => {
    assert.deepEqual((await run([90, 80, 70, 60])).bottom.map((c) => c.channel_id), ['c3'])
    assert.deepEqual(await run([90]), { top: [], bottom: [], overall_average: null })
  })
})

describe('GetAllChannelsMetricsGroupedUseCase', () => {
  const run = (count: number) =>
    new GetAllChannelsMetricsGroupedUseCase(setup(Array(count).fill({})).repository).execute({
      filterPeriodOptions: { period: 'daily' },
    })

  it('refuses ranges with too many rows instead of running out of memory', async () => {
    assert.equal((await run(GROUPED_METRICS_MAX_ROWS)).length, GROUPED_METRICS_MAX_ROWS)
    await assert.rejects(run(GROUPED_METRICS_MAX_ROWS + 1), TooManyMetricsRows)
  })
})

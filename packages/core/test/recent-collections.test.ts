import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { GetRecentCollectionsUseCase } from '../src/usecases/metrics/get-recent-collections-use-case'

type Call = { sql: string; params: unknown[] }

const row = {
  collected_at: new Date('2026-12-21T18:40:00Z'),
  score: 85,
  seo: '92',
  lcp: 3303.4,
  fcp: 1200,
  tbt: 40.5,
  cls: 0.07,
  si: 2500,
  page_id: 'p1',
  page_name: 'Home',
  page_path: '/',
  channel_id: 'c1',
  channel_name: 'Site',
  channel_domain: 'site.com.br',
  channel_link: 'https://site.com.br',
  theme: 'automotive',
  provider_id: null,
  provider_name: null,
}

// Answers each of the four queries by what it selects, like Postgres would (counts and averages as strings)
function setup() {
  const calls: Call[] = []
  const repository = {
    query: async (sql: string, params: unknown[]) => {
      calls.push({ sql, params })
      if (sql.includes('channels_active')) return [{ channels_active: '12' }]
      if (sql.includes('date_trunc')) return [{ hour: new Date('2026-12-21T18:00:00Z'), collections: '3' }]
      if (sql.includes('COUNT(DISTINCT')) return [{ collections: '3', channels_collected: '2', avg_score: '75.63' }]
      return [row]
    },
  }
  return { useCase: new GetRecentCollectionsUseCase(repository as never), calls }
}

const now = new Date('2026-12-21T19:00:00Z')
const find = (calls: Call[], marker: string) => calls.find((c) => c.sql.includes(marker))!

describe('GetRecentCollectionsUseCase', () => {
  it('lists the last 24 hours newest first and maps the rows', async () => {
    const { useCase, calls } = setup()
    const result = await useCase.execute({ now })

    assert.deepEqual(result.window, { start: '2026-12-20T19:00:00.000Z', end: '2026-12-21T19:00:00.000Z', hours: 24 })
    assert.deepEqual(result.summary, { collections: 3, channels_collected: 2, channels_active: 12, avg_score: 75.6 })
    assert.deepEqual(result.per_hour, [{ hour: '2026-12-21T18:00:00.000Z', collections: 3 }])
    assert.equal(result.total, 3)
    assert.equal(result.items[0].collected_at, '2026-12-21T18:40:00.000Z')
    assert.equal(result.items[0].seo, 92)
    assert.equal(result.items[0].provider_name, null)

    const list = find(calls, 'LIMIT')
    assert.match(list.sql, /ORDER BY m\.time DESC, m\.id DESC/)
    assert.deepEqual(list.params, [new Date('2026-12-20T19:00:00Z'), now, 50, 0])
  })

  it('applies theme, provider and search to every query, numbering the placeholders', async () => {
    const { useCase, calls } = setup()
    await useCase.execute({ now, theme: 'automotive', providerId: 'prov-1', search: ' toyota ', order: 'asc', limit: 20, offset: 40 })

    const list = find(calls, 'LIMIT')
    assert.match(list.sql, /c\.theme = \$3 AND c\.provider_id = \$4 AND \(c\.name ILIKE \$5 OR c\.domain ILIKE \$5\)/)
    assert.match(list.sql, /ORDER BY m\.time ASC, m\.id ASC\s+LIMIT \$6 OFFSET \$7/)
    assert.deepEqual(list.params.slice(2), ['automotive', 'prov-1', '%toyota%', 20, 40])

    const active = find(calls, 'channels_active')
    assert.match(active.sql, /c\.active = true .* c\.theme = \$1 AND c\.provider_id = \$2 AND \(c\.name ILIKE \$3 OR c\.domain ILIKE \$3\)/)
    assert.deepEqual(active.params, ['automotive', 'prov-1', '%toyota%'])
  })

  it('filters channels without a provider and treats typed wildcards literally', async () => {
    const { useCase, calls } = setup()
    await useCase.execute({ now, providerId: 'none', search: '100%_off' })

    const list = find(calls, 'LIMIT')
    assert.match(list.sql, /c\.provider_id IS NULL/)
    assert.deepEqual(list.params.slice(2, 3), ['%100\\%\\_off%'])
  })

  it('keeps the window and page size inside their limits', async () => {
    const { useCase, calls } = setup()
    const result = await useCase.execute({ now, hours: 1000, limit: 5000, offset: -3 })

    assert.equal(result.window.hours, 168)
    assert.deepEqual(find(calls, 'LIMIT').params.slice(-2), [200, 0])
  })

  it('reports no average when nothing was collected', async () => {
    const repository = {
      query: async (sql: string) => (sql.includes('COUNT(DISTINCT') ? [{ collections: '0', channels_collected: '0', avg_score: null }] : []),
    }
    const result = await new GetRecentCollectionsUseCase(repository as never).execute({ now })
    assert.deepEqual(result.summary, { collections: 0, channels_collected: 0, channels_active: 0, avg_score: null })
    assert.deepEqual(result.items, [])
  })
})

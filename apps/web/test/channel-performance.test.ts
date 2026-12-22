import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { format, subDays } from 'date-fns'
import { buildPageSnapshots, indexChannelSnapshots } from '../src/lib/channel-performance'
import type { PageMetricGrouped } from '../src/types/api'

const day = (daysAgo: number, score: number): PageMetricGrouped => ({
  page_id: 'c1',
  page_name: 'Home',
  page_path: '/',
  period_start: `${format(subDays(new Date(), daysAgo), 'yyyy-MM-dd')}T00:00:00.000Z`,
  avg_score: score,
  avg_seo: 90,
  avg_response_time: '400',
  avg_fcp: 1500,
  avg_si: 3000,
  avg_lcp: 2500,
  avg_tbt: 200,
  avg_cls: 0.05,
})

describe('buildPageSnapshots', () => {
  it('compares the last 7 days with the 7 before and keeps a 30-day trend', () => {
    const rows = [...Array.from({ length: 7 }, (_, i) => day(i + 7, 90)), ...Array.from({ length: 7 }, (_, i) => day(i, 70))]
    const snapshot = buildPageSnapshots(rows).get('c1')!
    assert.equal(snapshot.score, 70)
    assert.equal(snapshot.scoreDelta?.diff, -20)
    assert.equal(snapshot.scoreDelta?.improved, false)
    assert.equal(snapshot.trend.length, 14)
  })
})

describe('indexChannelSnapshots', () => {
  it('indexes the API snapshots by channel and computes the change', () => {
    const base = { lcp: 2500, cls: 0.05, trend: [90, 70] }
    const snapshots = indexChannelSnapshots([
      { channel_id: 'c1', score: 70, previous_score: 90, ...base },
      { channel_id: 'c2', score: 70, previous_score: null, ...base },
    ])
    assert.equal(snapshots.get('c1')?.scoreDelta?.diff, -20)
    assert.equal(snapshots.get('c1')?.scoreDelta?.improved, false)
    assert.deepEqual(snapshots.get('c1')?.trend, [90, 70])
    assert.equal(snapshots.get('c2')?.scoreDelta, null)
  })
})

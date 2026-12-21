import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { collectionSubtitle, coverage, fillHours, groupByHour } from '../src/lib/collections'
import type { RecentCollection } from '../src/types/api'

const item = (collected_at: string, channel_id = 'c1') => ({ collected_at, channel_id }) as RecentCollection

describe('fillHours', () => {
  it('returns every hour of the window and zero for the ones without collections', () => {
    const buckets = fillHours(
      [
        { hour: '2026-12-21T16:00:00.000Z', collections: 4 },
        { hour: '2026-12-21T18:00:00.000Z', collections: 2 },
      ],
      '2026-12-21T15:30:00.000Z',
      '2026-12-21T18:30:00.000Z'
    )
    assert.deepEqual(
      buckets.map((b) => [b.start.toISOString(), b.collections]),
      [
        ['2026-12-21T15:00:00.000Z', 0],
        ['2026-12-21T16:00:00.000Z', 4],
        ['2026-12-21T17:00:00.000Z', 0],
        ['2026-12-21T18:00:00.000Z', 2],
      ]
    )
  })

  it('has 25 buckets for a 24 hour window that does not start on the hour', () => {
    assert.equal(fillHours([], '2026-12-20T18:42:00.000Z', '2026-12-21T18:42:00.000Z').length, 25)
  })
})

describe('groupByHour', () => {
  it('groups consecutive collections of the same hour and keeps the order', () => {
    const groups = groupByHour([
      item('2026-12-21T18:40:00.000Z', 'a'),
      item('2026-12-21T18:05:00.000Z', 'b'),
      item('2026-12-21T17:59:59.000Z', 'c'),
    ])
    assert.deepEqual(groups.map((g) => g.items.map((i) => i.channel_id)), [['a', 'b'], ['c']])
    assert.ok(groups[0].start.getTime() > groups[1].start.getTime())
  })

  it('works the same oldest first', () => {
    const groups = groupByHour([item('2026-12-21T17:10:00.000Z'), item('2026-12-21T18:01:00.000Z'), item('2026-12-21T18:02:00.000Z')])
    assert.deepEqual(groups.map((g) => g.items.length), [1, 2])
  })

  it('returns nothing for an empty list', () => {
    assert.deepEqual(groupByHour([]), [])
  })
})

describe('collectionSubtitle', () => {
  const base = { channel_name: 'Kampai Toyota', channel_domain: 'kampaitoyota.com.br', page_name: 'Home', page_path: '/' }

  it('shows the domain when the name is something else', () => {
    assert.equal(collectionSubtitle(base), 'kampaitoyota.com.br')
  })

  it('hides the domain when the name already is the domain', () => {
    assert.equal(collectionSubtitle({ ...base, channel_name: 'tecar.com.br', channel_domain: 'tecar.com.br' }), null)
    assert.equal(collectionSubtitle({ ...base, channel_name: 'https://www.Tecar.com.br/', channel_domain: 'tecar.com.br' }), null)
  })

  it('adds the page when it is not the home', () => {
    assert.equal(collectionSubtitle({ ...base, page_name: 'Seminovos', page_path: '/seminovos' }), 'kampaitoyota.com.br · Seminovos')
    assert.equal(collectionSubtitle({ ...base, channel_name: 'tecar.com.br', channel_domain: 'tecar.com.br', page_name: '', page_path: '/ofertas' }), '/ofertas')
  })
})

describe('coverage', () => {
  it('is the share of active channels collected, capped at 100', () => {
    assert.equal(coverage(184, 228), 81)
    assert.equal(coverage(230, 228), 100)
    assert.equal(coverage(0, 0), null)
  })
})

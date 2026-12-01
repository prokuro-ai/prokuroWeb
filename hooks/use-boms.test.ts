import { describe, expect, it } from 'vitest'
import { hasPendingLookups, pendingBomIds } from '@/hooks/use-boms'
import type { BomSummary } from '@/lib/types'

function bom(partial: Partial<BomSummary>): BomSummary {
  return {
    id: 'b1',
    name: 'Board',
    filename: 'board.csv',
    uploadedAt: '2026-12-01T00:00:00Z',
    version: 1,
    lineCount: 10,
    atRiskCount: 0,
    overallRiskScore: 0,
    ...partial,
  }
}

describe('hasPendingLookups', () => {
  it('is true when any BOM still has pending enrichment', () => {
    expect(hasPendingLookups([bom({ pendingCount: 3 })])).toBe(true)
    expect(
      hasPendingLookups([bom({ pendingCount: 0 }), bom({ id: 'b2', pendingCount: 1 })]),
    ).toBe(true)
  })

  it('is false when every BOM is settled or missing pendingCount', () => {
    expect(hasPendingLookups([])).toBe(false)
    expect(hasPendingLookups([bom({})])).toBe(false)
    expect(hasPendingLookups([bom({ pendingCount: 0 })])).toBe(false)
  })
})

describe('pendingBomIds', () => {
  it('returns only pending BOM ids, capped for refresh batching', () => {
    const boms = [
      bom({ id: 'a', pendingCount: 2 }),
      bom({ id: 'b', pendingCount: 0 }),
      bom({ id: 'c', pendingCount: 9 }),
      bom({ id: 'd', pendingCount: 1 }),
    ]
    expect(pendingBomIds(boms, 2)).toEqual(['a', 'c'])
    expect(pendingBomIds(boms)).toEqual(['a', 'c', 'd'])
  })
})

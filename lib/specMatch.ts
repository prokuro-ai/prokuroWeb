import { money } from '@/lib/purchaseDisplay'

export type SpecMatchSpec = { name: string; value: string }

export type SpecMatchCost = { kind: 'saves' | 'more'; amount: number }

export type SpecMatch = {
  mpn: string
  specs: SpecMatchSpec[]
  cost?: SpecMatchCost | null
}

/** A missing or equal price is a blank, never $0. */
export function specMatchCostLabel(cost: SpecMatch['cost']): string | null {
  if (!cost || (cost.kind !== 'saves' && cost.kind !== 'more')) return null
  if (!Number.isFinite(cost.amount) || cost.amount <= 0) return null
  const priced = money(cost.amount)
  if (priced === '—') return null
  return cost.kind === 'saves' ? `Saves ${priced}` : `Costs ${priced} more`
}

export function isSpecMatch(value: unknown): value is SpecMatch {
  if (!value || typeof value !== 'object') return false
  const row = value as SpecMatch
  if (typeof row.mpn !== 'string' || !row.mpn.trim()) return false
  if (!Array.isArray(row.specs)) return false
  return row.specs.every(
    (spec) =>
      !!spec &&
      typeof spec === 'object' &&
      typeof spec.name === 'string' &&
      typeof spec.value === 'string',
  )
}

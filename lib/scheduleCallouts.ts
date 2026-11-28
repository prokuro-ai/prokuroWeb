/**
 * Plain-language schedule notes for sourcing/cart.
 * Lead-vs-date only when stock cannot cover qty (same rule as gateway scoring).
 */

export function cartLeadMissesNeedBy(input: {
  needBy: string | null | undefined
  leadDays: number | null | undefined
  availableQty: number | null | undefined
  quantity: number
}): boolean {
  const needBy = input.needBy?.trim()
  const days = input.leadDays
  if (!needBy || days == null || days < 0) return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(needBy)) return false
  const qty = input.quantity
  if (qty > 0 && (input.availableQty ?? 0) >= qty) return false
  const need = new Date(`${needBy}T00:00:00Z`)
  if (Number.isNaN(need.getTime())) return false
  const arrives = new Date()
  arrives.setUTCHours(0, 0, 0, 0)
  arrives.setUTCDate(arrives.getUTCDate() + days)
  return arrives.getTime() > need.getTime()
}

/** Buyer-facing schedule lines for a cart row. Empty when nothing urgent. */
export function cartScheduleCallouts(input: {
  needBy: string | null | undefined
  leadDays: number | null | undefined
  availableQty: number | null | undefined
  quantity: number
}): string[] {
  const notes: string[] = []
  const needBy = input.needBy?.trim() || null
  const avail = input.availableQty
  const qty = input.quantity

  if (cartLeadMissesNeedBy(input) && needBy) {
    notes.push(`Won't make ${needBy}`)
  }
  if (avail != null && qty > 0 && avail < qty) {
    notes.push(`Only ${avail.toLocaleString()} in stock for ${qty.toLocaleString()}`)
  }
  return notes
}

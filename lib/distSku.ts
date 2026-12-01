/** Digi-Key-style catalog numbers end in -ND / -1-ND / -6-ND (e.g. XC2756CT-ND). */
export function looksLikeDistSku(mpn: string | null | undefined): boolean {
  if (!mpn) return false
  const s = mpn.trim().toUpperCase()
  if (!s) return false
  if (s.endsWith('-ND')) return true
  // Pattern: starts with 3+ digits immediately followed by a dash (490-1318-1-ND).
  const digitRun = s.match(/^\d+/)?.[0]?.length ?? 0
  return digitRun >= 3 && s.charAt(digitRun) === '-'
}

/** Buyer-facing; never name a distributor. */
export const DIST_SKU_LINE_WARNING =
  'Looks like a distributor SKU, not a manufacturer part number.'

/** Digi-Key-style catalog numbers end in -ND (e.g. XC2756CT-ND, 490-1318-1-ND). */
export function looksLikeDistSku(mpn: string | null | undefined): boolean {
  if (!mpn) return false
  const s = mpn.trim().toUpperCase()
  if (!s) return false
  // Digit+dash alone is too broad (TE 1587940-1 and similar manufacturer PNs).
  return s.endsWith('-ND')
}

/** Buyer-facing; never name a distributor. */
export const DIST_SKU_LINE_WARNING =
  'Looks like a distributor SKU, not a manufacturer part number.'

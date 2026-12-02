import { buyerJob } from '@/lib/buyerJob'
import { MPN_LIKE } from '@/lib/cart'
import { briefAlternate } from '@/lib/decision'
import type { AnalyzedLine } from '@/lib/types'

/** Lines a buyer cannot (or should not) keep buying as-is. */
export function lineNeedsAlternate(line: AnalyzedLine): boolean {
  const job = buyerJob(line)
  return job === 'cant_buy' || job === 'obsolete' || job === 'unmatched'
}

/** AML + brief alternates, de-duped, MPN-shaped only. */
export function lineAmlAlternates(line: AnalyzedLine): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const push = (raw: string | null | undefined) => {
    const mpn = raw?.trim() ?? ''
    if (!mpn || !MPN_LIKE.test(mpn)) return
    const key = mpn.toUpperCase()
    if (seen.has(key)) return
    seen.add(key)
    out.push(mpn)
  }
  for (const mpn of line.aml_candidates) push(mpn)
  push(briefAlternate(line))
  return out
}

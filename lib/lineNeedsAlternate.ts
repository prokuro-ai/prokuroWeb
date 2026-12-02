import { isUsableAlternateMpn } from '@/lib/cart'
import { briefAlternate } from '@/lib/decision'
import type { AnalyzedLine } from '@/lib/types'

/**
 * True only when this MPN cannot (or must not) be purchased as-is.
 * Long factory lead with stock is still buyable — do not push "Buy an alternate instead".
 */
export function lineNeedsAlternate(line: AnalyzedLine): boolean {
  const life = line.lifecycle_status?.toLowerCase() ?? ''
  const avail = line.availability_status?.toLowerCase() ?? ''
  const match = line.match_status?.toLowerCase() ?? ''
  if (match === 'none' || avail === 'nomatch') return true
  if (life === 'eol' || life === 'discontinued' || life === 'nrnd') return true
  if (avail === 'outofstock') return true
  return false
}

function pushMpn(out: string[], seen: Set<string>, raw: string | null | undefined) {
  const mpn = raw?.trim() ?? ''
  if (!isUsableAlternateMpn(mpn)) return
  const key = mpn.toUpperCase()
  if (seen.has(key)) return
  seen.add(key)
  out.push(mpn)
}

/** True AML candidates only (uploaded / structured AML). */
export function lineAmlCandidates(line: AnalyzedLine): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const mpn of line.aml_candidates) pushMpn(out, seen, mpn)
  return out
}

/**
 * Brief / description replacements that are not on the AML list.
 * Must not be labeled as AML — Chrome QA caught that lie on AX200098.
 */
export function lineSuggestedReplacements(line: AnalyzedLine): string[] {
  const aml = new Set(lineAmlCandidates(line).map((mpn) => mpn.toUpperCase()))
  const out: string[] = []
  const seen = new Set<string>()
  const brief = briefAlternate(line)
  if (brief && !aml.has(brief.trim().toUpperCase())) {
    pushMpn(out, seen, brief)
  }
  return out
}

/** @deprecated Prefer {@link lineAmlCandidates} + {@link lineSuggestedReplacements}. */
export function lineAmlAlternates(line: AnalyzedLine): string[] {
  const out = lineAmlCandidates(line)
  const seen = new Set(out.map((mpn) => mpn.toUpperCase()))
  for (const mpn of lineSuggestedReplacements(line)) pushMpn(out, seen, mpn)
  return out
}

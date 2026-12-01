import type { AnalyzeResult, AnalyzedLine, RiskLevel } from '@/lib/types'

/** Still resolving against distributor data (poll until cleared). */
export function isPendingLine(line: AnalyzedLine): boolean {
  return lineRiskLevel(line) === 'unknown' && isPendingStatus(line)
}

function isPendingStatus(line: AnalyzedLine): boolean {
  const avail = line.availability_status?.toLowerCase() ?? ''
  const match = line.match_status?.toLowerCase() ?? ''
  return avail === 'pending' || match === 'pending'
}

export function hasPendingLines(result: AnalyzeResult): boolean {
  return result.lines.some(isPendingLine)
}

export function pendingLineCount(result: AnalyzeResult): number {
  return result.lines.filter(isPendingLine).length
}

/**
 * Pending lines score `unknown`, same as a resolved catalog miss. A buyer reads
 * those as opposite things, so they never share the "Unmatched" wording.
 */
export const PENDING_LABEL = 'Checking'

/** Sentence form of {@link PENDING_LABEL}, e.g. "3 still looking up". */
export function stillLookingUpLabel(count: number): string {
  return `${count.toLocaleString()} still looking up`
}

/** `pendingCount` is a subset of `unknownCount`. The rest are resolved misses. */
export function accountUnscored(
  boms: { unknownCount?: number; pendingCount?: number }[],
): { pending: number; noMatch: number } {
  const unknown = boms.reduce((sum, bom) => sum + (bom.unknownCount ?? 0), 0)
  const pending = boms.reduce((sum, bom) => sum + (bom.pendingCount ?? 0), 0)
  const pendingClamped = Math.min(Math.max(pending, 0), unknown)
  return { pending: pendingClamped, noMatch: unknown - pendingClamped }
}

/** Poll while enrichment is pending. Briefs are filled by the gateway (heuristic/Bedrock). */
export function shouldPollBom(result: AnalyzeResult): boolean {
  return hasPendingLines(result)
}

type RiskPresentation = {
  label: string
  row: string
  rail: string
  bar: string
  text: string
  pill: string
  panel: string
  fill: number
  muted?: boolean
}

export const RISK_PRESENTATION: Record<RiskLevel, RiskPresentation> = {
  red: {
    label: 'Critical',
    row: 'bg-[rgb(198_32_38_/_4%)] hover:bg-[rgb(198_32_38_/_7%)]',
    rail: 'shadow-[inset_3px_0_0_#c62026]',
    bar: 'bg-[#c62026]',
    text: 'text-[#c62026]',
    pill: 'bg-[#c62026]/10 text-[#c62026]',
    panel: 'bg-[#f4f6f9]',
    fill: 91,
  },
  yellow: {
    label: 'Watch',
    row: 'bg-[rgb(162_90_5_/_5%)] hover:bg-[rgb(162_90_5_/_8%)]',
    rail: 'shadow-[inset_3px_0_0_#a25a05]',
    bar: 'bg-[#a25a05]',
    text: 'text-[#a25a05]',
    pill: 'bg-[#a25a05]/10 text-[#a25a05]',
    panel: 'bg-[#f4f6f9]',
    fill: 55,
  },
  green: {
    label: 'Clear',
    row: '',
    rail: '',
    bar: 'bg-[#167c48]',
    text: 'text-[#167c48]',
    pill: 'bg-[#167c48]/10 text-[#167c48]',
    panel: 'bg-[#f4f6f9]',
    fill: 18,
  },
  unknown: {
    label: 'Unmatched',
    row: '',
    rail: '',
    bar: '',
    text: 'text-slate-500',
    pill: 'text-slate-500',
    panel: 'bg-[#f4f6f9]',
    fill: 0,
    muted: true,
  },
}

export function lineRiskLevel(line: AnalyzedLine): RiskLevel {
  return line.risk_level ?? 'green'
}

export function isAtRisk(line: AnalyzedLine): boolean {
  const level = lineRiskLevel(line)
  return level === 'red' || level === 'yellow'
}

export function lifecycleLabel(status: string): string {
  const s = status?.toLowerCase() ?? ''
  if (s === 'eol' || s === 'discontinued') return 'EOL'
  if (s === 'nrnd') return 'NRND'
  if (s === 'active') return 'Active'
  if (!s || s === 'unknown') return 'Unknown'
  return status
}

export function lifecycleBadge(status: string): string {
  const s = status?.toLowerCase() ?? ''
  if (s === 'eol' || s === 'discontinued') return 'bg-red-100 text-red-700 border border-red-200'
  if (s === 'nrnd') return 'bg-amber-100 text-amber-700 border border-amber-200'
  if (s === 'active') return 'bg-emerald-100 text-emerald-700 border border-emerald-200'
  return 'bg-slate-100 text-slate-500 border border-slate-200'
}

export function lifecycleDot(status: string): string {
  const s = status?.toLowerCase() ?? ''
  if (s === 'eol' || s === 'discontinued') return 'bg-red-500'
  if (s === 'nrnd') return 'bg-amber-500'
  if (s === 'active') return 'bg-emerald-500'
  return 'bg-slate-300'
}

export function leadTimeWeeks(line: AnalyzedLine): number | null {
  return line.factory_lead_days != null ? Math.round(line.factory_lead_days / 7) : null
}

/** Past 26 weeks (182 days). Matches LONG_LEAD_DAYS in the gateway's flagged tally. */
export function isLongLead(line: AnalyzedLine): boolean {
  return line.factory_lead_days != null && line.factory_lead_days > 182
}

/** Stock under the line's build quantity (`quantity`). Matches gateway scoring. */
export function stockBelowBuildQty(line: AnalyzedLine): boolean {
  const qty = line.quantity
  if (qty == null || qty <= 0) return false
  return line.total_avail < qty
}

/**
 * Factory lead would arrive after need-by, and stock cannot cover the line.
 * Matches gateway scoring (in-stock coverage skips this flag).
 */
export function leadMissesNeedBy(line: AnalyzedLine): boolean {
  const qty = line.quantity
  if (qty != null && qty > 0 && line.total_avail >= qty) return false
  const needBy = line.need_by?.trim()
  const days = line.factory_lead_days
  if (!needBy || days == null || days < 0) return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(needBy)) return false
  const need = new Date(`${needBy}T00:00:00Z`)
  if (Number.isNaN(need.getTime())) return false
  const arrives = new Date()
  arrives.setUTCHours(0, 0, 0, 0)
  arrives.setUTCDate(arrives.getUTCDate() + days)
  return arrives.getTime() > need.getTime()
}

export function tariffLabel(line: AnalyzedLine): string {
  return line.total_duty_pct != null && line.total_duty_pct > 0 ? `${line.total_duty_pct}%` : '-'
}

export type BomBand = 'Critical' | 'Watch' | 'Clear' | 'Unknown'

type PortfolioBadge = { label: string; cls: string; dot: string | null }

const PORTFOLIO_BADGE: Record<BomBand, PortfolioBadge> = {
  Critical: { label: 'Critical', cls: 'bg-mk-red/10 text-mk-red', dot: 'bg-mk-red' },
  Watch: { label: 'Watch', cls: 'bg-mk-amber/10 text-mk-amber', dot: 'bg-mk-amber' },
  Clear: { label: 'Clear', cls: 'bg-mk-green/10 text-mk-green', dot: 'bg-mk-green' },
  // Summary counts cannot separate "still looking up" from "no catalog match",
  // so the BOM-level word has to cover both until the API splits them.
  Unknown: { label: 'Unscored', cls: 'text-mk-ink-subtle', dot: null },
}

export const PENDING_BADGE: PortfolioBadge = {
  label: PENDING_LABEL,
  cls: 'text-mk-ink-subtle',
  dot: null,
}

export const BOM_BAND_LABEL: Record<BomBand, string> = {
  Critical: 'Critical',
  Watch: 'Watch',
  Clear: 'Clear',
  Unknown: 'Unscored',
}

export function parseBomBand(value: string | undefined): BomBand {
  if (value === 'Critical' || value === 'Watch' || value === 'Clear' || value === 'Unknown') {
    return value
  }
  return 'Clear'
}

export function bomRiskBand(bom: {
  riskBand?: string
  overallRiskScore: number
  atRiskCount: number
  unknownCount?: number
}): BomBand {
  if (bom.riskBand) return parseBomBand(bom.riskBand)
  // Legacy summaries saved before risk_band existed.
  if (bom.atRiskCount > 0) {
    return bom.overallRiskScore >= 5 ? 'Critical' : 'Watch'
  }
  if ((bom.unknownCount ?? 0) > 0) return 'Unknown'
  return 'Clear'
}

export function portfolioBadgeFromSummary(summary: {
  red_count?: number
  yellow_count?: number
  unknown_count?: number
}) {
  const band: BomBand =
    (summary.red_count ?? 0) > 0
      ? 'Critical'
      : (summary.yellow_count ?? 0) > 0
        ? 'Watch'
        : (summary.unknown_count ?? 0) > 0
          ? 'Unknown'
          : 'Clear'
  return PORTFOLIO_BADGE[band]
}

/**
 * Header line under the BOM title. Blank-MPN boards must not read as "Clear /
 * nothing needs a call" — that looks clean when the file is useless.
 */
export function bomCallHeadline(result: AnalyzeResult): string {
  const flagged = (result.summary.red_count ?? 0) + (result.summary.yellow_count ?? 0)
  const pending = pendingLineCount(result)
  const withMpn = result.lines.filter((line) => Boolean(line.mpn?.trim())).length
  if (result.lines.length > 0 && withMpn === 0) {
    return 'No part numbers'
  }
  if (flagged > 0) {
    return `${flagged} part${flagged === 1 ? '' : 's'} need a call`
  }
  if (pending > 0) {
    return stillLookingUpLabel(pending)
  }
  return 'Nothing needs a call'
}

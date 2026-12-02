'use client'

import { appTextBtn } from '@/components/app/chrome'
import {
  buildLineDecision,
  thisWeekCostNote,
  thisWeekNextAction,
  whyThisScore,
} from '@/lib/decision'
import { DIST_SKU_LINE_WARNING, looksLikeDistSku } from '@/lib/distSku'
import {
  lineAmlCandidates,
  lineNeedsAlternate,
  lineSuggestedReplacements,
} from '@/lib/lineNeedsAlternate'
import { specMatchCostLabel, type SpecMatch } from '@/lib/specMatch'
import type { AnalyzedLine } from '@/lib/types'

function AlternateRow({
  mpn,
  note,
  onUse,
}: {
  mpn: string
  note: string
  onUse?: (mpn: string) => void
}) {
  return (
    <div className="mt-1.5">
      <p className="text-[13px] leading-relaxed text-mk-ink">{mpn}</p>
      <p className="mt-1 text-[12px] leading-relaxed text-mk-ink-subtle">{note}</p>
      {onUse ? (
        <button type="button" className={`${appTextBtn} mt-1.5`} onClick={() => onUse(mpn)}>
          {`Use ${mpn}`}
        </button>
      ) : null}
    </div>
  )
}

function MatchRows({
  matches,
  onUse,
}: {
  matches: SpecMatch[]
  onUse?: (mpn: string) => void
}) {
  return (
    <>
      {matches.map((match) => {
        const specs = match.specs
          .map((spec) => spec.value.trim())
          .filter(Boolean)
          .join(' · ')
        const cost = specMatchCostLabel(match.cost)
        return (
          <div key={match.mpn} className="mt-1.5">
            <p className="text-[13px] leading-relaxed text-mk-ink">{match.mpn}</p>
            {specs ? (
              <p className="mt-1.5 text-[13px] leading-relaxed text-mk-ink-subtle">{specs}</p>
            ) : null}
            {cost ? (
              <p className="mt-1.5 text-[13px] leading-relaxed text-mk-ink-subtle">{cost}</p>
            ) : null}
            {onUse ? (
              <button type="button" className={`${appTextBtn} mt-1.5`} onClick={() => onUse(match.mpn)}>
                {`Use ${match.mpn}`}
              </button>
            ) : null}
          </div>
        )
      })}
    </>
  )
}

function dedupeMatches(matches: SpecMatch[]): SpecMatch[] {
  const seen = new Set<string>()
  const out: SpecMatch[] = []
  for (const match of matches) {
    const key = match.mpn.trim().toUpperCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(match)
  }
  return out
}

export default function LineDetail({
  line,
  matches = [],
  matchesLoading = false,
  onUse,
}: {
  line: AnalyzedLine
  matches?: SpecMatch[]
  matchesLoading?: boolean
  onUse?: (mpn: string) => void
}) {
  const decision = buildLineDecision(line)
  const needsAlternate = lineNeedsAlternate(line)
  const currentMpn = line.mpn?.trim().toUpperCase() ?? ''
  const amlParts = lineAmlCandidates(line).filter((mpn) => mpn.trim().toUpperCase() !== currentMpn)
  const suggestedParts = lineSuggestedReplacements(line).filter(
    (mpn) => mpn.trim().toUpperCase() !== currentMpn,
  )
  const usableMatches = dedupeMatches(
    matches.filter((match) => match.mpn.trim().toUpperCase() !== currentMpn),
  )
  const matchMpns = new Set(usableMatches.map((match) => match.mpn.trim().toUpperCase()))
  const amlOnly = amlParts.filter((mpn) => !matchMpns.has(mpn.toUpperCase()))
  const suggestedOnly = suggestedParts.filter((mpn) => !matchMpns.has(mpn.toUpperCase()))
  const hasAmlOrSuggested = amlOnly.length > 0 || suggestedOnly.length > 0
  const hasActionable = hasAmlOrSuggested || usableMatches.length > 0

  const alternateBlock = (
    <div className="space-y-4">
      {needsAlternate ? <p className="mk-eyebrow">Buy an alternate instead</p> : null}

      {needsAlternate && !hasActionable && matchesLoading ? (
        <p className="text-[13px] leading-relaxed text-mk-ink-muted">Looking up substitutes…</p>
      ) : null}
      {needsAlternate && !hasActionable && !matchesLoading ? (
        <p className="text-[13px] leading-relaxed text-mk-ink-muted">
          No substitute surfaced for this line. Confirm an AML part with engineering or dual-source before the next buy.
        </p>
      ) : null}

      {(amlOnly.length > 0 || (!needsAlternate && !hasActionable && suggestedOnly.length === 0 && usableMatches.length === 0)) && (
        <div>
          <p className="mk-eyebrow">Alternates from your AML</p>
          {amlOnly.length === 0 ? (
            <p className="mt-1.5 text-[13px] text-mk-ink-subtle">{decision.recommendedAlternateNote}</p>
          ) : (
            amlOnly.map((mpn) => (
              <AlternateRow key={`aml-${mpn}`} mpn={mpn} note="Listed on your AML" onUse={onUse} />
            ))
          )}
        </div>
      )}

      {suggestedOnly.length > 0 ? (
        <div>
          {!needsAlternate ? <p className="mk-eyebrow">Suggested replacement</p> : null}
          {suggestedOnly.map((mpn) => (
            <AlternateRow key={`sug-${mpn}`} mpn={mpn} note="Suggested replacement" onUse={onUse} />
          ))}
        </div>
      ) : null}

      {usableMatches.length > 0 ? (
        <div>
          <p className="mk-eyebrow">Listed substitutes</p>
          <MatchRows matches={usableMatches} onUse={onUse} />
        </div>
      ) : null}

      {hasActionable ? (
        <p className="text-[12px] leading-relaxed text-mk-ink-subtle">
          Confirm footprint, firmware, and qualification before swapping.
          {usableMatches.length > 0 ? ' Listed substitutes are not AML-approved.' : ''}
        </p>
      ) : null}
    </div>
  )

  return (
    <div className="min-w-0 space-y-4">
      {looksLikeDistSku(line.mpn) ? (
        <p className="text-[13px] leading-relaxed text-mk-amber">{DIST_SKU_LINE_WARNING}</p>
      ) : null}

      {needsAlternate ? alternateBlock : null}

      <div>
        <p className="mk-eyebrow">Why this score</p>
        <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-mk-ink">
          {whyThisScore(line)}
        </p>
      </div>

      <div>
        <p className="mk-eyebrow">This week</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-mk-ink">{thisWeekNextAction(line)}</p>
        <p className="mt-2 text-[12px] leading-relaxed text-mk-ink-muted">{thisWeekCostNote(line)}</p>
      </div>

      {!needsAlternate ? alternateBlock : null}

      {(line.hts_code ||
        line.tariff_notes ||
        line.entity_list_notes ||
        line.tariff_disclaimer) && (
        <div className="space-y-1 border-t border-mk-line/60 pt-4 text-[12px] leading-relaxed text-mk-ink-muted">
          {line.hts_code ? (
            <p>
              HTS {line.hts_code}
              {line.country_of_origin ? ` · COO ${line.country_of_origin}` : ''}
              {line.total_duty_pct != null && line.total_duty_pct > 0
                ? ` · estimated duty ${line.total_duty_pct}%`
                : ''}
            </p>
          ) : null}
          {line.tariff_notes ? <p>{line.tariff_notes}</p> : null}
          {line.entity_list_notes ? <p className="text-mk-red">{line.entity_list_notes}</p> : null}
          {line.tariff_disclaimer ? <p className="text-mk-ink-subtle">{line.tariff_disclaimer}</p> : null}
        </div>
      )}
    </div>
  )
}

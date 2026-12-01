'use client'

import { appTextBtn } from '@/components/app/chrome'
import {
  briefAlternate,
  buildLineDecision,
  thisWeekCostNote,
  thisWeekNextAction,
  whyThisScore,
} from '@/lib/decision'
import { MPN_LIKE } from '@/lib/cart'
import { DIST_SKU_LINE_WARNING, looksLikeDistSku } from '@/lib/distSku'
import { specMatchCostLabel, type SpecMatch } from '@/lib/specMatch'
import type { AnalyzedLine } from '@/lib/types'

export default function LineDetail({
  line,
  matches = [],
  onUse,
}: {
  line: AnalyzedLine
  matches?: SpecMatch[]
  onUse?: (mpn: string) => void
}) {
  const decision = buildLineDecision(line)
  const suggested = briefAlternate(line)
  const suggestedPart = suggested && MPN_LIKE.test(suggested) ? suggested : null

  return (
    <div className="min-w-0 space-y-4">
      {looksLikeDistSku(line.mpn) ? (
        <p className="text-[13px] leading-relaxed text-mk-amber">{DIST_SKU_LINE_WARNING}</p>
      ) : null}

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

      <div>
        <p className="mk-eyebrow">Alternates from your AML</p>
        {suggestedPart ? (
          <p className="mt-1.5 text-[13px] leading-relaxed text-mk-ink">{`Suggested: ${suggestedPart}`}</p>
        ) : null}
        <p className="mt-1.5 text-[13px] text-mk-ink-subtle">{decision.recommendedAlternateNote}</p>
      </div>

      {matches.length > 0 ? (
        <div>
          <p className="mk-eyebrow">Same published specs</p>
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
        </div>
      ) : null}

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

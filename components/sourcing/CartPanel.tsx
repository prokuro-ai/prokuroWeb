'use client'

import { useState, type ReactNode } from 'react'
import { Sparkles, X } from 'lucide-react'
import QtyInput from '@/components/app/QtyInput'
import { appField, appPrimaryBtn, appSheet, appTextBtn } from '@/components/app/chrome'
import { attritionExtra, MAX_ATTRITION_PCT, type CartLine, type Suggestion } from '@/lib/cart'
import { MAX_RUN_LINES, type CartPlanLine, type Tone } from '@/lib/sourcingPlan'
import { buyerMessage, money, statusLabel } from '@/lib/purchaseDisplay'
import { cartScheduleCallouts } from '@/lib/scheduleCallouts'
import { supplierLinkKeyword, supplierSearchUrl, SUPPLIER_LINK_LABEL } from '@/lib/supplierLink'
import type { QuoteLineResult, QuoteResponse } from '@/lib/types'

const PLAN_TONE: Record<Tone, string> = {
  good: 'text-mk-green',
  warn: 'text-mk-amber',
  bad: 'text-mk-red',
  muted: 'text-mk-ink-muted',
}

export type AiNote = { text: string; tone: 'muted' | 'bad' }

function CartQty({ line, onQuantity }: { line: CartLine; onQuantity: (key: string, quantity: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <QtyInput
      label={`Quantity of ${line.mpn}`}
      value={draft ?? String(line.quantity)}
      onChange={(value) => {
        const quantity = Number.parseInt(value, 10)
        if (quantity >= 1) onQuantity(line.key, quantity)
        setDraft(quantity >= 1 ? null : value)
      }}
      onBlur={() => setDraft(null)}
    />
  )
}

function LineAttrition({
  line,
  onAttrition,
}: {
  line: CartLine
  onAttrition: (key: string, ratePercent: number) => void
}) {
  const [pct, setPct] = useState(() =>
    line.attrition_pct != null ? String(line.attrition_pct) : '10',
  )
  const base = line.base_quantity ?? line.quantity
  const appliedPct = line.attrition_pct ?? 0
  const parsed = Number.parseFloat(pct)
  const rate = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, MAX_ATTRITION_PCT) : 0
  const extra = attritionExtra(base, rate)
  const appliedExtra = Math.max(0, line.quantity - base)
  const isApplied = appliedPct > 0 && rate === appliedPct && base + extra === line.quantity
  const canApply = !isApplied && (extra >= 1 || appliedPct > 0)
  const label = isApplied
    ? `Applied (+${appliedExtra.toLocaleString()})`
    : appliedPct > 0
      ? extra >= 1
        ? `Set +${extra.toLocaleString()} spares`
        : 'Remove spares'
      : extra >= 1
        ? `Add ${extra.toLocaleString()} spares`
        : 'Add spares'
  return (
    <label className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-mk-ink-subtle">
      <span className="shrink-0">Attrition %</span>
      <input
        type="text"
        inputMode="decimal"
        aria-label={`Attrition percent for ${line.mpn}`}
        value={pct}
        onChange={(event) => setPct(event.target.value.replace(/[^\d.]/g, ''))}
        className={`${appField} h-7 w-14 px-2 text-[12px] tabular-nums`}
      />
      <button
        type="button"
        disabled={!canApply}
        onClick={() => onAttrition(line.key, rate)}
        className={appTextBtn}
      >
        {label}
      </button>
    </label>
  )
}

export default function CartPanel({
  cart,
  quote,
  quoteStale,
  busy,
  error,
  canWrite,
  writeBlockedNote,
  onQuantity,
  onAttrition,
  onFit,
  onNeedBy,
  onRemove,
  onClear,
  onSource,
  sourcing,
  canSource,
  tooManyLines,
  planView,
  planTotal,
  hasPlan,
  suggestions,
  onAcceptSuggestion,
  onDismissSuggestion,
  onAskAi,
  aiBusy,
  aiNote,
}: {
  cart: CartLine[]
  quote: QuoteResponse | null
  quoteStale: boolean
  busy: 'quote' | 'lookup' | null
  error: string | null
  canWrite: boolean
  writeBlockedNote: ReactNode
  onQuantity: (key: string, quantity: number) => void
  onAttrition: (key: string, ratePercent: number) => void
  onFit: (key: string, fit: string) => void
  onNeedBy: (needBy: string | null) => void
  onRemove: (key: string) => void
  onClear: () => void
  onSource: () => void
  sourcing: boolean
  canSource: boolean
  tooManyLines: boolean
  /** Present while a sourcing plan matches the cart. */
  planView: Map<string, CartPlanLine> | null
  planTotal: { total: number; currency: string } | null
  hasPlan: boolean
  suggestions: Suggestion[]
  onAcceptSuggestion: (suggestion: Suggestion) => void
  onDismissSuggestion: (suggestion: Suggestion) => void
  onAskAi: () => void
  aiBusy: boolean
  aiNote: AiNote | null
}) {
  const priced = new Map<string, QuoteLineResult>()
  if (quote && !quoteStale) {
    for (const line of quote.lines ?? []) priced.set(line.mpn.trim().toUpperCase(), line)
  }
  const totalUnits = cart.reduce((sum, line) => sum + line.quantity, 0)
  const sharedNeedBy =
    cart.length > 0 && cart.every((line) => line.need_by === cart[0]!.need_by)
      ? cart[0]!.need_by ?? ''
      : ''

  return (
    <div className="space-y-4">
      <section className={appSheet} aria-labelledby="cart-heading">
        <div className="border-b border-mk-line px-4 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="cart-heading" className="mk-app-heading text-mk-ink">
              Cart
              <span className="ml-2 text-[13px] font-normal tabular-nums text-mk-ink-subtle">
                {cart.length} {cart.length === 1 ? 'line' : 'lines'} · {totalUnits.toLocaleString()} pcs
              </span>
            </h2>
            {cart.length > 0 ? (
              <button type="button" onClick={onClear} className="text-[12px] text-mk-ink-subtle hover:text-mk-ink">
                Clear
              </button>
            ) : null}
          </div>
          {cart.length > 0 && canWrite ? (
            <label className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-mk-ink-subtle">
              <span className="shrink-0 font-medium text-mk-ink">Need by</span>
              <input
                type="date"
                aria-label="Need by date for this cart"
                value={sharedNeedBy}
                onChange={(event) => onNeedBy(event.target.value || null)}
                className={`${appField} h-8 w-[10.5rem] px-2 text-[12px]`}
              />
              {sharedNeedBy ? (
                <button
                  type="button"
                  onClick={() => onNeedBy(null)}
                  className="text-[12px] text-mk-ink-subtle hover:text-mk-ink"
                >
                  Clear date
                </button>
              ) : (
                <span>Optional. Used for schedule callouts on this cart.</span>
              )}
            </label>
          ) : null}
        </div>

        {cart.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-mk-ink-subtle">
            Nothing here yet. Add parts from your boards, or look up a part number.
          </p>
        ) : (
          <ul className="max-h-[22rem] overflow-y-auto">
            {cart.map((line) => {
              const planned = planView?.get(line.key)
              const quoteLine = priced.get(line.key)
              const price = planned ? undefined : quoteLine
              const short =
                price?.available_quantity != null && price.available_quantity < line.quantity
                  ? price.available_quantity
                  : null
              const scheduleNotes = cartScheduleCallouts({
                needBy: line.need_by,
                leadDays:
                  quoteLine?.lead_time_days ??
                  price?.lead_time_days ??
                  line.factory_lead_days ??
                  null,
                availableQty:
                  quoteLine?.available_quantity ??
                  price?.available_quantity ??
                  line.total_avail ??
                  null,
                quantity: line.quantity,
              })
              // Every cart MPN can open the supplier site; buy happens there, not via Place order.
              const supplierUrl = supplierSearchUrl(
                supplierLinkKeyword({
                  cartMpn: line.mpn,
                  matchedMpn: quoteLine && !quoteLine.error ? quoteLine.matched_mpn : null,
                  planBuyMpn: planned?.buy?.mpn,
                }),
              )
              return (
                <li key={line.key} className="border-b border-mk-line px-4 py-2.5 last:border-b-0">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="mk-data truncate text-mk-ink">{line.mpn}</p>
                      {line.manufacturer || line.description ? (
                        <p className="truncate text-[12px] text-mk-ink-subtle">
                          {[line.manufacturer, line.description].filter(Boolean).join(' · ')}
                        </p>
                      ) : null}
                      {line.need_by || price?.lead_time_days != null ? (
                        <p className="mt-0.5 text-[12px] text-mk-ink-subtle">
                          {[
                            line.need_by ? `Need by ${line.need_by}` : null,
                            price?.lead_time_days != null ? `${price.lead_time_days}d lead` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      ) : null}
                      {scheduleNotes.length > 0 ? (
                        <p className="mt-0.5 text-[12px] text-mk-red">
                          {scheduleNotes.join(' · ')}
                        </p>
                      ) : null}
                      <label className="mt-1.5 flex items-center gap-2 text-[12px] text-mk-ink-subtle">
                        <span className="shrink-0">Package</span>
                        <input
                          type="text"
                          aria-label={`Package of ${line.mpn}`}
                          value={line.fit ?? ''}
                          placeholder="0402 or SOT-23"
                          onChange={(event) => onFit(line.key, event.target.value)}
                          className={`${appField} h-7 w-36 px-2 text-[12px]`}
                        />
                      </label>
                      <LineAttrition line={line} onAttrition={onAttrition} />
                      {supplierUrl ? (
                        <a
                          href={supplierUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-block text-[12px] font-medium text-mk-accent hover:text-mk-accent-hover"
                        >
                          {SUPPLIER_LINK_LABEL}
                        </a>
                      ) : null}
                    </div>
                    <CartQty line={line} onQuantity={onQuantity} />
                    <button
                      type="button"
                      onClick={() => onRemove(line.key)}
                      aria-label={`Remove ${line.mpn}`}
                      className="mt-2 text-mk-ink-subtle hover:text-mk-ink"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                  {planned ? (
                    <p className="mt-1 flex justify-between gap-2 text-[12px] tabular-nums">
                      <span className="min-w-0 truncate">
                        <span className={PLAN_TONE[planned.tone]}>{planned.label}</span>
                        {planned.buy ? (
                          <span className="text-mk-ink-subtle">
                            {' '}
                            · {money(planned.buy.unit_price, planTotal?.currency)} ea
                            {planned.buy.quantity !== line.quantity
                              ? ` · plan buys ${planned.buy.quantity.toLocaleString()}`
                              : ''}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-mk-ink">
                        {planned.buy ? money(planned.buy.total, planTotal?.currency) : '—'}
                      </span>
                    </p>
                  ) : price ? (
                    <p className="mt-1 flex justify-between gap-2 text-[12px] tabular-nums">
                      {price.error ? (
                        <span className="text-mk-red">No price found for this part</span>
                      ) : (
                        <span className={short != null && scheduleNotes.length === 0 ? 'text-mk-red' : 'text-mk-ink-subtle'}>
                          {money(price.unit_price, price.currency ?? quote?.currency)} ea
                          {short != null && scheduleNotes.length === 0
                            ? ` · only ${short.toLocaleString()} in stock`
                            : ''}
                          {price.matched_mpn && price.matched_mpn.toUpperCase() !== line.key
                            ? ` · matched ${price.matched_mpn}`
                            : ''}
                        </span>
                      )}
                      <span className="text-mk-ink">
                        {money(price.extended_price, price.currency ?? quote?.currency)}
                      </span>
                    </p>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}

        <div className="space-y-3 border-t border-mk-line px-4 py-4">
          {planTotal ? (
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] text-mk-ink-muted">Plan total</span>
              <span className="mk-app-heading tabular-nums text-mk-ink">
                {money(planTotal.total, planTotal.currency)}
              </span>
            </p>
          ) : quote && !quoteStale && quote.subtotal != null ? (
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] text-mk-ink-muted">Subtotal</span>
              <span className="mk-app-heading tabular-nums text-mk-ink">
                {money(quote.subtotal, quote.currency)}
              </span>
            </p>
          ) : null}

          {quote && !planTotal ? (
            <p className="text-[12px] text-mk-ink-muted">
              {quoteStale
                ? 'Cart changed since the last price. Price it again.'
                : `${statusLabel(quote.status)}.${
                    buyerMessage(quote.status, quote.message) ? ` ${buyerMessage(quote.status, quote.message)}` : ''
                  }`}
            </p>
          ) : null}

          <div>
            <button type="button" disabled={!canSource} onClick={onSource} className={`${appPrimaryBtn} w-full`}>
              <Sparkles className="h-4 w-4" aria-hidden />
              {sourcing
                ? 'Sourcing…'
                : busy === 'quote'
                  ? 'Finding best prices…'
                  : hasPlan
                    ? 'Source again'
                    : 'Source this cart'}
            </button>
            {tooManyLines ? (
              <p className="mt-1.5 text-[12px] text-mk-red">
                Sourcing takes up to {MAX_RUN_LINES} lines at a time. Remove{' '}
                {(cart.length - MAX_RUN_LINES).toLocaleString()} or split the cart.
              </p>
            ) : cart.length > 0 && canWrite ? (
              <p className="mt-1.5 text-[12px] text-mk-ink-subtle">
                Compares sources, price breaks, packages, and approved alternates for every line. Buy on the supplier
                page for each priced part.
              </p>
            ) : null}
          </div>

          {!canWrite ? <p className="text-[12px] text-mk-ink-subtle">{writeBlockedNote}</p> : null}
          {error ? <p className="text-[12px] text-mk-red">{error}</p> : null}
        </div>
      </section>

      {cart.length > 0 ? (
        <section className={appSheet} aria-labelledby="suggestions-heading">
          <div className="border-b border-mk-line px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 id="suggestions-heading" className="mk-app-heading text-mk-ink">
                Worth adding
              </h2>
              <button
                type="button"
                onClick={onAskAi}
                disabled={aiBusy || !canWrite}
                className={appTextBtn}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                {aiBusy ? 'Thinking…' : 'Ask AI what’s missing'}
              </button>
            </div>
            <p className="mt-0.5 text-[12px] text-mk-ink-subtle">
              Based on what’s in the cart. AI picks are checked for price and stock first.
            </p>
          </div>
          {aiBusy ? (
            <div className="space-y-2 border-b border-mk-line px-4 py-3" role="status" aria-label="Looking for missing parts">
              <div className="h-3 w-2/5 animate-pulse rounded bg-mk-raised" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-mk-raised" />
              <div className="h-3 w-3/5 animate-pulse rounded bg-mk-raised" />
            </div>
          ) : aiNote ? (
            <p
              role="status"
              className={`border-b border-mk-line px-4 py-3 text-[12px] ${
                aiNote.tone === 'bad' ? 'bg-mk-red/5 text-mk-red' : 'text-mk-ink-muted'
              }`}
            >
              {aiNote.text}
            </p>
          ) : suggestions.length === 0 ? (
            <p className="px-4 py-3 text-[12px] text-mk-ink-subtle">
              Nothing to suggest yet. Ask AI to check for parts boards usually need, like decoupling caps, crystals, or
              connectors.
            </p>
          ) : null}
          <ul>
            {suggestions.map((suggestion) => (
              <li key={suggestion.id} className="border-b border-mk-line px-4 py-3 last:border-b-0">
                <p className="mk-eyebrow">{suggestion.source}</p>
                <p className="mt-1 text-[13px] font-medium text-mk-ink">{suggestion.title}</p>
                <p className="mt-0.5 text-[12px] text-mk-ink-muted">{suggestion.detail}</p>
                <div className="mt-2 flex items-center gap-4">
                  <button type="button" onClick={() => onAcceptSuggestion(suggestion)} className={appTextBtn}>
                    {suggestion.add.length === 1
                      ? `Add ${suggestion.add[0].quantity.toLocaleString()} pcs`
                      : `Add ${suggestion.add.length} lines`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissSuggestion(suggestion)}
                    className="text-[12px] text-mk-ink-subtle hover:text-mk-ink"
                  >
                    Not now
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

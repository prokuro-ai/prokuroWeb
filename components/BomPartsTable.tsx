'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { appColHead, appField, appSheet } from '@/components/app/chrome'
import LineDetail from '@/components/app/LineDetail'
import { BomConflictError } from '@/lib/api'
import { leadLabel, lineStatusLabel, riskTone, stockHot, stockLabel } from '@/lib/bomLineDisplay'
import { DIST_SKU_LINE_WARNING, looksLikeDistSku } from '@/lib/distSku'
import { extendedPrice } from '@/lib/linePrice'
import { money } from '@/lib/purchaseDisplay'
import { commitMatchedMpn, useSpecMatches } from '@/lib/specMatchClient'
import {
  isAtRisk,
  isPendingLine,
  leadMissesNeedBy,
  lifecycleLabel,
  lineRiskLevel,
  PENDING_LABEL,
  tariffLabel,
} from '@/lib/risk'
import type { AnalyzedLine } from '@/lib/types'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'red', label: 'Critical' },
  { id: 'yellow', label: 'Watch' },
  { id: 'green', label: 'Clear' },
  { id: 'unknown', label: 'Unmatched' },
  { id: 'pending', label: PENDING_LABEL },
] as const

type FilterId = (typeof FILTERS)[number]['id']

/** Unmatched means enrichment answered and found nothing — pending lines are their own bucket. */
function matchesFilter(line: AnalyzedLine, filter: FilterId): boolean {
  if (filter === 'all') return true
  if (filter === 'pending') return isPendingLine(line)
  if (filter === 'unknown') return lineRiskLevel(line) === 'unknown' && !isPendingLine(line)
  return lineRiskLevel(line) === filter
}

const COLS = ['Part', 'Manufacturer', 'Qty', 'Ref', 'Lifecycle', 'Stock', 'Lead', 'Duty', 'Cost', 'Risk'] as const
const COLUMN_COUNT = COLS.length

function OpenLineDetail({
  line,
  lineIndex,
  lines,
  bomId,
  version,
  onCommitted,
  onConflict,
}: {
  line: AnalyzedLine
  lineIndex: number
  lines: AnalyzedLine[]
  bomId?: string
  version?: number
  onCommitted?: (lines: AnalyzedLine[], version: number) => void
  onConflict?: () => void
}) {
  const { matches, loading } = useSpecMatches(line.mpn, line.quantity ?? 0)
  return (
    <LineDetail
      line={line}
      matches={matches}
      matchesLoading={loading}
      onUse={
        bomId != null && version != null && onCommitted
          ? (mpn) => {
              void applyMatchedMpn(bomId, lineIndex, version, mpn, lines, onCommitted, onConflict)
            }
          : undefined
      }
    />
  )
}

async function applyMatchedMpn(
  bomId: string,
  lineIndex: number,
  version: number,
  mpn: string,
  lines: AnalyzedLine[],
  onCommitted: (lines: AnalyzedLine[], version: number) => void,
  onConflict?: () => void,
) {
  try {
    const next = await commitMatchedMpn(bomId, lineIndex, version, mpn, lines)
    onCommitted(next.lines, next.version)
  } catch (error) {
    if (error instanceof BomConflictError) onConflict?.()
  }
}

export default function BomPartsTable({
  lines,
  initialExpanded = null,
  bomId,
  version,
  onCommitted,
  onConflict,
}: {
  lines: AnalyzedLine[]
  initialExpanded?: number | null
  bomId?: string
  version?: number
  onCommitted?: (lines: AnalyzedLine[], version: number) => void
  onConflict?: () => void
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterId>('all')
  const [expanded, setExpanded] = useState<number | null>(initialExpanded)

  useEffect(() => {
    if (initialExpanded == null) return
    setExpanded(initialExpanded)
    requestAnimationFrame(() => {
      document.getElementById(`bom-line-${initialExpanded}`)?.scrollIntoView({ block: 'center' })
    })
  }, [initialExpanded])

  const counts = useMemo(() => {
    const tally: Record<Exclude<FilterId, 'all'>, number> = {
      red: 0,
      yellow: 0,
      green: 0,
      unknown: 0,
      pending: 0,
    }
    for (const line of lines) {
      if (isPendingLine(line)) tally.pending += 1
      else tally[lineRiskLevel(line)] += 1
    }
    return tally
  }, [lines])

  // Polling resolves pending lines, which removes the tab the user is standing on.
  useEffect(() => {
    if (filter === 'pending' && counts.pending === 0) setFilter('all')
  }, [filter, counts.pending])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return lines.filter((line) => {
      if (!matchesFilter(line, filter)) return false
      if (!query) return true
      return [line.mpn, line.manufacturer, line.description, line.refdes]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query))
    })
  }, [lines, search, filter])

  return (
    <div className={appSheet}>
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mk-ink-subtle" aria-hidden />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a part"
            aria-label="Search parts"
            className={`${appField} border-0 border-b border-mk-line bg-transparent pl-5 focus:border-mk-accent`}
          />
        </div>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label="Filter parts">
          {FILTERS.filter((option) => option.id !== 'pending' || counts.pending > 0).map((option) => {
            const count = option.id === 'all' ? lines.length : counts[option.id]
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={`pb-0.5 text-[12px] transition-colors ${
                  filter === option.id
                    ? 'border-b border-mk-ink font-semibold text-mk-ink'
                    : 'text-mk-ink-subtle hover:text-mk-ink'
                }`}
              >
                {option.label}
                <span className="ml-1.5 tabular-nums opacity-60">{count}</span>
              </button>
            )
          })}
        </nav>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-mk-line bg-mk-raised/80">
              {COLS.map((header) => (
                <th
                  key={header}
                  scope="col"
                  className={`${appColHead} whitespace-nowrap px-4 py-3 ${
                    header === 'Qty' || header === 'Stock' || header === 'Lead' || header === 'Duty' || header === 'Cost'
                      ? 'text-right'
                      : ''
                  }`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((line) => {
              const lineIndex = lines.findIndex((item) => item === line)
              const risk = lineRiskLevel(line)
              const life = isPendingLine(line) ? '—' : lifecycleLabel(line.lifecycle_status)
              const duty = isPendingLine(line) ? '—' : tariffLabel(line)
              const cost = extendedPrice(line)
              // Expand any line with risk or tariff/HTS detail so HTS is reachable when duty is "-".
              const expandable =
                isAtRisk(line) ||
                Boolean(line.hts_code) ||
                Boolean(line.tariff_notes) ||
                Boolean(line.entity_list_match)
              const open = expanded === line.row_index
              const detailId = `bom-line-detail-${line.row_index}`
              return (
                <Fragment key={line.row_index}>
                  <tr
                    id={`bom-line-${line.row_index}`}
                    role={expandable ? 'button' : undefined}
                    tabIndex={expandable ? 0 : undefined}
                    aria-expanded={expandable ? open : undefined}
                    aria-controls={expandable ? detailId : undefined}
                    onClick={
                      expandable
                        ? () => setExpanded((current) => (current === line.row_index ? null : line.row_index))
                        : undefined
                    }
                    onKeyDown={
                      expandable
                        ? (event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault()
                              setExpanded((current) => (current === line.row_index ? null : line.row_index))
                            }
                          }
                        : undefined
                    }
                    className={`border-b border-mk-line last:border-b-0 ${
                      expandable ? 'cursor-pointer' : ''
                    } ${open ? 'border-b-0 bg-mk-raised' : 'hover:bg-mk-raised/70'}`}
                  >
                    <td className="max-w-[16rem] px-4 py-2.5">
                      <div className="flex items-start gap-2">
                        {expandable ? (
                          <ChevronDown
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-mk-ink-subtle transition-transform ${
                              open ? 'rotate-180 text-mk-ink' : ''
                            }`}
                            aria-hidden
                          />
                        ) : (
                          <span className="mt-0.5 inline-block h-3.5 w-3.5 shrink-0" aria-hidden />
                        )}
                        <div className="min-w-0">
                          <span className="mk-data block truncate text-mk-ink">{line.mpn || '—'}</span>
                          {looksLikeDistSku(line.mpn) ? (
                            <span className="mt-0.5 block text-[12px] text-mk-amber">
                              {DIST_SKU_LINE_WARNING}
                            </span>
                          ) : null}
                          {line.description ? (
                            <span className="mt-0.5 block truncate text-[12px] text-mk-ink-subtle">
                              {line.description}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[10rem] truncate px-4 py-2.5 text-mk-ink-muted">
                      {line.manufacturer || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-mk-ink-muted">
                      {line.quantity?.toLocaleString() ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-mk-ink-muted">{line.refdes || '—'}</td>
                    <td
                      className={`px-4 py-2.5 ${
                        life === 'EOL' || life === 'NRND' ? 'text-mk-red' : 'text-mk-ink-muted'
                      }`}
                    >
                      {life}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right tabular-nums ${
                        stockHot(line) ? 'text-mk-red' : 'text-mk-ink-muted'
                      }`}
                    >
                      {stockLabel(line)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right tabular-nums ${
                        leadMissesNeedBy(line) ? 'text-mk-red' : 'text-mk-ink-muted'
                      }`}
                    >
                      {leadLabel(line)}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right tabular-nums ${
                        duty !== '-' && duty !== '—' ? 'text-mk-red' : 'text-mk-ink-muted'
                      }`}
                    >
                      {duty}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-mk-ink-muted">
                      {cost == null ? '—' : money(cost)}
                    </td>
                    <td className={`px-4 py-2.5 font-medium ${riskTone(risk)}`}>{lineStatusLabel(line)}</td>
                  </tr>
                  {expandable && open ? (
                    <tr id={detailId}>
                      <td colSpan={COLUMN_COUNT} className="border-b border-mk-line p-0">
                        <div className="bg-mk-raised px-4 py-4 mk:px-5 mk:py-5">
                          <OpenLineDetail
                            line={line}
                            lineIndex={lineIndex}
                            lines={lines}
                            bomId={bomId}
                            version={version}
                            onCommitted={onCommitted}
                            onConflict={onConflict}
                          />
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 ? (
        <div className="flex h-24 items-center justify-center text-[13px] text-mk-ink-subtle">
          No parts match this view.
        </div>
      ) : null}
    </div>
  )
}

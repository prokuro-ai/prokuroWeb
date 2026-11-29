'use client'

import { useMemo, useState } from 'react'
import { appColHead, appSheet, appTextBtn } from '@/components/app/chrome'
import { leadLabel, lineStatusLabel, riskTone, stockHot, stockLabel } from '@/lib/bomLineDisplay'
import { BUYER_JOB_LABEL, BUYER_JOB_ORDER, buyerJob } from '@/lib/buyerJob'
import { decisionHeadline } from '@/lib/decision'
import { plural } from '@/lib/format'
import { extendedPrice } from '@/lib/linePrice'
import { Link } from '@/lib/navigation'
import { money } from '@/lib/purchaseDisplay'
import { isLongLead, leadMissesNeedBy, lifecycleLabel, lineRiskLevel, stillLookingUpLabel } from '@/lib/risk'
import type { FlaggedLineItem } from '@/lib/types'

type GroupBy = 'severity' | 'job' | 'bom'

const GROUP_OPTIONS: { id: GroupBy; label: string }[] = [
  { id: 'severity', label: 'Worst first' },
  { id: 'job', label: 'By job' },
  { id: 'bom', label: 'By BOM' },
]

type Group = { key: string; label: string | null; rows: FlaggedLineItem[] }

function groupCalls(items: FlaggedLineItem[], groupBy: GroupBy): Group[] {
  if (groupBy === 'severity') return [{ key: 'severity', label: null, rows: items }]
  if (groupBy === 'bom') {
    const byBom = new Map<string, FlaggedLineItem[]>()
    for (const item of items) byBom.set(item.bomId, [...(byBom.get(item.bomId) ?? []), item])
    return [...byBom.entries()].map(([id, rows]) => ({ key: id, label: rows[0].bomName, rows }))
  }
  return BUYER_JOB_ORDER.map((job) => ({
    key: job,
    label: BUYER_JOB_LABEL[job],
    rows: items.filter((item) => buyerJob(item.line) === job),
  })).filter((group) => group.rows.length > 0)
}

function CallRow({ item, showBom }: { item: FlaggedLineItem; showBom: boolean }) {
  const { line } = item
  const risk = lineRiskLevel(line)
  const life = lifecycleLabel(line.lifecycle_status)
  const extended = extendedPrice(line)
  const needBy = line.need_by?.trim()
  const missesDate = Boolean(needBy) && leadMissesNeedBy(line)

  return (
    <tr className="border-b border-mk-line last:border-b-0 hover:bg-mk-raised/70">
      <td className="max-w-[18rem] px-4 py-2.5 sm:px-5">
        <Link
          href={`/bom/${encodeURIComponent(item.bomId)}?line=${item.line.row_index}`}
          className="block truncate font-medium text-mk-ink hover:text-mk-accent"
        >
          {decisionHeadline(line)}
        </Link>
        <span className="mt-0.5 block truncate text-[12px] text-mk-ink-subtle">
          {line.mpn || '—'}
          {line.manufacturer ? ` · ${line.manufacturer}` : null}
        </span>
      </td>
      <td className="max-w-[10rem] truncate px-4 py-2.5 text-mk-ink-muted">{showBom ? item.bomName : line.refdes || '—'}</td>
      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-mk-ink">
        {extended == null ? '—' : money(extended)}
      </td>
      <td className={`whitespace-nowrap px-4 py-2.5 tabular-nums ${missesDate ? 'font-medium text-mk-red' : 'text-mk-ink-muted'}`}>
        {missesDate ? `Misses ${needBy}` : needBy || '—'}
      </td>
      <td className={`whitespace-nowrap px-4 py-2.5 ${life === 'EOL' || life === 'NRND' ? 'text-mk-red' : 'text-mk-ink-muted'}`}>
        {life}
      </td>
      <td className={`whitespace-nowrap px-4 py-2.5 text-right tabular-nums ${stockHot(line) ? 'text-mk-red' : 'text-mk-ink-muted'}`}>
        {stockLabel(line)}
      </td>
      <td className={`whitespace-nowrap px-4 py-2.5 text-right tabular-nums ${isLongLead(line) ? 'text-mk-amber' : 'text-mk-ink-muted'}`}>
        {leadLabel(line)}
      </td>
      <td className={`whitespace-nowrap px-4 py-2.5 font-medium sm:pr-5 ${riskTone(risk)}`}>{lineStatusLabel(line)}</td>
    </tr>
  )
}

export default function CallsTable({
  items,
  total,
  pending,
  noMatch,
}: {
  items: FlaggedLineItem[]
  total: number
  pending: number
  noMatch: number
}) {
  const [groupBy, setGroupBy] = useState<GroupBy>('severity')
  const groups = useMemo(() => groupCalls(items, groupBy), [items, groupBy])

  const count =
    items.length === 0
      ? undefined
      : total > items.length
        ? `${items.length} of ${total.toLocaleString()}`
        : items.length.toLocaleString()

  const empty =
    pending > 0
      ? `${stillLookingUpLabel(pending)}. ${pending === 1 ? 'It is' : 'They are'} not scored yet.`
      : noMatch > 0
        ? `Nothing scored needs a call. ${plural(noMatch, 'part')} had no catalog match.`
        : 'Nothing needs a call this week.'

  return (
    <section aria-label="Calls this week" className={appSheet}>
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <h2 className="mk-app-heading flex items-baseline gap-2 text-mk-ink">
          Calls
          {count ? <span className="text-[12px] font-normal tabular-nums tracking-normal text-mk-ink-subtle">{count}</span> : null}
        </h2>
        {items.length > 0 ? (
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label="Group calls">
            {GROUP_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setGroupBy(option.id)}
                aria-pressed={groupBy === option.id}
                className={`pb-0.5 text-[12px] transition-colors ${
                  groupBy === option.id
                    ? 'border-b border-mk-ink font-semibold text-mk-ink'
                    : 'text-mk-ink-subtle hover:text-mk-ink'
                }`}
              >
                {option.label}
              </button>
            ))}
          </nav>
        ) : null}
      </div>
      {items.length === 0 ? (
        <div className="border-t border-mk-line px-6 py-10 text-center">
          <p className="text-[13px] text-mk-ink-muted">{empty}</p>
          <Link href="/boms" className={`${appTextBtn} mt-3`}>
            Open BOMs
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-y border-mk-line">
                <th scope="col" className={`${appColHead} px-4 py-2.5 sm:px-5`}>
                  Call
                </th>
                <th scope="col" className={`${appColHead} px-4 py-2.5`}>
                  {groupBy === 'bom' ? 'Ref' : 'BOM'}
                </th>
                <th
                  scope="col"
                  title="At current breaks, for the quantity on the line."
                  className={`${appColHead} px-4 py-2.5 text-right`}
                >
                  List price
                </th>
                <th scope="col" className={`${appColHead} px-4 py-2.5`}>
                  Need-by
                </th>
                <th scope="col" className={`${appColHead} px-4 py-2.5`}>
                  Lifecycle
                </th>
                <th scope="col" className={`${appColHead} px-4 py-2.5 text-right`}>
                  Stock
                </th>
                <th scope="col" className={`${appColHead} px-4 py-2.5 text-right`}>
                  Lead
                </th>
                <th scope="col" className={`${appColHead} px-4 py-2.5 sm:pr-5`}>
                  Risk
                </th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <GroupRows key={group.key} group={group} showBom={groupBy !== 'bom'} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function GroupRows({ group, showBom }: { group: Group; showBom: boolean }) {
  return (
    <>
      {group.label ? (
        <tr className="border-b border-mk-line">
          <th scope="colgroup" colSpan={8} className="bg-mk-canvas px-4 py-2 text-left text-[12px] font-medium text-mk-ink-muted sm:px-5">
            {group.label}
            <span className="ml-2 tabular-nums text-mk-ink-subtle">{group.rows.length}</span>
          </th>
        </tr>
      ) : null}
      {group.rows.map((item) => (
        <CallRow key={`${item.bomId}-${item.line.row_index}`} item={item} showBom={showBom} />
      ))}
    </>
  )
}

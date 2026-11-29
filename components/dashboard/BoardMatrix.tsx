'use client'

import { useMemo, useState } from 'react'
import { appColHead, appTextBtn } from '@/components/app/chrome'
import Panel from '@/components/dashboard/Panel'
import { atRisk, mixTotal, percent, rankBoards } from '@/lib/dashboard'
import { Link } from '@/lib/navigation'
import { money } from '@/lib/purchaseDisplay'
import type { BoardTally } from '@/lib/types'

const PREVIEW = 8

export default function BoardMatrix({ boards }: { boards: BoardTally[] }) {
  const [showAll, setShowAll] = useState(false)
  const ranked = useMemo(() => rankBoards(boards), [boards])
  const visible = showAll ? ranked : ranked.slice(0, PREVIEW)

  return (
    <Panel
      title="Boards"
      count={ranked.length.toLocaleString()}
      footer={
        ranked.length > PREVIEW ? (
          <button type="button" onClick={() => setShowAll((open) => !open)} className={appTextBtn}>
            {showAll ? 'Show fewer' : `Show all ${ranked.length}`}
          </button>
        ) : undefined
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-mk-line">
              <th
                scope="col"
                className={`${appColHead} sticky left-0 z-10 bg-mk-canvas px-4 py-2.5 shadow-[4px_0_8px_-6px_rgb(15_27_45/25%)] mk:px-5`}
              >
                BOM
              </th>
              <th scope="col" className={`${appColHead} px-3 py-2.5`}>
                Need-by
              </th>
              <th scope="col" className={`${appColHead} px-3 py-2.5 text-right`}>
                Misses date
              </th>
              <th
                scope="col"
                title="At current breaks, for the quantities on the BOM."
                className={`${appColHead} px-3 py-2.5 text-right`}
              >
                List price
              </th>
              <th scope="col" className={`${appColHead} w-[7rem] px-3 py-2.5 text-right`}>
                Needs a call
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((board) => {
              const total = mixTotal(board.mix)
              const flagged = atRisk(board.mix)
              const misses = board.missesNeedBy ?? 0
              const unpriced = board.listPriceUnpriced ?? 0
              return (
                <tr key={board.bomId} className="group border-b border-mk-line/70 last:border-b-0 hover:bg-mk-raised/60">
                  <td className="sticky left-0 z-10 max-w-0 min-w-[9rem] bg-mk-canvas px-4 py-3 shadow-[4px_0_8px_-6px_rgb(15_27_45/25%)] group-hover:bg-mk-raised sm:min-w-[12rem] mk:px-5">
                    <Link
                      href={`/bom/${encodeURIComponent(board.bomId)}`}
                      className="block truncate text-[14px] font-medium text-mk-ink hover:text-mk-accent"
                    >
                      {board.bomName}
                    </Link>
                    <span className="mt-0.5 block text-[12px] tabular-nums text-mk-ink-subtle">
                      {total.toLocaleString()} parts
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[13px] tabular-nums text-mk-ink-muted">{board.needBy?.trim() || '—'}</td>
                  <td className={`px-3 py-3 text-right text-[14px] font-medium tabular-nums ${misses > 0 ? 'text-mk-red' : 'text-mk-ink-subtle'}`}>
                    {misses.toLocaleString()}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span className="block text-[14px] font-medium tabular-nums text-mk-ink">
                      {board.listPrice == null ? '—' : money(board.listPrice)}
                    </span>
                    {unpriced > 0 ? (
                      <span className="mt-0.5 block text-[12px] tabular-nums text-mk-ink-subtle">
                        {unpriced.toLocaleString()} unpriced
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <span
                      className={`text-[14px] font-medium tabular-nums ${
                        board.mix.red > 0 ? 'text-mk-red' : flagged > 0 ? 'text-mk-amber' : 'text-mk-ink-subtle'
                      }`}
                    >
                      {flagged.toLocaleString()}
                    </span>
                    <span className="text-[12px] tabular-nums text-mk-ink-subtle"> {percent(flagged, total)}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

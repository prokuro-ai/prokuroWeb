'use client'

import { useMemo, useState } from 'react'
import { appColHead, appSheet, appTextBtn } from '@/components/app/chrome'
import { atRisk, mixTotal, rankBoards } from '@/lib/dashboard'
import { Link } from '@/lib/navigation'
import { money } from '@/lib/purchaseDisplay'
import type { BoardTally } from '@/lib/types'

const PAGE_SIZE = 25

export default function BoardMatrix({ boards }: { boards: BoardTally[] }) {
  const [page, setPage] = useState(0)
  const ranked = useMemo(() => rankBoards(boards), [boards])
  const pageCount = Math.max(1, Math.ceil(ranked.length / PAGE_SIZE))
  const current = Math.min(page, pageCount - 1)
  const start = current * PAGE_SIZE
  const visible = ranked.slice(start, start + PAGE_SIZE)
  const end = start + visible.length

  return (
    <section aria-label="Boards" className={appSheet}>
      <div className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5">
        <h2 className="text-[13px] font-medium text-mk-ink">Boards</h2>
        <span className="text-[12px] tabular-nums text-mk-ink-subtle">{ranked.length.toLocaleString()}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-y border-mk-line">
              <th scope="col" className={`${appColHead} px-4 py-2.5 sm:px-5`}>
                BOM
              </th>
              <th scope="col" className={`${appColHead} whitespace-nowrap px-4 py-2.5`}>
                Need-by
              </th>
              <th scope="col" className={`${appColHead} whitespace-nowrap px-4 py-2.5 text-right`}>
                Misses date
              </th>
              <th
                scope="col"
                title="At current breaks, for the quantities on the BOM."
                className={`${appColHead} whitespace-nowrap px-4 py-2.5 text-right`}
              >
                List price
              </th>
              <th scope="col" className={`${appColHead} whitespace-nowrap px-4 py-2.5 text-right sm:pr-5`}>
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
                <tr key={board.bomId} className="border-b border-mk-line last:border-b-0 hover:bg-mk-raised/70">
                  <td className="max-w-[18rem] px-4 py-2.5 sm:px-5">
                    <Link
                      href={`/bom/${encodeURIComponent(board.bomId)}`}
                      className="block truncate font-medium text-mk-ink hover:text-mk-accent"
                    >
                      {board.bomName}
                    </Link>
                    <span className="mt-0.5 block text-[12px] tabular-nums text-mk-ink-subtle">
                      {total.toLocaleString()} parts
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums text-mk-ink-muted">
                    {board.needBy?.trim() || '—'}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right tabular-nums ${misses > 0 ? 'font-medium text-mk-red' : 'text-mk-ink-subtle'}`}
                  >
                    {misses > 0 ? misses.toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="block tabular-nums text-mk-ink">
                      {board.listPrice == null ? '—' : money(board.listPrice)}
                    </span>
                    {unpriced > 0 ? (
                      <span className="mt-0.5 block text-[12px] tabular-nums text-mk-ink-subtle">
                        {unpriced.toLocaleString()} unpriced
                      </span>
                    ) : null}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right tabular-nums sm:pr-5 ${
                      board.mix.red > 0 ? 'font-medium text-mk-red' : flagged > 0 ? 'text-mk-ink' : 'text-mk-ink-subtle'
                    }`}
                  >
                    {flagged > 0 ? flagged.toLocaleString() : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {ranked.length > PAGE_SIZE ? (
        <div className="flex items-center justify-between gap-4 border-t border-mk-line px-4 py-2.5 sm:px-5">
          <span className="text-[12px] tabular-nums text-mk-ink-subtle">
            {(start + 1).toLocaleString()}–{end.toLocaleString()} of {ranked.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
              className={appTextBtn}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= pageCount - 1}
              className={appTextBtn}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

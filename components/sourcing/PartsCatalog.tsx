'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import EmptyState from '@/components/app/EmptyState'
import QtyInput from '@/components/app/QtyInput'
import { appColHead, appField, appGhostBtn, appPrimaryBtn, appSheet } from '@/components/app/chrome'
import BoardPicker, { type BoardOption } from '@/components/sourcing/BoardPicker'
import { lineStatusLabel, riskTone, stockHot, stockLabel } from '@/lib/bomLineDisplay'
import { addToCart, boardToCart, cartLineFrom, type Board, type CartLine, type CatalogPart } from '@/lib/cart'
import { isPendingLine, lifecycleLabel, lineRiskLevel } from '@/lib/risk'

const PAGE_SIZE = 25

const pageFocus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent/35 focus-visible:ring-offset-2 focus-visible:ring-offset-mk-canvas transition-[background-color,color] duration-[160ms] ease-[var(--ease-mk-out)]'

function pageItems(current: number, count: number): Array<number | 'gap'> {
  const keep = new Set<number>([0, count - 1])
  for (let index = current - 1; index <= current + 1; index += 1) {
    if (index >= 0 && index < count) keep.add(index)
  }
  const items: Array<number | 'gap'> = []
  for (const index of [...keep].sort((a, b) => a - b)) {
    const previous = items.at(-1)
    if (typeof previous === 'number' && index - previous > 1) items.push('gap')
    items.push(index)
  }
  return items
}

function usedOn(part: CatalogPart, selected: ReadonlySet<string>): string {
  const uses = selected.size === 0 ? part.uses : part.uses.filter((use) => selected.has(use.bomId))
  if (selected.size === 1) {
    const qty = uses.reduce((sum, use) => sum + use.quantity, 0)
    return `${qty.toLocaleString()} per board`
  }
  const names = [...new Set(uses.map((use) => use.bomName))]
  return names.length === 1 ? names[0] : `${names.length} boards`
}

function parseBuildCount(raw: string | undefined): number {
  const parsed = Number.parseInt(raw ?? '', 10)
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1
}

function defaultQty(
  part: CatalogPart,
  selected: ReadonlySet<string>,
  countFor: (bomId: string) => number,
): number {
  const uses = selected.size === 0 ? part.uses : part.uses.filter((use) => selected.has(use.bomId))
  return Math.max(1, uses.reduce((sum, use) => sum + use.quantity * countFor(use.bomId), 0))
}

export default function PartsCatalog({
  boards,
  catalog,
  cart,
  loading,
  error,
  failed,
  onAdd,
}: {
  boards: Board[]
  catalog: CatalogPart[]
  cart: CartLine[]
  loading: boolean
  error: string | null
  failed: number
  onAdd: (lines: CartLine[]) => void
}) {
  const [selectedBoardIds, setSelectedBoardIds] = useState<string[]>([])
  const [boardBuilds, setBoardBuilds] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({})
  const listRef = useRef<HTMLDivElement>(null)

  const buildCountFor = (boardId: string) => parseBuildCount(boardBuilds[boardId])
  const inCart = useMemo(() => new Map(cart.map((line) => [line.key, line.quantity])), [cart])
  const validBoardIds = useMemo(() => new Set(boards.map((candidate) => candidate.id)), [boards])
  const activeSelectedIds = useMemo(
    () => selectedBoardIds.filter((id) => validBoardIds.has(id)),
    [selectedBoardIds, validBoardIds],
  )
  const selectedIdSet = useMemo(() => new Set(activeSelectedIds), [activeSelectedIds])
  const activeBoards = useMemo(
    () => (selectedIdSet.size === 0 ? boards : boards.filter((candidate) => selectedIdSet.has(candidate.id))),
    [boards, selectedIdSet],
  )
  const firstActiveRaw = activeBoards.length > 0 ? (boardBuilds[activeBoards[0].id] ?? '1') : '1'
  const allActiveSame = activeBoards.every((board) => (boardBuilds[board.id] ?? '1') === firstActiveRaw)
  const sharedBuildsValue = allActiveSame ? firstActiveRaw : ''
  const totalBuilds = activeBoards.reduce((sum, board) => sum + buildCountFor(board.id), 0)
  const anyCustomBuild = activeBoards.some((board) => buildCountFor(board.id) !== 1)

  function setBoardBuild(boardId: string, value: string) {
    setBoardBuilds((current) => ({ ...current, [boardId]: value }))
  }

  function normalizeBoardBuild(boardId: string) {
    setBoardBuilds((current) => {
      const normalized = String(parseBuildCount(current[boardId]))
      if ((current[boardId] ?? '1') === normalized) return current
      return { ...current, [boardId]: normalized }
    })
  }

  function setAllActiveBuilds(value: string) {
    setBoardBuilds((current) => {
      const next = { ...current }
      for (const board of activeBoards) next[board.id] = value
      return next
    })
  }

  function normalizeActiveBuilds() {
    if (!allActiveSame) return
    setBoardBuilds((current) => {
      let changed = false
      const next = { ...current }
      for (const board of activeBoards) {
        const normalized = String(parseBuildCount(current[board.id]))
        if ((current[board.id] ?? '1') !== normalized) {
          next[board.id] = normalized
          changed = true
        }
      }
      return changed ? next : current
    })
  }

  function resetActiveBuilds() {
    setAllActiveBuilds('1')
  }
  const partCountLabel = (count: number) => `${count.toLocaleString()} ${count === 1 ? 'part' : 'parts'}`
  const boardOptions = useMemo<BoardOption[]>(
    () =>
      boards.map((option) => {
        const count = catalog.filter((part) => part.uses.some((use) => use.bomId === option.id)).length
        return { value: option.id, label: option.name, detail: partCountLabel(count) }
      }),
    [boards, catalog],
  )
  const selectedPartCount = useMemo(
    () =>
      selectedIdSet.size === 0
        ? catalog.length
        : catalog.filter((part) => part.uses.some((use) => selectedIdSet.has(use.bomId))).length,
    [catalog, selectedIdSet],
  )

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase()
    return catalog.filter((part) => {
      if (selectedIdSet.size > 0 && !part.uses.some((use) => selectedIdSet.has(use.bomId))) return false
      if (!query) return true
      return [part.mpn, part.manufacturer, part.description]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query))
    })
  }, [catalog, selectedIdSet, search])

  const queryKey = `${[...selectedIdSet].sort().join(',')}\0${search}`
  const [pagedFor, setPagedFor] = useState(queryKey)
  if (pagedFor !== queryKey) {
    setPagedFor(queryKey)
    setPage(0)
  }
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(pagedFor === queryKey ? page : 0, pageCount - 1)
  const start = current * PAGE_SIZE
  const visible = rows.slice(start, start + PAGE_SIZE)
  const end = start + visible.length
  const showPages = !loading && rows.length > PAGE_SIZE

  function goTo(next: number) {
    setPage(next)
    listRef.current?.scrollIntoView?.({ block: 'nearest' })
  }

  function addPart(part: CatalogPart) {
    const draft = Number.parseInt(qtyDrafts[part.key] ?? '', 10)
    const quantity = Number.isFinite(draft) && draft > 0 ? draft : defaultQty(part, selectedIdSet, buildCountFor)
    onAdd([cartLineFrom(part, quantity)])
    setQtyDrafts((current) => {
      const next = { ...current }
      delete next[part.key]
      return next
    })
  }

  const addButtonLabel = anyCustomBuild
    ? `Add ${totalBuilds.toLocaleString()} builds`
    : selectedIdSet.size === 0
      ? 'Add all'
      : selectedIdSet.size === 1
        ? 'Add whole board'
        : `Add ${activeBoards.length} boards`

  if (!loading && !error && boards.length === 0) {
    return (
      <div className={appSheet}>
        <EmptyState
          title="No boards yet"
          description="Upload a BOM and its parts show up here, ready to add to the cart. You can still look up a single part number above."
          action={
            <Link href="/bom/new" className={appGhostBtn}>
              Upload a BOM
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className={appSheet}>
      <div className="flex flex-col gap-3 border-b border-mk-line px-4 py-3 sm:px-5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <BoardPicker
            selected={activeSelectedIds}
            options={boardOptions}
            allDetail={partCountLabel(catalog.length)}
            selectedDetail={partCountLabel(selectedPartCount)}
            onChange={setSelectedBoardIds}
          />
          <div className="relative w-full min-w-[10rem] sm:max-w-xs">
            <Search
              className="absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mk-ink-subtle"
              aria-hidden
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter by part, maker, description"
              aria-label="Filter parts"
              className={`${appField} rounded-none border-0 border-b border-mk-line bg-transparent pl-5 focus:border-mk-accent`}
            />
          </div>
        </div>
        {!loading && boards.length > 0 ? (
          <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
            <span className="flex shrink-0 items-center gap-2 text-[13px] text-mk-ink-muted">
              Builds
              <QtyInput
                label="Builds"
                value={sharedBuildsValue}
                placeholder={allActiveSame ? undefined : '—'}
                onChange={setAllActiveBuilds}
                onBlur={normalizeActiveBuilds}
              />
            </span>
            <button
              type="button"
              onClick={() => {
                onAdd(
                  activeBoards.reduce(
                    (lines, next) => addToCart(lines, boardToCart(next, buildCountFor(next.id))),
                    [] as CartLine[],
                  ),
                )
              }}
              className={`${appPrimaryBtn} shrink-0 whitespace-nowrap`}
            >
              {addButtonLabel}
            </button>
          </div>
        ) : null}
      </div>

      {!loading && activeBoards.length > 1 ? (
        <div
          aria-label="Builds per board"
          className="border-b border-mk-line bg-mk-raised/40 px-4 py-2.5 sm:px-5"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-mk-ink-subtle">Builds per board</span>
            {anyCustomBuild ? (
              <button
                type="button"
                onClick={resetActiveBuilds}
                className="text-[12px] font-medium text-mk-ink-subtle transition-colors hover:text-mk-ink"
              >
                Reset
              </button>
            ) : null}
          </div>
          <div className="max-h-48 space-y-1.5 overflow-y-auto">
            {activeBoards.map((board) => {
              const count = buildCountFor(board.id)
              return (
                <div
                  key={board.id}
                  className={`flex min-w-0 items-center justify-between gap-3 rounded-[8px] border py-1 pl-3 pr-1 transition-colors ${
                    count > 1
                      ? 'border-mk-accent/40 bg-mk-accent/[0.04]'
                      : 'border-mk-line bg-mk-canvas'
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-mk-ink" title={board.name}>
                    {board.name}
                  </span>
                  <QtyInput
                    label={`Builds for ${board.name}`}
                    value={boardBuilds[board.id] ?? '1'}
                    onChange={(value) => setBoardBuild(board.id, value)}
                    onBlur={() => normalizeBoardBuild(board.id)}
                  />
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {error ? <p className="px-5 py-4 text-[13px] text-mk-red">{error}</p> : null}
      {failed > 0 ? (
        <p className="border-b border-mk-line px-5 py-2 text-[12px] text-mk-ink-subtle">
          {failed} {failed === 1 ? 'board' : 'boards'} didn’t load. Their parts are missing from this list.
        </p>
      ) : null}

      <div ref={listRef} className="overflow-x-auto">
        <table className="w-full min-w-[700px] table-fixed border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-mk-line">
              <th scope="col" className={`${appColHead} px-4 py-2.5`}>Part</th>
              <th scope="col" className={`${appColHead} w-[8.5rem] px-3 py-2.5`}>Used on</th>
              <th scope="col" className={`${appColHead} w-[6.5rem] px-3 py-2.5 text-right`}>Stock</th>
              <th scope="col" className={`${appColHead} w-[8.5rem] px-3 py-2.5`}>Risk</th>
              <th
                scope="col"
                className={`${appColHead} sticky right-0 z-10 w-[13rem] bg-mk-canvas px-3 py-2.5 text-right shadow-[-8px_0_8px_-8px_rgba(15,27,45,0.12)]`}
              >
                <span className="sr-only">Add to cart</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 6 }, (_, index) => (
                  <tr key={index} className="border-b border-mk-line last:border-b-0">
                    <td colSpan={5} className="px-4 py-3">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-mk-raised" />
                    </td>
                  </tr>
                ))
              : visible.map((part) => {
                  const life = isPendingLine(part.line) ? null : lifecycleLabel(part.line.lifecycle_status)
                  const carted = inCart.get(part.key)
                  const rowBg = carted
                    ? 'bg-mk-accent/[0.14] hover:bg-mk-accent/[0.18]'
                    : 'hover:bg-mk-raised/70'
                  const stickyBg = carted
                    ? 'bg-[color-mix(in_srgb,var(--mk-accent)_14%,var(--mk-canvas))] group-hover:bg-[color-mix(in_srgb,var(--mk-accent)_18%,var(--mk-canvas))]'
                    : 'bg-mk-canvas group-hover:bg-mk-raised/70'
                  return (
                    <tr
                      key={part.key}
                      className={`group border-b border-mk-line last:border-b-0 ${rowBg}`}
                    >
                      <td className={`px-4 py-2.5 ${carted ? 'shadow-[inset_3px_0_0_0_var(--mk-accent)]' : ''}`}>
                        <span className="mk-data block truncate text-mk-ink" title={part.mpn}>
                          {part.mpn}
                        </span>
                        <span className="mt-0.5 block truncate text-[12px] text-mk-ink-subtle">
                          {carted ? (
                            <span className="font-medium tabular-nums text-mk-accent">
                              {carted.toLocaleString()} in cart ·{' '}
                            </span>
                          ) : null}
                          {[part.manufacturer, part.description].filter(Boolean).join(' · ') || '—'}
                        </span>
                      </td>
                      <td className="truncate px-3 py-2.5 text-mk-ink-muted">{usedOn(part, selectedIdSet)}</td>
                      <td
                        className={`whitespace-nowrap px-3 py-2.5 text-right tabular-nums ${
                          stockHot(part.line) ? 'text-mk-red' : 'text-mk-ink-muted'
                        }`}
                      >
                        {stockLabel(part.line)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className={`font-medium ${riskTone(lineRiskLevel(part.line))}`}>
                          {lineStatusLabel(part.line)}
                        </span>
                        {life === 'EOL' || life === 'NRND' ? (
                          <span className="text-mk-ink-subtle"> · {life}</span>
                        ) : null}
                      </td>
                      <td
                        className={`sticky right-0 z-10 px-3 py-2 shadow-[-8px_0_8px_-8px_rgba(15,27,45,0.12)] ${stickyBg}`}
                      >
                        <div className="flex items-center justify-end gap-2">
                          <QtyInput
                            label={`Quantity of ${part.mpn}`}
                            value={qtyDrafts[part.key] ?? String(defaultQty(part, selectedIdSet, buildCountFor))}
                            onChange={(value) => setQtyDrafts((current) => ({ ...current, [part.key]: value }))}
                          />
                          <button
                            type="button"
                            onClick={() => addPart(part)}
                            className={`${appGhostBtn} min-h-8 shrink-0 px-3 py-1.5`}
                          >
                            Add
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>

      {!loading && rows.length === 0 && catalog.length > 0 ? (
        <div className="flex h-24 items-center justify-center text-[13px] text-mk-ink-subtle">
          No parts match this view.
        </div>
      ) : null}
      {showPages ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-mk-line px-4 py-2.5 sm:px-5">
          <span className="text-[12px] tabular-nums text-mk-ink-subtle">
            {(start + 1).toLocaleString()}–{end.toLocaleString()} of {rows.length.toLocaleString()}
          </span>
          <nav aria-label="Pages" className="ml-auto flex items-center">
            <button
              type="button"
              aria-label="Previous"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-mk-ink-muted hover:bg-mk-raised hover:text-mk-ink disabled:pointer-events-none disabled:opacity-40 ${pageFocus}`}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            {pageItems(current, pageCount).map((item, index) =>
              item === 'gap' ? (
                <span key={`gap-${index}`} aria-hidden className="px-1 text-[13px] tabular-nums text-mk-ink-subtle">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-label={`Page ${item + 1}`}
                  aria-current={item === current ? 'page' : undefined}
                  onClick={() => goTo(item)}
                  className={
                    item === current
                      ? `inline-flex h-8 min-w-8 items-center justify-center rounded-[8px] bg-mk-accent px-1.5 text-[13px] font-medium tabular-nums text-mk-on-accent ${pageFocus}`
                      : `inline-flex h-8 min-w-8 items-center justify-center rounded-[8px] px-1.5 text-[13px] tabular-nums text-mk-ink-muted hover:bg-mk-raised hover:text-mk-ink ${pageFocus}`
                  }
                >
                  {item + 1}
                </button>
              ),
            )}
            <button
              type="button"
              aria-label="Next"
              onClick={() => goTo(current + 1)}
              disabled={current >= pageCount - 1}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-mk-ink-muted hover:bg-mk-raised hover:text-mk-ink disabled:pointer-events-none disabled:opacity-40 ${pageFocus}`}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </nav>
        </div>
      ) : null}
    </div>
  )
}

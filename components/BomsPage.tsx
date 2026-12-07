'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { DeleteBomButton } from '@/components/DeleteBomButton'
import BomBulkUploadModal from '@/components/BomBulkUploadModal'
import EmptyState from '@/components/app/EmptyState'
import PageHeader from '@/components/app/PageHeader'
import PageLoading from '@/components/app/PageLoading'
import { appColHead, appInput, appPage, appPrimaryBtn, appSection, appSheet, bomTableCols } from '@/components/app/chrome'
import { useBoms } from '@/hooks/use-boms'
import { useTeam } from '@/hooks/use-team'
import { listBoms } from '@/lib/api'
import type { BomSummary } from '@/lib/types'
import { formatUploadedAt } from '@/lib/format'
import { accountUnscored, BOM_BAND_LABEL, bomRiskBand, stillLookingUpLabel, type BomBand } from '@/lib/risk'
import { Search } from 'lucide-react'

const BOM_FILTERS = ['All', 'Critical', 'Watch', 'Unknown', 'Clear'] as const
type BomFilter = (typeof BOM_FILTERS)[number]

const FILTER_LABEL: Record<BomFilter, string> = {
  All: 'All',
  Critical: BOM_BAND_LABEL.Critical,
  Watch: BOM_BAND_LABEL.Watch,
  Unknown: BOM_BAND_LABEL.Unknown,
  Clear: BOM_BAND_LABEL.Clear,
}

function matchesBomFilter(bom: BomSummary, filter: BomFilter): boolean {
  if (filter === 'All') return true
  return bomRiskBand(bom) === filter
}

function bandTone(band: BomBand): string {
  switch (band) {
    case 'Critical':
      return 'text-mk-red'
    case 'Watch':
      return 'text-mk-amber'
    case 'Unknown':
      return 'text-mk-ink-subtle'
    default:
      return 'text-mk-green'
  }
}

function railColor(band: BomBand): string | null {
  if (band === 'Critical') return 'var(--mk-red)'
  if (band === 'Watch') return 'var(--mk-amber)'
  return null
}

export default function BomsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { boms, setBoms, loading, error } = useBoms()
  const { canWrite, canManage, team } = useTeam()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadSheets, setUploadSheets] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<BomFilter>('All')

  const accountId = team?.account_id

  useEffect(() => {
    if (searchParams.get('upload') !== 'sheets' || !canWrite) return
    setUploadSheets(true)
    setUploadOpen(true)
    router.replace('/boms')
  }, [searchParams, canWrite, router])

  const handleUploadComplete = (saved: BomSummary[]) => {
    if (saved.length === 0) return
    setBoms((prev) => {
      const ids = new Set(prev.map((b) => b.id))
      return [...saved.filter((b) => !ids.has(b.id)), ...prev]
    })
    listBoms()
      .then((result) => setBoms(result.items))
      .catch(() => {})
  }

  const openUpload = () => {
    setUploadSheets(false)
    setUploadOpen(true)
  }

  const query = search.trim().toLowerCase()
  const searched = boms.filter(
    (b) => b.name.toLowerCase().includes(query) || b.filename.toLowerCase().includes(query),
  )
  const filtered = searched.filter((b) => matchesBomFilter(b, filter))
  const totalAtRisk = boms.reduce((sum, bom) => sum + bom.atRiskCount, 0)
  const { pending, noMatch } = accountUnscored(boms)

  const filterCounts: Record<BomFilter, number> = {
    All: searched.length,
    Critical: searched.filter((b) => matchesBomFilter(b, 'Critical')).length,
    Watch: searched.filter((b) => matchesBomFilter(b, 'Watch')).length,
    Unknown: searched.filter((b) => matchesBomFilter(b, 'Unknown')).length,
    Clear: searched.filter((b) => matchesBomFilter(b, 'Clear')).length,
  }

  const status =
    loading || boms.length === 0
      ? undefined
      : [
          `${boms.length} BOM${boms.length === 1 ? '' : 's'}`,
          ...(totalAtRisk > 0
            ? [`${totalAtRisk} part${totalAtRisk === 1 ? '' : 's'} need a call`]
            : pending === 0 && noMatch === 0
              ? ['nothing needs a call']
              : []),
          ...(pending > 0 ? [stillLookingUpLabel(pending)] : []),
          ...(noMatch > 0 ? [`${noMatch.toLocaleString()} with no catalog match`] : []),
        ].join(' · ')

  return (
    <>
      <div className={appPage}>
        <PageHeader
          title="BOMs"
          description={status ?? (loading ? undefined : 'Upload a BOM to see what to buy, drop, or watch.')}
          actions={
            canWrite && boms.length > 0 ? (
              <button type="button" onClick={openUpload} className={appPrimaryBtn}>
                Upload BOM
              </button>
            ) : null
          }
        />

        <div className={appSection}>
          {!loading && boms.length > 0 ? (
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative max-w-sm flex-1">
                <Search className="absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-mk-ink-subtle" aria-hidden />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Find a BOM"
                  aria-label="Search BOMs"
                  className={`${appInput} pl-6`}
                />
              </div>
              <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Filter BOMs">
                {BOM_FILTERS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFilter(option)}
                    className={`pb-0.5 text-[12px] transition-colors ${
                      filter === option
                        ? 'border-b border-mk-ink font-semibold text-mk-ink'
                        : 'text-mk-ink-subtle hover:text-mk-ink'
                    }`}
                  >
                    {FILTER_LABEL[option]}
                    <span className="ml-1.5 tabular-nums opacity-60">{filterCounts[option]}</span>
                  </button>
                ))}
              </nav>
            </div>
          ) : null}

          {loading ? (
            <PageLoading />
          ) : error ? (
            <EmptyState
              title="Could not load BOMs"
              description={error}
              action={
                <button type="button" onClick={() => window.location.reload()} className={appPrimaryBtn}>
                  Retry
                </button>
              }
            />
          ) : boms.length === 0 ? (
            <EmptyState
              title="No BOMs yet"
              description="Upload a BOM and we’ll tell you what to fix first."
              action={
                canWrite ? (
                  <button type="button" onClick={openUpload} className={appPrimaryBtn}>
                    Upload BOM
                  </button>
                ) : (
                  <p className="text-[13px] text-mk-ink-subtle">Ask someone who can upload to add a BOM.</p>
                )
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState title="Nothing matches this filter." />
          ) : (
            <div className={appSheet}>
              <div className={`hidden grid-cols-1 gap-3 border-b border-mk-line bg-mk-raised/60 px-5 py-3 mk:grid ${bomTableCols}`}>
                <span className={appColHead}>BOM</span>
                <span className={`${appColHead} text-right`}>Parts</span>
                <span className={`${appColHead} text-right`}>Need a call</span>
                <span className={appColHead}>Status</span>
                <span className={appColHead}>Uploaded</span>
                <span className={appColHead} />
              </div>
              {filtered.map((bom) => {
                const band = bomRiskBand(bom)
                const rail = railColor(band)
                return (
                  <div
                    key={bom.id}
                    className={`relative flex flex-col gap-1.5 border-b border-mk-line px-4 py-3 last:border-b-0 mk:grid mk:items-center mk:gap-3 mk:px-5 ${bomTableCols}`}
                  >
                    {rail ? (
                      <span className="absolute inset-y-0 left-0 w-0.5" style={{ background: rail }} aria-hidden />
                    ) : null}
                    <button
                      type="button"
                      onClick={() => router.push(`/bom/${encodeURIComponent(bom.id)}`)}
                      className="min-w-0 text-left"
                    >
                      <span className="block truncate text-[14px] font-medium text-mk-ink hover:text-mk-accent">
                        {bom.name}
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] text-mk-ink-subtle">{bom.filename}</span>
                    </button>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[12px] mk:contents">
                      <span className="text-mk-ink-muted mk:hidden">
                        {bom.lineCount.toLocaleString()} parts
                        <span className="mx-2 text-mk-line-strong" aria-hidden>·</span>
                        <span className={bom.atRiskCount > 0 ? 'text-mk-red' : undefined}>
                          {bom.atRiskCount.toLocaleString()} need a call
                        </span>
                      </span>
                      <span className="mk-data hidden text-[13px] text-mk-ink-muted mk:block mk:text-right">
                        {bom.lineCount.toLocaleString()}
                      </span>
                      <span
                        className={`mk-data hidden text-[13px] mk:block mk:text-right ${
                          bom.atRiskCount > 0 ? 'text-mk-red' : 'text-mk-ink-muted'
                        }`}
                      >
                        {bom.atRiskCount.toLocaleString()}
                      </span>
                      <span className={`font-medium ${bandTone(band)}`}>{BOM_BAND_LABEL[band]}</span>
                      <span className="text-mk-ink-muted before:mx-2 before:text-mk-line-strong before:content-['·'] mk:before:hidden">
                        {formatUploadedAt(bom.updatedAt || bom.uploadedAt)}
                      </span>
                      <div className="ml-auto flex justify-end mk:ml-0">
                        {canWrite ? (
                          <DeleteBomButton
                            bomId={bom.id}
                            bomName={bom.name}
                            redirectTo={null}
                            variant="ghost"
                            label="Delete"
                            className="text-[12px] text-mk-ink-subtle hover:text-mk-red"
                            onDeleted={() => setBoms((prev) => prev.filter((row) => row.id !== bom.id))}
                          />
                        ) : null}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <BomBulkUploadModal
        open={uploadOpen}
        onClose={() => {
          setUploadOpen(false)
          setUploadSheets(false)
        }}
        onComplete={handleUploadComplete}
        accountId={accountId}
        canManage={canManage}
        initialSheets={uploadSheets}
      />
    </>
  )
}

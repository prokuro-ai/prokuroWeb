'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import EmptyState from '@/components/app/EmptyState'
import PageHeader from '@/components/app/PageHeader'
import PageLoading from '@/components/app/PageLoading'
import { appPage, appPrimaryBtn } from '@/components/app/chrome'
import ThisWeekView from '@/components/dashboard/ThisWeekView'
import { useFlaggedLines } from '@/hooks/use-flagged-lines'
import { atRisk, mixTotal } from '@/lib/dashboard'
import { plural } from '@/lib/format'
import { stillLookingUpLabel } from '@/lib/risk'
import type { FlaggedLines } from '@/lib/types'

function workLine(feed: FlaggedLines): string | null {
  const flagged = atRisk(feed.account.mix)
  const calls =
    flagged === 0
      ? null
      : flagged === 1
        ? '1 part needs a call'
        : `${flagged.toLocaleString()} parts need a call`
  const missing = feed.boards.filter((board) => (board.missesNeedBy ?? 0) > 0).length
  const dates =
    missing === 0
      ? null
      : missing === 1
        ? '1 board misses its date'
        : `${missing.toLocaleString()} boards miss a date`
  const line = [calls, dates].filter(Boolean).join('. ')
  return line || null
}

function statusLine(feed: FlaggedLines): string {
  const { mix } = feed.account
  return [
    plural(feed.boards.length, 'BOM'),
    plural(mixTotal(mix), 'part'),
    ...(mix.pending > 0 ? [stillLookingUpLabel(mix.pending)] : []),
  ].join(' · ')
}

function OverviewView() {
  const router = useRouter()
  const { feed, loading, error } = useFlaggedLines()
  const hasBoms = (feed?.boards.length ?? 0) > 0
  const headline = feed && hasBoms ? workLine(feed) : null

  return (
    <div className={appPage}>
      <PageHeader
        title="What to do this week"
        description={
          feed && hasBoms ? (
            <>
              {headline ? (
                <span className="block text-[15px] font-medium leading-snug text-mk-ink">{headline}</span>
              ) : null}
              <span className="mt-1.5 block text-mk-ink-subtle">{statusLine(feed)}</span>
              {error ? (
                <span className="mt-1 block text-mk-amber">Could not refresh. Showing the last load.</span>
              ) : null}
            </>
          ) : undefined
        }
      />

      <div className="mk-container max-w-[1180px] pt-4 pb-8 mk:pt-5 mk:pb-12">
        {loading && !feed ? (
          <PageLoading />
        ) : !feed ? (
          <EmptyState
            title="Could not load this week’s calls"
            description={error ?? undefined}
            action={
              <button type="button" onClick={() => window.location.reload()} className={appPrimaryBtn}>
                Retry
              </button>
            }
          />
        ) : !hasBoms ? (
          <EmptyState
            title="No BOMs yet"
            description="Add a BOM on the BOMs page and we’ll tell you what to fix first."
            action={
              <button type="button" onClick={() => router.push('/boms')} className={appPrimaryBtn}>
                Open BOMs
              </button>
            }
          />
        ) : (
          <ThisWeekView feed={feed} />
        )}
      </div>
    </div>
  )
}

export default function OverviewPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tab = searchParams.get('tab')

  useEffect(() => {
    if (tab === 'boms') router.replace('/boms')
    if (tab === 'purchasing') router.replace('/sourcing')
  }, [tab, router])

  if (tab === 'boms' || tab === 'purchasing') return null

  return <OverviewView />
}

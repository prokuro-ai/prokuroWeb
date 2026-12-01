'use client'

import { useEffect, useState } from 'react'
import { getBom, listBoms } from '@/lib/api'
import type { BomSummary } from '@/lib/types'

export const BOM_LIST_POLL_MS = 5000

/** Cap how many pending BOMs we refresh per tick (each triggers cache read-through). */
const PENDING_REFRESH_BATCH = 8

export function hasPendingLookups(boms: BomSummary[]): boolean {
  return boms.some((bom) => (bom.pendingCount ?? 0) > 0)
}

export function pendingBomIds(boms: BomSummary[], limit = PENDING_REFRESH_BATCH): string[] {
  return boms
    .filter((bom) => (bom.pendingCount ?? 0) > 0)
    .slice(0, limit)
    .map((bom) => bom.id)
}

export function useBoms() {
  const [boms, setBoms] = useState<BomSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    function load(initial: boolean) {
      if (initial) setLoading(true)
      setError(null)
      listBoms()
        .then((result) => {
          if (!cancelled) {
            setBoms(result.items)
            setError(null)
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Failed to load BOMs')
          }
        })
        .finally(() => {
          if (!cancelled && initial) setLoading(false)
        })
    }
    load(true)
    function onFocus() {
      load(false)
    }
    window.addEventListener('focus', onFocus)
    return () => {
      cancelled = true
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  // Drain writes NoMatch/Exact into the parts cache; GET BOM applies that overlay.
  // List alone used to re-read a stale pending summary — refresh pending BOMs first.
  useEffect(() => {
    if (!hasPendingLookups(boms)) return
    let cancelled = false
    const id = window.setInterval(() => {
      const ids = pendingBomIds(boms)
      void (async () => {
        await Promise.all(ids.map((bomId) => getBom(bomId).catch(() => null)))
        if (cancelled) return
        try {
          const result = await listBoms()
          if (!cancelled) setBoms(result.items)
        } catch {
          // Keep the last good list if a poll fails.
        }
      })()
    }, BOM_LIST_POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [boms])

  return { boms, setBoms, loading, error }
}

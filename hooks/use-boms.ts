'use client'

import { useEffect, useState } from 'react'
import { listBoms } from '@/lib/api'
import type { BomSummary } from '@/lib/types'

export const BOM_LIST_POLL_MS = 5000

export function hasPendingLookups(boms: BomSummary[]): boolean {
  return boms.some((bom) => (bom.pendingCount ?? 0) > 0)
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

  // While enrichment is draining, refresh the list so Unscored / still-looking-up
  // counts move without opening each BOM (guided-call footgun).
  useEffect(() => {
    if (!hasPendingLookups(boms)) return
    const id = window.setInterval(() => {
      listBoms()
        .then((result) => setBoms(result.items))
        .catch(() => {})
    }, BOM_LIST_POLL_MS)
    return () => window.clearInterval(id)
  }, [boms])

  return { boms, setBoms, loading, error }
}

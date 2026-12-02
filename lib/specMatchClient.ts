'use client'

import { useEffect, useState } from 'react'
import { fetchSpecMatches, patchBomLine } from '@/lib/api'
import type { SpecMatch } from '@/lib/specMatch'
import type { AnalyzedLine } from '@/lib/types'

const cache = new Map<string, SpecMatch[]>()
const inflight = new Map<string, Promise<SpecMatch[]>>()

function cacheKey(mpn: string, quantity: number): string {
  return `${mpn.trim().toUpperCase()}|${Math.max(0, Math.floor(quantity))}`
}

/** One in-flight request per part number and quantity. Failures are not cached. */
export function loadSpecMatches(mpn: string, quantity: number): Promise<SpecMatch[]> {
  const key = cacheKey(mpn, quantity)
  const hit = cache.get(key)
  if (hit) return Promise.resolve(hit)
  const pending = inflight.get(key)
  if (pending) return pending
  const request = fetchSpecMatches(mpn.trim(), Math.max(0, Math.floor(quantity)))
    .then((matches) => {
      cache.set(key, matches)
      return matches
    })
    .finally(() => {
      inflight.delete(key)
    })
  inflight.set(key, request)
  return request
}

export function useSpecMatches(
  mpn: string | null | undefined,
  quantity: number,
): { matches: SpecMatch[]; loading: boolean } {
  const [matches, setMatches] = useState<SpecMatch[]>([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    const trimmed = mpn?.trim()
    if (!trimmed) {
      setMatches([])
      setLoading(false)
      return
    }
    let cancelled = false
    setMatches([])
    setLoading(true)
    loadSpecMatches(trimmed, quantity)
      .then((next) => {
        if (!cancelled) setMatches(next)
      })
      .catch(() => {
        if (!cancelled) setMatches([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [mpn, quantity])
  return { matches, loading }
}

export async function commitMatchedMpn(
  bomId: string,
  lineIndex: number,
  version: number,
  mpn: string,
  lines: AnalyzedLine[],
): Promise<{ version: number; lines: AnalyzedLine[] }> {
  const result = await patchBomLine(bomId, lineIndex, { version, mpn })
  const next = lines.map((line, index) => (index === lineIndex ? result.line : line))
  return { version: result.version, lines: next }
}

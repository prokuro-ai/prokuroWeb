import type { NextRequest } from 'next/server'
import { proxyAuthorizedRequest } from '@/lib/server/proxyAuth'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ accountId: string }> },
) {
  const { accountId } = await params
  const res = await proxyAuthorizedRequest(
    req,
    `/v1/accounts/${encodeURIComponent(accountId)}/integrations/google/picker-token`,
    { method: 'POST' },
  )
  res.headers.set('Cache-Control', 'no-store')
  return res
}

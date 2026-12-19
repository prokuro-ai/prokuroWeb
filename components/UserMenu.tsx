'use client'

import { Link } from '@/lib/navigation'
import { SCHEDULE_DEMO_PATH } from '@/lib/sales'

export function MarketingAuthActions() {
  return (
    <div className="nav-actions">
      <Link className="btn btn--primary btn--nav" href={SCHEDULE_DEMO_PATH}>
        Try Prokuro
      </Link>
    </div>
  )
}

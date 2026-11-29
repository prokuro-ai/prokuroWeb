import type { ReactNode } from 'react'
import { appContainer } from '@/components/app/chrome'

export default function PageHeader({
  kicker,
  title,
  description,
  actions,
  serif = false,
}: {
  kicker?: string
  title: string
  description?: ReactNode
  actions?: ReactNode
  /** Display serif. Reserved for the This week title. */
  serif?: boolean
}) {
  return (
    <div className="border-b border-mk-line bg-mk-canvas">
      <div
        className={`${appContainer} flex flex-col gap-3 py-5 mk:flex-row mk:flex-wrap mk:items-end mk:justify-between mk:gap-4 mk:py-7`}
      >
        <div className="min-w-0 flex-1">
          {kicker ? <p className="mk-eyebrow mb-1.5">{kicker}</p> : null}
          <h1 className={`${serif ? 'mk-app-title' : 'mk-app-title-sans'} text-mk-ink`}>{title}</h1>
          {description ? (
            <div className="mk-small mt-2 max-w-2xl text-mk-ink-muted">{description}</div>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>
    </div>
  )
}

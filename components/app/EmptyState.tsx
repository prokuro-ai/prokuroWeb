import type { ReactNode } from 'react'

export default function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-[8px] border border-dashed border-mk-line-strong bg-mk-canvas px-6 py-14 text-center mk:py-20">
      <p className="mk-app-heading text-mk-ink">{title}</p>
      {description ? (
        <p className="mk-small mx-auto mt-2.5 max-w-md text-mk-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  )
}

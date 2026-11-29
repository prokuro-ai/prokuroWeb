/** Shared datasheet chrome for the logged-in product. 8px radius matches marketing buttons. */

export const appRadius = 'rounded-[8px]'

/** Shared focus + motion for product controls (160ms, brand ease). */
const appFocus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent/35 focus-visible:ring-offset-2 focus-visible:ring-offset-mk-canvas'

const appMotion =
  'transition-[background-color,color,border-color,opacity] duration-[160ms] ease-[var(--ease-mk-out)]'

export const appPrimaryBtn =
  `mk-btn mk-btn--primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-mk-accent ${appFocus}`

export const appGhostBtn =
  `mk-btn mk-btn--ghost disabled:cursor-not-allowed disabled:opacity-50 ${appFocus}`

export const appTextBtn =
  `inline-flex items-center gap-1.5 text-[13px] font-medium text-mk-accent ${appMotion} hover:text-mk-accent-hover disabled:cursor-not-allowed disabled:opacity-50 ${appFocus}`

export const appDangerBtn =
  `inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-mk-red px-4 py-2.5 text-[13px] font-medium text-mk-on-accent ${appMotion} hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50 ${appFocus}`

export const appToolbarBtn =
  `inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[8px] border border-mk-line bg-mk-canvas px-3.5 py-2 text-[13px] font-medium text-mk-ink ${appMotion} hover:bg-mk-raised disabled:cursor-not-allowed disabled:opacity-50 ${appFocus}`

export const appToolbarBtnOn =
  `inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[8px] bg-mk-ink px-3.5 py-2 text-[13px] font-medium text-mk-canvas ${appMotion} hover:bg-mk-ink/90 disabled:cursor-not-allowed disabled:opacity-50 ${appFocus}`

export const appIconBtn =
  `inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-mk-ink-subtle ${appMotion} hover:bg-mk-raised hover:text-mk-ink disabled:cursor-not-allowed disabled:opacity-50 ${appFocus}`

export const appMenu =
  'z-50 min-w-[11rem] overflow-hidden rounded-[8px] border border-mk-line bg-mk-canvas p-1 text-mk-ink shadow-[var(--mk-shadow)]'

export const appMenuItem =
  `flex cursor-pointer items-center rounded-[8px] px-3 py-2 text-[13px] text-mk-ink outline-none ${appMotion} focus:bg-mk-raised data-[highlighted]:bg-mk-raised`

export const appInput =
  `w-full border-0 border-b border-mk-line-strong bg-transparent py-2 text-[13px] text-mk-ink placeholder:text-mk-ink-subtle ${appMotion} focus:border-mk-accent focus:outline-none focus-visible:border-mk-accent`

export const appField =
  `w-full rounded-[8px] border border-mk-line bg-mk-canvas px-3 py-2 text-[13px] text-mk-ink placeholder:text-mk-ink-subtle ${appMotion} focus:border-mk-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent/35`

export const appSelect =
  `w-full appearance-none rounded-[8px] border border-mk-line bg-mk-canvas py-2 pl-3 pr-10 text-[13px] text-mk-ink ${appMotion} focus:border-mk-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent/35`

export const appPage =
  'flex-1 overflow-y-auto bg-mk-raised font-mk-sans text-mk-ink'

export const appContainer = 'mk-container max-w-[1180px]'

export const appSection = 'mk-container max-w-[1180px] py-6 mk:py-10'

export const appSheet =
  'overflow-hidden rounded-[8px] border border-mk-line bg-mk-canvas shadow-[var(--mk-shadow)]'

export const appColHead =
  'text-[11px] font-semibold uppercase tracking-[0.06em] text-mk-ink-subtle'

export const bomTableCols =
  'mk:grid-cols-[minmax(0,1.8fr)_4.75rem_7rem_5.75rem_7.25rem_3.75rem]'

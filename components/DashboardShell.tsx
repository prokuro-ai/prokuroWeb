'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Link } from '@/lib/navigation'
import { useAuth } from '@/components/AuthProvider'
import AccessWall from '@/components/AccessWall'
import { ProkuroWordmark } from '@/components/brand/ProkuroLogo'
import { displayNameForUser, initialsForUser, signOut } from '@/lib/auth'
import { getBillingStatus, type BillingAccountStatus } from '@/lib/api'
import { ChevronsUpDown, LogOut, Menu, Settings, X } from 'lucide-react'
import { useMkDesktop } from '@/components/app/media'
import { useSettings } from '@/components/settings/SettingsContext'
import SettingsModal from '@/components/settings/SettingsModal'
import { PAGE, normalizeAppPath } from '@/lib/pageTitle'

type NavItem = {
  href: string
  label: string
  match: (pathname: string) => boolean
}

const WORK_NAV: NavItem[] = [
  {
    href: '/dashboard',
    label: PAGE.thisWeek,
    match: (pathname) => pathname === '/dashboard',
  },
  {
    href: '/boms',
    label: PAGE.boms,
    match: (pathname) => pathname === '/boms' || pathname.startsWith('/bom'),
  },
  {
    href: '/sourcing',
    label: PAGE.sourcing,
    match: (pathname) => pathname === '/sourcing',
  },
]

const ADMIN_NAV: NavItem = {
  href: '/admin',
  label: PAGE.admin,
  match: (pathname) => pathname === '/admin',
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = normalizeAppPath(usePathname())
  const { user, loading: authLoading, refresh } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [billing, setBilling] = useState<BillingAccountStatus | null>(null)
  const [billingLoaded, setBillingLoaded] = useState(false)
  const [billingError, setBillingError] = useState<string | null>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const desktop = useMkDesktop()
  const { open: settingsOpen, pane, openSettings, setPane, closeSettings } = useSettings()

  useEffect(() => {
    if (authLoading) return
    if (!user) router.replace('/login')
  }, [authLoading, user, router])

  useEffect(() => {
    if (authLoading || !user) return
    let cancelled = false
    setBillingLoaded(false)
    getBillingStatus()
      .then((status) => {
        if (cancelled) return
        setBilling(status)
        setBillingError(null)
      })
      .catch(() => {
        if (cancelled) return
        setBilling(null)
        setBillingError('Could not load access status')
      })
      .finally(() => {
        if (!cancelled) setBillingLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [authLoading, user])

  const isOperator = Boolean(billing?.is_operator)
  const provisioned = Boolean(billing?.provisioned || isOperator)

  useEffect(() => {
    if (!billingLoaded || isOperator) return
    if (pathname === '/admin') router.replace('/dashboard')
  }, [billingLoaded, isOperator, pathname, router])

  useEffect(() => {
    setMobileOpen(false)
    setProfileOpen(false)
  }, [pathname])

  useEffect(() => {
    if (desktop) setMobileOpen(false)
  }, [desktop])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setProfileOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  const navItems = useMemo(() => {
    if (!provisioned) return []
    return isOperator ? [...WORK_NAV, ADMIN_NAV] : WORK_NAV
  }, [provisioned, isOperator])

  const handleSignOut = async () => {
    await signOut()
    await refresh()
    router.push('/login')
  }

  if (authLoading || !user || !billingLoaded) {
    return (
      <div
        data-surface="light"
        className="flex h-dvh items-center justify-center bg-mk-canvas font-mk-sans text-[13px] text-mk-ink-subtle"
      >
        Loading…
      </div>
    )
  }

  const initials = initialsForUser(user)
  const displayName = displayNameForUser(user)

  const nav = (
    <nav className="flex flex-col gap-1 px-3" aria-label="App">
      {navItems.map((item) => {
        const active = item.match(pathname)
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-[8px] px-3 py-2.5 text-[length:var(--mk-text-sm)] tracking-[-0.015em] transition-[background-color,color] duration-[160ms] ease-[var(--ease-mk-out)] ${
              active
                ? 'bg-mk-ink font-semibold text-mk-canvas'
                : 'font-medium text-mk-ink-muted hover:bg-mk-canvas hover:text-mk-ink'
            }`}
            onClick={() => setMobileOpen(false)}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )

  const profileMenu = profileOpen ? (
    <div
      role="menu"
      className="absolute inset-x-0 bottom-full z-50 mb-2 overflow-hidden rounded-[8px] border border-mk-line bg-mk-canvas shadow-[var(--mk-shadow)]"
    >
      <div className="border-b border-mk-line px-3 py-2.5">
        <p className="truncate text-[13px] font-semibold leading-snug text-mk-ink">
          {displayName || user.email}
        </p>
        {displayName ? (
          <p className="mt-0.5 truncate text-[12px] leading-snug text-mk-ink-subtle">{user.email}</p>
        ) : null}
      </div>
      <div className="p-1">
        {provisioned ? (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              openSettings('profile')
              setProfileOpen(false)
            }}
            className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-mk-ink transition-colors hover:bg-mk-raised"
          >
            <Settings className="h-3.5 w-3.5 shrink-0 text-mk-ink-subtle" />
            <span>Settings</span>
          </button>
        ) : null}
        <button
          type="button"
          role="menuitem"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-mk-red transition-colors hover:bg-mk-red/5"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  ) : null

  let main: ReactNode
  if (billingError) {
    main = (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <p className="text-[13px] text-mk-red">{billingError}</p>
        <button
          type="button"
          className="mt-4 text-[13px] font-semibold text-mk-accent underline"
          onClick={() => {
            setBillingLoaded(false)
            getBillingStatus()
              .then((status) => {
                setBilling(status)
                setBillingError(null)
              })
              .catch(() => setBillingError('Could not load access status'))
              .finally(() => setBillingLoaded(true))
          }}
        >
          Retry
        </button>
      </div>
    )
  } else if (!provisioned) {
    main = <AccessWall />
  } else if (pathname === '/admin' && !isOperator) {
    main = (
      <div className="flex flex-1 items-center justify-center text-[13px] text-mk-ink-subtle">
        Redirecting…
      </div>
    )
  } else {
    main = children
  }

  return (
    <div data-surface="light" className="relative flex h-dvh bg-mk-canvas font-mk-sans text-mk-ink">
      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-mk-ink/20 mk:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(16.5rem,86vw)] flex-col border-r border-mk-line bg-mk-raised transition-transform duration-200 mk:static mk:w-56 mk:translate-x-0 xl:w-60 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full mk:translate-x-0'
        }`}
      >
        <div className="px-4 pb-5 pt-5 mk:px-5 mk:pb-6 mk:pt-7">
          <Link href={provisioned ? '/dashboard' : '/'} onClick={() => setMobileOpen(false)}>
            <ProkuroWordmark size={22} markClassName="text-mk-ink" />
          </Link>
        </div>

        {nav}

        <div className="mt-auto p-3">
          <div className="relative" ref={profileRef}>
            {profileMenu}
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className={`flex w-full items-center gap-2.5 rounded-[8px] border px-2.5 py-2 text-left transition-colors ${
                profileOpen || settingsOpen
                  ? 'border-mk-line bg-mk-canvas'
                  : 'border-transparent hover:bg-mk-canvas/80'
              }`}
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={profileOpen}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-mk-ink text-[11px] font-semibold text-mk-canvas">
                {initials}
              </div>
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-mk-ink">
                {displayName || user.email}
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-mk-ink-subtle" aria-hidden />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center px-3 mk:hidden">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-mk-ink hover:bg-mk-raised"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{main}</div>
      </div>
      {provisioned ? (
        <SettingsModal open={settingsOpen} pane={pane} onPaneChange={setPane} onClose={closeSettings} />
      ) : null}
    </div>
  )
}

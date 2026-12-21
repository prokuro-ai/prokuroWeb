'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { BadgeCheck, CreditCard, Menu, Plug, User, Users, X } from 'lucide-react'
import { appIconBtn, appSheet } from '@/components/app/chrome'
import BillingPane from './BillingPane'
import IntegrationsPane from './IntegrationsPane'
import PlanPane from './PlanPane'
import ProfilePane from './ProfilePane'
import TeamPane from './TeamPane'
import type { SettingsPane } from './SettingsContext'

const PANE_TITLE: Record<SettingsPane, string> = {
  profile: 'Profile',
  team: 'Team',
  plan: 'Plan',
  billing: 'Billing',
  integrations: 'Integrations',
}

export default function SettingsModal({
  open,
  pane,
  onPaneChange,
  onClose,
}: {
  open: boolean
  pane: SettingsPane
  onPaneChange: (pane: SettingsPane) => void
  onClose: () => void
}) {
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    if (!open) setNavOpen(false)
  }, [open])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 720px)')
    const closeIfWide = () => {
      if (media.matches) setNavOpen(false)
    }
    closeIfWide()
    media.addEventListener('change', closeIfWide)
    return () => media.removeEventListener('change', closeIfWide)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (navOpen) {
        setNavOpen(false)
        return
      }
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose, navOpen])

  if (!open) return null

  const choosePane = (next: SettingsPane) => {
    onPaneChange(next)
    setNavOpen(false)
  }

  const paneNav = (
    <nav className="flex flex-col gap-0.5 px-2" aria-label="Settings">
      <PaneButton
        active={pane === 'profile'}
        icon={<User className="h-3.5 w-3.5" />}
        label="Profile"
        onClick={() => choosePane('profile')}
      />
      <PaneButton
        active={pane === 'team'}
        icon={<Users className="h-3.5 w-3.5" />}
        label="Team"
        onClick={() => choosePane('team')}
      />
      <PaneButton
        active={pane === 'plan'}
        icon={<BadgeCheck className="h-3.5 w-3.5" />}
        label="Plan"
        onClick={() => choosePane('plan')}
      />
      <PaneButton
        active={pane === 'billing'}
        icon={<CreditCard className="h-3.5 w-3.5" />}
        label="Billing"
        onClick={() => choosePane('billing')}
      />
      <PaneButton
        active={pane === 'integrations'}
        icon={<Plug className="h-3.5 w-3.5" />}
        label="Integrations"
        onClick={() => choosePane('integrations')}
      />
    </nav>
  )

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-mk-ink/45 p-3 sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={`relative flex h-[min(44rem,calc(100dvh-1.5rem))] w-full max-w-4xl sm:h-[min(44rem,90vh)] ${appSheet}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <aside className="hidden w-[11.5rem] shrink-0 flex-col bg-mk-raised py-4 min-[720px]:flex">
          <p className="mb-3 px-4 text-[12px] font-medium text-mk-ink-subtle">Settings</p>
          {paneNav}
        </aside>

        {navOpen ? (
          <div className="absolute inset-0 z-10 flex min-[720px]:hidden">
            <div id="settings-menu" className="flex w-[min(16rem,78%)] flex-col bg-mk-raised py-4 shadow-[var(--mk-shadow)]">
              <div className="mb-3 flex items-center justify-between gap-2 pr-2 pl-4">
                <p className="text-[12px] font-medium text-mk-ink-subtle">Settings</p>
                <button
                  type="button"
                  className={appIconBtn}
                  aria-label="Close settings menu"
                  onClick={() => setNavOpen(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {paneNav}
            </div>
            <button
              type="button"
              className="min-w-0 flex-1 bg-mk-ink/20"
              aria-label="Close settings menu"
              onClick={() => setNavOpen(false)}
            />
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2 px-3 pt-4 pb-3 sm:px-6 sm:pt-5">
            <button
              type="button"
              className={`${appIconBtn} min-[720px]:hidden`}
              aria-label="Settings menu"
              aria-expanded={navOpen}
              aria-controls="settings-menu"
              onClick={() => setNavOpen((current) => !current)}
            >
              <Menu className="h-4 w-4" />
            </button>
            <h2 id="settings-title" className="min-w-0 flex-1 truncate mk-app-heading text-mk-ink">
              {PANE_TITLE[pane]}
            </h2>
            <button type="button" onClick={onClose} className={appIconBtn} aria-label="Close settings">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 sm:px-6 sm:pb-6">
            {pane === 'profile' ? (
              <ProfilePane />
            ) : pane === 'team' ? (
              <TeamPane />
            ) : pane === 'plan' ? (
              <PlanPane />
            ) : pane === 'integrations' ? (
              <IntegrationsPane />
            ) : (
              <BillingPane />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function PaneButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-11 items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors min-[720px]:min-h-0 ${
        active ? 'bg-mk-canvas text-mk-ink' : 'text-mk-ink-muted hover:bg-mk-canvas/70 hover:text-mk-ink'
      }`}
    >
      {icon}
      {label}
    </button>
  )
}

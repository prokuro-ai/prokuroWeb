'use client'

import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { appGhostBtn, appPrimaryBtn } from '@/components/app/chrome'
import { GOOGLE_UPLOAD_RESUME_KEY } from '@/components/settings/helpers'
import {
  getGooglePickerToken,
  getGoogleSheetsStatus,
  GoogleSheetsRevokedError,
  importGoogleSheetTab,
  listGoogleSpreadsheets,
  listGoogleTabs,
  startGoogleSheets,
  type GoogleSheetTab,
  type GoogleSpreadsheet,
} from '@/lib/api'
import { getGooglePickerApiKey, openGoogleSpreadsheetPicker } from '@/lib/googlePicker'

export default function BomGoogleSheetImport({
  accountId,
  canManage,
  disabled,
  onFile,
}: {
  accountId: string
  canManage: boolean
  disabled?: boolean
  onFile: (file: File) => void
}) {
  const [connected, setConnected] = useState<boolean | null>(null)
  const [spreadsheets, setSpreadsheets] = useState<GoogleSpreadsheet[]>([])
  const [tabs, setTabs] = useState<GoogleSheetTab[]>([])
  const [spreadsheetId, setSpreadsheetId] = useState('')
  const [tab, setTab] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [picking, setPicking] = useState(false)

  const handleConnect = async () => {
    setBusy(true)
    setError(null)
    try {
      try {
        sessionStorage.setItem(GOOGLE_UPLOAD_RESUME_KEY, 'sheets')
      } catch {
        /* ignore */
      }
      const { url } = await startGoogleSheets(accountId)
      window.location.href = url
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start Google Sheets')
      setBusy(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    getGoogleSheetsStatus(accountId)
      .then(async (status) => {
        if (cancelled) return
        setConnected(Boolean(status.connected))
        if (status.status === 'revoked') {
          setError('Google access was revoked. Reconnect it in Settings.')
        }
        if (!status.connected) return
        try {
          const files = await listGoogleSpreadsheets(accountId)
          if (!cancelled) setSpreadsheets(files)
        } catch (err) {
          if (cancelled) return
          if (err instanceof GoogleSheetsRevokedError) {
            setConnected(false)
            setError('Google access was revoked. Reconnect it in Settings.')
            return
          }
          setError(err instanceof Error ? err.message : 'Could not load recent Google Sheets')
        }
      })
      .catch((err) => {
        if (cancelled) return
        setConnected(false)
        setError(err instanceof Error ? err.message : 'Could not load Google Sheets')
      })
    return () => {
      cancelled = true
    }
  }, [accountId])

  useEffect(() => {
    if (!spreadsheetId) {
      setTabs([])
      setTab('')
      return
    }
    let cancelled = false
    listGoogleTabs(accountId, spreadsheetId)
      .then((next) => {
        if (cancelled) return
        setTabs(next)
        setTab(next[0]?.title ?? '')
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof GoogleSheetsRevokedError) {
          setConnected(false)
          setError('Google access was revoked. Reconnect it in Settings.')
          return
        }
        setError(err instanceof Error ? err.message : 'Could not load tabs')
      })
    return () => {
      cancelled = true
    }
  }, [accountId, spreadsheetId])

  const sheet = useMemo(
    () => spreadsheets.find((item) => item.id === spreadsheetId) ?? null,
    [spreadsheets, spreadsheetId],
  )

  const handlePickFromDrive = async () => {
    const apiKey = getGooglePickerApiKey()
    if (!apiKey) {
      setError('Google Picker is not configured on this environment.')
      return
    }
    setPicking(true)
    setError(null)
    try {
      const token = await getGooglePickerToken(accountId)
      const picked = await openGoogleSpreadsheetPicker({
        accessToken: token.access_token,
        appId: token.app_id,
        apiKey,
      })
      if (!picked) return
      setSpreadsheets((prev) => [picked, ...prev.filter((item) => item.id !== picked.id)])
      setSpreadsheetId(picked.id)
    } catch (err) {
      if (err instanceof GoogleSheetsRevokedError) {
        setConnected(false)
        setError('Google access was revoked. Reconnect it in Settings.')
        return
      }
      setError(err instanceof Error ? err.message : 'Could not open Google Drive picker')
    } finally {
      setPicking(false)
    }
  }

  const handleImport = async () => {
    if (!spreadsheetId || !tab) return
    setBusy(true)
    setError(null)
    try {
      const imported = await importGoogleSheetTab(accountId, {
        spreadsheet_id: spreadsheetId,
        tab,
        name: sheet?.name,
      })
      onFile(new File([imported.csv], imported.filename, { type: 'text/csv' }))
    } catch (err) {
      if (err instanceof GoogleSheetsRevokedError) {
        setConnected(false)
        setError('Google access was revoked. Reconnect it in Settings.')
        return
      }
      setError(err instanceof Error ? err.message : 'Could not import that sheet')
    } finally {
      setBusy(false)
    }
  }

  if (connected !== true) {
    return (
      <div className="rounded-[8px] bg-mk-raised px-4 py-4">
        {connected === null ? (
          <p className="flex items-center gap-2 text-[13px] text-mk-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Checking Google Sheets…
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-mk-ink">Google Sheets is not connected</p>
              <p className="mt-1 text-[12px] text-mk-ink-muted">
                {error ??
                  (canManage
                    ? 'Connect Google once for this account. You will come back here to pick a sheet.'
                    : 'Ask an owner or admin to connect Google Sheets.')}
              </p>
            </div>
            {canManage ? (
              <button
                type="button"
                className={appPrimaryBtn}
                disabled={busy}
                onClick={() => void handleConnect()}
              >
                {busy ? 'Connecting…' : 'Connect'}
              </button>
            ) : null}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {error ? <p className="text-[13px] text-mk-red">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={spreadsheetId ? appGhostBtn : appPrimaryBtn}
          disabled={disabled || busy || picking}
          onClick={() => void handlePickFromDrive()}
        >
          {picking ? 'Opening Drive…' : 'Choose from Google Drive'}
        </button>
        {spreadsheets.length === 0 ? (
          <p className="text-[12px] text-mk-ink-muted">
            Pick a spreadsheet from Google Drive to import a tab as a BOM.
          </p>
        ) : null}
      </div>

      {spreadsheets.length > 0 ? (
        <div>
          <p className="mb-2 text-[12px] font-medium text-mk-ink-subtle">Recent sheets</p>
          <ul className="max-h-52 divide-y divide-mk-line overflow-y-auto rounded-[8px] bg-mk-raised">
            {spreadsheets.map((item) => {
              const on = item.id === spreadsheetId
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={disabled || busy || picking}
                    onClick={() => setSpreadsheetId(item.id)}
                    className={`flex w-full items-center px-4 py-3 text-left text-[13px] transition-colors disabled:opacity-50 ${
                      on ? 'bg-mk-canvas font-medium text-mk-ink' : 'text-mk-ink hover:bg-mk-canvas/70'
                    }`}
                  >
                    <span className="truncate">{item.name || 'Untitled spreadsheet'}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {spreadsheetId ? (
        <div>
          <p className="mb-2 text-[12px] font-medium text-mk-ink-subtle">Tab</p>
          {tabs.length === 0 ? (
            <p className="text-[13px] text-mk-ink-muted">No tabs in that spreadsheet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {tabs.map((item) => {
                const on = item.title === tab
                return (
                  <button
                    key={`${item.sheet_id}-${item.title}`}
                    type="button"
                    disabled={disabled || busy || picking}
                    onClick={() => setTab(item.title)}
                    className={`rounded-[8px] px-3 py-1.5 text-[13px] transition-colors disabled:opacity-50 ${
                      on ? 'bg-mk-ink text-mk-canvas' : 'bg-mk-raised text-mk-ink hover:bg-mk-raised-2'
                    }`}
                  >
                    {item.title || 'Untitled'}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ) : null}

      <button
        type="button"
        className={appPrimaryBtn}
        disabled={disabled || busy || picking || !spreadsheetId || !tab}
        onClick={() => void handleImport()}
      >
        {busy ? 'Adding…' : 'Add this sheet'}
      </button>
    </div>
  )
}

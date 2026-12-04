import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BomGoogleSheetImport from '@/components/BomGoogleSheetImport'
import * as api from '@/lib/api'
import * as googlePicker from '@/lib/googlePicker'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    getGoogleSheetsStatus: vi.fn(),
    listGoogleSpreadsheets: vi.fn(),
    listGoogleTabs: vi.fn(),
    getGooglePickerToken: vi.fn(),
    importGoogleSheetTab: vi.fn(),
    startGoogleSheets: vi.fn(),
  }
})

vi.mock('@/lib/googlePicker', () => ({
  getGooglePickerApiKey: vi.fn(),
  openGoogleSpreadsheetPicker: vi.fn(),
}))

describe('BomGoogleSheetImport', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.getGoogleSheetsStatus).mockResolvedValue({ connected: true, configured: true })
    vi.mocked(api.listGoogleSpreadsheets).mockResolvedValue([])
    vi.mocked(googlePicker.getGooglePickerApiKey).mockReturnValue('picker-api-key')
  })

  afterEach(() => {
    cleanup()
  })

  it('picks a spreadsheet via Google Picker, loads its tabs, and imports CSV', async () => {
    const user = userEvent.setup()
    const onFile = vi.fn()
    vi.mocked(api.getGooglePickerToken).mockResolvedValue({
      access_token: 'ya29.test',
      expires_in: 3600,
      app_id: '575689358060',
    })
    vi.mocked(googlePicker.openGoogleSpreadsheetPicker).mockResolvedValue({
      id: 'sheet-42',
      name: 'Main Board BOM',
    })
    vi.mocked(api.listGoogleTabs).mockResolvedValue([
      { title: 'Parts', sheet_id: 0, index: 0 },
      { title: 'Notes', sheet_id: 1, index: 1 },
    ])
    vi.mocked(api.importGoogleSheetTab).mockResolvedValue({
      filename: 'Main Board BOM.csv',
      csv: 'MPN,Qty\nLM7805CT,2',
    })

    render(<BomGoogleSheetImport accountId="acct-1" canManage onFile={onFile} />)

    const chooseBtn = await screen.findByRole('button', { name: 'Choose from Google Drive' })
    await user.click(chooseBtn)

    expect(api.getGooglePickerToken).toHaveBeenCalledWith('acct-1')
    expect(googlePicker.openGoogleSpreadsheetPicker).toHaveBeenCalledWith({
      accessToken: 'ya29.test',
      appId: '575689358060',
      apiKey: 'picker-api-key',
    })

    await screen.findByRole('button', { name: 'Main Board BOM' })
    await screen.findByRole('button', { name: 'Parts' })

    const addBtn = screen.getByRole('button', { name: 'Add this sheet' })
    await user.click(addBtn)

    await waitFor(() => expect(onFile).toHaveBeenCalledTimes(1))
    expect(api.importGoogleSheetTab).toHaveBeenCalledWith('acct-1', {
      spreadsheet_id: 'sheet-42',
      tab: 'Parts',
      name: 'Main Board BOM',
    })
    const uploaded = onFile.mock.calls[0][0] as File
    expect(uploaded.name).toBe('Main Board BOM.csv')
  })

  it('shows a clear error if NEXT_PUBLIC_GOOGLE_PICKER_API_KEY is missing', async () => {
    const user = userEvent.setup()
    vi.mocked(googlePicker.getGooglePickerApiKey).mockReturnValue(null)

    render(<BomGoogleSheetImport accountId="acct-1" canManage onFile={vi.fn()} />)

    const chooseBtn = await screen.findByRole('button', { name: 'Choose from Google Drive' })
    await user.click(chooseBtn)

    expect(screen.getByText('Google Picker is not configured on this environment.')).toBeTruthy()
    expect(api.getGooglePickerToken).not.toHaveBeenCalled()
  })

  it('prompts reconnect when picker token reports revoked access', async () => {
    const user = userEvent.setup()
    vi.mocked(api.getGooglePickerToken).mockRejectedValue(new api.GoogleSheetsRevokedError())

    render(<BomGoogleSheetImport accountId="acct-1" canManage onFile={vi.fn()} />)

    const chooseBtn = await screen.findByRole('button', { name: 'Choose from Google Drive' })
    await user.click(chooseBtn)

    await screen.findByText('Google Sheets is not connected')
    expect(screen.getByText('Google access was revoked. Reconnect it in Settings.')).toBeTruthy()
  })
})

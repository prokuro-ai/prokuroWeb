export type PickedGoogleSpreadsheet = {
  id: string
  name: string
}

type GooglePickerDoc = {
  id?: string
  name?: string
}

type GooglePickerCallbackData = {
  action?: string
  docs?: GooglePickerDoc[]
}

type GoogleDocsView = {
  setIncludeFolders: (include: boolean) => GoogleDocsView
  setSelectFolderEnabled: (enabled: boolean) => GoogleDocsView
  setMimeTypes: (mimeTypes: string) => GoogleDocsView
}

type GooglePickerInstance = {
  setVisible: (visible: boolean) => void
}

type GooglePickerBuilder = {
  addView: (view: GoogleDocsView) => GooglePickerBuilder
  setOAuthToken: (token: string) => GooglePickerBuilder
  setDeveloperKey: (key: string) => GooglePickerBuilder
  setAppId: (appId: string) => GooglePickerBuilder
  setOrigin: (origin: string) => GooglePickerBuilder
  setCallback: (cb: (data: GooglePickerCallbackData) => void) => GooglePickerBuilder
  build: () => GooglePickerInstance
}

type GooglePickerGlobal = {
  gapi?: {
    load: (
      module: string,
      opts: {
        callback: () => void
        onerror?: () => void
        timeout?: number
        ontimeout?: () => void
      },
    ) => void
  }
  google?: {
    picker?: {
      Action: { PICKED: string; CANCEL: string }
      ViewId: { SPREADSHEETS: string }
      DocsView: new (viewId: string) => GoogleDocsView
      PickerBuilder: new () => GooglePickerBuilder
    }
  }
}

const GAPI_SCRIPT_SRC = 'https://apis.google.com/js/api.js'
const SPREADSHEET_MIME = 'application/vnd.google-apps.spreadsheet'

let pickerReadyPromise: Promise<void> | null = null

export function getGooglePickerApiKey(): string | null {
  return process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY?.trim() || null
}

function pickerGlobal(): GooglePickerGlobal {
  return window as unknown as GooglePickerGlobal
}

function loadGapiScript(): Promise<void> {
  if (pickerGlobal().gapi) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GAPI_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Could not load Google Picker')), {
        once: true,
      })
      return
    }
    const script = document.createElement('script')
    script.src = GAPI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      reject(new Error('Could not load Google Picker'))
    }
    document.head.appendChild(script)
  })
}

function ensurePickerLoaded(): Promise<void> {
  if (pickerGlobal().google?.picker) return Promise.resolve()
  if (!pickerReadyPromise) {
    pickerReadyPromise = loadGapiScript()
      .then(
        () =>
          new Promise<void>((resolve, reject) => {
            const gapi = pickerGlobal().gapi
            if (!gapi) {
              reject(new Error('Could not load Google Picker'))
              return
            }
            gapi.load('picker', {
              callback: () => resolve(),
              onerror: () => reject(new Error('Could not load Google Picker')),
              timeout: 10000,
              ontimeout: () => reject(new Error('Google Picker timed out while loading')),
            })
          }),
      )
      .catch((err) => {
        pickerReadyPromise = null
        throw err
      })
  }
  return pickerReadyPromise
}

export async function openGoogleSpreadsheetPicker(params: {
  accessToken: string
  appId: string
  apiKey: string
}): Promise<PickedGoogleSpreadsheet | null> {
  if (typeof window === 'undefined') {
    throw new Error('Google Picker is only available in the browser')
  }
  await ensurePickerLoaded()
  const pickerApi = pickerGlobal().google?.picker
  if (!pickerApi) {
    throw new Error('Could not load Google Picker')
  }

  return new Promise((resolve) => {
    const view = new pickerApi.DocsView(pickerApi.ViewId.SPREADSHEETS)
      .setIncludeFolders(true)
      .setSelectFolderEnabled(false)
      .setMimeTypes(SPREADSHEET_MIME)

    const picker = new pickerApi.PickerBuilder()
      .addView(view)
      .setOAuthToken(params.accessToken)
      .setDeveloperKey(params.apiKey)
      .setAppId(params.appId)
      .setOrigin(window.location.origin)
      .setCallback((data) => {
        if (data.action === pickerApi.Action.PICKED) {
          const doc = data.docs?.[0]
          resolve(doc?.id ? { id: doc.id, name: doc.name?.trim() || 'Untitled spreadsheet' } : null)
        } else if (data.action === pickerApi.Action.CANCEL) {
          resolve(null)
        }
      })
      .build()

    picker.setVisible(true)
  })
}

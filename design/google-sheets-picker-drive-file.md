# Google Sheets: `drive.file` + Google Picker

**Status:** draft — ready for review before implementation
**Follows:** `design/google-workspace-sheets.md`
**Repos:** `prokuroBackend`, `prokuroWeb`, `prokuroInfrastructureCDK` (+ GCP Console setup)

## Why

The v1 Google Sheets integration in `crates/prokuroGateway/src/integrations/google.rs` requests:

- `https://www.googleapis.com/auth/spreadsheets.readonly` (**Sensitive** — requires Google sensitive-scope verification + demo video, ~10 business days)
- `https://www.googleapis.com/auth/drive.metadata.readonly` (**Restricted** — requires restricted-scope verification + paid annual third-party CASA security assessment, ~6+ weeks)

Until verified, an External production app shows Google's "Google hasn't verified this app (unsafe)" warning, hits a 100-lifetime-user cap, and gets blocked by strict corporate Google Workspace IT policies.

Google's Sheets API v4 docs accept **`https://www.googleapis.com/auth/drive.file`** (**Non-sensitive**) for both `spreadsheets.get` (tabs) and `spreadsheets.values.get` (cell values) once the user selects a spreadsheet through **Google Picker**. Moving to `drive.file` + Google Picker drops both Restricted and Sensitive scopes so the app only needs basic **Brand verification** (~2–3 business days, free, no CASA audit) and only accesses spreadsheets the customer explicitly chooses.

## What it does

1. Admin connects Google once (same per-account flow as v1), requesting only `https://www.googleapis.com/auth/drive.file`.
2. In the BOM upload modal (`Google Sheets` tab), a writer clicks **Choose from Google Drive**, which opens Google's native Picker filtered to Google Spreadsheets.
3. Picking a spreadsheet grants Prokuro's OAuth client (`appId`) access to that specific file under the connected Google account.
4. Existing tab listing (`GET .../spreadsheets/{id}/tabs`) and tab import (`POST .../import` → CSV → existing column-mapping modal → parse/analyze/save) run unchanged.
5. `GET .../spreadsheets` stays as an optional "Recently opened sheets" shortcut because under `drive.file`, Drive `files.list` automatically returns only spreadsheets previously selected with Prokuro.

## Services & repos touched

### GCP Console (manual prerequisite)
- Enable **Google Picker API** in the GCP project (`575689358060`).
- Create a browser API key restricted to **Google Picker API** + HTTP referrers (`https://home.prokuro.ai/*`, `http://localhost:3010/*`).
- In **Google Auth Platform → Data Access**, remove `spreadsheets.readonly` and `drive.metadata.readonly`, and add `https://www.googleapis.com/auth/drive.file`.
- Submit **Brand verification** (Branding already has `https://prokuro.ai`, `/privacy`, `/terms`).

### `prokuroBackend` (`gateway`)
- `crates/prokuroGateway/src/integrations/google.rs`
  - Change `SCOPES` from `spreadsheets.readonly drive.metadata.readonly` to `https://www.googleapis.com/auth/drive.file`.
  - Add `POST /v1/accounts/{account_id}/integrations/google/picker-token` (`require_account` + `require_write`): exchanges the account's encrypted refresh token for a short-lived Google `access_token` and returns `{ access_token, expires_in, app_id }` with `Cache-Control: no-store`.
  - Derive `app_id` (GCP project number) from the leading numeric prefix before `-` of `GOOGLE_SHEETS_CLIENT_ID` (overridable via `GOOGLE_PICKER_APP_ID`).
  - Keep `GET .../spreadsheets`, `GET .../spreadsheets/{id}/tabs`, `POST .../import`, status, and disconnect unchanged.
- `crates/prokuroGateway/src/lib.rs`
  - Register `POST /v1/accounts/{account_id}/integrations/google/picker-token`.

### `prokuroWeb`
- `app/api/accounts/[accountId]/integrations/google/picker-token/route.ts` — proxy to gateway with `Cache-Control: no-store`.
- `lib/api.ts` — add `getGooglePickerToken(accountId)`.
- `lib/googlePicker.ts` — lazy-load `https://apis.google.com/js/api.js` (`gapi.load('picker')`), construct `google.picker.PickerBuilder` with `DocsView(ViewId.SPREADSHEETS)`, `.setOAuthToken(access_token)`, `.setDeveloperKey(NEXT_PUBLIC_GOOGLE_PICKER_API_KEY)`, `.setAppId(app_id)`, and resolve `{ id, name }` (or `null` on cancel).
- `components/BomGoogleSheetImport.tsx` — primary **Choose from Google Drive** button launching Picker; keep previously-picked list (when non-empty) + existing tab picker + **Add this sheet** action.

### `prokuroInfrastructureCDK`
- `lib/config.ts`, `lib/app.ts`, `lib/constructs/amplify-web.ts` — wire `GOOGLE_PICKER_API_KEY` from deploy `.env` to Amplify env var `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` (same pattern as `stripePublishableKey`; `app_id` comes from the gateway response so no second web env var is required).

## How it fits the current architecture

- Preserves all three locked decisions from `design/google-workspace-sheets.md` (one grant per Prokuro account on `prokuro-members`, callback on `https://api.prokuro.ai/v1/integrations/google/callback`, `can_write` to import and `require_manage_team` to connect/disconnect).
- Zero changes to DynamoDB schema, token encryption (`GOOGLE_TOKEN_KEY`), parser, enrichment, or the column-mapping modal.
- Reuses `sheets.googleapis.com/v4` tab and values endpoints as-is.

## Trade-offs & security notes

- **`drive.file` includes write capability on picked files** (Google does not offer a `drive.file.readonly` scope). Gateway enforces read-only behavior by only issuing `GET` calls to Sheets/Drive APIs.
- **Short-lived `access_token` reaches the browser for Picker:** Any `can_write` member who clicks **Choose from Google Drive** receives a short-lived `drive.file` access token for the connecting admin's Google account in memory (not stored in `localStorage` or cookies, `Cache-Control: no-store`). This matches the v1 caveat in `design/google-workspace-sheets.md` ("editors see whatever Sheets that connecting admin's Google can see"). If stricter per-user isolation is ever needed later, Picker can switch to a per-user Google Identity Services token client.
- **Alternative considered (rejected):** Keeping `spreadsheets.readonly` alone + pasting a Sheet URL avoids CASA, but still requires Sensitive-scope verification (~10 business days + YouTube demo video), still asks customers for read access to *all* spreadsheets in their Drive, and gives worse UX than browsing/searching in Picker.

## Failure modes

- **Existing pre-migration connections:** Refresh tokens granted under the old scopes still work for `spreadsheets`, `tabs`, and `import`; once scopes are swapped in GCP Console, new connects/reconnects receive `drive.file`. If an older token fails with `403`/`401` after Picker selection, surface a clear prompt to disconnect and reconnect in Settings.
- **`NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` unset or `apis.google.com` blocked (ad blocker / corporate proxy):** Detect script load / missing key cleanly, show an actionable error message, and keep any previously-picked sheets list usable.
- **Wrong `app_id` passed to `.setAppId(...)`:** Google Picker opens and returns a `fileId`, but subsequent `sheets.googleapis.com/v4` calls return `404`/`403` because `drive.file` binds the per-file grant to `appId` (must be the numeric GCP project number matching `GOOGLE_SHEETS_CLIENT_ID`). Unit-test `app_id` extraction and verify end-to-end on `home.prokuro.ai`.
- **Token revoked by user in Google:** `POST .../picker-token` returns `409 Conflict` (`status: "revoked"`), marks Dynamo item `revoked`, and UI prompts reconnect (same handling as `list`/`tabs`/`import`).
- **Popup / modal z-index clash:** Google Picker renders an overlay iframe on `document.body`; verify it stacks cleanly above `BomBulkUploadModal` and doesn't trap focus or close the modal on outside click.

## Task breakdown (small PRs)

1. **PR 1 (`prokuroBackend`):** Switch `SCOPES` to `drive.file` + add `POST .../picker-token` + unit tests.
2. **PR 2 (`prokuroInfrastructureCDK`):** Wire `GOOGLE_PICKER_API_KEY` → Amplify `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY`.
3. **PR 3 (`prokuroWeb`):** Add proxy route, `lib/googlePicker.ts`, update `BomGoogleSheetImport.tsx`, unit tests.
4. **End-to-end AWS verify:** Update GCP Console scopes + Picker API key, deploy, test connect → Picker → tab → BOM import on `https://home.prokuro.ai` with a `@prokuro.ai` account, then submit Brand verification.

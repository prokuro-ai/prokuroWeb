# ERP live connectors — Oracle, Microsoft, SAP

**Canonical design:** `prokuroBackend/design/erp-live-connectors.md` (read that file in full before implementing).

**v1:** real OAuth / vendor login → read-only live pull of BOMs for **NetSuite → Dynamics 365 Business Central → SAP S/4HANA Cloud** into the existing analyze pipeline. File CSV import stays as fallback only. No ERP write-back.

**Not this story:** uploading `erp-*.csv` with a Source dropdown preset, or “Request live sync” interest flags.

## Web work (after each backend client is verified on a deployed stack)

Replace **Request live sync** in `components/settings/IntegrationsPane.tsx` for NetSuite / Dynamics / SAP with:

- Connect / Disconnect (account admin)
- Company / subsidiary / plant picker
- Import from live BOM list + Sync now + last error
- Honest copy: no “Connected” until a successful live pull

Keep waitlist / file-import help for Epicor, QuickBooks, Other.

## Pattern

Copy Google Sheets: account-scoped grant, gateway callback on `api.prokuro.ai`, Connect ≠ Cognito login. See `design/google-workspace-sheets.md`.

## Gate

No merge until Chrome E2E on Amplify proves **vendor login → import BOM → lines on BOM page** for that ERP. CSV-only smoke does not count.

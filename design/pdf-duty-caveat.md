# PDF duty caveat (SCRUM-27)

## What

BOM PDF header states duty is a planning estimate from HTS and Section 301, not a customs filing.

## Touches

- `lib/export.ts` — caveat under the report title
- `lib/export.test.ts` — assert caveat text

## Locked

- PDF still downloads from the BOM page
- Decision table unchanged
- No new columns

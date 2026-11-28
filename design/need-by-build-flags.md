# Need-by (web)

Mirrors `prokuroBackend/design/need-by-build-flags.md`.

## Locked

- Need-by is **Prokuro-only**. Not ingested from BOM files or column mapping. Empty after upload.
- File ingest (`5ff4f18`) was superseded; never re-offer Need by in mapping.
- Lead highlight uses `leadMissesNeedBy`, which ignores factory lead when stock covers qty.

## UI

- **BOM:** calm “When do you need these parts?” (toolbar / panel). No scoring lectures. Per-line dates in Edit. Apply-all warns it replaces line dates.
- **Sourcing / cart:** plain “won’t make {date}” / short-stock callouts when warranted.
- Apply-all: `POST /api/boms/{id}/need-by`.

## Known limit

Stock-below uses per-board line qty until a build multiplier exists.

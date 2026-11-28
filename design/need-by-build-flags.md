# Need-by (web)

Mirrors `prokuroBackend/design/need-by-build-flags.md`.

## Locked

- Need-by is **Prokuro-only**. Not ingested from BOM files or column mapping. Empty after upload.
- File ingest (`5ff4f18`) was superseded; never re-offer Need by in mapping.
- Lead highlight uses `leadMissesNeedBy`, which ignores factory lead when stock covers qty.
- **Not** a BOM table column. **Not** a banner/popup on the BOM page.

## UI

- **Sourcing / cart:** set one optional Need by date for the cart (persists with the cart). Plain “won’t make {date}” / short-stock callouts when warranted.
- BOM page only shows schedule risk via Lead highlighting when a line still carries a stored need-by from older data; buyers do not edit dates there.

## Known limit

Stock-below uses per-board line qty until a build multiplier exists.

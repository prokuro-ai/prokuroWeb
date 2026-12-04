# Multi-board selection in Sourcing

## What it does
Lets buyers select one, several, or all boards in the `/sourcing` catalog dropdown (`BoardPicker`), filtering the table to parts used on any selected board, summing default quantities across the selected boards, and adding all parts from the selected boards to the cart with one button (`Add all` / `Add whole board` / `Add N boards`).

## Repos & services touched
- `prokuroWeb` only (`components/sourcing/BoardPicker.tsx`, `components/sourcing/PartsCatalog.tsx`, `components/sourcing/PartsCatalog.test.tsx`). No backend or infra changes.

## Fit with current architecture
- `PartsCatalog` already receives `boards: Board[]` and deduplicated `catalog: CatalogPart[]` with per-board `part.uses`.
- Switching `boardId: string` to `selectedBoardIds: string[]` (empty = All boards) and `BoardPicker` from Radix `RadioGroup` to `CheckboxItem` (keeping the menu open on board toggle) requires no API, storage, or cart schema changes.

## Failure modes
- **Selected board disappears after reload/delete:** `selectedIdSet` filters against current `boards` IDs, falling back cleanly to All boards when none remain.
- **Zero boards selected via unchecking last board:** empty selection naturally equals All boards, so the catalog never goes blank.
- **Pagination after changing selection:** `queryKey` includes sorted selected board IDs, resetting to page 0.

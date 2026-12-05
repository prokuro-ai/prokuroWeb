# Per-board BOM multipliers in Sourcing

## What it does
Lets buyers set an independent build multiplier for each board in `/sourcing` (for example, `2× Controller` + `5× Power`) and add all selected boards to the cart in one click with shared components accurately summed across boards.

- When a single board is active, the toolbar `Builds` stepper controls that board's multiplier directly.
- When two or more boards are active (`All boards` with ≥2 boards, or multiple boards checked in `BoardPicker`), a compact **Builds per board** strip appears below the toolbar with an independent stepper for each active board.
- The toolbar `Builds` stepper still works as a batch control for all active boards at once (showing `—` when active boards have mixed counts, and offering a `Reset` action back to `1×` whenever any active board is `> 1`).
- Table row default quantities and the primary add button (`Add all` / `Add whole board` / `Add N boards` / `Add N builds`) reflect each board's multiplier live.

## Repos & services touched
- `prokuroWeb` only:
  - `design/per-board-bom-multipliers.md`
  - `components/app/QtyInput.tsx`
  - `components/sourcing/PartsCatalog.tsx`
  - `components/sourcing/PartsCatalog.test.tsx`
- No backend (`prokuroBackend`) or infrastructure (`prokuroInfrastructureCDK`) changes.

## Fit with current architecture
- `PartsCatalog` already receives `boards: Board[]` and deduplicated `catalog: CatalogPart[]` where each `use` carries `{ bomId, bomName, quantity }`.
- Replacing the single `builds: string` state with `boardBuilds: Record<string, string>` (defaulting to `'1'` per board) lets `defaultQty` compute `sum(use.quantity * countFor(use.bomId))` across active boards and lets bulk add reduce `boardToCart(board, countFor(board.id))` through `addToCart`, which already merges shared MPNs and repeats cleanly.
- No API, DynamoDB, localStorage, or cart schema changes are required.

## Failure modes
- **Board removed or reloaded:** `activeBoards` only iterates over current `boards`, so stale keys in `boardBuilds` are harmlessly ignored.
- **Cleared or invalid input while typing:** Empty or non-positive raw text falls back to `1` in all quantity calculations and normalizes back to `'1'` on blur so a `0` or `NaN` quantity can never be added to the cart.
- **Mixed multipliers + global stepper:** When active boards have different counts, the toolbar `Builds` input renders empty with placeholder `—`; typing or stepping sets every currently active board to the new value without overwriting deselected boards' counts.
- **Explicit per-row quantity draft:** Manually editing a single part's row quantity still overrides its computed default until added, matching existing behavior.
- **Many boards / long board names:** The per-board strip uses full-width rows inside a bounded scroll container (`max-h-48 overflow-y-auto`) and truncates overflow (`min-w-0 flex-1 truncate` with full `title` tooltip), so timestamp-prefixed BOM names remain readable without pushing the table below the fold.

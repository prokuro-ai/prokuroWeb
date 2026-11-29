# Dashboard — which build, which date, what it lists at

**Status:** decided — board rows carry the date, the miss count, and the list price; call rows carry the line’s extended price and need-by
**Repos touched:** `prokuroWeb`, `prokuroGateway` in `prokuroBackend`

> Design docs live in `design/`, not `docs/` — `docs/` is the generated GitHub Pages output and is served publicly on `prokuro.ai`.

## Problem

“What to do this week” is a call count, a heat grid of situation counts, and a capped call list. A buyer deciding what to build needs three facts: which board misses its date, which parts threaten that date, and what the board lists at for the quantities already on the BOM.

## What the buyer sees

**Boards.** The situation heat columns go away. Each board row shows:

- Earliest need-by on that board, or a blank when no line has one.
- How many lines miss that date. A miss is the same rule as `leadMissesNeedBy` in `prokuroWeb/lib/risk.ts` and `lead_misses_need_by` in `prokuroGateway`: factory lead arrives after the line’s own need-by, and stock does not cover the quantity.
- **List price.** The sum of each in-stock line’s extended price. Out-of-stock lines are left out. A line with no usable price is counted, and the cell stays blank rather than printing $0. The column says “List price”, meaning “at current breaks, for the quantities on the BOM.” It does not say production cost.

Boards that miss a date sort first, then the existing at-risk ranking in `rankBoards`. “Needs a call” stays. The account card keeps the call count and adds one line when any board misses a date: how many boards. There is no account-wide dollar total.

**Calls.** Each row already has the full line, including `price_breaks`, `quantity`, and `need_by`. The row shows that line’s extended list price through the existing `extendedPrice`, and it shows the need-by. When the lead misses that date, the row says so. The headline, part number, risk label, and link into the BOM stay. Situation counts stay as supporting detail on the call, not as the board table.

Savings stay off this page. Spec-match dollars are not stored on the line, so a “you saved” total would have nothing behind it. The Cost column formula in `prokuroWeb/lib/linePrice.ts` stays as it is.

## Where the numbers come from

`FlaggedFeed::add` already walks every line to build `BoardTally`. That walk is where the board facts are counted. The total is not stored on the BOM record. The capped `items` list cannot price a board, because it drops the in-stock lines that still cost money.

`BoardTally` gains fields, serde-defaulted so an older client still parses:

- `listPrice`: a number when at least one line priced, omitted when none did
- `listPriceUnpriced`: count of in-stock lines with no usable price
- `needBy`: earliest `YYYY-MM-DD` on the board, if any
- `missesNeedBy`: count of lines whose lead misses their own need-by

Extended price matches `linePrice.ts`. Take the highest break at or below the line quantity. If every break is above that quantity, use that lowest break’s unit price times the quantity. Skip `outofstock`. A missing or empty break list is unpriced, not zero.

The web `BoardTally` type carries the same optional fields. `rankBoards` sorts `missesNeedBy` first.

## Out of scope

An account-wide dollar hero. A savings rollup. Persisting a cost total on the BOM. Changing `linePrice.ts` or how enrichment stores price breaks.

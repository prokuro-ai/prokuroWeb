# Export one cart CSV per supplier

## What it does

After running **Source this cart** on `/sourcing`, buyers can export one upload-ready CSV per distributor (e.g. `prokuro-cart-digikey-YYYY-MM-DD.csv`, `prokuro-cart-newark-YYYY-MM-DD.csv`, `prokuro-cart-mouser-YYYY-MM-DD.csv`) instead of splitting a single combined CSV by hand.

Each supplier CSV contains only the lines allocated to that supplier (including accepted swaps and exact split quantities when a line is split across multiple sources), with:

- `Supplier` (distributor display name) and `Supplier SKU` (distributor part number for exact BOM/cart upload matching)
- `Manufacturer Part Number`, `Manufacturer`, `Description`
- `Quantity` (allocated to that supplier), `Packaging`, `Unit price`, `Line total`, `Currency`
- `Notes` (swap origin, split-order share, partial stock)
- `Supplier link` (provider-specific search URL targeting the distributor SKU when available, else MPN)

In the **Sourcing plan** panel:
- An **Export carts by supplier** section appears whenever buyable lines have supplier allocations, showing one row per supplier (`Digi-Key`, `Newark`, `Mouser`) with line count, piece count, subtotal, and an **Export CSV** button.
- When 2+ suppliers are needed, a **Download all** button downloads all supplier CSVs with a short stagger so browsers do not suppress multiple downloads.
- Toggling an alternate swap updates the supplier cards and exported CSVs immediately.
- Buyable plan rows show their allocated supplier(s) subtly under the Buy column; the full-plan **CSV** export remains available in the plan header for review of all lines (including unavailable lines).

## Repos and files touched

- **`prokuroBackend`** (`feat/sourcing-supplier-allocations`):
  - `crates/prokuroGateway/src/sourcing/plan.rs`: add `BuyAllocation { provider, sku, quantity, unit_price, total, packaging }` and `allocations: Vec<BuyAllocation>` on `Buy`, populated directly from the planner's existing `takes`.
  - `crates/prokuroGateway/src/sourcing/mod.rs`: verify `buy.allocations` in HTTP run tests while keeping `notes` and `packaging` distributor-name-free.
- **`prokuroWeb`** (`feat/supplier-cart-csv-exports`):
  - `lib/types.ts`: add `SourcingAllocation` and optional `allocations` on `SourcingBuy`.
  - `lib/supplierLink.ts`: add `supplierDisplayName(provider)` and provider-aware `supplierSearchUrl(mpn, provider)` for Digi-Key, Mouser, and Newark (`SUPPLIER_LINK_LABEL` stays anonymous for the cart panel).
  - `lib/sourcingPlan.ts`: normalize `buy.allocations`, add `supplierCarts(plan, swaps)` and `supplierCartCsv(cart)`, and point single-allocation `planCsv` links at the winning supplier.
  - `components/sourcing/SourcingPlan.tsx` & `components/SourcingPage.tsx`: render the **Supplier carts** export strip, row supplier tags, and CSV download handlers.
- **`prokuroInfrastructureCDK`**: none (redeploying gateway picks up the additive `Buy.allocations` field).

## How it fits the current architecture

- `plan.rs` already computes per-provider `Take` allocations (`provider`, `offer.sku`, `offer.package`, `priced.quantity`, `priced.unit_price`, `priced.total`). Previously `buy_from` discarded them and emitted only `sources: u32`. Exposing `allocations` on `Buy` makes both primary buys and `AlternatePlan.buy` supplier-aware with an additive JSON change.
- Buyer-facing plan notes (`noteText`), packaging labels (`packaging_label` strips `Digi-Reel`), and `CartPanel` outbound links (`Open supplier page`) stay unchanged; distributor names appear only where the buyer is exporting per-supplier carts.
- `sourcing_policy()` in `run.rs` is unchanged (quotes Digi-Key + Newark today; Mouser is already supported in `ProviderId` and `supplierDisplayName` / `supplierSearchUrl` once wired into `sourcing_policy()`).

## Failure modes

- **Older gateway or older `localStorage` plan without `allocations`:** `normalizeBuy` leaves `allocations` undefined, `supplierCarts` returns `[]`, and the panel falls back cleanly to the single full-plan `CSV` button.
- **Unbuyable lines (`not_found`, `out_of_stock` without swap, `no_price`, `does_not_fit`, `unchecked`, `invalid`):** omitted from uploadable supplier cart CSVs so distributor cart uploads do not reject zero-quantity rows; the strip states how many unavailable lines were omitted and points to the full plan CSV.
- **Split lines across 2+ suppliers:** each supplier CSV receives only its allocated quantity and subtotal (never the combined quantity), annotated with `Split order (X of Y pcs)`.
- **Two BOM lines swapped to the same alternate at the same supplier:** merged by `(MPN, SKU)` within each supplier cart, summing quantities and totals and combining swap notes so the distributor upload has one clean line.
- **Blank/missing distributor SKU:** `Supplier SKU` cell stays blank and `Supplier link` falls back to searching by MPN on that distributor.
- **CSV formula injection & browser multi-download throttling:** all cells pass through `csvCell` (prefixing `= + - @ \t \r` and quoting commas/quotes/newlines); **Download all** fires the first file synchronously inside the click gesture and staggers subsequent files.

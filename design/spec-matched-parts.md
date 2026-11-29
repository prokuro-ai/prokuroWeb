# Spec-matched parts

**Status:** built. Matcher and BOM-row tests pass locally. Digi-Key only. Not on a deployed stack.

**Repos:** `prokuroWeb`, `prokuroBackend` (enrichment + gateway). No CDK change. No purchasing change. No sourcing-run change.

## What it does

On an expanded BOM row, Prokuro may offer another part from Digi-Key's substitute list when the published specs that matter are the same. The buyer can press **Use** to write that manufacturer part number onto the line. Use does not mark the part approved and does not open Edit.

The cards are not drop-ins, equivalents, or approved alternates. Digi-Key's `SubstituteType` (`Similar`, blank, or anything else) is not evidence. The buyer-facing copy does not name a distributor.

While the lookup is in flight, after an error, or when nothing qualifies, the expanded row stays the current AML sentence. There is no "Looking up a replacement."

The BOM Cost column is unchanged. It still uses enrichment `price_breaks`: the highest break at or below the line quantity, and the lowest break's unit price when every break is above that quantity. Out-of-stock lines stay out of the header total.

## Where it runs

The browser calls `POST /api/parts/spec-matches` only after a row is expanded. The gateway authenticates and forwards to enrichment `POST /v1/spec-matches`. Enrichment is the only new Digi-Key caller. It already holds the token and the rate limiter.

Per manufacturer part number:

1. Product details, for the line part's parameters and package prices.
2. `GET /products/v4/search/{productNumber}/substitutions`.
3. If that 404s, one retry with the Digi-Key product number from the details response.

No keyword search. No description-plus-package search. No product-details call per candidate. Both calls take a permit on the existing enrichment rate limiter. A miss or a rate limit returns an empty list, and the row stays on the AML sentence.

Enrichment caches the loaded parts for 10 minutes, keyed by part number. The line quantity is applied after that cache, because it only changes the cost clause. The browser shares one in-flight request per part number and quantity.

Out-of-stock rows and the line's own MPN are dropped. Marketplace variations are ignored. At most 8 cards are returned.

`Use` calls the existing line PATCH with `{ version, mpn }` for that line's array index. The store already clears derived enrichment and queues a lookup. Other lines are not in the patch.

## Spec rule

`MatchSource` returns provider-neutral parts: MPN, category, parameter name/value pairs, and prices grouped by package class. Digi-Key is the only implementation. The matcher does not know Digi-Key, so a later distributor can emit the same shape.

Package for the spec is the `Package / Case` parameter. Cut tape and reel are a different axis, used only for the cost clause.

- A capacitor (category contains "capacitor") needs capacitance, voltage (`Voltage - Rated` or `Voltage Rating`), dielectric (`Temperature Coefficient` or `Dielectric`), tolerance, and package on both parts.
- A resistor (category contains "resistor") needs resistance, tolerance, power (`Power (Watts)` or `Power`), and package on both parts.
- Any other part needs package on both, and every parameter name published on both parts must have the same value. A parameter only one part publishes does not fail the match.
- A missing required spec on either part rejects the candidate.

Values are compared after trim, case fold, folding `µ` and `μ` to `u`, and removing whitespace. There is no unit math, so `10 µF` matches `10uF` and does not match `10000 nF`. The card shows the line part's original value text.

## Cost clause

Separate from the Cost column. Product-level `StandardPricing` has no package class, so it is not used here. Each non-marketplace variation is classed by `PackageType.Name`: `cut` when the name contains "Cut Tape", `reel` when it contains "Tape & Reel" and not "Digi-Reel", otherwise the exact name (Digi-Reel, Tray, Tube, Bulk) is its own class.

Inside one class, the quantity basis is either "falls in" (some break is at or below the line quantity; use the highest such break) or "above" (every break is above the line quantity; use that lowest break's unit price). Both sides must share a class and the same basis, and both unit prices must be finite and greater than zero. Several qualifying classes: prefer one whose basis is "falls in", and among those prefer cut, then reel. A cut-tape price is never compared with a reel price. If the only shared class is "above" on both sides, that class may be used. Two different "above" classes produce no clause.

The amount is `(candidate unit − line unit) × line quantity`. Lower shows `Saves $X`. Higher shows `Costs $X more`. Equal or not comparable shows nothing. A missing price is a blank, never `$0`.

## Failure modes

- **Digi-Key 404, empty substitute list, or rate limit.** Empty list. The AML sentence stays. The miss is not described as "no alternate exists."
- **A required spec is absent on either part.** That candidate is not offered, including when Digi-Key called it Similar.
- **One side is cut tape and the other is reel, or a price is missing.** The card can still appear. The cost line does not.
- **Read-only seat.** Cards still load. Use is omitted, because the line PATCH requires write.
- **Gateway or Amplify timeout.** The page treats it as no cards. Reopening the row uses the enrichment cache when the load finished.
- **Use conflicts (409).** The existing BOM conflict message. Edit does not open.

## Out of scope

Later distributors. The same physical part can wear a different distributor SKU later. Prokuro already stores `matched_mpn` separately from `provider_part_id`. This pipeline does not build that identity.

Keyword or parametric search, sourcing-run discovered alternates, and any change to the BOM Cost column are also out of scope.

## Tests

Enrichment, fixture products, no live HTTP: a same-spec in-stock capacitor is offered; a different voltage or package is not; a missing required spec is not; `SubstituteType` does not decide; out of stock and the line's own MPN are dropped; a reel price against a 1-piece price has no cost clause; two cut-tape prices on the same break do; a missing price is not `$0`.

Web: with no cards, the AML sentence stays and the AML suggestion has no Use button. A card shows the MPN and the matched specs, and omits the cost sentence when there is no clause. Use calls the line PATCH with `{ version, mpn }` for that line only.

---
title: Faster multi-board sourcing and cleaner exports
date: 2026-12-07
summary: Pick multiple boards from one dropdown, set build counts per board, add lines faster, and export organized supplier files.
kind: feature
author: Prokuro
---

Hardware runs rarely happen one board at a time. A single build cycle often spans a main controller, a power board, and a handful of sub-assemblies, each at a different build count and with overlapping components.

We shipped a round of workflow updates to keep multi-board ordering in one place, from BOM cleanup through export.

## What is new

- **Multi-board picker and build counts.** Check multiple boards from one dropdown with an **All boards** reset, set independent build multipliers per board, and let shared component quantities roll up automatically.
- **Clearer adding and cart visibility.** Add individual lines with prominent per-row **Add** buttons, or load everything in one step with a dedicated top **Add all** / **Add whole board** / **Add boards** action. Items already queued stay clearly highlighted in the catalog.
- **Per-component spares.** Adjust attrition percentages on individual lines in the cart so high-loss passives and low-quantity parts can carry different buffers without manual overrides.
- **Clearer BOM editing.** Part numbers and descriptions sit in dedicated, clearly labeled columns when editing a BOM.
- **Supplier-ready exports.** Export clean, separate upload files by supplier directly from a sourcing plan instead of splitting a master sheet by hand.

Every update stays focused on the same goal: less spreadsheet cleanup between an approved BOM and a placed order.

If you want to run a multi-board build through Prokuro, [book a demo](/schedule).

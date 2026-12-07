---
title: Faster multi-board sourcing and cleaner exports
date: 2026-12-07
summary: Plan runs across multiple boards at once, tune spares per part, and export organized supplier files in fewer steps.
kind: feature
author: Prokuro
---

Hardware runs rarely happen one board at a time. A single build cycle often spans a main controller, a power board, and a handful of sub-assemblies, each at a different build count and with overlapping components.

We shipped a round of workflow updates to keep multi-board ordering in one place, from BOM cleanup through export.

## What is new

- **Multi-board build counts.** Select multiple BOMs at once, set the build multiplier for each board independently, and roll shared components into one cart in a single step.
- **Per-component spares.** Adjust attrition percentages on individual lines in the cart so high-loss passives and low-quantity parts can carry different buffers without manual overrides.
- **Clearer BOM editing and cart visibility.** Part numbers and descriptions sit in dedicated columns when editing a BOM, and items already queued in the cart stay clearly marked as you work through a build.
- **Supplier-ready exports.** Export clean, separate upload files by supplier directly from a sourcing plan instead of splitting a master sheet by hand.

Every update stays focused on the same goal: less spreadsheet cleanup between an approved BOM and a placed order.

If you want to run a multi-board build through Prokuro, [book a demo](/schedule).

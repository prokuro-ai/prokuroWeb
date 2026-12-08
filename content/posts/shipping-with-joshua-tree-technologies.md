---
title: What we shipped over the weekend with Joshua Tree Technologies
date: 2026-12-08
summary: Following live BOM feedback from our design partner Joshua Tree Technologies, we shipped multi-board build counts, per-supplier cart exports, accurate spares, and Google Picker imports.
kind: news
author: Prokuro
---

The fastest way to find friction in a procurement tool is to put a real production build through it.

Late last week, we worked closely with our design partner **Joshua Tree Technologies** as they ran live boards through Prokuro from BOM import to sourcing cart. Their feedback was direct and specific: the small snags that slow a buyer down when a build spans multiple boards, mixed build quantities, and more than one distributor.

We spent the weekend turning that feedback into shipped product.

## What changed

- **Multi-board selection and per-board build counts.** Pick multiple boards from one dropdown (with an **All boards** reset) and set independent build multipliers per board—such as 2× of one assembly alongside 5× of another—while shared component quantities roll up automatically into one cart.
- **One upload-ready cart export per supplier.** Sourcing plans now break down buys by supplier and export separate, upload-ready CSV cart files per supplier with distributor SKUs, split-order notes, and a one-click **Download all** action instead of forcing buyers to split a master spreadsheet by hand.
- **Accurate attrition and per-component spares.** We removed an old minimum-piece floor that inflated 10% attrition on low-quantity passives, and added persistent, non-compounding per-line attrition controls directly in the cart so each part carries the buffer it actually needs.
- **Clearer catalog adding and BOM editing.** Every catalog row now has an unmistakable **Add** action, a top-level **Add all** / **Add whole board** / **Add builds** control loads an entire run in one click, queued parts stay clearly highlighted with in-cart quantities, and BOM edit tables label **Part number** and **Part name / Description** explicitly.
- **Scoped Google Drive spreadsheet picker.** Teams importing from Google Sheets can now select the exact file they want through Google Picker using narrow file-level access rather than broad Drive permissions.

## Why we build this way

Every one of these changes came directly from watching a real buyer prepare an actual order. Thank you to the team at Joshua Tree Technologies for pushing the workflow hard and pointing out every extra click.

If your hardware team wants to run a live BOM with us—or join as a design partner—[book a demo](/schedule).

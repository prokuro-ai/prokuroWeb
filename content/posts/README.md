# Adding a news post

Drop a markdown file in this folder. The news page at `/news` lists every file here except this README, files starting with `_`, and posts marked `draft: true`.

No other code change is required. Commit the file, then publish the marketing site the usual way (`npm run pages:branch`, then commit `docs/`).

## File

Name it with lowercase words and hyphens. The filename is the URL unless you set `slug`.

`content/posts/duty-on-the-line.md` → `https://prokuro.ai/news/duty-on-the-line`

```md
---
title: Duty sits on the line
date: 2026-12-05
summary: One or two sentences. This is the card on the news index.
kind: feature
author: Prokuro
---

The first paragraph is the opening of the post.

## A section

- Short lists are fine.
- So are [links](/schedule) and **emphasis**.
```

## Fields

| Field | Required | Notes |
| --- | --- | --- |
| `title` | yes | Put quotes around it if it contains a colon. |
| `date` | yes | `YYYY-MM-DD`. Newest date is the featured card. |
| `summary` | yes | Index card text. Keep it to a sentence or two. |
| `kind` | yes | `feature`, `announcement`, or `news`. |
| `author` | no | Defaults to `Prokuro`. |
| `slug` | no | Defaults to the filename. Lowercase hyphens only. |
| `draft` | no | `true` hides the post from the site. |
| `image` | no | A path like `/news/cover.png` (put the file in `public/news/`) or an `https` URL. |
| `imageAlt` | with image | What the picture shows. |

`kind` is what the filter chips use:

- **feature** — something we shipped
- **announcement** — a change buyers or partners should know about
- **news** — what the team is working on, or anything that is not a release

A typo in the header fails the build and names the file. Two posts cannot share a slug.

## Writing in the body

Headings (`#`, `##`, `###`), paragraphs, `-` lists, `1.` lists, `> quotes`, `` `code` ``, fenced code, `**bold**`, `*italic*`, links, and images. Raw HTML is shown as text, not rendered.

The three posts already in this folder are starter copy about the product. Edit them or delete them when you have a real release to publish.

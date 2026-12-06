# News posts

Public news and announcements for prokuro.ai, laid out like an editorial index (featured story, then a card grid) in the existing marketing palette.

## How a post ships

A teammate adds one markdown file under `content/posts/`. The next static export picks it up. No CMS, no API, no hand-edited HTML.

`/news` is the index. `/news/<slug>` is one post. Both are marketing routes, so they export with GitHub Pages (`npm run pages:branch`) and also render on Amplify.

## What can fail

- A bad frontmatter field fails the build with the filename, instead of publishing a half-written post.
- `draft: true` is omitted from the site.
- Two files with the same slug fail the build.
- Post bodies are a small markdown subset. Raw HTML is escaped, so a paste cannot inject markup.

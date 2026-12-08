import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadPosts } from '@/lib/posts/load'
import { parsePost } from '@/lib/posts/parse'

const POST = `---
title: "Duty: on the line"
date: 2026-11-12
summary: Landed cost sits with the part.
kind: feature
author: Ada
---

The line includes duty.
`

describe('parsePost', () => {
  it('reads frontmatter and skips drafts', () => {
    const post = parsePost('duty-on-the-line.md', POST)
    expect(post?.title).toBe('Duty: on the line')
    expect(post?.slug).toBe('duty-on-the-line')
    expect(post?.author).toBe('Ada')
    expect(post?.html).toContain('<p>The line includes duty.</p>')
    expect(parsePost('wip.md', POST.replace('author: Ada', 'draft: true\nauthor: Ada'))).toBeNull()
  })

  it('names the file when a field is wrong', () => {
    expect(() => parsePost('bad.md', POST.replace('kind: feature', 'kind: launch'))).toThrow(
      /bad\.md: kind must be/,
    )
  })
})

describe('loadPosts', () => {
  it('sorts newest first and ignores readme, drafts, and underscore files', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'prokuro-posts-'))
    writeFileSync(path.join(dir, 'older.md'), POST)
    writeFileSync(
      path.join(dir, 'newer.md'),
      POST.replace('date: 2026-11-12', 'date: 2026-12-01').replace(
        'title: "Duty: on the line"',
        'title: Newer',
      ),
    )
    writeFileSync(path.join(dir, 'README.md'), POST)
    writeFileSync(path.join(dir, '_notes.md'), POST)
    writeFileSync(path.join(dir, 'hidden.md'), POST.replace('author: Ada', 'draft: true\nauthor: Ada'))

    const posts = loadPosts(dir)
    expect(posts.map((post) => post.slug)).toEqual(['newer', 'older'])
  })

  it('rejects two files with the same slug', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'prokuro-posts-'))
    const shared = POST.replace('author: Ada', 'slug: same\nauthor: Ada')
    writeFileSync(path.join(dir, 'one.md'), shared)
    writeFileSync(path.join(dir, 'two.md'), shared)
    expect(() => loadPosts(dir)).toThrow(/same/)
  })

  it('publishes real posts without em-dashes', () => {
    for (const post of loadPosts()) {
      expect(post.title).not.toContain('\u2014')
      expect(post.summary).not.toContain('\u2014')
      expect(post.body).not.toContain('\u2014')
    }
  })
})

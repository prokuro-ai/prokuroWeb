'use client'

import { useMemo, useState } from 'react'
import MarketingShell from '@/components/MarketingShell'
import { NewsCard } from '@/components/news/NewsCard'
import { POST_KINDS, POST_KIND_LABEL, type PostKind, type PostMeta } from '@/lib/posts/types'

const FILTERS = ['all', ...POST_KINDS] as const
type Filter = (typeof FILTERS)[number]

export default function NewsIndex({ posts }: { posts: PostMeta[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return posts.filter((post) => {
      if (filter !== 'all' && post.kind !== filter) return false
      if (!needle) return true
      return [post.title, post.summary, post.author, POST_KIND_LABEL[post.kind]]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [filter, posts, query])

  const [featured, ...rest] = visible

  return (
    <MarketingShell surface="light">
      <section data-surface="light" className="border-b border-mk-line">
        <div className="mk-container py-16 sm:py-20">
          <p className="mk-eyebrow">Company</p>
          <h1 className="mk-h1 mt-4 max-w-[12ch]">News</h1>
          <p className="mk-lead mt-5 max-w-[42ch] text-mk-ink-muted">
            Features we ship, announcements, and what the team is working on.
          </p>
        </div>
      </section>

      <section data-surface="light">
        <div className="mk-container py-10 sm:py-14">
          <div className="flex flex-col gap-4 border-b border-mk-line pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter posts">
              {FILTERS.map((item) => {
                const selected = filter === item
                const label = item === 'all' ? 'All' : POST_KIND_LABEL[item as PostKind]
                return (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    className={`mk-small rounded-full border px-3 py-1.5 ${
                      selected
                        ? 'border-mk-accent bg-mk-accent text-mk-on-accent'
                        : 'border-mk-line bg-mk-canvas text-mk-ink-muted hover:border-mk-line-strong hover:text-mk-ink'
                    }`}
                    onClick={() => setFilter(item)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            <label className="relative block sm:w-72">
              <span className="sr-only">Search posts</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search posts"
                className="w-full border border-mk-line bg-mk-canvas px-3 py-2 font-mk-sans text-[length:var(--mk-text-sm)] text-mk-ink placeholder:text-mk-ink-subtle focus:border-mk-accent focus:outline-none"
              />
            </label>
          </div>

          {featured ? (
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <NewsCard post={featured} featured />
              {rest.map((post) => (
                <NewsCard key={post.slug} post={post} />
              ))}
            </div>
          ) : (
            <p className="mk-body mt-10 text-mk-ink-muted">No posts match that filter.</p>
          )}
        </div>
      </section>
    </MarketingShell>
  )
}

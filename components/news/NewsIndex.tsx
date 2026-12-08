'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import MarketingShell from '@/components/MarketingShell'
import { NewsCard } from '@/components/news/NewsCard'
import { POST_KINDS, POST_KIND_LABEL, type PostKind, type PostMeta } from '@/lib/posts/types'

const FILTERS = ['all', ...POST_KINDS] as const
type Filter = (typeof FILTERS)[number]

export default function NewsIndex({ posts }: { posts: PostMeta[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const counts = useMemo(() => {
    const byKind: Record<Filter, number> = {
      all: posts.length,
      feature: 0,
      announcement: 0,
      news: 0,
    }
    for (const post of posts) byKind[post.kind] += 1
    return byKind
  }, [posts])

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
    <MarketingShell surface="dark">
      <main>
        <section
          data-surface="dark"
          className="relative isolate -mt-14 overflow-hidden pt-[calc(3.5rem+2rem)] pb-10 sm:pt-[calc(3.5rem+3rem)] sm:pb-12"
        >
          <div className="mk-grain pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="mk-container relative z-10">
            <p className="mk-eyebrow">Company</p>
            <h1 className="font-mk-display mt-3 max-w-[14ch] text-[clamp(2rem,3vw,2.75rem)] leading-[1.08] tracking-[-0.025em] text-balance">
              Blog
            </h1>
            <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.6] text-mk-ink-muted sm:text-[16px]">
              Features we ship, announcements, and notes from the team.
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border px-3.5 py-1.5 font-mk-sans text-[length:var(--mk-text-sm)] font-medium transition-colors duration-[160ms] ease-[var(--ease-mk-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent/35 focus-visible:ring-offset-2 ${
                        selected
                          ? 'border-mk-ink bg-mk-ink text-mk-canvas'
                          : 'border-mk-line bg-mk-canvas text-mk-ink-muted hover:border-mk-line-strong hover:bg-mk-raised hover:text-mk-ink'
                      }`}
                      onClick={() => setFilter(item)}
                    >
                      <span>{label}</span>
                      <span className="mk-mono text-[11px] opacity-65">{counts[item]}</span>
                    </button>
                  )
                })}
              </div>
              <label className="relative block sm:w-72">
                <span className="sr-only">Search posts</span>
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mk-ink-subtle"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search posts"
                  className="w-full rounded-[8px] border border-mk-line bg-mk-canvas py-2 pl-9 pr-3 font-mk-sans text-[length:var(--mk-text-sm)] text-mk-ink placeholder:text-mk-ink-subtle transition-[border-color,box-shadow] duration-[160ms] ease-[var(--ease-mk-out)] focus:border-mk-accent focus:outline-none focus:ring-2 focus:ring-mk-accent/20"
                />
              </label>
            </div>

            {featured ? (
              <div className="mt-8 grid gap-5 md:grid-cols-2">
                <NewsCard post={featured} featured />
                {rest.map((post) => (
                  <NewsCard key={post.slug} post={post} />
                ))}
              </div>
            ) : (
              <div className="mt-10 rounded-[8px] border border-mk-line bg-mk-raised/50 px-6 py-10 text-center">
                <p className="mk-body text-mk-ink-muted">No posts match that filter.</p>
                <button
                  type="button"
                  className="mk-btn mk-btn--ghost mt-4 cursor-pointer"
                  onClick={() => {
                    setFilter('all')
                    setQuery('')
                  }}
                >
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </MarketingShell>
  )
}

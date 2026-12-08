import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/navigation'
import { formatPostDate } from '@/lib/posts/format'
import { blogPostPath } from '@/lib/posts/paths'
import { POST_KIND_LABEL, type PostMeta } from '@/lib/posts/types'

export function NewsCard({ post, featured = false }: { post: PostMeta; featured?: boolean }) {
  const hasFeaturedImage = featured && Boolean(post.image)

  return (
    <article className={featured ? 'md:col-span-2' : undefined}>
      <Link
        href={blogPostPath(post.slug)}
        className={`group flex h-full flex-col overflow-hidden rounded-[8px] border border-mk-line bg-mk-canvas transition-[border-color,box-shadow,background-color] duration-[160ms] ease-[var(--ease-mk-out)] hover:border-mk-line-strong hover:shadow-[var(--mk-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-accent/35 focus-visible:ring-offset-2 ${
          featured ? 'shadow-[var(--mk-shadow)]' : ''
        } ${hasFeaturedImage ? 'md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]' : ''}`}
      >
        <div className={featured ? 'flex flex-col p-6 sm:p-8' : 'flex flex-1 flex-col p-5 sm:p-6'}>
          <div className="flex items-baseline justify-between gap-4">
            <p className="mk-eyebrow inline-flex items-center gap-2">
              {featured ? (
                <span className="h-1.5 w-1.5 rounded-full bg-mk-accent" aria-hidden="true" />
              ) : null}
              {POST_KIND_LABEL[post.kind]}
            </p>
            <time className="mk-eyebrow" dateTime={post.date}>
              {formatPostDate(post.date)}
            </time>
          </div>
          <h2
            className={
              featured
                ? 'font-mk-display mt-4 max-w-[28ch] text-[1.5rem] leading-[1.18] tracking-[-0.02em] text-balance sm:text-[1.875rem]'
                : 'font-mk-display mt-3 text-[1.25rem] leading-[1.22] tracking-[-0.015em] text-balance sm:text-[1.5rem]'
            }
          >
            {post.title}
          </h2>
          <p
            className={`text-mk-ink-muted ${
              featured
                ? 'mt-3 max-w-[60ch] text-[15px] leading-[1.6]'
                : 'mt-2.5 text-[14px] leading-[1.6]'
            }`}
          >
            {post.summary}
          </p>
          <div className="mt-auto flex items-center justify-between gap-4 pt-6">
            <p className="text-[13px] text-mk-ink-subtle">{post.author}</p>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-mk-ink transition-colors duration-[160ms] ease-[var(--ease-mk-out)] group-hover:text-mk-accent">
              Read
              <ArrowRight
                size={14}
                aria-hidden="true"
                className="transition-transform duration-[160ms] ease-[var(--ease-mk-out)] group-hover:translate-x-0.5"
              />
            </span>
          </div>
        </div>
        {hasFeaturedImage ? (
          <div className="relative hidden min-h-56 border-t border-mk-line bg-mk-raised md:block md:border-l md:border-t-0">
            {/* Cover art is authored with the post; sizes vary, so the frame crops it. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.imageAlt ?? ''}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        ) : null}
      </Link>
    </article>
  )
}

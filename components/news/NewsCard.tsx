import { Link } from '@/lib/navigation'
import { formatPostDate } from '@/lib/posts/format'
import { newsPostPath } from '@/lib/posts/paths'
import { POST_KIND_LABEL, type PostMeta } from '@/lib/posts/types'

export function NewsCard({ post, featured = false }: { post: PostMeta; featured?: boolean }) {
  return (
    <article className={featured ? 'md:col-span-2' : undefined}>
      <Link
        href={newsPostPath(post.slug)}
        className={`group flex h-full flex-col border border-mk-line bg-mk-canvas transition-colors hover:border-mk-line-strong hover:bg-mk-raised ${
          featured ? 'md:grid md:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)]' : ''
        }`}
      >
        <div className={featured ? 'flex flex-col p-7 sm:p-10' : 'flex flex-1 flex-col p-6 sm:p-7'}>
          <div className="flex items-baseline justify-between gap-4">
            <p className="mk-eyebrow">{POST_KIND_LABEL[post.kind]}</p>
            <time className="mk-eyebrow" dateTime={post.date}>
              {formatPostDate(post.date)}
            </time>
          </div>
          <h2 className={featured ? 'mk-h2 mt-6' : 'mk-h3 mt-5'}>{post.title}</h2>
          <p className={`text-mk-ink-muted ${featured ? 'mk-lead mt-5 max-w-[46ch]' : 'mk-body mt-4'}`}>
            {post.summary}
          </p>
          <p className="mk-small mt-auto pt-8 text-mk-ink-subtle">{post.author}</p>
        </div>
        {featured ? (
          <div className="relative hidden min-h-56 border-t border-mk-line bg-mk-raised md:block md:border-l md:border-t-0">
            {post.image ? (
              // Cover art is authored with the post; sizes vary, so the frame crops it.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.image}
                alt={post.imageAlt ?? ''}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col justify-between p-8">
                <p className="mk-eyebrow text-mk-accent">{POST_KIND_LABEL[post.kind]}</p>
                <p className="font-mk-display text-[length:var(--mk-text-3xl)] leading-none tracking-[-0.03em] text-mk-ink">
                  {formatPostDate(post.date)}
                </p>
              </div>
            )}
          </div>
        ) : null}
      </Link>
    </article>
  )
}

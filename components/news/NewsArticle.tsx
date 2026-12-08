import { ArrowLeft } from 'lucide-react'
import MarketingShell from '@/components/MarketingShell'
import { Link } from '@/lib/navigation'
import { formatPostDate } from '@/lib/posts/format'
import { NEWS_PATH } from '@/lib/posts/paths'
import { POST_KIND_LABEL, type Post } from '@/lib/posts/types'

export default function NewsArticle({ post }: { post: Post }) {
  return (
    <MarketingShell surface="dark">
      <main>
        <article>
          <section
            data-surface="dark"
            className="relative isolate -mt-14 overflow-hidden pt-[calc(3.5rem+2.5rem)] pb-12 sm:pt-[calc(3.5rem+4rem)] sm:pb-16"
          >
            <div className="mk-grain pointer-events-none absolute inset-0" aria-hidden="true" />
            <div className="mk-container relative z-10">
              <p className="mk-eyebrow flex items-center gap-2">
                <Link
                  href={NEWS_PATH}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-mk-ink"
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                  All news
                </Link>
                {post.kind !== 'news' ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{POST_KIND_LABEL[post.kind]}</span>
                  </>
                ) : null}
              </p>
              <h1 className="mk-h1 mt-5 max-w-[24ch]">{post.title}</h1>
              <p className="mk-lead mt-5 max-w-[52ch] text-mk-ink-muted">{post.summary}</p>
              <p className="mk-eyebrow mt-8">
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                <span aria-hidden="true"> · </span>
                {post.author}
              </p>
            </div>
          </section>

          <section data-surface="light">
            {post.image ? (
              <div className="border-b border-mk-line">
                <div className="mk-container py-8">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.image}
                    alt={post.imageAlt ?? ''}
                    className="max-h-[28rem] w-full rounded-[8px] border border-mk-line object-cover"
                  />
                </div>
              </div>
            ) : null}

            <div className="mk-container py-14 sm:py-16">
              <div
                className="news-prose max-w-[68ch]"
                dangerouslySetInnerHTML={{ __html: post.html }}
              />
              <div className="mt-14 max-w-[68ch] border-t border-mk-line pt-8">
                <Link
                  href={NEWS_PATH}
                  className="mk-nav-link inline-flex items-center gap-1.5 text-mk-ink-muted hover:text-mk-ink"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  All news
                </Link>
              </div>
            </div>
          </section>
        </article>
      </main>
    </MarketingShell>
  )
}

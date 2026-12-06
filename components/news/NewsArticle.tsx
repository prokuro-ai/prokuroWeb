import MarketingShell from '@/components/MarketingShell'
import { Link } from '@/lib/navigation'
import { formatPostDate } from '@/lib/posts/format'
import { NEWS_PATH } from '@/lib/posts/paths'
import { POST_KIND_LABEL, type Post } from '@/lib/posts/types'

export default function NewsArticle({ post }: { post: Post }) {
  return (
    <MarketingShell surface="light">
      <article data-surface="light">
        <header className="border-b border-mk-line">
          <div className="mk-container py-16 sm:py-20">
            <p className="mk-eyebrow">
              <Link href={NEWS_PATH} className="hover:text-mk-ink">
                News
              </Link>
              <span aria-hidden="true"> · </span>
              {POST_KIND_LABEL[post.kind]}
            </p>
            <h1 className="mk-h1 mt-4 max-w-[18ch]">{post.title}</h1>
            <p className="mk-lead mt-5 max-w-[46ch] text-mk-ink-muted">{post.summary}</p>
            <p className="mk-eyebrow mt-8">
              <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              <span aria-hidden="true"> · </span>
              {post.author}
            </p>
          </div>
        </header>

        {post.image ? (
          <div className="border-b border-mk-line">
            <div className="mk-container py-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.image}
                alt={post.imageAlt ?? ''}
                className="max-h-[28rem] w-full border border-mk-line object-cover"
              />
            </div>
          </div>
        ) : null}

        <div className="mk-container py-14">
          <div className="news-prose max-w-[68ch]" dangerouslySetInnerHTML={{ __html: post.html }} />
          <p className="mt-14">
            <Link href={NEWS_PATH} className="mk-nav-link text-mk-ink-muted hover:text-mk-ink">
              All news
            </Link>
          </p>
        </div>
      </article>
    </MarketingShell>
  )
}

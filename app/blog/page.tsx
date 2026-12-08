import type { Metadata } from 'next'
import NewsIndex from '@/components/news/NewsIndex'
import { pageMetadata, PAGE } from '@/lib/pageTitle'
import { loadPosts, toMeta } from '@/lib/posts/load'

export const metadata: Metadata = pageMetadata(PAGE.blog, {
  description: 'Features, announcements, and notes from the team building Prokuro.',
})

export default function BlogPage() {
  const posts = loadPosts().map(toMeta)
  return <NewsIndex posts={posts} />
}

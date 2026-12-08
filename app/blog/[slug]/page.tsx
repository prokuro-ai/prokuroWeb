import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import NewsArticle from '@/components/news/NewsArticle'
import { pageMetadata } from '@/lib/pageTitle'
import { loadPost, loadPosts } from '@/lib/posts/load'

export function generateStaticParams() {
  return loadPosts().map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = loadPost(slug)
  if (!post) return pageMetadata('Blog')
  return pageMetadata(post.title, {
    description: post.summary,
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.summary,
      ...(post.image ? { images: [{ url: post.image, alt: post.imageAlt ?? post.title }] } : {}),
    },
  })
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = loadPost(slug)
  if (!post) notFound()
  return <NewsArticle post={post} />
}

export const dynamicParams = false

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parsePost } from '@/lib/posts/parse'
import type { Post, PostMeta } from '@/lib/posts/types'

export const POSTS_DIR = path.join(process.cwd(), 'content', 'posts')

export function toMeta(post: Post): PostMeta {
  const { slug, title, date, summary, kind, author, image, imageAlt } = post
  return { slug, title, date, summary, kind, author, image, imageAlt }
}

export function loadPosts(dir = POSTS_DIR): Post[] {
  let names: string[]
  try {
    names = readdirSync(dir)
  } catch {
    throw new Error(`News posts folder not found: ${dir}`)
  }

  const posts: Post[] = []
  for (const name of names) {
    if (!name.endsWith('.md')) continue
    if (name === 'README.md' || name.startsWith('_')) continue
    const source = readFileSync(path.join(dir, name), 'utf8')
    const post = parsePost(name, source)
    if (post) posts.push(post)
  }

  const seen = new Set<string>()
  for (const post of posts) {
    if (seen.has(post.slug)) {
      throw new Error(`Two news posts use the slug "${post.slug}"`)
    }
    seen.add(post.slug)
  }

  return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)))
}

export function loadPost(slug: string, dir = POSTS_DIR): Post | undefined {
  return loadPosts(dir).find((post) => post.slug === slug)
}

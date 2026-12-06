export const POST_KINDS = ['feature', 'announcement', 'news'] as const

export type PostKind = (typeof POST_KINDS)[number]

export const POST_KIND_LABEL: Record<PostKind, string> = {
  feature: 'Feature',
  announcement: 'Announcement',
  news: 'News',
}

export interface PostMeta {
  slug: string
  title: string
  date: string
  summary: string
  kind: PostKind
  author: string
  image?: string
  imageAlt?: string
}

export interface Post extends PostMeta {
  body: string
  html: string
}

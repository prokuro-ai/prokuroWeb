export const BLOG_PATH = '/blog'

export function blogPostPath(slug: string): string {
  return `${BLOG_PATH}/${slug}`
}

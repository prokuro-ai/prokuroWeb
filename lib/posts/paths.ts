export const NEWS_PATH = '/news'

export function newsPostPath(slug: string): string {
  return `${NEWS_PATH}/${slug}`
}

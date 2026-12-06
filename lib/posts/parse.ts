import path from 'node:path'
import { POST_KINDS, type Post, type PostKind } from '@/lib/posts/types'
import { renderMarkdown, safeHref } from '@/lib/posts/markdown'

const KNOWN_KEYS = new Set([
  'title',
  'date',
  'summary',
  'kind',
  'author',
  'slug',
  'draft',
  'image',
  'imageAlt',
])

function unquote(value: string): string {
  const trimmed = value.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}

export function splitFrontmatter(source: string): { fields: Record<string, string>; body: string } {
  const normalized = source.replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) {
    throw new Error('missing opening ---')
  }
  const end = normalized.indexOf('\n---\n', 4)
  if (end === -1) {
    throw new Error('missing closing ---')
  }
  const raw = normalized.slice(4, end)
  const body = normalized.slice(end + 5).replace(/^\n/, '')
  const fields: Record<string, string> = {}

  for (const line of raw.split('\n')) {
    if (line.trim() === '') continue
    const splitAt = line.indexOf(':')
    if (splitAt === -1) throw new Error(`frontmatter line has no key: ${line}`)
    const key = line.slice(0, splitAt).trim()
    const value = unquote(line.slice(splitAt + 1))
    if (!KNOWN_KEYS.has(key)) throw new Error(`unknown frontmatter key "${key}"`)
    if (value === '') throw new Error(`frontmatter key "${key}" is empty`)
    fields[key] = value
  }

  return { fields, body }
}

function requireField(fields: Record<string, string>, key: string): string {
  const value = fields[key]
  if (!value) throw new Error(`missing ${key}`)
  return value
}

function parseDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`date must be YYYY-MM-DD, got "${value}"`)
  }
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year!, month! - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month! - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`date is not a real calendar day: ${value}`)
  }
  return value
}

function parseKind(value: string): PostKind {
  if ((POST_KINDS as readonly string[]).includes(value)) return value as PostKind
  throw new Error(`kind must be ${POST_KINDS.join(', ')}, got "${value}"`)
}

function slugFromFile(filename: string): string {
  return path.basename(filename, path.extname(filename))
}

export function parsePost(filename: string, source: string): Post | null {
  let fields: Record<string, string>
  let body: string
  try {
    ;({ fields, body } = splitFrontmatter(source))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid frontmatter'
    throw new Error(`${filename}: ${message}`)
  }

  function fail(message: string): never {
    throw new Error(`${filename}: ${message}`)
  }

  let title: string
  let date: string
  let summary: string
  let kind: PostKind
  try {
    title = requireField(fields, 'title')
    date = parseDate(requireField(fields, 'date'))
    summary = requireField(fields, 'summary')
    kind = parseKind(requireField(fields, 'kind'))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'invalid frontmatter'
    fail(message.replace(new RegExp(`^${filename}: `), ''))
  }

  if (fields.draft === 'true') return null
  if (fields.draft !== undefined && fields.draft !== 'false') {
    fail('draft must be true or false')
  }

  const slug = fields.slug ?? slugFromFile(filename)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fail(`slug "${slug}" must be lowercase words separated by hyphens`)
  }

  let image: string | undefined
  if (fields.image) {
    const href = safeHref(fields.image)
    if (!href) fail(`image must be a site path or http(s) URL, got "${fields.image}"`)
    image = href
  }
  if (fields.imageAlt && !image) fail('imageAlt requires image')

  const trimmedBody = body.trim()
  if (!trimmedBody) fail('body is empty')

  return {
    slug,
    title,
    date,
    summary,
    kind,
    author: fields.author ?? 'Prokuro',
    image,
    imageAlt: fields.imageAlt,
    body: trimmedBody,
    html: renderMarkdown(trimmedBody),
  }
}

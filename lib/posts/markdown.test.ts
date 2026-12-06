import { describe, expect, it } from 'vitest'
import { renderMarkdown, safeHref } from '@/lib/posts/markdown'

describe('renderMarkdown', () => {
  it('escapes raw html', () => {
    expect(renderMarkdown('<script>alert(1)</script>')).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>',
    )
  })

  it('renders headings, emphasis, and links', () => {
    const html = renderMarkdown('# Title\n\nA **bold** and *lean* line with [demo](/schedule).')
    expect(html).toContain('<h2>Title</h2>')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<em>lean</em>')
    expect(html).toContain('<a href="/schedule">demo</a>')
  })

  it('drops unsafe links', () => {
    const html = renderMarkdown('[x](javascript:alert(1)) and [y](https://prokuro.ai)')
    expect(html).not.toMatch(/href\s*=\s*["']?\s*javascript:/i)
    expect(html).toContain('href="https://prokuro.ai"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('renders lists, quotes, and fenced code', () => {
    const html = renderMarkdown('- one\n- two\n\n> noted\n\n```\nconst a = 1 < 2\n```')
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>')
    expect(html).toContain('<blockquote><p>noted</p></blockquote>')
    expect(html).toContain('<pre><code>const a = 1 &lt; 2</code></pre>')
  })
})

describe('safeHref', () => {
  it('allows site paths and http(s)', () => {
    expect(safeHref('/news/cover.png')).toBe('/news/cover.png')
    expect(safeHref('https://prokuro.ai')).toBe('https://prokuro.ai')
    expect(safeHref('//evil.example')).toBeNull()
  })
})

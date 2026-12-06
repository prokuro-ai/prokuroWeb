const ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"]/g, (char) => ESCAPE[char] ?? char)
}

/** Site-relative paths and http(s)/mailto only. Anything else becomes plain text. */
export function safeHref(raw: string): string | null {
  const href = raw.trim()
  if (href.startsWith('/') && !href.startsWith('//')) return href
  if (/^https?:\/\//i.test(href)) return href
  if (/^mailto:/i.test(href)) return href
  return null
}

function renderInline(source: string): string {
  let html = ''
  let i = 0

  const pushText = (text: string) => {
    html += escapeHtml(text)
  }

  while (i < source.length) {
    if (source.startsWith('**', i)) {
      const end = source.indexOf('**', i + 2)
      if (end !== -1) {
        html += `<strong>${renderInline(source.slice(i + 2, end))}</strong>`
        i = end + 2
        continue
      }
    }

    if (source[i] === '*' && source[i + 1] !== '*') {
      const end = source.indexOf('*', i + 1)
      if (end !== -1 && !source.slice(i + 1, end).includes('\n')) {
        html += `<em>${renderInline(source.slice(i + 1, end))}</em>`
        i = end + 1
        continue
      }
    }

    if (source[i] === '`') {
      const end = source.indexOf('`', i + 1)
      if (end !== -1) {
        html += `<code>${escapeHtml(source.slice(i + 1, end))}</code>`
        i = end + 1
        continue
      }
    }

    if (source[i] === '[') {
      const labelEnd = source.indexOf(']', i + 1)
      if (labelEnd !== -1 && source[labelEnd + 1] === '(') {
        const hrefEnd = source.indexOf(')', labelEnd + 2)
        if (hrefEnd !== -1) {
          const label = source.slice(i + 1, labelEnd)
          const href = safeHref(source.slice(labelEnd + 2, hrefEnd))
          if (href) {
            const external = /^https?:\/\//i.test(href)
            const rel = external ? ' target="_blank" rel="noopener noreferrer"' : ''
            html += `<a href="${escapeHtml(href)}"${rel}>${renderInline(label)}</a>`
            i = hrefEnd + 1
            continue
          }
        }
      }
    }

    if (source.startsWith('![', i)) {
      const altEnd = source.indexOf(']', i + 2)
      if (altEnd !== -1 && source[altEnd + 1] === '(') {
        const srcEnd = source.indexOf(')', altEnd + 2)
        if (srcEnd !== -1) {
          const alt = source.slice(i + 2, altEnd)
          const src = safeHref(source.slice(altEnd + 2, srcEnd))
          if (src) {
            html += `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />`
            i = srcEnd + 1
            continue
          }
        }
      }
    }

    pushText(source[i] ?? '')
    i += 1
  }

  return html
}

function isHeading(line: string): boolean {
  return /^#{1,3} /.test(line)
}

function isRule(line: string): boolean {
  return /^(---|\*\*\*)$/.test(line.trim())
}

function isListItem(line: string): boolean {
  return /^(- |\* |\d+\. )/.test(line)
}

function listKind(line: string): 'ul' | 'ol' {
  return /^\d+\. /.test(line) ? 'ol' : 'ul'
}

function listBody(line: string): string {
  return line.replace(/^(- |\* |\d+\. )/, '')
}

function renderList(lines: string[]): string {
  const kind = listKind(lines[0] ?? '')
  const items = lines.map((line) => `<li>${renderInline(listBody(line))}</li>`).join('')
  return `<${kind}>${items}</${kind}>`
}

function renderQuote(lines: string[]): string {
  const text = lines.map((line) => line.replace(/^>\s?/, '')).join(' ')
  return `<blockquote><p>${renderInline(text)}</p></blockquote>`
}

/**
 * A small markdown subset for news posts: headings, paragraphs, lists,
 * quotes, rules, emphasis, links, images, and fenced code. Raw HTML is escaped.
 */
export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i] ?? ''

    if (line.trim() === '') {
      i += 1
      continue
    }

    if (line.startsWith('```')) {
      const code: string[] = []
      i += 1
      while (i < lines.length && !lines[i]?.startsWith('```')) {
        code.push(lines[i] ?? '')
        i += 1
      }
      if (i < lines.length) i += 1
      blocks.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
      continue
    }

    if (isRule(line)) {
      blocks.push('<hr />')
      i += 1
      continue
    }

    if (isHeading(line)) {
      const level = line.startsWith('### ') ? 3 : line.startsWith('## ') ? 2 : 1
      const text = line.replace(/^#{1,3} /, '')
      const tag = level === 1 ? 'h2' : level === 2 ? 'h3' : 'h4'
      blocks.push(`<${tag}>${renderInline(text)}</${tag}>`)
      i += 1
      continue
    }

    if (line.startsWith('>')) {
      const quote: string[] = []
      while (i < lines.length && (lines[i]?.startsWith('>') ?? false)) {
        quote.push(lines[i] ?? '')
        i += 1
      }
      blocks.push(renderQuote(quote))
      continue
    }

    if (isListItem(line)) {
      const kind = listKind(line)
      const items: string[] = []
      while (i < lines.length && isListItem(lines[i] ?? '') && listKind(lines[i] ?? '') === kind) {
        items.push(lines[i] ?? '')
        i += 1
      }
      blocks.push(renderList(items))
      continue
    }

    const para: string[] = []
    while (
      i < lines.length &&
      (lines[i] ?? '').trim() !== '' &&
      !isHeading(lines[i] ?? '') &&
      !isRule(lines[i] ?? '') &&
      !isListItem(lines[i] ?? '') &&
      !(lines[i] ?? '').startsWith('>') &&
      !(lines[i] ?? '').startsWith('```')
    ) {
      para.push((lines[i] ?? '').trim())
      i += 1
    }
    blocks.push(`<p>${renderInline(para.join(' '))}</p>`)
  }

  return blocks.join('\n')
}

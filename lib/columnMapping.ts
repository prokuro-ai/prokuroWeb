import type { ColumnMapping, ParseResult } from './types'

const CANONICAL_FIELDS: { canonical: string; label: string }[] = [
  { canonical: 'mpn', label: 'MPN / Part Number' },
  { canonical: 'manufacturer', label: 'Manufacturer' },
  { canonical: 'qty', label: 'Quantity' },
  { canonical: 'refdes', label: 'Reference Designator' },
  { canonical: 'description', label: 'Description' },
  { canonical: 'footprint', label: 'Footprint' },
  { canonical: 'country_of_origin', label: 'Country of origin' },
]

function detectedHeaderForCanonical(
  mapping: ParseResult['column_mapping'],
  canonical: string,
): string | null {
  const matches = Object.entries(mapping)
    .filter(([, field]) => field === canonical)
    .map(([header]) => header)
  if (matches.length === 0) return null
  if (canonical !== 'qty' || matches.length === 1) return matches[0]
  // Prefer explicit quantity headers if a collision slipped through (e.g. COO → count).
  const strong = matches.find((header) => {
    const n = header.trim().toLowerCase().replace(/[_-]+/g, ' ')
    return n === 'qty' || n === 'quantity' || n.startsWith('qty ') || n.startsWith('quantity ')
  })
  return strong ?? matches[0]
}

/** User overrides on top of auto-detect; preserves unedited mappings (e.g. distributor columns). */
export function mergeColumnMappingRecord(
  autoMapping: ParseResult['column_mapping'],
  userMapping: ColumnMapping[],
): Record<string, string> {
  const merged = { ...autoMapping }

  for (const col of userMapping) {
    for (const [header, canonical] of Object.entries(merged)) {
      if (canonical === col.canonical) {
        delete merged[header]
      }
    }
    if (col.detectedFrom) {
      merged[col.detectedFrom] = col.canonical
    }
  }

  return merged
}

export function mappingValidationError(mapping: ColumnMapping[]): string | null {
  if (!hasMpnMapping(mapping)) {
    return 'Map at least one column to MPN / Part Number before continuing.'
  }

  const used = new Map<string, string>()
  for (const col of mapping) {
    if (!col.detectedFrom) continue
    const other = used.get(col.detectedFrom)
    if (other) {
      return `Column "${col.detectedFrom}" is mapped to both ${other} and ${col.label}.`
    }
    used.set(col.detectedFrom, col.label)
  }

  return null
}

export function buildColumnMappings(parseResult: ParseResult): ColumnMapping[] {
  const mapping = parseResult.column_mapping

  return CANONICAL_FIELDS.map(({ canonical, label }) => {
    const detectedFrom = detectedHeaderForCanonical(mapping, canonical)
    const confirmed = detectedFrom != null
    return { canonical, label, detectedFrom, confirmed }
  })
}

export function hasMpnMapping(mapping: ColumnMapping[]): boolean {
  const mpn = mapping.find((item) => item.canonical === 'mpn')
  return Boolean(mpn?.detectedFrom)
}

export function extractHeaders(parseResult: ParseResult): string[] {
  const fromMapping = Object.keys(parseResult.column_mapping)
  const fromExtras = parseResult.lines.flatMap((line) => Object.keys(line.extras))
  return Array.from(new Set([...fromMapping, ...fromExtras]))
}

function previewValueForCanonical(
  line: ParseResult['lines'][number],
  canonical: string,
): string {
  if (canonical === 'mpn') return line.mpn ?? '-'
  if (canonical === 'manufacturer') return line.manufacturer ?? '-'
  if (canonical === 'qty') return line.quantity?.toString() ?? '-'
  if (canonical === 'refdes') return line.refdes ?? '-'
  if (canonical === 'description') return line.description ?? '-'
  if (canonical === 'footprint') return line.footprint ?? '-'
  if (canonical === 'country_of_origin') return line.country_of_origin ?? '-'
  return '-'
}

export function previewRows(parseResult: ParseResult, maxRows = 2): string[][] {
  const headers = extractHeaders(parseResult)
  const mapping = parseResult.column_mapping

  return parseResult.lines.slice(0, maxRows).map((line) =>
    headers.map((header) => {
      const canonical = mapping[header]
      if (canonical) return previewValueForCanonical(line, canonical)
      return line.extras[header] ?? '-'
    }),
  )
}

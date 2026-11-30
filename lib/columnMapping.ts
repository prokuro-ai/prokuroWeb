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
  // Prefer explicit BOM quantity headers if a collision slipped through (e.g. COO → count).
  // Never treat Digi-Key stock / MOQ / "@ qty" as the strong qty pick (live QA A13/A14).
  const strong = matches.find((header) => isStrongBomQtyHeader(header))
  return strong ?? matches[0]
}

function normalizeHeaderLabel(header: string): string {
  return header.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
}

/** BOM line qty — not distributor stock or price-break columns. */
function isStrongBomQtyHeader(header: string): boolean {
  const n = normalizeHeaderLabel(header)
  if (
    n === 'quantity available' ||
    n === 'qty available' ||
    n === 'available quantity' ||
    n === 'available qty' ||
    n === 'factory stock' ||
    n === 'minimum quantity' ||
    n === 'min quantity' ||
    n === 'min qty' ||
    n === 'moq' ||
    n === '@ qty' ||
    n === 'at qty' ||
    ((n.startsWith('quantity') || n.startsWith('qty')) && n.endsWith(' available')) ||
    (n.includes('factory') && n.includes('stock')) ||
    (n.includes('minimum') && (n.includes('quantity') || n.includes('qty')))
  ) {
    return false
  }
  if (n === 'qty' || n === 'quantity') return true
  if (n === 'quantity 1' || n === 'qty 1') return true
  if (n.startsWith('qty ') || n.startsWith('quantity ')) {
    const rest = n.replace(/^(qty|quantity)\s+/, '')
    // Digi-Key Quantity 2/3 are order breaks, not BOM qty.
    if (/^\d+$/.test(rest) && Number(rest) > 1) return false
    return true
  }
  return false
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

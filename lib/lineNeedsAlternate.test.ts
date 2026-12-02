import { describe, expect, it } from 'vitest'
import {
  lineAmlAlternates,
  lineAmlCandidates,
  lineNeedsAlternate,
  lineSuggestedReplacements,
} from '@/lib/lineNeedsAlternate'
import type { AnalyzedLine } from '@/lib/types'

function line(overrides: Partial<AnalyzedLine> = {}): AnalyzedLine {
  return {
    row_index: 0,
    mpn: 'LM7805CT',
    manufacturer: 'TI',
    description: '',
    quantity: 10,
    refdes: 'U1',
    aml_candidates: [],
    availability_status: 'InStock',
    match_status: 'Exact',
    lifecycle_status: 'Active',
    total_avail: 100,
    factory_lead_days: 14,
    unit_price: 0.5,
    risk_level: 'green',
    risk_reasons: [],
    ...overrides,
  }
}

describe('lineNeedsAlternate', () => {
  it('flags OOS, EOL, and catalog misses', () => {
    expect(lineNeedsAlternate(line({ availability_status: 'OutOfStock', total_avail: 0 }))).toBe(true)
    expect(lineNeedsAlternate(line({ lifecycle_status: 'EOL', risk_level: 'red' }))).toBe(true)
    expect(
      lineNeedsAlternate(line({ availability_status: 'NoMatch', match_status: 'None', risk_level: 'unknown' })),
    ).toBe(true)
  })

  it('leaves clear and in-stock long-lead lines alone', () => {
    expect(lineNeedsAlternate(line())).toBe(false)
    expect(
      lineNeedsAlternate(
        line({
          availability_status: 'InStock',
          total_avail: 608000,
          factory_lead_days: 427,
          risk_level: 'yellow',
        }),
      ),
    ).toBe(false)
  })
})

describe('line alternate sources', () => {
  it('keeps AML and brief replacements separate', () => {
    const row = line({
      aml_candidates: ['L7805CV', 'l7805cv', ''],
      brief: { alternate: 'UA7805CKCS' } as AnalyzedLine['brief'],
    })
    expect(lineAmlCandidates(row)).toEqual(['L7805CV'])
    expect(lineSuggestedReplacements(row)).toEqual(['UA7805CKCS'])
    expect(lineAmlAlternates(row)).toEqual(['L7805CV', 'UA7805CKCS'])
  })

  it('does not re-label an AML part as a suggested replacement', () => {
    const row = line({
      aml_candidates: ['FTSSC900PS01'],
      brief: { alternate: 'FTSSC900PS01' } as AnalyzedLine['brief'],
    })
    expect(lineAmlCandidates(row)).toEqual(['FTSSC900PS01'])
    expect(lineSuggestedReplacements(row)).toEqual([])
  })

  it('rejects N/A and other placeholder brief alternates', () => {
    expect(
      lineSuggestedReplacements(line({ brief: { alternate: 'N/A' } as AnalyzedLine['brief'] })),
    ).toEqual([])
    expect(
      lineSuggestedReplacements(line({ brief: { alternate: 'tbd' } as AnalyzedLine['brief'] })),
    ).toEqual([])
  })
})

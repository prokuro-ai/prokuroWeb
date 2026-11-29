import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CallsTable from '@/components/dashboard/CallsTable'
import type { AnalyzedLine, FlaggedLineItem } from '@/lib/types'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

function line(extra: Partial<AnalyzedLine> = {}): AnalyzedLine {
  return {
    row_index: 3,
    mpn: 'LM7805CT',
    manufacturer: 'Acme',
    quantity: 100,
    refdes: 'U1',
    description: null,
    aml_candidates: [],
    availability_status: 'instock',
    lifecycle_status: 'eol',
    match_status: 'exact',
    factory_lead_days: 14,
    total_avail: 0,
    need_by: '2020-01-01',
    price_breaks: [
      { quantity: 1, unit_price: 0.25 },
      { quantity: 100, unit_price: 0.125 },
    ],
    risk_level: 'red',
    ...extra,
  }
}

function item(analyzed: AnalyzedLine): FlaggedLineItem {
  return { bomId: 'bom-hot', bomName: 'Hot Board', bomVersion: 1, line: analyzed }
}

describe('CallsTable', () => {
  afterEach(() => cleanup())

  it('shows the extended list price and the need-by, and says when the lead misses it', () => {
    render(<CallsTable items={[item(line())]} total={1} pending={0} noMatch={0} />)
    expect(screen.getByText('$12.50')).toBeTruthy()
    expect(screen.getByText('Misses 2020-01-01')).toBeTruthy()
    expect(screen.getByText('LM7805CT · Acme')).toBeTruthy()
  })

  it('leaves the price blank when the line has no breaks', () => {
    render(
      <CallsTable
        items={[item(line({ price_breaks: [], need_by: '2099-01-01', total_avail: 0, factory_lead_days: 1 }))]}
        total={1}
        pending={0}
        noMatch={0}
      />,
    )
    expect(screen.getByText('—')).toBeTruthy()
    expect(screen.getByText('2099-01-01')).toBeTruthy()
    expect(screen.queryByText(/^\$/)).toBeNull()
    expect(screen.queryByText(/Misses/)).toBeNull()
  })
})
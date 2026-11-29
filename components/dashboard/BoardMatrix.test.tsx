import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BoardMatrix from '@/components/dashboard/BoardMatrix'
import type { BoardTally, LineTally } from '@/lib/types'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/',
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

function tally(mix: Partial<LineTally['mix']>): LineTally {
  return {
    mix: { red: 0, yellow: 0, green: 0, noMatch: 0, pending: 0, ...mix },
    situation: { outOfStock: 0, longLead: 0, nrnd: 0, discontinued: 0, noAlternate: 0, duty: 0, entityList: 0 },
    lead: { upTo4Weeks: 0, upTo12Weeks: 0, upTo26Weeks: 0, upTo52Weeks: 0, over52Weeks: 0, unpublished: 0 },
  }
}

function board(bomId: string, bomName: string, t: LineTally, extra: Partial<BoardTally> = {}): BoardTally {
  return { bomId, bomName, ...t, ...extra }
}

describe('BoardMatrix', () => {
  afterEach(() => cleanup())

  it('shows the date and list price, and leaves the price blank when nothing priced', () => {
    render(
      <BoardMatrix
        boards={[
          board('bom-hot', 'Hot Board', tally({ red: 8, green: 2 })),
          board('bom-late', 'Late Board', tally({ green: 10 }), {
            needBy: '2026-06-01',
            missesNeedBy: 2,
            listPrice: 12.5,
            listPriceUnpriced: 1,
          }),
          board('bom-bare', 'Bare Board', tally({ yellow: 1, green: 1 })),
        ]}
      />,
    )

    const table = screen.getByRole('region', { name: 'Boards' })
    const names = within(table)
      .getAllByRole('link')
      .map((link) => link.textContent)
    expect(names).toEqual(['Late Board', 'Hot Board', 'Bare Board'])

    const late = within(table).getByRole('link', { name: 'Late Board' }).closest('tr')!
    expect(within(late).getByText('2026-06-01')).toBeTruthy()
    expect(within(late).getByText('$12.50')).toBeTruthy()
    expect(within(late).getByText('1 unpriced')).toBeTruthy()
    expect(within(late).getByText('2')).toBeTruthy()

    const bare = within(table).getByRole('link', { name: 'Bare Board' }).closest('tr')!
    expect(within(bare).getAllByText('—').length).toBeGreaterThan(0)
    expect(within(bare).queryByText(/^\$/)).toBeNull()
    expect(within(bare).queryByText('$0.00')).toBeNull()
  })

  it('pages a long board list instead of rendering every row', async () => {
    const boards = Array.from({ length: 30 }, (_, index) =>
      board(`bom-${index}`, `Board ${String(index).padStart(2, '0')}`, tally({ green: 1 })),
    )
    render(<BoardMatrix boards={boards} />)
    const table = screen.getByRole('region', { name: 'Boards' })
    expect(within(table).getAllByRole('link')).toHaveLength(25)
    expect(within(table).queryByRole('link', { name: 'Board 25' })).toBeNull()
    expect(within(table).getByText('1–25 of 30')).toBeTruthy()

    await userEvent.setup().click(within(table).getByRole('button', { name: 'Next' }))
    expect(within(table).getAllByRole('link')).toHaveLength(5)
    expect(within(table).getByRole('link', { name: 'Board 25' })).toBeTruthy()
    expect(within(table).getByText('26–30 of 30')).toBeTruthy()
  })
})

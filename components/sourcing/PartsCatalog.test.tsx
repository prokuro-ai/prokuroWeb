import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PartsCatalog from '@/components/sourcing/PartsCatalog'
import { buildCatalog, type Board } from '@/lib/cart'
import type { AnalyzedLine } from '@/lib/types'

function line(overrides: Partial<AnalyzedLine>): AnalyzedLine {
  return {
    row_index: 0,
    mpn: 'LM7805CT',
    manufacturer: 'Texas Instruments',
    quantity: 1,
    refdes: 'U1',
    description: 'Linear regulator',
    aml_candidates: [],
    availability_status: 'InStock',
    lifecycle_status: 'Active',
    match_status: 'Exact',
    factory_lead_days: 42,
    total_avail: 5000,
    risk_level: 'green',
    ...overrides,
  }
}

const BOARDS: Board[] = [
  {
    id: 'b1',
    name: 'Controller',
    lines: [
      line({ row_index: 0, mpn: 'LM7805CT', quantity: 2 }),
      line({ row_index: 1, mpn: 'GRM155R61A104KA01D', refdes: 'C1', quantity: 3 }),
    ],
  },
  { id: 'b2', name: 'Sensor', lines: [line({ row_index: 0, mpn: 'BME280', quantity: 1 })] },
]

function setup() {
  const onAdd = vi.fn()
  render(
    <PartsCatalog boards={BOARDS} catalog={buildCatalog(BOARDS)} cart={[]} loading={false} error={null} failed={0} onAdd={onAdd} />,
  )
  return { onAdd, user: userEvent.setup() }
}

afterEach(() => cleanup())

describe('PartsCatalog', () => {
  it('has no native number spinners or select', () => {
    setup()
    expect(document.querySelector('input[type="number"]')).toBeNull()
    expect(document.querySelector('select')).toBeNull()
  })

  it('steps a quantity with the + and − buttons and adds that many', async () => {
    const { onAdd, user } = setup()
    const input = screen.getByLabelText('Quantity of LM7805CT') as HTMLInputElement
    expect(input.value).toBe('2')
    await user.click(screen.getByRole('button', { name: 'Increase quantity of LM7805CT' }))
    await user.click(screen.getByRole('button', { name: 'Increase quantity of LM7805CT' }))
    expect(input.value).toBe('4')
    await user.click(screen.getByRole('button', { name: 'Decrease quantity of LM7805CT' }))
    expect(input.value).toBe('3')

    const row = input.closest('tr') as HTMLElement
    await user.click(within(row).getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenCalledWith([expect.objectContaining({ mpn: 'LM7805CT', quantity: 3 })])
  })

  it('never steps below 1 and ignores non-digits', async () => {
    const { user } = setup()
    const input = screen.getByLabelText('Quantity of BME280') as HTMLInputElement
    const down = screen.getByRole('button', { name: 'Decrease quantity of BME280' })
    expect(down).toBeDisabled()
    await user.clear(input)
    await user.type(input, '4x2')
    expect(input.value).toBe('42')
    await user.keyboard('{ArrowUp}')
    expect(input.value).toBe('43')
  })

  it('shows Add all on all boards, and Add whole board on one board', async () => {
    const { onAdd, user } = setup()
    expect(screen.getByRole('button', { name: 'Add all' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add all' }))
    expect(onAdd).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ mpn: 'LM7805CT', quantity: 2 }),
        expect.objectContaining({ mpn: 'BME280', quantity: 1 }),
      ]),
    )

    await user.click(screen.getByRole('button', { name: /^Board: All boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Controller/ }))
    expect(screen.queryByLabelText('Quantity of BME280')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Quantity of LM7805CT')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: /^Board: Controller/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add whole board' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add whole board' }).className).toMatch(/whitespace-nowrap/)
  })

  it('supports selecting multiple boards, summing shared part quantities, adding selected boards, and resetting to All boards', async () => {
    const threeBoards: Board[] = [
      ...BOARDS,
      {
        id: 'b3',
        name: 'Power',
        lines: [
          line({ row_index: 0, mpn: 'GRM155R61A104KA01D', refdes: 'C9', quantity: 5 }),
          line({ row_index: 1, mpn: 'TPS62840DLCR', quantity: 1 }),
        ],
      },
    ]
    const onAdd = vi.fn()
    const user = userEvent.setup()
    render(
      <PartsCatalog
        boards={threeBoards}
        catalog={buildCatalog(threeBoards)}
        cart={[]}
        loading={false}
        error={null}
        failed={0}
        onAdd={onAdd}
      />,
    )

    // Open picker and check Controller + Power (menu stays open across checkbox clicks).
    await user.click(screen.getByRole('button', { name: /^Board: All boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Controller/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Power/ }))
    await user.keyboard('{Escape}')

    expect(screen.getByRole('button', { name: /^Board: 2 boards/ })).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity of LM7805CT')).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity of TPS62840DLCR')).toBeInTheDocument()
    expect(screen.queryByLabelText('Quantity of BME280')).not.toBeInTheDocument()
    // Shared cap quantity sums Controller (3) + Power (5) = 8.
    expect(screen.getByLabelText('Quantity of GRM155R61A104KA01D')).toHaveValue('8')

    // Add 2 boards adds only Controller + Power (not Sensor's BME280).
    await user.click(screen.getByRole('button', { name: 'Add 2 boards' }))
    expect(onAdd).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ mpn: 'LM7805CT', quantity: 2 }),
        expect.objectContaining({ mpn: 'GRM155R61A104KA01D', quantity: 8 }),
        expect.objectContaining({ mpn: 'TPS62840DLCR', quantity: 1 }),
      ]),
    )
    expect(onAdd.mock.calls[0][0].map((l: { mpn: string }) => l.mpn)).not.toContain('BME280')

    // Unchecking Power leaves only Controller; clicking All boards resets to all 3 boards.
    await user.click(screen.getByRole('button', { name: /^Board: 2 boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Power/ }))
    expect(screen.queryByLabelText('Quantity of TPS62840DLCR')).not.toBeInTheDocument()
    await user.click(screen.getByRole('menuitemcheckbox', { name: /All boards/ }))
    expect(screen.getByRole('button', { name: /^Board: All boards/ })).toBeInTheDocument()
    expect(screen.getByLabelText('Quantity of BME280')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add all' })).toBeInTheDocument()
  })

  it('tints rows that are already in the cart', () => {
    render(
      <PartsCatalog
        boards={BOARDS}
        catalog={buildCatalog(BOARDS)}
        cart={[{ key: 'LM7805CT', mpn: 'LM7805CT', manufacturer: null, description: null, fit: null, need_by: null, factory_lead_days: null, total_avail: null, quantity: 4 }]}
        loading={false}
        error={null}
        failed={0}
        onAdd={vi.fn()}
      />,
    )
    const input = screen.getByLabelText('Quantity of LM7805CT')
    const row = input.closest('tr') as HTMLElement
    expect(row.className).toMatch(/bg-mk-accent\/\[0\.14\]/)
    expect(row.querySelector('td')?.className).toMatch(/shadow-\[inset_3px_0_0_0_var\(--mk-accent\)\]/)
    expect(input.closest('td')?.className).toMatch(/color-mix/)
    expect(within(row).getByText(/4 in cart/)).toBeInTheDocument()
  })

  it('pages a long parts list instead of rendering every row', async () => {
    const boards: Board[] = [
      {
        id: 'long',
        name: 'Long',
        lines: Array.from({ length: 30 }, (_, index) =>
          line({ row_index: index, mpn: `PART${String(index).padStart(2, '0')}`, refdes: `U${index}` }),
        ),
      },
    ]
    const user = userEvent.setup()
    render(
      <PartsCatalog
        boards={boards}
        catalog={buildCatalog(boards)}
        cart={[]}
        loading={false}
        error={null}
        failed={0}
        onAdd={vi.fn()}
      />,
    )
    expect(screen.getAllByRole('button', { name: 'Add' })).toHaveLength(25)
    expect(screen.queryByLabelText('Quantity of PART25')).not.toBeInTheDocument()
    expect(screen.getByText('1–25 of 30')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('button', { name: 'Page 2' }))
    expect(screen.getByLabelText('Quantity of PART25')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.queryByLabelText('Quantity of PART25')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getAllByRole('button', { name: 'Add' })).toHaveLength(5)
    expect(screen.getByLabelText('Quantity of PART25')).toBeInTheDocument()
    expect(screen.getByText('26–30 of 30')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByLabelText('Quantity of PART00')).toBeInTheDocument()
    expect(screen.queryByLabelText('Quantity of PART25')).not.toBeInTheDocument()
  })

  it('keeps the Add control compact inside a sticky right column wide enough for the stepper', () => {
    setup()
    const add = screen.getAllByRole('button', { name: 'Add' })[0]
    const cell = add.closest('td')
    expect(cell?.className).toMatch(/sticky/)
    expect(cell?.className).toMatch(/right-0/)
    expect(add.className).toMatch(/min-h-8/)
    const headers = screen.getAllByRole('columnheader')
    expect(headers.at(-1)?.className).toMatch(/w-\[13rem\]/)
  })

  it('supports independent per-board multipliers, sums shared parts, and preserves mixed values on toolbar blur', async () => {
    const threeBoards: Board[] = [
      ...BOARDS,
      {
        id: 'b3',
        name: 'Power',
        lines: [
          line({ row_index: 0, mpn: 'GRM155R61A104KA01D', refdes: 'C9', quantity: 5 }),
          line({ row_index: 1, mpn: 'TPS62840DLCR', quantity: 1 }),
        ],
      },
    ]
    const onAdd = vi.fn()
    const user = userEvent.setup()
    render(
      <PartsCatalog
        boards={threeBoards}
        catalog={buildCatalog(threeBoards)}
        cart={[]}
        loading={false}
        error={null}
        failed={0}
        onAdd={onAdd}
      />,
    )

    await user.click(screen.getByRole('button', { name: /^Board: All boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Controller/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Power/ }))
    await user.keyboard('{Escape}')

    expect(screen.getByLabelText('Builds for Controller')).toHaveValue('1')
    expect(screen.getByLabelText('Builds for Power')).toHaveValue('1')
    expect(screen.queryByLabelText('Builds for Sensor')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Increase builds for Controller' }))
    const powerInput = screen.getByLabelText('Builds for Power')
    await user.clear(powerInput)
    await user.type(powerInput, '5')

    expect(screen.getByLabelText('Builds for Controller')).toHaveValue('2')
    expect(powerInput).toHaveValue('5')

    const toolbarBuilds = screen.getByLabelText('Builds') as HTMLInputElement
    expect(toolbarBuilds.value).toBe('')
    expect(toolbarBuilds.placeholder).toBe('—')
    await user.click(toolbarBuilds)
    await user.tab()
    expect(screen.getByLabelText('Builds for Controller')).toHaveValue('2')
    expect(screen.getByLabelText('Builds for Power')).toHaveValue('5')

    expect(screen.getByLabelText('Quantity of LM7805CT')).toHaveValue('4')
    expect(screen.getByLabelText('Quantity of GRM155R61A104KA01D')).toHaveValue('31')
    expect(screen.getByLabelText('Quantity of TPS62840DLCR')).toHaveValue('5')

    const sharedRow = screen.getByLabelText('Quantity of GRM155R61A104KA01D').closest('tr') as HTMLElement
    await user.click(within(sharedRow).getByRole('button', { name: 'Add' }))
    expect(onAdd).toHaveBeenLastCalledWith([expect.objectContaining({ mpn: 'GRM155R61A104KA01D', quantity: 31 })])

    await user.click(screen.getByRole('button', { name: 'Add 7 builds' }))
    expect(onAdd).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ mpn: 'LM7805CT', quantity: 4 }),
        expect.objectContaining({ mpn: 'GRM155R61A104KA01D', quantity: 31 }),
        expect.objectContaining({ mpn: 'TPS62840DLCR', quantity: 5 }),
      ]),
    )
    expect(onAdd.mock.calls.at(-1)?.[0].map((l: { mpn: string }) => l.mpn)).not.toContain('BME280')
  })

  it('updates only active boards from the toolbar Builds stepper, preserves unselected boards, and resets cleanly', async () => {
    const threeBoards: Board[] = [
      ...BOARDS,
      {
        id: 'b3',
        name: 'Power',
        lines: [line({ row_index: 0, mpn: 'TPS62840DLCR', quantity: 2 })],
      },
    ]
    const user = userEvent.setup()
    render(
      <PartsCatalog
        boards={threeBoards}
        catalog={buildCatalog(threeBoards)}
        cart={[]}
        loading={false}
        error={null}
        failed={0}
        onAdd={vi.fn()}
      />,
    )

    const sensorInput = screen.getByLabelText('Builds for Sensor')
    await user.clear(sensorInput)
    await user.type(sensorInput, '4')

    await user.click(screen.getByRole('button', { name: /^Board: All boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Controller/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Power/ }))
    await user.keyboard('{Escape}')

    const toolbarBuilds = screen.getByLabelText('Builds')
    await user.clear(toolbarBuilds)
    await user.type(toolbarBuilds, '3')
    expect(screen.getByLabelText('Builds for Controller')).toHaveValue('3')
    expect(screen.getByLabelText('Builds for Power')).toHaveValue('3')
    expect(screen.getByRole('button', { name: 'Add 6 builds' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Board: 2 boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /All boards/ }))
    expect(screen.getByLabelText('Builds for Sensor')).toHaveValue('4')
    expect(screen.getByLabelText('Builds for Controller')).toHaveValue('3')
    expect(screen.getByLabelText('Builds for Power')).toHaveValue('3')
    expect(screen.getByRole('button', { name: 'Add 10 builds' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByLabelText('Builds')).toHaveValue('1')
    expect(screen.getByLabelText('Builds for Sensor')).toHaveValue('1')
    expect(screen.getByLabelText('Builds for Controller')).toHaveValue('1')
    expect(screen.getByLabelText('Builds for Power')).toHaveValue('1')
    expect(screen.queryByRole('button', { name: 'Reset' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add all' })).toBeInTheDocument()
  })

  it('hides the per-board strip for a single board, retains its multiplier when adding another board, and normalizes blank/zero inputs on blur', async () => {
    const { onAdd, user } = setup()

    await user.click(screen.getByRole('button', { name: /^Board: All boards/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Controller/ }))
    await user.keyboard('{Escape}')

    expect(screen.queryByText('Builds per board')).not.toBeInTheDocument()
    const toolbarBuilds = screen.getByLabelText('Builds')
    await user.clear(toolbarBuilds)
    await user.type(toolbarBuilds, '3')
    expect(screen.getByRole('button', { name: 'Add 3 builds' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add 3 builds' }))
    expect(onAdd).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ mpn: 'LM7805CT', quantity: 6 }),
        expect.objectContaining({ mpn: 'GRM155R61A104KA01D', quantity: 9 }),
      ]),
    )

    await user.click(screen.getByRole('button', { name: /^Board: Controller/ }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: /Sensor/ }))
    await user.keyboard('{Escape}')

    expect(screen.getByText('Builds per board')).toBeInTheDocument()
    const controllerBuilds = screen.getByLabelText('Builds for Controller')
    expect(controllerBuilds).toHaveValue('3')
    expect(screen.getByLabelText('Builds for Sensor')).toHaveValue('1')

    await user.clear(controllerBuilds)
    expect(screen.getByLabelText('Quantity of LM7805CT')).toHaveValue('2')
    await user.tab()
    expect(controllerBuilds).toHaveValue('1')

    await user.clear(controllerBuilds)
    await user.type(controllerBuilds, '0')
    expect(screen.getByLabelText('Quantity of LM7805CT')).toHaveValue('2')
    await user.tab()
    expect(controllerBuilds).toHaveValue('1')
  })

  it('never shows the per-board strip when only one board exists', () => {
    const oneBoard = [BOARDS[0]]
    render(
      <PartsCatalog
        boards={oneBoard}
        catalog={buildCatalog(oneBoard)}
        cart={[]}
        loading={false}
        error={null}
        failed={0}
        onAdd={vi.fn()}
      />,
    )
    expect(screen.queryByText('Builds per board')).not.toBeInTheDocument()
  })
})

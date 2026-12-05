import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SourcingPage from '@/components/SourcingPage'
import { getSourcingRun, quotePurchase, SourcingRunError, startSourcingRun, suggestParts } from '@/lib/api'
import { CART_STORAGE_KEY, cartLineFrom } from '@/lib/cart'
import { PLAN_STORAGE_KEY } from '@/lib/sourcingPlan'
import type { SourcingPlan, SourcingRun } from '@/lib/types'

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return {
    ...actual,
    startSourcingRun: vi.fn(),
    getSourcingRun: vi.fn(),
    quotePurchase: vi.fn(),
    suggestParts: vi.fn(),
  }
})

vi.mock('@/hooks/use-team', () => ({
  useTeam: () => ({ team: null, loaded: true, error: null, reload: vi.fn(), canWrite: true }),
}))

vi.mock('@/hooks/use-buy-boards', () => ({
  useBuyBoards: () => ({ boards: [], loading: false, error: null, failed: 0 }),
}))

const start = vi.mocked(startSourcingRun)
const get = vi.mocked(getSourcingRun)
const quote = vi.mocked(quotePurchase)
const suggest = vi.mocked(suggestParts)

const PLAN: SourcingPlan = {
  currency: 'USD',
  total: 7.5,
  saved: 1.25,
  counts: { ready: 1, short: 0, out_of_stock: 1, no_price: 0, not_found: 1, ambiguous: 0, unchecked: 0, invalid: 0, swaps: 1 },
  sources_checked: 2,
  lines: [
    {
      mpn: 'A1',
      requested: 10,
      status: 'ready',
      buy: { mpn: 'A1', quantity: 25, unit_price: 0.3, total: 7.5, in_stock: 9000, sources: 1 },
      notes: [
        { kind: 'price_break', from: 10, to: 25, saves: 1.25 },
        { kind: 'compared_sources', sources: 2, saves: 0.4 },
      ],
      manufacturer: 'Acme',
      description: 'Regulator',
    },
    {
      mpn: 'B2',
      requested: 3,
      status: 'out_of_stock',
      notes: [{ kind: 'shortfall', available: 0, missing: 3 }],
      alternate: {
        mpn: 'B2-ALT',
        approved: true,
        reason: 'replaces_unavailable',
        buy: { mpn: 'B2-ALT', quantity: 10, unit_price: 0.2, total: 2, in_stock: 500, sources: 1 },
        manufacturer: 'Other',
      },
    },
    { mpn: 'C3', requested: 1, status: 'not_found', notes: [] },
  ],
}

function run(status: SourcingRun['status'], plan?: SourcingPlan): SourcingRun {
  return { id: 'run-1', status, progress: { stage: status === 'done' ? 'finishing' : 'pricing', done: 0, total: 3 }, plan }
}

function seedCart() {
  window.localStorage.setItem(
    CART_STORAGE_KEY,
    JSON.stringify([cartLineFrom({ mpn: 'A1' }, 10), cartLineFrom({ mpn: 'B2' }, 3), cartLineFrom({ mpn: 'C3' }, 1)]),
  )
}

function cartPanel(): HTMLElement {
  return screen.getByRole('region', { name: /^Cart/ })
}

function quantityOf(mpn: string): number | null {
  const input = screen.queryByLabelText(`Quantity of ${mpn}`) as HTMLInputElement | null
  return input ? Number(input.value) : null
}

beforeEach(() => {
  window.localStorage.clear()
  start.mockReset()
  get.mockReset()
  quote.mockReset()
  suggest.mockReset()
})

afterEach(() => cleanup())

describe('SourcingPage sourcing plan', () => {
  it('sources the cart, applies the plan, and keeps it across a reload', async () => {
    seedCart()
    start.mockResolvedValue(run('running'))
    get.mockResolvedValue(run('done', PLAN))
    const user = userEvent.setup()
    const { unmount } = render(<SourcingPage />)

    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    expect(start).toHaveBeenCalledWith({
      lines: [
        { mpn: 'A1', quantity: 10 },
        { mpn: 'B2', quantity: 3 },
        { mpn: 'C3', quantity: 1 },
      ],
    })

    const plan = await screen.findByRole('region', { name: 'Sourcing plan' })
    expect(within(plan).getByText(/1 of 3 lines are ready to buy\. 2 need a look, listed first\. Planning saved \$1\.25\./)).toBeInTheDocument()
    expect(within(plan).queryByText('Ready')).not.toBeInTheDocument()
    expect(within(plan).getByText('Out of stock')).toBeInTheDocument()
    expect(within(plan).getByText(/hits a price break and saves \$1\.25/)).toBeInTheDocument()
    expect(within(plan).getByText(/No source lists this part number/)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/digi-?key|mouser|newark|element14|farnell/i)
    expect(within(plan).getByText('Raises 1 line to the planned quantity.')).toBeInTheDocument()

    await user.click(within(plan).getByRole('button', { name: 'Use B2-ALT' }))
    expect(await within(plan).findByText('Raises 1 line to the planned quantity and swaps in 1 alternate.')).toBeInTheDocument()
    expect(within(plan).getByText(/2 of 3 lines are ready to buy\. 1 needs a look/)).toBeInTheDocument()
    expect(within(plan).getByText('Swapped')).toBeInTheDocument()

    await user.click(within(plan).getByRole('button', { name: 'Apply to cart' }))
    expect(quantityOf('A1')).toBe(25)
    expect(quantityOf('B2')).toBeNull()
    expect(quantityOf('B2-ALT')).toBe(10)
    expect(
      await within(plan).findByText(/Cart updated: 1 line raised to the planned quantity, 1 alternate swapped in/),
    ).toBeInTheDocument()
    expect(within(plan).queryByText(/The cart changed after this plan/)).not.toBeInTheDocument()
    expect(within(plan).getByText('In your cart')).toBeInTheDocument()
    expect(within(cartPanel()).getByText('Plan total')).toBeInTheDocument()

    unmount()
    render(<SourcingPage />)
    const restored = await screen.findByRole('region', { name: 'Sourcing plan' })
    expect(within(restored).getByText('In your cart')).toBeInTheDocument()
    expect(within(restored).getByRole('button', { name: 'Apply to cart' })).toBeDisabled()
    expect(start).toHaveBeenCalledTimes(1)
  })

  it('flags the plan as stale when the cart changes, and blocks applying it', async () => {
    seedCart()
    start.mockResolvedValue(run('running'))
    get.mockResolvedValue(run('done', PLAN))
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    const plan = await screen.findByRole('region', { name: 'Sourcing plan' })

    const input = screen.getByLabelText('Quantity of A1')
    await user.clear(input)
    await user.type(input, '12')
    expect(within(plan).getByText(/The cart changed after this plan was made/)).toBeInTheDocument()
    expect(within(plan).getByRole('button', { name: 'Apply to cart' })).toBeDisabled()
    expect(within(cartPanel()).queryByText('Plan total')).not.toBeInTheDocument()
  })

  it('resumes a run that was going when the page reloaded', async () => {
    seedCart()
    window.localStorage.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ runId: 'run-1', run: null, swaps: [], finishedAt: null, savedAt: Date.now() }),
    )
    get.mockResolvedValue(run('done', PLAN))
    render(<SourcingPage />)
    expect(await screen.findByText(/1 of 3 lines are ready to buy/)).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith('run-1')
    expect(start).not.toHaveBeenCalled()
  })

  it('falls back to a single-source price when the gateway has no sourcing runs', async () => {
    seedCart()
    start.mockRejectedValue(new SourcingRunError('Not found', 404))
    quote.mockResolvedValue({ status: 'ok', currency: 'USD', subtotal: 3, lines: [] } as never)
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    await waitFor(() => expect(quote).toHaveBeenCalledTimes(1))
    expect(await screen.findByText(/priced from one source/)).toBeInTheDocument()
  })

  it('shows the account message when sourcing is refused', async () => {
    seedCart()
    start.mockRejectedValue(
      new SourcingRunError('This account is not enabled yet. We will reach out after we review your registration.', 403),
    )
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('This account is not enabled yet.')
    expect(quote).not.toHaveBeenCalled()
  })

  it('will not start a run for an oversized cart', async () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(Array.from({ length: 201 }, (_, i) => cartLineFrom({ mpn: `PART-${i}` }, 1))),
    )
    render(<SourcingPage />)
    expect(await screen.findByText(/Sourcing takes up to 200 lines at a time. Remove 1 or split the cart./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Source this cart/ })).toBeDisabled()
  })

  it('clearing the cart drops the plan', async () => {
    seedCart()
    start.mockResolvedValue(run('running'))
    get.mockResolvedValue(run('done', PLAN))
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    await screen.findByRole('region', { name: 'Sourcing plan' })
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByRole('region', { name: 'Sourcing plan' })).not.toBeInTheDocument()
    await waitFor(() => expect(window.localStorage.getItem(PLAN_STORAGE_KEY)).toBeNull())
  })

  it('downloads the plan as CSV', async () => {
    seedCart()
    start.mockResolvedValue(run('running'))
    get.mockResolvedValue(run('done', PLAN))
    const blobs: Blob[] = []
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:plan'
    })
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    await screen.findByRole('region', { name: 'Sourcing plan' })
    await user.click(screen.getByRole('button', { name: 'CSV' }))
    expect(click).toHaveBeenCalledTimes(1)
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsText(blobs[0])
    })
    expect(text).toContain('Part number,Manufacturer')
    expect(text).toContain(',Supplier link\r\n')
    expect(text).toContain('A1,Acme,Regulator,10,25')
    expect(text).toContain('https://www.digikey.com/en/products/result?keywords=A1')
    click.mockRestore()
  })

  it('exports one CSV per supplier, supports Download all, and updates when swaps toggle', async () => {
    const MULTI_SUPPLIER_PLAN: SourcingPlan = {
      currency: 'USD',
      total: 46,
      saved: 1.5,
      counts: {
        ready: 2,
        short: 0,
        out_of_stock: 1,
        no_price: 0,
        not_found: 0,
        ambiguous: 0,
        unchecked: 0,
        invalid: 0,
        does_not_fit: 0,
        swaps: 1,
      },
      sources_checked: 2,
      lines: [
        {
          mpn: 'A1',
          requested: 10,
          status: 'ready',
          buy: {
            mpn: 'A1',
            quantity: 10,
            unit_price: 1,
            total: 10,
            in_stock: 1000,
            sources: 1,
            packaging: 'Cut tape',
            allocations: [
              { provider: 'digikey', sku: '490-A1-ND', quantity: 10, unit_price: 1, total: 10, packaging: 'Cut tape' },
            ],
          },
          notes: [],
          manufacturer: 'Acme',
          description: 'Regulator',
        },
        {
          mpn: 'C3',
          requested: 100,
          status: 'ready',
          buy: {
            mpn: 'C3',
            quantity: 100,
            unit_price: 0.36,
            total: 36,
            in_stock: 120,
            sources: 2,
            allocations: [
              { provider: 'newark', sku: '98K7338', quantity: 60, unit_price: 0.3, total: 18, packaging: 'Cut tape' },
              { provider: 'digikey', sku: '490-C3-ND', quantity: 40, unit_price: 0.45, total: 18, packaging: 'Cut tape' },
            ],
          },
          notes: [{ kind: 'split', sources: 2 }],
          manufacturer: 'Yageo',
          description: '10k Resistor',
        },
        {
          mpn: 'B2',
          requested: 5,
          status: 'out_of_stock',
          notes: [{ kind: 'shortfall', available: 0, missing: 5 }],
          alternate: {
            mpn: 'B2-ALT',
            approved: true,
            reason: 'replaces_unavailable',
            buy: {
              mpn: 'B2-ALT',
              quantity: 5,
              unit_price: 2,
              total: 10,
              in_stock: 200,
              sources: 1,
              packaging: 'Tube',
              allocations: [
                { provider: 'mouser', sku: '595-B2ALT', quantity: 5, unit_price: 2, total: 10, packaging: 'Tube' },
              ],
            },
            manufacturer: 'TI',
          },
        },
      ],
    }

    seedCart()
    start.mockResolvedValue(run('running'))
    get.mockResolvedValue(run('done', MULTI_SUPPLIER_PLAN))

    const downloads: { filename: string; blob: Blob }[] = []
    let latestBlob: Blob | null = null
    const createObjectURL = vi.fn((blob: Blob) => {
      latestBlob = blob
      return `blob:plan-${downloads.length}`
    })
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      if (latestBlob) downloads.push({ filename: this.download, blob: latestBlob })
    })
    const readBlob = (blob: Blob) =>
      new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.readAsText(blob)
      })

    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    const planRegion = await screen.findByRole('region', { name: 'Sourcing plan' })

    expect(within(planRegion).getByText('Export carts by supplier')).toBeInTheDocument()
    expect(within(planRegion).getByText(/2 supplier CSVs · 1 unavailable omitted/)).toBeInTheDocument()
    expect(within(planRegion).getByText('2 lines · 50 pcs · $28.00')).toBeInTheDocument()
    expect(within(planRegion).getByText('1 line · 60 pcs · $18.00')).toBeInTheDocument()
    expect(within(planRegion).getByText('Newark (60) + Digi-Key (40)')).toBeInTheDocument()

    await user.click(within(planRegion).getByRole('button', { name: 'Export Newark cart CSV' }))
    expect(downloads).toHaveLength(1)
    expect(downloads[0].filename).toMatch(/^prokuro-cart-newark-\d{4}-\d{2}-\d{2}\.csv$/)
    const newarkCsv = await readBlob(downloads[0].blob)
    expect(newarkCsv).toContain('Supplier,Supplier SKU,Manufacturer Part Number')
    expect(newarkCsv).toContain('Newark,98K7338,C3,Yageo,10k Resistor,60,Cut tape,0.30000,18.00,USD,Split order (60 of 100 pcs),https://www.newark.com/search?st=98K7338')
    expect(newarkCsv).not.toContain('490-A1-ND')

    await user.click(within(planRegion).getByRole('button', { name: 'Use B2-ALT' }))
    expect(within(planRegion).getByText('3 supplier CSVs')).toBeInTheDocument()
    expect(within(planRegion).getByText('1 line · 5 pcs · $10.00')).toBeInTheDocument()

    downloads.length = 0
    await user.click(within(planRegion).getByRole('button', { name: /Download all \(3 CSVs\)/ }))
    await waitFor(() => expect(downloads).toHaveLength(3))
    expect(downloads.map((d) => d.filename.replace(/-\d{4}-\d{2}-\d{2}\.csv$/, ''))).toEqual([
      'prokuro-cart-digikey',
      'prokuro-cart-newark',
      'prokuro-cart-mouser',
    ])
    const mouserCsv = await readBlob(downloads[2].blob)
    expect(mouserCsv).toContain('Mouser,595-B2ALT,B2-ALT,TI,,5,Tube,2.00000,10.00,USD,Swapped in for B2,https://www.mouser.com/c/?q=595-B2ALT')

    click.mockRestore()
  })

  it('shows only the lines that need a look, and back', async () => {
    seedCart()
    start.mockResolvedValue(run('running'))
    get.mockResolvedValue(run('done', PLAN))
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Source this cart/ }))
    const plan = await screen.findByRole('region', { name: 'Sourcing plan' })
    await user.click(within(plan).getByRole('button', { name: 'Show only the 2 that need a look' }))
    expect(within(plan).queryByText(/hits a price break/)).not.toBeInTheDocument()
    expect(within(plan).getByText('Out of stock')).toBeInTheDocument()
    await user.click(within(plan).getByRole('button', { name: 'Show all 3 lines' }))
    expect(within(plan).getByText(/hits a price break/)).toBeInTheDocument()
  })
})

describe('SourcingPage cart', () => {
  it('lets a cart quantity be cleared and retyped, and steps it', async () => {
    seedCart()
    const user = userEvent.setup()
    render(<SourcingPage />)
    const input = (await screen.findByLabelText('Quantity of A1')) as HTMLInputElement
    await user.clear(input)
    expect(input.value).toBe('')
    await user.type(input, '12')
    expect(input.value).toBe('12')
    await user.tab()
    expect(quantityOf('A1')).toBe(12)
    await user.click(screen.getByRole('button', { name: 'Increase quantity of A1' }))
    expect(quantityOf('A1')).toBe(13)
    await user.clear(input)
    await user.tab()
    expect(quantityOf('A1')).toBe(13)
  })

  it('persists per-line attrition across reload without compounding and clears on manual quantity edit', async () => {
    seedCart()
    const user = userEvent.setup()
    const { unmount } = render(<SourcingPage />)

    const pctInput = await screen.findByLabelText('Attrition percent for A1')
    const lineItem = pctInput.closest('li') as HTMLElement
    await user.click(within(lineItem).getByRole('button', { name: 'Add 1 spares' }))
    expect(quantityOf('A1')).toBe(11)
    expect(within(lineItem).getByRole('button', { name: 'Applied (+1)' })).toBeDisabled()

    unmount()
    render(<SourcingPage />)
    const reloadedPct = await screen.findByLabelText('Attrition percent for A1')
    const reloadedItem = reloadedPct.closest('li') as HTMLElement
    expect(screen.getByLabelText('Quantity of A1')).toHaveValue('11')
    expect(reloadedPct).toHaveValue('10')
    expect(within(reloadedItem).getByRole('button', { name: 'Applied (+1)' })).toBeDisabled()

    const qtyInput = screen.getByLabelText('Quantity of A1')
    await user.clear(qtyInput)
    await user.type(qtyInput, '20')
    expect(within(reloadedItem).getByRole('button', { name: 'Add 2 spares' })).toBeEnabled()
  })
})

describe('SourcingPage Ask AI', () => {
  it('explains what Ask AI does before it is used', async () => {
    seedCart()
    render(<SourcingPage />)
    expect(await screen.findByText(/Ask AI to check for parts boards usually need/)).toBeInTheDocument()
  })

  it('shows AI suggestions and lets one be added', async () => {
    seedCart()
    suggest.mockResolvedValue({
      status: 'ok',
      suggestions: [
        { mpn: 'ABM8-8.000MHZ-B2-T', for_mpn: 'A1', reason: 'Clock source.', quantity: 10, unit_price: 0.5, currency: 'USD', available_quantity: 900 },
      ],
    } as never)
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Ask AI what’s missing/ }))
    expect(await screen.findByText('ABM8-8.000MHZ-B2-T for A1')).toBeInTheDocument()
    expect(screen.queryByText(/Ask AI to check for parts/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add 10 pcs' }))
    expect(quantityOf('ABM8-8.000MHZ-B2-T')).toBe(10)
  })

  it('says so when the AI is unavailable', async () => {
    seedCart()
    suggest.mockResolvedValue({ status: 'error', suggestions: [], message: "Couldn't get suggestions right now." } as never)
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Ask AI what’s missing/ }))
    expect(await screen.findByText(/AI suggestions aren’t available right now/)).toBeInTheDocument()
  })

  it('says so when the request itself fails', async () => {
    seedCart()
    suggest.mockRejectedValue(new Error('network'))
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Ask AI what’s missing/ }))
    expect(await screen.findByText(/AI suggestions aren’t available right now/)).toBeInTheDocument()
  })

  it('says so when everything suggested is already in the cart', async () => {
    seedCart()
    suggest.mockResolvedValue({
      status: 'ok',
      suggestions: [{ mpn: 'b2', reason: 'Already there.', quantity: 1, unit_price: 0.1, currency: 'USD' }],
    } as never)
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Ask AI what’s missing/ }))
    expect(await screen.findByText(/Everything the AI suggested is already in your cart/)).toBeInTheDocument()
  })

  it('reports a clean answer with nothing missing', async () => {
    seedCart()
    suggest.mockResolvedValue({ status: 'ok', suggestions: [] } as never)
    const user = userEvent.setup()
    render(<SourcingPage />)
    await user.click(await screen.findByRole('button', { name: /Ask AI what’s missing/ }))
    expect(await screen.findByText('Nothing obviously missing from this cart.')).toBeInTheDocument()
  })
})

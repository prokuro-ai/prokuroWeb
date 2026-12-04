import { describe, expect, it } from 'vitest'
import {
  addToCart,
  aiSuggestions,
  attritionExtra,
  boardToCart,
  buildCatalog,
  buildSuggestions,
  cartLineFrom,
  isPassive,
  parseStoredCart,
  setCartAttrition,
  setCartNeedBy,
  setCartQuantity,
  type Board,
} from '@/lib/cart'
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

const controller: Board = {
  id: 'b1',
  name: 'Controller',
  lines: [
    line({ row_index: 0, mpn: 'LM7805CT', refdes: 'U1', risk_level: 'red', lifecycle_status: 'EOL', aml_candidates: ['L7805CV'] }),
    line({ row_index: 1, mpn: 'GRM155R61A104KA01D', refdes: 'C1, C2, C3', quantity: 3, description: '100nF 0402' }),
    line({ row_index: 2, mpn: 'RC0402FR-0710KL', refdes: 'R1', quantity: 2, description: '10k 0402' }),
    line({ row_index: 3, mpn: null, refdes: 'TP1' }),
  ],
}

const sensor: Board = {
  id: 'b2',
  name: 'Sensor',
  lines: [line({ row_index: 0, mpn: 'grm155r61a104ka01d', refdes: 'C9', quantity: 4, risk_level: 'yellow' })],
}

describe('buildCatalog', () => {
  it('dedupes MPNs across boards case-insensitively and keeps the worst risk', () => {
    const catalog = buildCatalog([controller, sensor])
    const cap = catalog.find((part) => part.key === 'GRM155R61A104KA01D')!
    expect(catalog).toHaveLength(3)
    expect(cap.uses.map((use) => use.bomName)).toEqual(['Controller', 'Sensor'])
    expect(cap.line.risk_level).toBe('yellow')
    expect(catalog[0].key).toBe('GRM155R61A104KA01D')
  })
})

describe('cart edits', () => {
  it('merges repeat adds and ignores invalid quantities', () => {
    let cart = addToCart([], [cartLineFrom({ mpn: ' lm7805ct ' }, 5)])
    cart = addToCart(cart, [cartLineFrom({ mpn: 'LM7805CT' }, 3)])
    expect(cart).toEqual([expect.objectContaining({ key: 'LM7805CT', quantity: 8 })])
    expect(setCartQuantity(cart, 'LM7805CT', 0)).toBe(cart)
    expect(setCartQuantity(cart, 'LM7805CT', 12)[0].quantity).toBe(12)
  })

  it('adds a board times builds and skips lines without an MPN', () => {
    expect(boardToCart(controller, 10).map((item) => [item.key, item.quantity])).toEqual([
      ['LM7805CT', 10],
      ['GRM155R61A104KA01D', 30],
      ['RC0402FR-0710KL', 20],
    ])
  })

  it('carries factory lead and stock from the BOM analyze line into the cart', () => {
    const boards: Board[] = [
      {
        id: 'b1',
        name: 'Board',
        lines: [
          line({
            mpn: 'GRM188',
            need_by: '2027-06-15',
            factory_lead_days: 294,
            total_avail: 0,
            quantity: 10,
          }),
        ],
      },
    ]
    const cart = boardToCart(boards[0], 1)
    expect(cart[0]).toEqual(
      expect.objectContaining({
        need_by: '2027-06-15',
        factory_lead_days: 294,
        total_avail: 0,
        quantity: 10,
      }),
    )
    expect(cartLineFrom(buildCatalog(boards)[0], 10).factory_lead_days).toBe(294)
  })

  it('carries the earliest need-by from BOM lines into the cart and catalog', () => {
    const boards: Board[] = [
      {
        id: 'a',
        name: 'A',
        lines: [line({ mpn: 'LM7805CT', need_by: '2027-03-01' })],
      },
      {
        id: 'b',
        name: 'B',
        lines: [line({ mpn: 'LM7805CT', need_by: '2027-01-15' })],
      },
    ]
    expect(buildCatalog(boards)[0].need_by).toBe('2027-01-15')
    expect(boardToCart(boards[0], 1)[0].need_by).toBe('2027-03-01')
    const merged = addToCart(boardToCart(boards[0], 1), boardToCart(boards[1], 1))
    expect(merged[0].need_by).toBe('2027-01-15')
  })

  it('rejects invalid need-by strings and keeps a valid date when the other side is junk', () => {
    expect(cartLineFrom({ mpn: 'X', need_by: '01/15/2027' }).need_by).toBeNull()
    expect(cartLineFrom({ mpn: 'X', need_by: '2027-1-15' }).need_by).toBeNull()
    expect(cartLineFrom({ mpn: 'X', need_by: ' 2027-01-15 ' }).need_by).toBe('2027-01-15')
    expect(
      addToCart(
        [cartLineFrom({ mpn: 'X', need_by: '2027-06-01' }, 1)],
        [cartLineFrom({ mpn: 'X', need_by: 'soon' }, 1)],
      )[0].need_by,
    ).toBe('2027-06-01')
    expect(
      addToCart(
        [cartLineFrom({ mpn: 'X' }, 1)],
        [cartLineFrom({ mpn: 'X', need_by: '2027-02-01' }, 1)],
      )[0].need_by,
    ).toBe('2027-02-01')
  })

  it('setCartNeedBy applies one date to every line or clears them', () => {
    const cart = [
      cartLineFrom({ mpn: 'A', need_by: '2027-01-01' }, 1),
      cartLineFrom({ mpn: 'B', need_by: null }, 2),
    ]
    expect(setCartNeedBy(cart, '2027-06-15').map((line) => line.need_by)).toEqual([
      '2027-06-15',
      '2027-06-15',
    ])
    expect(setCartNeedBy(cart, null).every((line) => line.need_by === null)).toBe(true)
    expect(setCartNeedBy(cart, 'bad-date').every((line) => line.need_by === null)).toBe(true)
  })

  it('drops stored carts that do not parse and treats a missing size as empty', () => {
    expect(parseStoredCart('not json')).toEqual([])
    expect(parseStoredCart('[{"mpn":"","quantity":2},{"mpn":"BSS138","quantity":2}]')).toEqual([
      expect.objectContaining({ key: 'BSS138', quantity: 2, fit: null, need_by: null }),
    ])
    expect(
      parseStoredCart('[{"mpn":"BSS138","quantity":2,"need_by":"2027-01-15"}]'),
    ).toEqual([expect.objectContaining({ key: 'BSS138', need_by: '2027-01-15' })])
  })

  it('keeps a shared footprint and clears one the boards disagree on', () => {
    const agreed = buildCatalog([
      {
        id: 'a',
        name: 'A',
        lines: [line({ mpn: 'R1', footprint: '0402' }), line({ mpn: 'R1', row_index: 1, footprint: '0402' })],
      },
    ])
    expect(agreed[0].fit).toBe('0402')
    const split = buildCatalog([
      { id: 'a', name: 'A', lines: [line({ mpn: 'R1', footprint: '0402' })] },
      { id: 'b', name: 'B', lines: [line({ mpn: 'R1', footprint: '0603' })] },
    ])
    expect(split[0].fit).toBeNull()
  })
})

describe('isPassive', () => {
  it('reads refdes prefixes and categories', () => {
    expect(isPassive(line({ refdes: 'C1, C2' }))).toBe(true)
    expect(isPassive(line({ refdes: 'FB3' }))).toBe(true)
    expect(isPassive(line({ refdes: 'U1' }))).toBe(false)
    expect(isPassive(line({ refdes: null, category: 'Ceramic Capacitors' }))).toBe(true)
  })
})

describe('attritionExtra', () => {
  it('ceilings percent of quantity with no piece floor', () => {
    expect(attritionExtra(2, 10)).toBe(1)
    expect(attritionExtra(5, 10)).toBe(1)
    expect(attritionExtra(100, 10)).toBe(10)
    expect(attritionExtra(100, 5)).toBe(5)
    expect(attritionExtra(7, 15)).toBe(2)
    expect(attritionExtra(10, 0)).toBe(0)
    expect(attritionExtra(10, -5)).toBe(0)
  })
})

describe('setCartAttrition', () => {
  it('applies from base quantity without compounding, updates percent, and resets to base at 0%', () => {
    const initial = [cartLineFrom({ mpn: 'RC0402FR-0710KL' }, 100)]
    const at10 = setCartAttrition(initial, 'RC0402FR-0710KL', 10)
    expect(at10[0]).toMatchObject({ quantity: 110, base_quantity: 100, attrition_pct: 10 })

    // Repeating at the same rate must not compound 110 → 121.
    const repeated = setCartAttrition(at10, 'RC0402FR-0710KL', 10)
    expect(repeated[0]).toMatchObject({ quantity: 110, base_quantity: 100, attrition_pct: 10 })

    // Changing percent recalculates against base 100 (105, not 116).
    const at5 = setCartAttrition(repeated, 'RC0402FR-0710KL', 5)
    expect(at5[0]).toMatchObject({ quantity: 105, base_quantity: 100, attrition_pct: 5 })

    // Setting 0% restores base quantity and clears attrition metadata.
    const reset = setCartAttrition(at5, 'RC0402FR-0710KL', 0)
    expect(reset[0].quantity).toBe(100)
    expect(reset[0].base_quantity).toBeUndefined()
    expect(reset[0].attrition_pct).toBeUndefined()
  })

  it('recomputes spares on addToCart and clears attrition on manual setCartQuantity', () => {
    let cart = setCartAttrition([cartLineFrom({ mpn: 'RC0402FR-0710KL' }, 100)], 'RC0402FR-0710KL', 10)
    cart = addToCart(cart, [cartLineFrom({ mpn: 'RC0402FR-0710KL' }, 50)])
    expect(cart[0]).toMatchObject({ base_quantity: 150, attrition_pct: 10, quantity: 165 })

    const manual = setCartQuantity(cart, 'RC0402FR-0710KL', 200)
    expect(manual[0].quantity).toBe(200)
    expect(manual[0].base_quantity).toBeUndefined()
    expect(manual[0].attrition_pct).toBeUndefined()
  })

  it('round-trips valid attrition through parseStoredCart and ignores corrupt metadata', () => {
    const saved = setCartAttrition([cartLineFrom({ mpn: 'RC0402FR-0710KL' }, 100)], 'RC0402FR-0710KL', 12.5)
    const loaded = parseStoredCart(JSON.stringify(saved))
    expect(loaded[0]).toMatchObject({ quantity: 113, base_quantity: 100, attrition_pct: 12.5 })

    const corrupt = parseStoredCart('[{"mpn":"X","quantity":10,"base_quantity":50,"attrition_pct":10}]')
    expect(corrupt[0].quantity).toBe(10)
    expect(corrupt[0].base_quantity).toBeUndefined()
    expect(corrupt[0].attrition_pct).toBeUndefined()
  })

  it('skips lines that already have per-line attrition in the bulk attrition suggestion', () => {
    const boards = [controller]
    const catalog = buildCatalog(boards)
    const cart = setCartAttrition([cartLineFrom({ mpn: 'RC0402FR-0710KL' }, 100)], 'RC0402FR-0710KL', 5)
    expect(buildSuggestions(cart, catalog, boards).find((s) => s.source === 'Attrition rule')).toBeUndefined()
  })
})

describe('buildSuggestions', () => {
  const boards = [controller, sensor]
  const catalog = buildCatalog(boards)

  it('offers an AML second source for an at-risk part in the cart', () => {
    const cart = [cartLineFrom({ mpn: 'LM7805CT' }, 10)]
    const alt = buildSuggestions(cart, catalog, boards).find((s) => s.source === 'Your AML')!
    expect(alt.title).toBe('L7805CV as a second source for LM7805CT')
    expect(alt.add).toEqual([expect.objectContaining({ key: 'L7805CV', quantity: 10 })])
  })

  it('offers the rest of a partly added board, sized to the builds already in the cart', () => {
    const cart = [cartLineFrom({ mpn: 'LM7805CT' }, 10)]
    const board = buildSuggestions(cart, catalog, boards).find((s) => s.source === 'Board')!
    expect(board.add.map((item) => [item.key, item.quantity])).toEqual([
      ['GRM155R61A104KA01D', 30],
      ['RC0402FR-0710KL', 20],
    ])
  })

  it('sizes board suggestions from base quantity rather than attrition-padded quantity', () => {
    const cart = setCartAttrition([cartLineFrom({ mpn: 'LM7805CT' }, 100)], 'LM7805CT', 10)
    const board = buildSuggestions(cart, catalog, boards).find((s) => s.source === 'Board')!
    expect(board.detail).toBe('Sized for 100 builds, matching what you already added.')
    expect(board.add.map((item) => [item.key, item.quantity])).toEqual([
      ['GRM155R61A104KA01D', 300],
      ['RC0402FR-0710KL', 200],
    ])
  })

  it('does not treat a part shared across boards as starting the other board', () => {
    const cart = boardToCart(controller, 250)
    expect(buildSuggestions(cart, catalog, boards).filter((s) => s.source === 'Board')).toEqual([])
  })

  it('tops up passives by 10% with no piece floor, and stays gone once dismissed', () => {
    const cart = boardToCart(controller, 200)
    const spares = buildSuggestions(cart, catalog, boards).find((s) => s.source === 'Attrition rule')!
    expect(spares.add.map((item) => [item.key, item.quantity])).toEqual([
      ['GRM155R61A104KA01D', 60],
      ['RC0402FR-0710KL', 40],
    ])
    expect(spares.detail).toBe('Adds 10% for pick-and-place loss.')
    const after = buildSuggestions(addToCart(cart, spares.add), catalog, boards, new Set(spares.keys))
    expect(after.find((s) => s.source === 'Attrition rule')).toBeUndefined()

    // 10% of 2 is 0.2 → ceil to 1 (old 10-piece floor made this +10 / 6×)
    const small = buildSuggestions([cartLineFrom({ mpn: 'RC0402FR-0710KL' }, 2)], catalog, boards)
    expect(small.find((s) => s.source === 'Attrition rule')!.add[0].quantity).toBe(1)
  })

  it('turns priced AI picks into suggestions and skips ones already in the cart or dismissed', () => {
    const cart = [cartLineFrom({ mpn: 'STM32G431CBT6' }, 100)]
    const parts = [
      { mpn: 'ABM8-8.000MHZ-B2-T', for_mpn: 'STM32G431CBT6', reason: 'Clock source.', quantity: 100, unit_price: 0.42, available_quantity: 900 },
      { mpn: 'stm32g431cbt6', reason: 'dup', quantity: 1 },
      { mpn: 'GRM155R61A104KA01D', reason: 'Decoupling.', quantity: 400 },
    ]
    const picks = aiSuggestions(parts, cart, new Set(['ai:GRM155R61A104KA01D']))
    expect(picks).toHaveLength(1)
    expect(picks[0].title).toBe('ABM8-8.000MHZ-B2-T for STM32G431CBT6')
    expect(picks[0].detail).toBe('Clock source. $0.42 ea, 900 in stock')
    expect(picks[0].add[0].quantity).toBe(100)
  })

  it('suggests nothing for an empty cart', () => {
    expect(buildSuggestions([], catalog, boards)).toEqual([])
  })
})

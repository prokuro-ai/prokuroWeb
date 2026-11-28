import { describe, expect, it } from 'vitest'
import { cartLeadMissesNeedBy, cartScheduleCallouts } from './scheduleCallouts'

describe('cartLeadMissesNeedBy', () => {
  const soon = (() => {
    const d = new Date()
    d.setUTCDate(d.getUTCDate() + 7)
    return d.toISOString().slice(0, 10)
  })()

  it('is false when stock covers quantity even if lead is long', () => {
    expect(
      cartLeadMissesNeedBy({
        needBy: soon,
        leadDays: 200,
        availableQty: 100,
        quantity: 10,
      }),
    ).toBe(false)
  })

  it('is true when lead misses need-by and stock is short', () => {
    expect(
      cartLeadMissesNeedBy({
        needBy: soon,
        leadDays: 200,
        availableQty: 2,
        quantity: 10,
      }),
    ).toBe(true)
  })

  it('is false without a need-by', () => {
    expect(
      cartLeadMissesNeedBy({
        needBy: null,
        leadDays: 200,
        availableQty: 0,
        quantity: 10,
      }),
    ).toBe(false)
  })
})

describe('cartScheduleCallouts', () => {
  const soon = (() => {
    const d = new Date()
    d.setUTCDate(d.getUTCDate() + 7)
    return d.toISOString().slice(0, 10)
  })()

  it('returns miss and short-stock notes together', () => {
    expect(
      cartScheduleCallouts({
        needBy: soon,
        leadDays: 200,
        availableQty: 3,
        quantity: 10,
      }),
    ).toEqual([`Won't make ${soon}`, 'Only 3 in stock for 10'])
  })

  it('returns only short-stock when lead is fine', () => {
    expect(
      cartScheduleCallouts({
        needBy: soon,
        leadDays: 1,
        availableQty: 2,
        quantity: 10,
      }),
    ).toEqual(['Only 2 in stock for 10'])
  })

  it('returns nothing when no need-by and stock covers', () => {
    expect(
      cartScheduleCallouts({
        needBy: null,
        leadDays: 90,
        availableQty: 50,
        quantity: 10,
      }),
    ).toEqual([])
  })

  it('works from BOM analyze fields without a quote', () => {
    expect(
      cartScheduleCallouts({
        needBy: soon,
        leadDays: 294,
        availableQty: 0,
        quantity: 10,
      }),
    ).toEqual([`Won't make ${soon}`, 'Only 0 in stock for 10'])
  })
})

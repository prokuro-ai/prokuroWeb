import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CartPanel from '@/components/sourcing/CartPanel'
import { setCartAttrition, setCartQuantity, type CartLine } from '@/lib/cart'

const LINE: CartLine = {
  key: 'RC0402FR-0710KL',
  mpn: 'RC0402FR-0710KL',
  manufacturer: 'Yageo',
  description: '10k 0402',
  fit: '0402',
  need_by: null,
  factory_lead_days: null,
  total_avail: null,
  quantity: 100,
}

function CartHarness({ initial = [LINE] }: { initial?: CartLine[] }) {
  const [cart, setCart] = useState<CartLine[]>(initial)
  return (
    <CartPanel
      cart={cart}
      quote={null}
      quoteStale={false}
      busy={null}
      error={null}
      canWrite
      writeBlockedNote={null}
      onQuantity={(key, quantity) => setCart((current) => setCartQuantity(current, key, quantity))}
      onAttrition={(key, rate) => setCart((current) => setCartAttrition(current, key, rate))}
      onFit={vi.fn()}
      onNeedBy={vi.fn()}
      onRemove={vi.fn()}
      onClear={vi.fn()}
      onSource={vi.fn()}
      sourcing={false}
      canSource
      tooManyLines={false}
      planView={null}
      planTotal={null}
      hasPlan={false}
      suggestions={[]}
      onAcceptSuggestion={vi.fn()}
      onDismissSuggestion={vi.fn()}
      onAskAi={vi.fn()}
      aiBusy={false}
      aiNote={null}
    />
  )
}

afterEach(() => cleanup())

describe('CartPanel attrition', () => {
  it('applies per-line spares without compounding, updates percent, and can remove spares', async () => {
    render(<CartHarness />)
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: 'Add 10 spares' })).toBeInTheDocument()

    const pct = screen.getByLabelText('Attrition percent for RC0402FR-0710KL')
    await user.clear(pct)
    await user.type(pct, '5')
    expect(screen.getByRole('button', { name: 'Add 5 spares' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add 5 spares' }))
    expect(screen.getByLabelText('Quantity of RC0402FR-0710KL')).toHaveValue('105')
    const applied = screen.getByRole('button', { name: 'Applied (+5)' })
    expect(applied).toBeDisabled()

    // Changing percent recalculates from base 100 (115, not 121).
    await user.clear(pct)
    await user.type(pct, '15')
    await user.click(screen.getByRole('button', { name: 'Set +15 spares' }))
    expect(screen.getByLabelText('Quantity of RC0402FR-0710KL')).toHaveValue('115')
    expect(screen.getByRole('button', { name: 'Applied (+15)' })).toBeDisabled()

    // Setting 0% removes spares and restores base 100.
    await user.clear(pct)
    await user.type(pct, '0')
    await user.click(screen.getByRole('button', { name: 'Remove spares' }))
    expect(screen.getByLabelText('Quantity of RC0402FR-0710KL')).toHaveValue('100')
    expect(screen.getByRole('button', { name: 'Add spares' })).toBeDisabled()
  })

  it('restores persisted attrition percent as already applied on mount', () => {
    render(<CartHarness initial={[{ ...LINE, base_quantity: 100, attrition_pct: 12, quantity: 112 }]} />)
    expect(screen.getByLabelText('Attrition percent for RC0402FR-0710KL')).toHaveValue('12')
    expect(screen.getByRole('button', { name: 'Applied (+12)' })).toBeDisabled()
  })
})

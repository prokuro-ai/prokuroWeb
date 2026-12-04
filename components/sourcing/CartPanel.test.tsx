import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CartPanel from '@/components/sourcing/CartPanel'
import type { CartLine } from '@/lib/cart'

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

function renderCart(onQuantity = vi.fn()) {
  render(
    <CartPanel
      cart={[LINE]}
      quote={null}
      quoteStale={false}
      busy={null}
      error={null}
      canWrite
      writeBlockedNote={null}
      onQuantity={onQuantity}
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
    />,
  )
  return onQuantity
}

afterEach(() => cleanup())

describe('CartPanel attrition', () => {
  it('adds per-line spares from the attrition percent', async () => {
    const onQuantity = renderCart()
    const user = userEvent.setup()
    expect(screen.getByRole('button', { name: 'Add 10 spares' })).toBeInTheDocument()

    const pct = screen.getByLabelText('Attrition percent for RC0402FR-0710KL')
    await user.clear(pct)
    await user.type(pct, '5')
    expect(screen.getByRole('button', { name: 'Add 5 spares' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add 5 spares' }))
    expect(onQuantity).toHaveBeenCalledWith('RC0402FR-0710KL', 105)
  })
})

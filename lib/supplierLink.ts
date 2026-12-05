import type { PurchaseProviderId } from '@/lib/types'

/** Anonymous buyer CTA — never name Digi-Key or Mouser in the label. */
export const SUPPLIER_LINK_LABEL = 'Open supplier page'

const SUPPLIER_NAMES: Record<PurchaseProviderId, string> = {
  digikey: 'Digi-Key',
  mouser: 'Mouser',
  newark: 'Newark',
}

export function supplierDisplayName(provider: PurchaseProviderId): string {
  return SUPPLIER_NAMES[provider]
}

/**
 * Supplier product search URL for a distributor SKU or manufacturer part number.
 * Returns null when there is nothing useful to search.
 */
export function supplierSearchUrl(
  mpn: string | null | undefined,
  provider: PurchaseProviderId = 'digikey',
): string | null {
  const trimmed = mpn?.trim() ?? ''
  if (!trimmed) return null
  const encoded = encodeURIComponent(trimmed)
  switch (provider) {
    case 'mouser':
      return `https://www.mouser.com/c/?q=${encoded}`
    case 'newark':
      return `https://www.newark.com/search?st=${encoded}`
    case 'digikey':
    default:
      return `https://www.digikey.com/en/products/result?keywords=${encoded}`
  }
}

/** Prefer quote match, then plan buy MPN, then the cart line MPN. */
export function supplierLinkKeyword(parts: {
  cartMpn: string
  matchedMpn?: string | null
  planBuyMpn?: string | null
}): string | null {
  const matched = parts.matchedMpn?.trim()
  if (matched) return matched
  const planBuy = parts.planBuyMpn?.trim()
  if (planBuy) return planBuy
  const cart = parts.cartMpn.trim()
  return cart || null
}

import type { KnownProviderId, PurchaseProviderId } from '@/lib/types'

/** Anonymous buyer CTA — never name Digi-Key or Mouser in the label. */
export const SUPPLIER_LINK_LABEL = 'Open supplier page'

interface SupplierMeta {
  label: string
  authorized: boolean
  searchUrl: (encoded: string) => string
}

const SUPPLIER_REGISTRY: Record<KnownProviderId, SupplierMeta> = {
  digikey: {
    label: 'Digi-Key',
    authorized: true,
    searchUrl: (q) => `https://www.digikey.com/en/products/result?keywords=${q}`,
  },
  mouser: {
    label: 'Mouser',
    authorized: true,
    searchUrl: (q) => `https://www.mouser.com/c/?q=${q}`,
  },
  newark: {
    label: 'Newark',
    authorized: true,
    searchUrl: (q) => `https://www.newark.com/search?st=${q}`,
  },
  arrow: {
    label: 'Arrow',
    authorized: true,
    searchUrl: (q) => `https://www.arrow.com/en/products/search?q=${q}`,
  },
  rs: {
    label: 'RS',
    authorized: true,
    searchUrl: (q) => `https://us.rs-online.com/search/?searchTerm=${q}`,
  },
  tme: {
    label: 'TME',
    authorized: true,
    searchUrl: (q) => `https://www.tme.com/us/en-us/katalog/?search=${q}`,
  },
  tti: {
    label: 'TTI',
    authorized: true,
    searchUrl: (q) => `https://www.tti.com/content/ttiinc/en/apps/part-search.html?searchTerms=${q}`,
  },
  lcsc: {
    label: 'LCSC',
    authorized: true,
    searchUrl: (q) => `https://www.lcsc.com/search?q=${q}`,
  },
  ti: {
    label: 'Texas Instruments',
    authorized: true,
    searchUrl: (q) => `https://www.ti.com/sitesearch/en-us/docs/universalsearch.tsp?searchTerm=${q}`,
  },
  sager: {
    label: 'Sager',
    authorized: true,
    searchUrl: (q) => `https://www.sager.com/search/?q=${q}`,
  },
  onlinecomponents: {
    label: 'Online Components',
    authorized: true,
    searchUrl: (q) => `https://www.onlinecomponents.com/en/keywordsearch?text=${q}`,
  },
  future: {
    label: 'Future Electronics',
    authorized: true,
    searchUrl: (q) => `https://www.futureelectronics.com/search?text=${q}`,
  },
  avnet: {
    label: 'Avnet',
    authorized: true,
    searchUrl: (q) => `https://www.avnet.com/shop/us/search/${q}/`,
  },
  microchip: {
    label: 'Microchip',
    authorized: true,
    searchUrl: (q) => `https://www.microchipdirect.com/product/search/all/${q}`,
  },
  rochester: {
    label: 'Rochester Electronics',
    authorized: true,
    searchUrl: (q) => `https://www.rocelec.com/search?q=${q}`,
  },
  analogdevices: {
    label: 'Analog Devices',
    authorized: true,
    searchUrl: (q) => `https://www.analog.com/en/search.html?q=${q}`,
  },
  unikeyic: {
    label: 'Unikey IC',
    authorized: false,
    searchUrl: (q) => `https://www.unikeyic.com/search?key=${q}`,
  },
  worldway: {
    label: 'Worldway Electronics',
    authorized: false,
    searchUrl: (q) => `https://www.worldwayelec.com/search?q=${q}`,
  },
}

function supplierMeta(provider: PurchaseProviderId): SupplierMeta | null {
  const key = provider.trim().toLowerCase()
  return Object.hasOwn(SUPPLIER_REGISTRY, key) ? SUPPLIER_REGISTRY[key as KnownProviderId] : null
}

export function supplierDisplayName(provider: PurchaseProviderId): string {
  const meta = supplierMeta(provider)
  if (meta) return meta.label
  return provider
    .trim()
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

export function supplierAuthorized(provider: PurchaseProviderId): boolean {
  return supplierMeta(provider)?.authorized ?? true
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
  const meta = supplierMeta(provider)
  if (!meta) return null
  return meta.searchUrl(encodeURIComponent(trimmed))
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

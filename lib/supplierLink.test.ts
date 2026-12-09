import { describe, expect, it } from 'vitest'
import {
  supplierAuthorized,
  supplierDisplayName,
  supplierLinkKeyword,
  supplierSearchUrl,
  SUPPLIER_LINK_LABEL,
} from '@/lib/supplierLink'

describe('supplierSearchUrl', () => {
  it('returns null for blank or whitespace', () => {
    expect(supplierSearchUrl(null)).toBeNull()
    expect(supplierSearchUrl('')).toBeNull()
    expect(supplierSearchUrl('   ')).toBeNull()
  })

  it('builds an encoded Digi-Key search URL without putting the name in the label constant', () => {
    expect(SUPPLIER_LINK_LABEL).toBe('Open supplier page')
    expect(SUPPLIER_LINK_LABEL.toLowerCase()).not.toMatch(/digi|mouser|newark|element14|farnell/)
    expect(supplierSearchUrl(' TPS62840DLCR ')).toBe(
      'https://www.digikey.com/en/products/result?keywords=TPS62840DLCR',
    )
    expect(supplierSearchUrl('A/B#1')).toBe(
      'https://www.digikey.com/en/products/result?keywords=A%2FB%231',
    )
  })

  it('builds provider-specific URLs and display names for Digi-Key, Mouser, and Newark', () => {
    expect(supplierDisplayName('digikey')).toBe('Digi-Key')
    expect(supplierDisplayName('mouser')).toBe('Mouser')
    expect(supplierDisplayName('newark')).toBe('Newark')
    expect(supplierSearchUrl('490-1318-1-ND', 'digikey')).toBe(
      'https://www.digikey.com/en/products/result?keywords=490-1318-1-ND',
    )
    expect(supplierSearchUrl('595-TPS62840DLCR', 'mouser')).toBe(
      'https://www.mouser.com/c/?q=595-TPS62840DLCR',
    )
    expect(supplierSearchUrl('98K7338', 'newark')).toBe(
      'https://www.newark.com/search?st=98K7338',
    )
  })

  it('supports expanded supplier registry, authorization flags, and unknown provider fallbacks', () => {
    expect(supplierDisplayName('arrow')).toBe('Arrow')
    expect(supplierDisplayName('onlinecomponents')).toBe('Online Components')
    expect(supplierDisplayName('rochester')).toBe('Rochester Electronics')
    expect(supplierDisplayName('unikeyic')).toBe('Unikey IC')
    expect(supplierDisplayName('worldway')).toBe('Worldway Electronics')
    expect(supplierDisplayName('future_partner')).toBe('Future Partner')

    expect(supplierAuthorized('arrow')).toBe(true)
    expect(supplierAuthorized('rochester')).toBe(true)
    expect(supplierAuthorized('unikeyic')).toBe(false)
    expect(supplierAuthorized('worldway')).toBe(false)

    expect(supplierSearchUrl('TPS62130', 'arrow')).toBe('https://www.arrow.com/en/products/search?q=TPS62130')
    expect(supplierSearchUrl('TPS62130', 'onlinecomponents')).toBe(
      'https://www.onlinecomponents.com/en/keywordsearch?text=TPS62130',
    )
    expect(supplierSearchUrl('TPS62130', 'unknown_dist')).toBeNull()
  })
})

describe('supplierLinkKeyword', () => {
  it('prefers matched, then plan buy, then cart (miss/OOS still get cart MPN)', () => {
    expect(
      supplierLinkKeyword({
        cartMpn: 'CART',
        matchedMpn: 'MATCHED',
        planBuyMpn: 'PLAN',
      }),
    ).toBe('MATCHED')
    expect(supplierLinkKeyword({ cartMpn: 'CART', planBuyMpn: 'PLAN' })).toBe('PLAN')
    expect(supplierLinkKeyword({ cartMpn: ' CART ' })).toBe('CART')
    expect(supplierLinkKeyword({ cartMpn: 'MISS-MPN' })).toBe('MISS-MPN')
    expect(supplierLinkKeyword({ cartMpn: '  ', matchedMpn: '  ' })).toBeNull()
  })
})

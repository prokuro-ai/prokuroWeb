import { describe, expect, it } from 'vitest'
import { looksLikeDistSku } from '@/lib/distSku'

describe('looksLikeDistSku', () => {
  it('flags Digi-Key-style -ND catalog numbers', () => {
    expect(looksLikeDistSku('XC2756CT-ND')).toBe(true)
    expect(looksLikeDistSku('490-1318-1-ND')).toBe(true)
    expect(looksLikeDistSku('311-15LRCT-ND')).toBe(true)
  })

  it('does not flag normal manufacturer part numbers', () => {
    expect(looksLikeDistSku('GRM155R61A104KA01D')).toBe(false)
    expect(looksLikeDistSku('ECS-2520MV-480-BN-TR')).toBe(false)
    expect(looksLikeDistSku('LM358DR2G')).toBe(false)
    expect(looksLikeDistSku('1587940-1')).toBe(false)
    expect(looksLikeDistSku(null)).toBe(false)
    expect(looksLikeDistSku('')).toBe(false)
  })
})

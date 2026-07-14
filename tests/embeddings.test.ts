import { describe, it, expect } from 'vitest'
import { mayEmbed } from '@/lib/embeddings'

describe('mayEmbed (privacy gate, spec §6)', () => {
  it('allows everything on RAISE (in-tenant, EU)', () => {
    expect(mayEmbed('raise', false)).toBe(true)
    expect(mayEmbed('raise', true)).toBe(true)
  })
  it('on personal-key providers, only fictional clubs may be embedded', () => {
    expect(mayEmbed('openai', true)).toBe(true)
    expect(mayEmbed('openai', false)).toBe(false)
    expect(mayEmbed('anthropic', true)).toBe(true)
    expect(mayEmbed('anthropic', false)).toBe(false)
  })
  it('never embeds in replay mode', () => {
    expect(mayEmbed('replay', false)).toBe(false)
    expect(mayEmbed('replay', true)).toBe(false)
  })
})

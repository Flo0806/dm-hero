import { describe, it, expect } from 'vitest'
import { escapeHtml } from '../../app/utils/escapeHtml'

// Entity names end up inside badge HTML - a name must never become markup
describe('escapeHtml', () => {
  it('turns markup in a name into plain text', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe('&lt;img src=x onerror=alert(1)&gt;')
    expect(escapeHtml('Tom "the Knife" O\'Hara & Sons')).toBe('Tom &quot;the Knife&quot; O&#39;Hara &amp; Sons')
  })

  it('leaves an ordinary name alone', () => {
    expect(escapeHtml('Baznuk Donnerfaust')).toBe('Baznuk Donnerfaust')
  })
})

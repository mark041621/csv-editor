import { describe, it, expect } from 'vitest'

// Re-implement minimal header renaming logic used in App for isolated test
function sanitizeHeaders(allKeys: string[]) {
  const sanitized: string[] = []
  const used = new Set<string>()
  let exCounter = 1
  for (let k of allKeys) {
    const trimmed = String(k).replace(/\uFEFF/g, '').trim()
    let finalKey = trimmed
    if (!trimmed) {
      while (used.has(`ex${exCounter}`)) exCounter++
      finalKey = `ex${exCounter}`
      exCounter++
    } else {
      let base = finalKey
      let suffix = 1
      while (used.has(finalKey)) {
        finalKey = `${base}_${suffix++}`
      }
    }
    used.add(finalKey)
    sanitized.push(finalKey)
  }
  return sanitized
}

describe('client header sanitization', () => {
  it('fills empty header and deduplicates', () => {
    const keys = ['name', '', 'name']
    const out = sanitizeHeaders(keys)
    expect(out[0]).toBe('name')
    expect(out[1]).toMatch(/^ex\d+$/)
    expect(out[2]).toBe('name_1')
  })
})

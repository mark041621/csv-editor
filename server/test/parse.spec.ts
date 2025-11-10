import { describe, it, expect } from 'vitest'
import { parseCsvText } from '../src/parse.js'

describe('parseCsvText', () => {
  it('handles empty input', () => {
    const res = parseCsvText('')
    expect(res.headers).toEqual([])
    expect(res.rows).toEqual([])
  })

  it('fills missing headers with exN when rows have more columns', () => {
    const csv = 'a,b\n1,2,3\n4,5,6'
    const res = parseCsvText(csv)
    expect(res.headers).toEqual(['a','b','ex1'])
    expect(res.rows.length).toBe(2)
    expect(res.rows[0]).toEqual({ a: '1', b: '2', ex1: '3' })
  })

  it('makes duplicate headers unique with suffix', () => {
    const csv = 'a,a,b\n1,2,3\n4,5,6'
    const res = parseCsvText(csv)
    expect(res.headers).toEqual(['a','a_1','b'])
    expect(res.rows[0]).toEqual({ a: '1', a_1: '2', b: '3' })
  })
})

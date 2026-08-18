import { describe, expect, it } from 'vitest'
import { headerRows, headersFromRows, validateHeaderRows } from '../src/client/index.tsx'

describe('provider header rows', () => {
  it('reads only string-valued dictionary entries', () => {
    expect(headerRows({ 'X-Actor': 'local', ignored: 1 })).toEqual([
      { id: 0, name: 'X-Actor', value: 'local' },
    ])
    expect(headerRows(null)).toEqual([])
  })

  it('validates field names, values, and case-insensitive duplicates', () => {
    expect(validateHeaderRows([
      { id: 0, name: '', value: '' },
      { id: 1, name: 'bad name', value: 'value' },
      { id: 2, name: 'X-Actor', value: 'one' },
      { id: 3, name: 'x-actor', value: 'two' },
    ])).toEqual([
      { name: 'required', value: 'required' },
      { name: 'invalid' },
      { name: 'duplicate' },
      { name: 'duplicate' },
    ])
  })

  it('materializes trimmed dictionaries and omits empty lists', () => {
    expect(headersFromRows([])).toBeUndefined()
    expect(headersFromRows([{ id: 0, name: ' X-Actor ', value: ' local ' }]))
      .toEqual({ 'X-Actor': 'local' })
  })
})

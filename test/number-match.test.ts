import { describe, expect, it } from 'vitest'
import {
  isSenderName,
  isUsableNumberInput,
  numberDigits,
  numberMatches,
  searchDigits,
} from '../src/number-match.js'

describe('numberDigits', () => {
  it('keeps digits and removes leading zeros', () => {
    expect(numberDigits('+251 91-234 5678')).toBe('251912345678')
    expect(numberDigits('0912345678')).toBe('912345678')
    expect(numberDigits('00251912345678')).toBe('251912345678')
    expect(numberDigits('(555) 010-0123')).toBe('5550100123')
  })
})

describe('numberMatches', () => {
  it('matches the local and the international form by their ending', () => {
    expect(numberMatches('+251912345678', '0912345678')).toBe(true)
    expect(numberMatches('0912345678', '+251912345678')).toBe(true)
    expect(numberMatches('5550100123', '+15550100123')).toBe(true)
    expect(numberMatches('+1 (555) 010-0123', '15550100123')).toBe(true)
  })

  it('needs at least 7 digits in the shorter number for an ending match', () => {
    // 6-digit ending: too short to be the same number.
    expect(numberMatches('234567', '+15551234567')).toBe(false)
    // 7-digit ending: a match.
    expect(numberMatches('1234567', '+15551234567')).toBe(true)
    // Leading zeros do not count toward the 7 digits.
    expect(numberMatches('0234567', '+15551234567')).toBe(false)
    expect(numberMatches('5551234', '+15551234567')).toBe(false)
  })

  it('matches equal short codes exactly', () => {
    expect(numberMatches('8080', '8080')).toBe(true)
    expect(numberMatches('8080', '18080')).toBe(false)
  })

  it('does not match different numbers', () => {
    expect(numberMatches('+251912345678', '+251912345679')).toBe(false)
    expect(numberMatches('+15550100123', undefined)).toBe(false)
  })

  it('matches sender names case-insensitively and exactly', () => {
    expect(numberMatches('MPESA', 'mpesa')).toBe(true)
    expect(numberMatches('mpesa', 'MPESA ')).toBe(true)
    expect(numberMatches('MPESA', 'MPESA-KE')).toBe(false)
    expect(numberMatches('MPESA', '+251912345678')).toBe(false)
  })

  it('never matches a number against a sender name', () => {
    expect(numberMatches('12345678', 'BANK12345678')).toBe(false)
  })

  it('also compares the API contactNumber with the same rules', () => {
    expect(numberMatches('+251912345678', '0912345678x', '+251912345678')).toBe(true)
    expect(numberMatches('0912345678', 'unknown', '+251912345678')).toBe(true)
    expect(numberMatches('MPESA', 'M-PESA', 'mpesa')).toBe(true)
  })
})

describe('input helpers', () => {
  it('tells sender names from numbers', () => {
    expect(isSenderName('MPESA')).toBe(true)
    expect(isSenderName('+251912345678')).toBe(false)
  })

  it('rejects input with no letters and no usable digits', () => {
    expect(isUsableNumberInput('---')).toBe(false)
    expect(isUsableNumberInput('000')).toBe(false)
    expect(isUsableNumberInput('+15550100123')).toBe(true)
    expect(isUsableNumberInput('MYBANK')).toBe(true)
  })

  it('searches by the last 7 digits, which every matching stored number contains', () => {
    expect(searchDigits('+251912345678')).toBe('2345678')
    expect(searchDigits('0912345678')).toBe('2345678')
    expect(searchDigits('8080')).toBe('8080')
    // A 7-digit stored number that matches still contains the search term.
    expect(numberMatches('+15551234567', '1234567')).toBe(true)
    expect('1234567').toContain(searchDigits('+15551234567'))
  })
})

describe('optional trunk zero', () => {
  it('matches "+44 (0)20" written as send_sms sends it', () => {
    expect(numberDigits('+44 (0)20 7946 0018')).toBe('442079460018')
    expect(numberMatches('+44 (0)20 7946 0018', '+442079460018')).toBe(true)
  })
})

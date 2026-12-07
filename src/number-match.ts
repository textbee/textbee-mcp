// Phones store numbers as they arrive ("0912345678", "+251912345678",
// "MPESA"), so a number the agent gives is matched loosely by its ending.

const LETTER = /\p{L}/u

// The shortest ending that counts as the same number. Shorter endings would
// let "1234" match any number that ends in those digits.
const MIN_ENDING_DIGITS = 7

/** True when the value names a sender (MPESA, MyBank) instead of a number. */
export function isSenderName(value: string): boolean {
  return LETTER.test(value)
}

// "+44 (0)20 7946 0018": the bracketed national trunk zero is not dialled in
// international format.
export const OPTIONAL_TRUNK_ZERO = /^(\+\d{1,3})\s*\(0\)/

/**
 * Digits only, leading zeros removed, as send_sms sends it. Known limit: a trunk prefix other than
 * 0 stays, so "89123456789" (Russia's 8) does not match "+79123456789". That
 * is a missed match, never a wrong one; the API's contactNumber covers it.
 */
export function numberDigits(value: string): string {
  return value.trim().replace(OPTIONAL_TRUNK_ZERO, '$1').replace(/\D/g, '').replace(/^0+/, '')
}

/** A from item is usable when it has letters or at least one digit that is not a zero. */
export function isUsableNumberInput(value: string): boolean {
  return isSenderName(value) ? value.trim().length > 0 : numberDigits(value).length > 0
}

function digitsMatch(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a === b) return true
  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a]
  return shorter.length >= MIN_ENDING_DIGITS && longer.endsWith(shorter)
}

/**
 * Whether `input` (what the agent gave) names the same party as a stored
 * number. Sender names match case-insensitively and exactly. Numbers match
 * when one ends with the other and the shorter has at least 7 digits; equal
 * digits always match, so short codes work. `contactNumber` is the API's
 * standard form, compared the same way when present.
 */
export function numberMatches(
  input: string,
  stored: string | undefined,
  contactNumber?: string | undefined,
): boolean {
  if (isSenderName(input)) {
    const wanted = input.trim().toLowerCase()
    return [stored, contactNumber].some(
      (v) => typeof v === 'string' && v.trim().toLowerCase() === wanted,
    )
  }
  const wanted = numberDigits(input)
  return [stored, contactNumber].some(
    (v) => typeof v === 'string' && !isSenderName(v) && digitsMatch(wanted, numberDigits(v)),
  )
}

/**
 * The part of a number to pass as the API's substring `search`: the last 7
 * digits. Every stored number numberMatches accepts contains them, since the
 * shorter of two matching numbers has at least 7 digits.
 */
export function searchDigits(input: string): string {
  const digits = numberDigits(input)
  return digits.length > MIN_ENDING_DIGITS ? digits.slice(-MIN_ENDING_DIGITS) : digits
}

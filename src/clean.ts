// Text from a server the user connected. The model reads it, so one field must
// not be able to add lines of its own or flood the context.

const MAX_FIELD = 1000
const MAX_TEXT = 5000
const MAX_DEPTH = 20
// The API never pages more than 100 rows. More only costs time here.
const MAX_ITEMS = 500
const MAX_KEYS = 100
const MAX_RESULT = 100_000

// Fields that hold a text a person wrote, where line breaks are normal.
const TEXT_FIELDS = new Set(['message', 'body', 'messageTemplate'])

// Both keep the joiners that emoji and some scripts need. Cs is half of a character,
// which a cut can leave behind.
const CONTROL = /(?:(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}])+/gu
const CONTROL_EXCEPT_BREAKS = /(?:(?![\n\t\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}])+/gu

export function cleanText(value: string, max = MAX_FIELD): string {
  return value.slice(0, max).replace(CONTROL, ' ')
}

/** A copy of a JSON value with every string cleaned and cut. */
export function cleanPayload(value: unknown, key = '', depth = 0): unknown {
  if (typeof value === 'string') {
    return TEXT_FIELDS.has(key)
      ? value.slice(0, MAX_TEXT).replace(CONTROL_EXCEPT_BREAKS, ' ')
      : cleanText(value)
  }
  if (typeof value !== 'object' || value === null) return value
  if (depth >= MAX_DEPTH) return undefined
  if (Array.isArray(value)) return value.slice(0, MAX_ITEMS).map((item) => cleanPayload(item, key, depth + 1))
  const copy: Record<string, unknown> = {}
  let keys = 0
  for (const name in value) {
    if (++keys > MAX_KEYS) break
    if (name === '__proto__') continue
    copy[cleanText(name, 200)] = cleanPayload((value as Record<string, unknown>)[name], name, depth + 1)
  }
  return copy
}

/** The last guard: no tool answer is larger than this. */
export function capResult<T extends { content: Array<{ type: 'text'; text: string }> }>(result: T): T {
  return {
    ...result,
    content: result.content.map((part) =>
      part.text.length > MAX_RESULT
        ? { ...part, text: `${part.text.slice(0, MAX_RESULT).replace(/\p{Cs}/gu, '')}\n[cut: the answer was too long]` }
        : part,
    ),
  }
}

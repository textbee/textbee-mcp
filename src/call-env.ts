import type { TextbeeApi } from './api.js'
import type { Logger, ToolResult } from './types.js'

/** What a tool body gets for one call. Internal, not exported from the package. */
export interface CallEnv {
  api: TextbeeApi
  apiKey: string
  baseUrl: string
  logger: Logger
  /** Fires when the MCP client cancels the call. */
  signal?: AbortSignal | undefined
  /** See BuildOptions.selfHostedConnection. */
  selfHostedConnection?: boolean | undefined
}

export function textResult(text: string): ToolResult {
  return { content: [{ type: 'text', text }] }
}

/** An input problem found before any API call. */
export function inputError(text: string): ToolResult {
  return { isError: true, content: [{ type: 'text', text }] }
}

/** ISO time without milliseconds. Rounds down, so it never skips a message as a lower bound. */
export function isoSeconds(ms: number): string {
  return new Date(Math.floor(ms / 1000) * 1000).toISOString().replace(/\.000Z$/, 'Z')
}

// A time input needs a date, a time and Z or an offset. A date alone would be
// read as UTC midnight and a time with no offset in the server's time zone,
// both wrong by hours for most users.
const DATETIME_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:?\d{2})$/i

/** What to send instead, in the error for a time input that parseIsoTime refuses. */
export const TIME_INPUT_HINT =
  "Give a full time with the user's UTC offset, such as 2026-12-15T00:00:00+03:00, or a time ending in Z."

/** The format line of every time input description. */
export const TIME_INPUT_FORMAT =
  "A full time with the user's UTC offset, such as 2026-12-15T09:00:00+03:00, or a time " +
  'ending in Z. A date alone or a time without an offset is refused.'

/** The error for a time input that parseIsoTime refuses. lead says what did not happen. */
export function timeInputError(field: string, lead = ''): ToolResult {
  return inputError(`${lead}${field} needs a date, a time and a UTC offset. ${TIME_INPUT_HINT}`)
}

/**
 * Milliseconds since the epoch, or undefined unless the value has a real date,
 * a time and Z or an offset. Every time input of every tool goes through this.
 */
export function parseIsoTime(value: string): number | undefined {
  const raw = value.trim()
  if (!DATETIME_WITH_OFFSET.test(raw)) return undefined
  // Date.parse moves 2026-11-31 to 2026-12-01, so the date is checked first.
  const [year, month, day] = raw.slice(0, 10).split('-').map(Number) as [number, number, number]
  // setUTCFullYear keeps years 0 to 99; Date.UTC would read them as 1900 to 1999.
  const calendar = new Date(0)
  calendar.setUTCFullYear(year, month - 1, day)
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) {
    return undefined
  }
  const ms = Date.parse(raw.replace(' ', 'T'))
  return Number.isFinite(ms) ? ms : undefined
}

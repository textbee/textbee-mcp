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

// The API rejects a date-time without Z or an offset, because it would be read
// in the server's time zone. A date alone means UTC midnight.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATETIME_WITH_OFFSET =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:?\d{2})$/i

/** Milliseconds since the epoch, or undefined when the value is not a usable ISO date-time. */
export function parseIsoTime(value: string): number | undefined {
  const raw = value.trim()
  if (!DATE_ONLY.test(raw) && !DATETIME_WITH_OFFSET.test(raw)) return undefined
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

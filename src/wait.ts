import type { Message } from '@textbee/sdk'
import { z } from 'zod'
import { isoSeconds, inputError, parseIsoTime, textResult } from './call-env.js'
import type { CallEnv } from './call-env.js'
import { isTextbeeError } from './errors.js'
import { messageBody } from './format.js'
import { isUsableNumberInput, numberMatches } from './number-match.js'
import type { ToolResult } from './types.js'

export const WAIT_FOR_INCOMING_SMS_DESCRIPTION =
  'Wait for a received SMS that matches. Use it after send_sms to wait for a reply, or to ' +
  'wait for a code or confirmation from a service. Pass `since` = the `sent_at` that send_sms ' +
  'returned, so a fast reply is not missed. Each call waits up to `wait_seconds`. If nothing ' +
  'matches, call again with the same `since` to keep waiting, send the message again, or ask ' +
  'the user.'

export const waitForIncomingSmsShape = {
  from: z
    .array(z.string().min(1).max(50))
    .min(1)
    .max(10)
    .optional()
    .describe(
      'Numbers or sender names to wait for, for example ["+15550100123"] or ["MYBANK"]. ' +
        'Any one matches. A number matches with or without the country code.',
    ),
  contains: z
    .array(z.string().min(1).max(100))
    .min(1)
    .max(10)
    .optional()
    .describe(
      'Words or phrases the SMS must contain. Any one matches. Case does not matter. ' +
        'With from, a message must match both.',
    ),
  since: z
    .string()
    .min(1)
    .optional()
    .describe(
      'Only messages textbee stored at or after this time. ISO 8601 with Z or an offset, ' +
        'for example 2026-12-07T10:12:06Z. Pass the sent_at from send_sms. Default: 2 minutes ' +
        'before the call. At most 7 days back.',
    ),
  wait_seconds: z
    .number()
    .int()
    .min(5)
    .max(55)
    .optional()
    .describe('How long this call waits, 5 to 55 seconds. Default 45.'),
  device_id: z
    .string()
    .min(1)
    .optional()
    .describe('Only messages received by this device. Ids come from list_devices.'),
  stop_after: z
    .enum(['first', 'all'])
    .optional()
    .describe(
      '"first" (default) returns on the first match. "all" needs from and waits until each ' +
        'number in from sent a match.',
    ),
}

interface WaitInput {
  from?: string[]
  contains?: string[]
  since?: string
  wait_seconds?: number
  device_id?: string
  stop_after?: 'first' | 'all'
}

export const POLL_INTERVAL_MS = 5_000
export const BACKOFF_MS = 10_000
const DEFAULT_WAIT_SECONDS = 45
const DEFAULT_SINCE_MS = 2 * 60_000
const MAX_SINCE_MS = 7 * 24 * 60 * 60_000
const MAX_FUTURE_SINCE_MS = 5 * 60_000
const PAGE_LIMIT = 100
// Up to 500 messages per poll. A larger backlog is read on the next poll from
// where this one stopped.
const MAX_PAGES_PER_POLL = 5
const MAX_PAGE_TIMEOUT_MS = 15_000
const MIN_PAGE_TIMEOUT_MS = 1_000
// A page started near the deadline may run this long past it, so a call
// returns within wait_seconds plus about 2 s.
const DEADLINE_GRACE_MS = 2_000
// Messages can be stored slightly out of createdAt order. Reading 5 s back
// catches a late one; the seen set drops repeats.
const LOWER_BOUND_LAG_MS = 5_000

interface Match {
  message: Message
  from?: string | undefined
  contains?: string | undefined
}

export async function waitForIncomingSms(env: CallEnv, rawInput: unknown): Promise<ToolResult> {
  const input = (rawInput ?? {}) as WaitInput
  const from = input.from?.map((f) => f.trim())
  const contains = input.contains?.map((c) => c.trim()).filter(Boolean)
  const stopAfter = input.stop_after ?? 'first'

  if (!from?.length && !contains?.length) {
    return inputError('Give from, contains, or both.')
  }
  if (from && !from.every(isUsableNumberInput)) {
    return inputError('Each from item needs a phone number or a sender name, for example +15550100123 or MYBANK.')
  }
  if (stopAfter === 'all' && !from?.length) {
    return inputError('stop_after "all" needs from: the numbers that must each send a match.')
  }

  const start = Date.now()
  let sinceMs = start - DEFAULT_SINCE_MS
  if (input.since !== undefined) {
    const parsed = parseIsoTime(input.since)
    if (parsed === undefined) {
      return inputError(
        'since must be an ISO 8601 date-time with Z or an offset, for example 2026-12-07T10:12:06Z.',
      )
    }
    if (start - parsed > MAX_SINCE_MS) {
      return inputError('since can be at most 7 days back.')
    }
    if (parsed - start > MAX_FUTURE_SINCE_MS) {
      return inputError(
        'since is in the future. Pass the sent_at that send_sms returned, or leave since out.',
      )
    }
    sinceMs = parsed
  }
  const sinceText = input.since?.trim() ?? isoSeconds(sinceMs)
  const deadline = start + (input.wait_seconds ?? DEFAULT_WAIT_SECONDS) * 1000
  const deviceId = input.device_id?.trim() || undefined

  const seen = new Set<string>()
  const matches: Match[] = []
  const waitingFor = stopAfter === 'all' ? [...new Set(from)] : []
  // Moves forward as messages are read, so a long wait never re-reads old pages.
  let lowerBoundMs = sinceMs
  let hadTransientError = false

  const consider = (m: Message): boolean => {
    const body = typeof m.message === 'string' ? m.message.toLowerCase() : ''
    const contactNumber = (m as { contactNumber?: string }).contactNumber
    const matchedText = contains?.find((c) => body.includes(c.toLowerCase()))
    if (contains?.length && matchedText === undefined) return false

    if (!from?.length) {
      matches.push({ message: m, contains: matchedText })
      return true
    }
    if (stopAfter === 'first') {
      const matchedFrom = from.find((f) => numberMatches(f, m.sender, contactNumber))
      if (matchedFrom === undefined) return false
      matches.push({ message: m, from: matchedFrom, contains: matchedText })
      return true
    }
    const hits = waitingFor.filter((f) => numberMatches(f, m.sender, contactNumber))
    for (const hit of hits) {
      matches.push({ message: m, from: hit, contains: matchedText })
      waitingFor.splice(waitingFor.indexOf(hit), 1)
    }
    return waitingFor.length === 0
  }

  // Where an unfinished backlog continues. The same from bound must go with
  // its cursor, so a burst larger than one poll is never read twice.
  let backlog: { from: string; cursor: string } | undefined

  const poll = async (): Promise<boolean> => {
    const pollFrom = backlog?.from ?? new Date(lowerBoundMs).toISOString()
    let cursor = backlog?.cursor
    backlog = undefined
    for (let page = 0; page < MAX_PAGES_PER_POLL; page++) {
      if (page > 0 && Date.now() >= deadline) {
        if (cursor) backlog = { from: pollFrom, cursor }
        return false
      }
      const timeoutMs = Math.min(
        MAX_PAGE_TIMEOUT_MS,
        Math.max(MIN_PAGE_TIMEOUT_MS, deadline + DEADLINE_GRACE_MS - Date.now()),
      )
      const list = await withTimeout(timeoutMs, env.signal, (signal) =>
        env.api.getMessages(
          {
            direction: 'received',
            from: pollFrom,
            order: 'asc',
            limit: PAGE_LIMIT,
            ...(deviceId ? { deviceIds: [deviceId] } : {}),
            ...(cursor ? { cursor } : {}),
          },
          signal,
        ),
      )
      for (const m of list.data) {
        const createdMs = m.createdAt ? Date.parse(m.createdAt) : Number.NaN
        if (Number.isFinite(createdMs)) {
          lowerBoundMs = Math.max(lowerBoundMs, createdMs - LOWER_BOUND_LAG_MS)
        }
        if (seen.has(m._id)) continue
        seen.add(m._id)
        if (consider(m)) return true
      }
      if (!list.meta.hasMore || !list.meta.nextCursor) return false
      cursor = list.meta.nextCursor
    }
    if (cursor) backlog = { from: pollFrom, cursor }
    return false
  }

  for (;;) {
    if (env.signal?.aborted) return cancelledResult(sinceText)
    let backoff = false
    try {
      if (await poll()) return matchResult(matches, [])
    } catch (err) {
      if (env.signal?.aborted) return cancelledResult(sinceText)
      if (!isTransient(err)) throw err
      backoff = true
      hadTransientError = true
    }

    const now = Date.now()
    const delay = backoff ? BACKOFF_MS : Math.min(POLL_INTERVAL_MS, deadline - now)
    if (now >= deadline || now + delay > deadline) break
    if (!(await sleep(delay, env.signal))) return cancelledResult(sinceText)
  }

  const waited = Math.round((Date.now() - start) / 1000)
  const total = Math.round((Date.now() - sinceMs) / 1000)
  const lines: string[] = []
  if (matches.length > 0) {
    lines.push(matchResult(matches, waitingFor).content[0]!.text)
    lines.push(
      `No match from them after ${waited} s (${formatDuration(total)} since ${sinceText}).`,
    )
    lines.push(
      `Next: call wait_for_incoming_sms again with since="${sinceText}" (from may list only the ` +
        'numbers still waiting) to keep waiting, send the message again with send_sms, or ask ' +
        'the user what to do.',
    )
  } else {
    lines.push(`No matching SMS after ${waited} s (${formatDuration(total)} since ${sinceText}).`)
    lines.push(
      `Next: call wait_for_incoming_sms again with since="${sinceText}" to keep waiting, send ` +
        'the message again with send_sms, or ask the user what to do.',
    )
  }
  if (hadTransientError) {
    lines.push('textbee was busy or unreachable during part of this wait, so some checks were skipped.')
  }
  return textResult(lines.join('\n'))
}

function matchResult(matches: Match[], stillWaiting: string[]): ToolResult {
  const lines = [`Received ${matches.length} matching SMS.`]
  matches.forEach((match, i) => {
    lines.push(formatReceived(match.message, i + 1))
    if (match.from !== undefined) lines.push(`Matched from: ${match.from}`)
    if (match.contains !== undefined) lines.push(`Matched text: ${match.contains}`)
  })
  if (stillWaiting.length > 0) lines.push(`Still waiting for: ${stillWaiting.join(', ')}`)
  return textResult(lines.join('\n'))
}

function formatReceived(m: Message, index: number): string {
  const when = m.receivedAt ?? m.createdAt ?? 'unknown time'
  const device = m.device
    ? `  device ${m.device.name || [m.device.brand, m.device.model].filter(Boolean).join(' ') || 'unnamed'} (${m.device._id})`
    : ''
  return [
    `[${index}] ${when}  from ${m.sender ?? 'unknown number'}${device}  id=${m._id}`,
    `    ${messageBody(m)}`,
  ].join('\n')
}

/**
 * Runs `fn` with a signal that fires on the client's cancel or after `ms`. A
 * timeout rejects with a TimeoutError. setTimeout is used instead of
 * AbortSignal.timeout so tests can drive it with fake timers.
 */
async function withTimeout<T>(
  ms: number,
  outer: AbortSignal | undefined,
  fn: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(new DOMException('The poll timed out.', 'TimeoutError')),
    ms,
  )
  const onAbort = () => controller.abort(outer?.reason)
  if (outer?.aborted) onAbort()
  else outer?.addEventListener('abort', onAbort, { once: true })
  try {
    return await fn(controller.signal)
  } finally {
    clearTimeout(timer)
    outer?.removeEventListener('abort', onAbort)
  }
}

function cancelledResult(sinceText: string): ToolResult {
  return textResult(
    `Stopped waiting because the request was cancelled. To keep waiting, call ` +
      `wait_for_incoming_sms again with since="${sinceText}".`,
  )
}

function isTransient(err: unknown): boolean {
  if (isTextbeeError(err)) return err.status === 429 || err.status >= 500
  if (err instanceof Error) {
    return err.name === 'TimeoutError' || err.name === 'AbortError' || err.name === 'TypeError'
  }
  return false
}

/** Resolves true after `ms`, or false as soon as the signal aborts. */
function sleep(ms: number, signal?: AbortSignal): Promise<boolean> {
  if (signal?.aborted) return Promise.resolve(false)
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve(true)
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      resolve(false)
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  if (s < 60) return `${s} s`
  if (s < 3600) {
    const rest = s % 60
    return rest ? `${Math.floor(s / 60)} min ${rest} s` : `${s / 60} min`
  }
  if (s < 86_400) {
    const minutes = Math.floor((s % 3600) / 60)
    return minutes ? `${Math.floor(s / 3600)} h ${minutes} min` : `${Math.floor(s / 3600)} h`
  }
  const hours = Math.floor((s % 86_400) / 3600)
  return hours ? `${Math.floor(s / 86_400)} d ${hours} h` : `${Math.floor(s / 86_400)} d`
}

import type { Message } from '@textbee/sdk'
import type { CallEnv } from './call-env.js'

/** How often send_sms reads the batch while it waits for the phone. */
export const SEND_WAIT_POLL_MS = 1_500
/** The longest send_sms waits for the phone, in total. */
export const SEND_WAIT_MAX_MS = 10_000
/** One status read returns at most this many rows, so larger sends do not wait. */
export const MAX_WAIT_RECIPIENTS = 100

const WAITING = new Set(['pending', 'dispatched'])
const SENT = new Set(['sent', 'delivered'])

export interface BatchSnapshot {
  rows: Message[]
  /** True when the time ran out while a recipient was still waiting for the phone. */
  timedOut: boolean
}

function status(m: Message): string {
  return String(m.status ?? 'unknown').toLowerCase()
}

/** Resolves after ms, or at once when the signal fires. Never rejects. */
function pause(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve()
    const timer = setTimeout(done, ms)
    function done() {
      clearTimeout(timer)
      signal?.removeEventListener('abort', done)
      resolve()
    }
    signal?.addEventListener('abort', done, { once: true })
  })
}

/**
 * Read the batch every SEND_WAIT_POLL_MS until no recipient is pending or
 * dispatched, or SEND_WAIT_MAX_MS passed. One wait covers the whole batch.
 * Returns undefined when a read failed or the call was cancelled: the send
 * itself was accepted, so the caller reports that and moves on.
 */
export async function waitForPhone(
  env: CallEnv,
  batchId: string,
  recipientCount: number,
): Promise<BatchSnapshot | undefined> {
  const deadline = Date.now() + SEND_WAIT_MAX_MS
  // Ends a read that is still running at the deadline, and follows a cancel.
  const stop = new AbortController()
  const onCancel = () => stop.abort()
  env.signal?.addEventListener('abort', onCancel, { once: true })
  const cap = setTimeout(() => stop.abort(), SEND_WAIT_MAX_MS)
  try {
    let rows: Message[] = []
    for (;;) {
      await pause(Math.min(SEND_WAIT_POLL_MS, Math.max(0, deadline - Date.now())), stop.signal)
      if (stop.signal.aborted) {
        return env.signal?.aborted ? undefined : { rows, timedOut: true }
      }
      try {
        const list = await env.api.getMessages(
          { smsBatchId: batchId, direction: 'sent', limit: MAX_WAIT_RECIPIENTS },
          stop.signal,
        )
        rows = list.data
      } catch {
        if (stop.signal.aborted && !env.signal?.aborted) return { rows, timedOut: true }
        return undefined
      }
      const settled = rows.length >= Math.min(recipientCount, MAX_WAIT_RECIPIENTS) && !rows.some((m) => WAITING.has(status(m)))
      if (settled) return { rows, timedOut: false }
      if (Date.now() >= deadline) return { rows, timedOut: true }
    }
  } finally {
    clearTimeout(cap)
    env.signal?.removeEventListener('abort', onCancel)
  }
}

/** The status lines send_sms prints after its wait. */
export function describeWait(snapshot: BatchSnapshot, recipientCount: number): string[] {
  const { rows } = snapshot
  const sent = rows.filter((m) => SENT.has(status(m)))
  const failed = rows.filter((m) => status(m) === 'failed')
  const others = rows.filter((m) => !SENT.has(status(m)) && status(m) !== 'failed' && !WAITING.has(status(m)))
  const waiting = Math.max(0, recipientCount - sent.length - failed.length - others.length)
  const device = rows.find((m) => m.device?.name)?.device?.name
  const from = device ? ` (${device})` : ''

  if (sent.length === 0 && failed.length === 0 && others.length === 0) {
    return [
      `The phone${from} has not picked up the message yet. It may be offline or asleep. ` +
        'textbee keeps the message and the phone sends it when it checks in.',
    ]
  }

  const lines: string[] = []
  if (sent.length === recipientCount) {
    lines.push(`Sent by the phone${from}: ${sent.length} of ${recipientCount}.`)
  } else {
    const parts = [`${sent.length} of ${recipientCount} sent${from}`]
    if (failed.length) parts.push(`${failed.length} failed`)
    const otherCounts = new Map<string, number>()
    for (const m of others) otherCounts.set(status(m), (otherCounts.get(status(m)) ?? 0) + 1)
    for (const [name, n] of otherCounts) parts.push(`${n} ${name}`)
    if (waiting) parts.push(`${waiting} still waiting for the phone`)
    lines.push(`${parts.join(', ')}.`)
  }
  if (recipientCount === 1 && sent[0]?.sentAt) lines.push(`Sent at ${sent[0].sentAt}.`)
  for (const m of failed.slice(0, 5)) {
    const reason = m.errorMessage || m.errorCode
    lines.push(`- ${m.recipient ?? 'unknown number'} failed${reason ? `: ${reason}` : ''}`)
  }
  return lines
}

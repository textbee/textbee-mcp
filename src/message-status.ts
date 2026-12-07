import type { Message } from '@textbee/sdk'
import { z } from 'zod'
import { inputError, textResult } from './call-env.js'
import type { CallEnv } from './call-env.js'
import { isSenderName, isUsableNumberInput, numberMatches, searchDigits } from './number-match.js'
import type { ToolResult } from './types.js'

export const GET_MESSAGE_STATUS_DESCRIPTION =
  'Check whether sent SMS were delivered. Pass the sms_batch_id that send_sms returned. ' +
  "Shows each recipient's status and, for failures, the reason."

export const getMessageStatusShape = {
  sms_batch_id: z
    .string()
    .min(1)
    .describe('The sms_batch_id that send_sms returned.'),
  recipient: z
    .string()
    .min(1)
    .max(50)
    .optional()
    .describe('Show only this recipient. The number can be written with or without the country code.'),
}

const BATCH_LIMIT = 100
const STATUS_ORDER = ['delivered', 'sent', 'dispatched', 'pending', 'failed', 'unknown']

export async function getMessageStatus(env: CallEnv, rawInput: unknown): Promise<ToolResult> {
  const input = rawInput as { sms_batch_id: string; recipient?: string }
  const batchId = input.sms_batch_id.trim()
  const recipient = input.recipient?.trim() || undefined
  if (!batchId) return inputError('Give the sms_batch_id that send_sms returned.')
  if (recipient !== undefined && !isUsableNumberInput(recipient)) {
    return inputError('recipient must be a phone number or short code, for example +15550100123.')
  }

  // With a recipient, the search narrows a large batch to that number first;
  // the number rule below then drops other numbers the substring also hit.
  const list = await env.api.getMessages(
    {
      smsBatchId: batchId,
      direction: 'sent',
      limit: BATCH_LIMIT,
      ...(recipient ? { search: isSenderName(recipient) ? recipient : searchDigits(recipient) } : {}),
    },
    env.signal,
  )

  if (list.data.length === 0) {
    return textResult(
      `No sent messages found for sms_batch_id ${batchId}. Check that it is the id send_sms ` +
        'returned. A send made a moment ago can take a few seconds to show up.',
    )
  }

  const rows = recipient
    ? list.data.filter((m) =>
        numberMatches(recipient, m.recipient, (m as { contactNumber?: string }).contactNumber),
      )
    : list.data

  if (rows.length === 0) {
    return textResult(
      `No recipient matching ${recipient} in batch ${batchId}. Call get_message_status ` +
        'without recipient to see every recipient.',
    )
  }

  const counts = new Map<string, number>()
  for (const m of rows) {
    const status = String(m.status ?? 'unknown').toLowerCase()
    counts.set(status, (counts.get(status) ?? 0) + 1)
  }
  const ordered = [
    ...STATUS_ORDER.filter((s) => counts.has(s)),
    ...[...counts.keys()].filter((s) => !STATUS_ORDER.includes(s)).sort(),
  ]
  const summary = ordered.map((s) => `${counts.get(s)} ${s}`).join(', ')

  const total = recipient ? rows.length : (list.meta.total ?? rows.length)
  const totalUnknown = !recipient && list.meta.total === undefined && list.meta.hasMore === true
  const lines = [
    totalUnknown
      ? `${rows.length} recipients shown: ${summary}.`
      : `${total} recipient${total === 1 ? '' : 's'}: ${summary}.`,
  ]
  const more = !recipient && (total > rows.length || list.meta.hasMore === true)
  if (more) {
    const shown =
      total > rows.length ? `Showing ${rows.length} of ${total}.` : `Showing the first ${rows.length}.`
    lines.push(
      `${shown} For the rest, call get_message_status with recipient, ` +
        `or get_messages with sms_batch_id="${batchId}" and follow its next_cursor.`,
    )
  }
  lines.push('')
  for (const m of rows) lines.push(...statusLines(m))
  lines.push('')
  lines.push('delivered rarely changes. failed and unknown can still change.')
  return textResult(lines.join('\n'))
}

function lastChange(m: Message): string {
  const status = String(m.status ?? '').toLowerCase()
  const byStatus: Record<string, string | undefined> = {
    delivered: m.deliveredAt,
    failed: m.failedAt,
    sent: m.sentAt,
    dispatched: m.dispatchedAt,
    pending: m.requestedAt,
  }
  return byStatus[status] ?? m.updatedAt ?? m.createdAt ?? 'unknown time'
}

function statusLines(m: Message): string[] {
  const status = String(m.status ?? 'unknown').toLowerCase()
  const lines = [`- ${m.recipient ?? 'unknown number'}  ${status}  ${lastChange(m)}  id=${m._id}`]
  if (status === 'failed' && (m.errorCode || m.errorMessage)) {
    const code = m.errorCode ?? ''
    const text = m.errorMessage ?? ''
    const detail = code && text && !text.startsWith(`${code}:`) ? `${code} - ${text}` : text || code
    lines.push(`  reason: ${detail}`)
  } else if (status === 'unknown') {
    lines.push('  no report from the phone within 20 minutes (not a failure)')
  }
  return lines
}

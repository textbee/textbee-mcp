import { textResult } from './call-env.js'
import type { CallEnv } from './call-env.js'
import type { Usage, UsageLimit } from './api.js'
import { isTextbeeError } from './errors.js'
import type { ToolResult } from './types.js'

export const GET_PLAN_AND_USAGE_DESCRIPTION =
  "Show the account's plan, message limits, what is used and left today and this period, " +
  'devices, webhooks and templates in use, and the renewal date.'

export async function getPlanAndUsage(env: CallEnv): Promise<ToolResult> {
  let usage: Usage
  try {
    usage = await env.api.getUsage(env.signal)
  } catch (err) {
    // Self-hosted servers older than the route answer 404.
    if (isTextbeeError(err) && err.status === 404) {
      return textResult('This textbee server does not support plan and usage yet.')
    }
    throw err
  }
  return textResult(formatUsage(usage))
}

const UNLIMITED = -1

function count(n: number): string {
  return n.toLocaleString('en-US')
}

function day(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined
  const ms = Date.parse(iso)
  return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : undefined
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function messageLine(label: string, usage: UsageLimit | undefined): string | undefined {
  if (!usage || typeof usage.used !== 'number') return undefined
  if (usage.limit === UNLIMITED) return `${label}: ${count(usage.used)} used, unlimited.`
  if (typeof usage.limit !== 'number') return `${label}: ${count(usage.used)} used.`
  const remaining =
    typeof usage.remaining === 'number' ? usage.remaining : Math.max(0, usage.limit - usage.used)
  return `${label}: ${count(usage.used)} of ${count(usage.limit)} used, ${count(remaining)} left.`
}

function ofLimit(item: { used?: number; limit?: number } | undefined): string | undefined {
  if (!item || typeof item.used !== 'number') return undefined
  if (item.limit === UNLIMITED) return `${count(item.used)} (unlimited)`
  if (typeof item.limit !== 'number') return count(item.used)
  return `${count(item.used)} of ${count(item.limit)}`
}

export function formatUsage(usage: Usage): string {
  const lines: string[] = []

  const planName = capitalize(usage.plan?.name?.trim() || 'unknown')
  const details: string[] = []
  if (usage.plan?.interval) details.push(usage.plan.interval)
  const price = usage.plan?.price
  if (price && typeof price.amount === 'number') {
    details.push(`${(price.amount / 100).toFixed(2)} ${(price.currency ?? '').toUpperCase()}`.trim())
  }
  const head = [`Plan: ${planName}${details.length ? ` (${details.join(', ')})` : ''}.`]
  if (usage.status) head.push(`Status: ${usage.status}.`)
  const renews = day(usage.renewsAt)
  const ends = day(usage.endsAt)
  if (ends) head.push(`Ends on ${ends}.`)
  else if (renews) head.push(`Renews on ${renews}.`)
  lines.push(head.join(' '))

  const today = messageLine('Messages today', usage.messages?.today)
  if (today) lines.push(today)
  const periodUsage = usage.messages?.period
  const period = messageLine('Messages this period', periodUsage)
  if (period) {
    const startedAt = day(periodUsage?.startedAt)
    const resetsAt = day(periodUsage?.resetsAt)
    lines.push(startedAt && resetsAt ? `${period} Period ${startedAt} to ${resetsAt}.` : period)
  }

  if (typeof usage.bulkSendLimit === 'number') {
    lines.push(
      usage.bulkSendLimit === UNLIMITED
        ? 'Bulk send: unlimited recipients per request.'
        : `Bulk send: up to ${count(usage.bulkSendLimit)} recipients per request.`,
    )
  }

  const devices = ofLimit(usage.devices)
  const webhooks = ofLimit(usage.webhooks)
  const templates = ofLimit(usage.templates)
  const inUse = [
    devices && `Devices: ${devices}.`,
    webhooks && `Webhooks: ${webhooks}.`,
    templates && `Templates: ${templates}.`,
  ].filter(Boolean)
  if (inUse.length) lines.push(inUse.join(' '))

  if (usage.paymentHold === true) {
    lines.push(
      'Payment failed. Message limits are lowered until the payment is fixed in the dashboard.',
    )
  }
  return lines.join('\n')
}

export const GET_ACCOUNT_STATS_DESCRIPTION =
  'Show the totals of the whole textbee account: messages sent and received since it was ' +
  'made, devices, and API keys. For limits and what is left this period, use get_plan_and_usage.'

export async function getAccountStats(env: CallEnv): Promise<ToolResult> {
  const stats = await env.api.getStats(env.signal)
  const n = (value: number | undefined) => (typeof value === 'number' ? count(value) : 'unknown')
  return textResult(
    [
      `Messages sent: ${n(stats.totalSentSMSCount)}.`,
      `Messages received: ${n(stats.totalReceivedSMSCount)}.`,
      `Devices: ${n(stats.totalDeviceCount)}. API keys: ${n(stats.totalApiKeyCount)}.`,
    ].join('\n'),
  )
}

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { TextbeeError } from '@textbee/sdk'
import type { Device, MessageList } from '@textbee/sdk'
import { normalizeBaseUrl } from './config.js'
import { TextbeeConfigError } from './errors.js'

// The SDK takes no extra headers, no abort signal and no unknown query
// parameters, so every tool call goes through this client. It sends the same
// headers the SDK sends and throws the SDK's TextbeeError, so errors.ts maps
// both the same way.

type QueryValue = string | number | undefined

let sdkClientId: string | null | undefined

/**
 * `textbee-js/<version>`, which the SDK appends to its client headers. The SDK
 * does not export its package.json, so the file is read next to its entry.
 */
export function sdkClientIdPart(): string | undefined {
  if (sdkClientId === undefined) {
    try {
      const entry = createRequire(import.meta.url).resolve('@textbee/sdk')
      const pkg = JSON.parse(readFileSync(join(dirname(entry), '..', 'package.json'), 'utf8'))
      sdkClientId = typeof pkg.version === 'string' ? `textbee-js/${pkg.version}` : null
    } catch {
      sdkClientId = null
    }
  }
  return sdkClientId ?? undefined
}

export interface ApiRequestInit {
  query?: Record<string, QueryValue>
  body?: unknown
  signal?: AbortSignal | undefined
}

export interface ApiClientOptions {
  apiKey: string
  baseUrl: string
  clientName: string
  /** Fixed headers from the host (never from tool input). The client's own headers win on a clash. */
  headers?: Record<string, string> | undefined
}

export interface MessageQuery {
  direction?: 'received' | 'sent' | 'all' | undefined
  limit?: number | undefined
  search?: string | undefined
  smsBatchId?: string | undefined
  deviceIds?: string[] | undefined
  cursor?: string | undefined
  from?: string | undefined
  to?: string | undefined
  order?: 'desc' | 'asc' | undefined
  /** Other party of the conversation. Newer APIs only; older ones ignore it. */
  contact?: string | undefined
}

export interface SendSmsBody {
  message: string
  recipients: string[]
  deviceId?: string
  simSlotIndex?: number
  simSubscriptionId?: number
  scheduledAt?: string
}

/** GET /billing/usage. Every field may be absent on a partial or older answer. */
export interface UsageLimit {
  used?: number
  limit?: number
  remaining?: number
}

export interface Usage {
  plan?: {
    name?: string
    interval?: string | null
    price?: { amount?: number; currency?: string } | null
  }
  status?: string
  renewsAt?: string | null
  endsAt?: string | null
  paymentHold?: boolean
  messages?: {
    today?: UsageLimit
    period?: UsageLimit & { startedAt?: string; resetsAt?: string }
  }
  bulkSendLimit?: number
  devices?: { used?: number; limit?: number }
  webhooks?: { used?: number; limit?: number }
}

export interface Webhook {
  _id: string
  name?: string
  isActive?: boolean
  events?: string[]
  deviceIds?: string[]
  deliveryUrl?: string
  /** Set for a connected app on webhooks it did not add: deliveryUrl is the origin only. */
  deliveryUrlHidden?: boolean
  signingSecret?: string
  successfulDeliveryCount?: number
  deliveryFailureCount?: number
  createdBy?: { kind?: string; name?: string }
}

export interface WebhookChanges {
  deliveryUrl?: string
  events?: string[]
  name?: string
  deviceIds?: string[]
  isActive?: boolean
  signingSecret?: string
}

/** A 2xx answer that is not the JSON the route returns, for example a proxy's HTML page. */
export class UnexpectedResponseError extends Error {
  override name = 'UnexpectedResponseError'
}

function listData<T>(payload: unknown, route: string): T[] {
  const data = (payload as { data?: unknown } | undefined)?.data
  if (!Array.isArray(data)) {
    throw new UnexpectedResponseError(`${route} did not return a list.`)
  }
  return data as T[]
}

export class TextbeeApi {
  readonly #apiKey: string
  readonly #baseUrl: string
  readonly #clientName: string
  readonly #headers: Record<string, string>
  readonly #hasHostHeaders: boolean

  constructor(options: ApiClientOptions) {
    if (!options.apiKey) {
      throw new TextbeeConfigError('No textbee API key for this request.')
    }
    // Throws on a user name or password in the URL, before they are dropped.
    const baseUrl = normalizeBaseUrl(options.baseUrl)
    this.#apiKey = options.apiKey
    this.#baseUrl = baseUrl
    this.#clientName = [options.clientName, sdkClientIdPart()].filter(Boolean).join(' ')
    this.#headers = { ...(options.headers ?? {}) }
    this.#hasHostHeaders = Object.keys(this.#headers).length > 0
  }

  /** The result plus the server's Date header in ms, when it sent a valid one. */
  async sendSms(
    body: SendSmsBody,
    signal?: AbortSignal,
  ): Promise<{ data: unknown; serverTime: number | undefined }> {
    const { payload, response } = await this.#send<{ data: unknown }>('POST', '/gateway/send-sms', {
      body,
      signal,
    })
    const date = Date.parse(response.headers.get('date') ?? '')
    return { data: payload?.data, serverTime: Number.isFinite(date) ? date : undefined }
  }

  async getDevices(signal?: AbortSignal): Promise<Device[]> {
    const payload = await this.request<{ data: Device[] }>('GET', '/gateway/devices', { signal })
    return payload.data
  }

  async getMessages(query: MessageQuery, signal?: AbortSignal): Promise<MessageList> {
    const list = await this.request<MessageList>('GET', '/gateway/messages', {
      query: {
        deviceIds: query.deviceIds?.length ? query.deviceIds.join(',') : undefined,
        smsBatchId: query.smsBatchId,
        direction: query.direction,
        search: query.search,
        contact: query.contact,
        from: query.from,
        to: query.to,
        order: query.order,
        limit: query.limit,
        cursor: query.cursor,
      },
      signal,
    })
    return {
      data: listData(list, 'GET /gateway/messages'),
      meta: list.meta ?? { limit: query.limit ?? 0 },
    }
  }

  async getUsage(signal?: AbortSignal): Promise<Usage> {
    const payload = await this.request<Usage | { data: Usage }>('GET', '/billing/usage', { signal })
    return unwrapData(payload)
  }

  async listWebhooks(signal?: AbortSignal): Promise<Webhook[]> {
    const payload = await this.request<{ data: Webhook[] }>('GET', '/webhooks', { signal })
    return listData<Webhook>(payload, 'GET /webhooks')
  }

  async createWebhook(
    body: WebhookChanges & { deliveryUrl: string; events: string[]; signingSecret: string },
    signal?: AbortSignal,
  ): Promise<Webhook | undefined> {
    // A 2xx is a success even without a body (204, or an empty 201).
    const payload = await this.request<{ data?: Webhook } | undefined>('POST', '/webhooks', {
      body,
      signal,
    })
    return payload?.data
  }

  async updateWebhook(
    id: string,
    body: WebhookChanges,
    signal?: AbortSignal,
  ): Promise<Webhook | undefined> {
    const payload = await this.request<{ data?: Webhook } | undefined>(
      'PATCH',
      `/webhooks/${encodeURIComponent(id)}`,
      { body, signal },
    )
    return payload?.data
  }

  async request<T>(method: string, path: string, init: ApiRequestInit = {}): Promise<T> {
    return (await this.#send<T>(method, path, init)).payload
  }

  async #send<T>(
    method: string,
    path: string,
    init: ApiRequestInit,
  ): Promise<{ payload: T; response: Response }> {
    const url = new URL(`${this.#baseUrl}${path}`)
    for (const [key, value] of Object.entries(init.query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value))
    }

    const headers: Record<string, string> = {
      ...this.#headers,
      'x-api-key': this.#apiKey,
      'user-agent': this.#clientName,
      'x-sdk-client': this.#clientName,
      accept: 'application/json',
    }
    if (init.body !== undefined) headers['content-type'] = 'application/json'

    const response = await fetch(url, {
      method,
      headers,
      // A redirect keeps custom headers, so host headers could reach another
      // origin. With them set, a 3xx is returned as an error instead.
      ...(this.#hasHostHeaders ? { redirect: 'manual' as const } : {}),
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      ...(init.signal ? { signal: init.signal } : {}),
    })

    const payload = await readBody(response)
    if (!response.ok) {
      throw new TextbeeError(response.status, errorMessage(payload, response.status), payload)
    }
    return { payload: payload as T, response }
  }
}

function unwrapData<T>(payload: T | { data: T }): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const inner = (payload as { data: unknown }).data
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner as T
  }
  return payload as T
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

// Same rule as the SDK: framework errors ({ statusCode, message, error }) keep
// the detail in message; error is only the reason phrase.
function errorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    const keys = 'statusCode' in record ? ['message', 'error'] : ['error', 'message']
    for (const key of keys) {
      const value = record[key]
      if (typeof value === 'string' && value) return value
      if (Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'string')) {
        return value.join('; ')
      }
    }
  }
  return `HTTP ${status}`
}

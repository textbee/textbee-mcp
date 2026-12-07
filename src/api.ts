import { TextbeeError } from '@textbee/sdk'
import type { Device, MessageList } from '@textbee/sdk'
import { normalizeBaseUrl } from './config.js'
import { TextbeeConfigError } from './errors.js'

// The SDK takes no extra headers, no abort signal and no unknown query
// parameters, so every tool call goes through this client. It sends the same
// headers the SDK sends and throws the SDK's TextbeeError, so errors.ts maps
// both the same way.

type QueryValue = string | number | undefined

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

export class TextbeeApi {
  readonly #apiKey: string
  readonly #baseUrl: string
  readonly #clientName: string
  readonly #headers: Record<string, string>

  constructor(options: ApiClientOptions) {
    if (!options.apiKey) {
      throw new TextbeeConfigError('No textbee API key for this request.')
    }
    const baseUrl = normalizeBaseUrl(options.baseUrl)
    const parsed = new URL(baseUrl)
    // https://api.textbee.dev@evil.example reads like textbee but sends the key elsewhere.
    if (parsed.username || parsed.password) {
      throw new TextbeeConfigError('The textbee base URL must not contain a username or password.')
    }
    this.#apiKey = options.apiKey
    this.#baseUrl = baseUrl
    this.#clientName = options.clientName
    this.#headers = { ...(options.headers ?? {}) }
  }

  async sendSms(body: SendSmsBody, signal?: AbortSignal): Promise<unknown> {
    const payload = await this.request<{ data: unknown }>('POST', '/gateway/send-sms', {
      body,
      signal,
    })
    return payload.data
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
      data: Array.isArray(list?.data) ? list.data : [],
      meta: list?.meta ?? { limit: query.limit ?? 0 },
    }
  }

  async getUsage(signal?: AbortSignal): Promise<Usage> {
    const payload = await this.request<Usage | { data: Usage }>('GET', '/billing/usage', { signal })
    return unwrapData(payload)
  }

  async listWebhooks(signal?: AbortSignal): Promise<Webhook[]> {
    const payload = await this.request<{ data: Webhook[] }>('GET', '/webhooks', { signal })
    return Array.isArray(payload?.data) ? payload.data : []
  }

  async createWebhook(
    body: WebhookChanges & { deliveryUrl: string; events: string[]; signingSecret: string },
    signal?: AbortSignal,
  ): Promise<Webhook> {
    const payload = await this.request<{ data: Webhook }>('POST', '/webhooks', { body, signal })
    return payload.data
  }

  async updateWebhook(id: string, body: WebhookChanges, signal?: AbortSignal): Promise<Webhook> {
    const payload = await this.request<{ data: Webhook }>(
      'PATCH',
      `/webhooks/${encodeURIComponent(id)}`,
      { body, signal },
    )
    return payload.data
  }

  async request<T>(method: string, path: string, init: ApiRequestInit = {}): Promise<T> {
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
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      ...(init.signal ? { signal: init.signal } : {}),
    })

    const payload = await readBody(response)
    if (!response.ok) {
      throw new TextbeeError(response.status, errorMessage(payload, response.status), payload)
    }
    return payload as T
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

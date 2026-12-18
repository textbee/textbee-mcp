import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { TextbeeError } from '@textbee/sdk'
import type { Device, MessageList } from '@textbee/sdk'
import { normalizeBaseUrl } from './config.js'
import { TextbeeConfigError } from './errors.js'
import { cleanPayload, cleanText } from './clean.js'
import type { FetchLike } from './types.js'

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
  /** Replaces the global fetch for every request of this client. */
  fetch?: FetchLike | undefined
  /** The server is not one we run: clean and cut every text in its answers. */
  cleanAnswers?: boolean | undefined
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
  /** Absent when templateId is sent. */
  message?: string
  templateId?: string
  variables?: Record<string, string | number | boolean | null>
  strictVariables?: boolean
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
  templates?: { used?: number; limit?: number }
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

/** GET /gateway/templates rows. */
export interface MessageTemplate {
  id: string
  name: string
  body: string
  variables: string[]
  lastUsedAt: string | null
  useCount: number
  createdAt?: string
  updatedAt?: string
}

export interface TemplateList {
  data: MessageTemplate[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export interface TemplateQuery {
  page?: number | undefined
  limit?: number | undefined
  search?: string | undefined
}

export interface Conversation {
  contact: string
  lastMessage?: {
    id?: string
    message?: string
    direction?: 'sent' | 'received'
    status?: string
    createdAt?: string
    deviceId?: string
  }
  unread?: boolean
}

export interface ConversationList {
  data: Conversation[]
  nextCursor: string | null
  hasMore: boolean
}

export interface ConversationQuery {
  search?: string | undefined
  deviceIds?: string[] | undefined
  limit?: number | undefined
  cursor?: string | undefined
}

export type BulkJobStatus =
  | 'draft'
  | 'queued'
  | 'running'
  | 'paused'
  | 'completed'
  | 'cancelled'
  | 'failed'

export interface CreateBulkJobBody {
  messageTemplate?: string
  templateId?: string
  deviceId?: string
  simSlotIndex?: number
  scheduledAt?: string
  strictVariables?: boolean
}

export interface BulkJobRow {
  phone: string
  vars?: Record<string, string>
}

export interface AddBulkJobRowsResult {
  accepted: number
  duplicates: number
  invalid: Array<{ index: number; reason: string }>
  totalRows: number
}

/** A bulk job as GET /gateway/bulk-jobs/:id returns it. List rows have no text fields. */
export interface BulkJob {
  id: string
  status: BulkJobStatus
  deviceId?: string
  totalRows?: number
  validRows?: number
  duplicateRows?: number
  invalidRows?: number
  queuedCount?: number
  sentCount?: number
  deliveredCount?: number
  failedCount?: number
  unknownCount?: number
  cancelledCount?: number
  createdAt?: string
  scheduledAt?: string | null
  startedAt?: string | null
  pausedAt?: string | null
  completedAt?: string | null
  cancelledAt?: string | null
  smsBatchId?: string | null
  error?: string | null
  messageTemplate?: string
  unknownVariables?: string[]
  strictVariables?: boolean
}

export interface PageMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface BulkJobList {
  data: BulkJob[]
  meta: PageMeta
}

export interface AccountStats {
  totalSentSMSCount?: number
  totalReceivedSMSCount?: number
  totalDeviceCount?: number
  totalApiKeyCount?: number
}

export interface WebhookDelivery {
  _id: string
  webhookSubscription?: string | { _id?: string }
  webhookSubscriptionData?: { name?: string }
  event?: string
  computedStatus?: string
  deliveryAttemptCount?: number
  httpStatusCode?: number
  responseBody?: string
  errorType?: string
  createdAt?: string
  deliveredAt?: string
  lastDeliveryAttemptAt?: string
  nextDeliveryAttemptAt?: string
}

export interface WebhookDeliveryList {
  data: WebhookDelivery[]
  meta: PageMeta
}

export interface WebhookDeliveryQuery {
  page?: number | undefined
  limit?: number | undefined
  status?: string | undefined
  eventType?: string | undefined
  deviceId?: string | undefined
  webhookSubscriptionId?: string | undefined
  start?: string | undefined
  end?: string | undefined
}

/**
 * The server has no such route: a self-hosted server older than the feature.
 * Not a TextbeeError, so the "wrong id" texts for a 404 never apply to it.
 */
export class MissingRouteError extends Error {
  override name = 'MissingRouteError'
}

// What the API framework answers for a path it does not know.
const MISSING_ROUTE = /^Cannot (GET|POST|PUT|PATCH|DELETE) \//

/** A 2xx answer that is not the JSON the route returns, for example a proxy's HTML page. */
export class UnexpectedResponseError extends Error {
  override name = 'UnexpectedResponseError'
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * The answer must hold the webhook, so an empty body or a proxy's sign-in
 * page never confirms a write.
 */
function webhookData(payload: unknown, route: string): Webhook {
  const data = isPlainObject(payload) ? payload.data : undefined
  if (!isPlainObject(data)) {
    throw new UnexpectedResponseError(`${route} did not return the webhook.`)
  }
  return data as unknown as Webhook
}

function redirectTarget(location: string | null, current: URL): URL | undefined {
  if (!location) return undefined
  try {
    return new URL(location, current)
  } catch {
    return undefined
  }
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
  readonly #fetch: FetchLike
  readonly #cleanAnswers: boolean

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
    // Looked up on each call, so a global fetch replaced later still counts.
    this.#fetch = options.fetch ?? ((url, init) => fetch(url, init))
    this.#cleanAnswers = options.cleanAnswers === true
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

  async listTemplates(query: TemplateQuery, signal?: AbortSignal): Promise<TemplateList> {
    const list = await this.request<TemplateList>('GET', '/gateway/templates', {
      query: { page: query.page, limit: query.limit, search: query.search },
      signal,
    })
    const data = listData<MessageTemplate>(list, 'GET /gateway/templates')
    const meta = list.meta ?? {
      page: query.page ?? 1,
      limit: query.limit ?? data.length,
      total: data.length,
      totalPages: 1,
    }
    return { data, meta }
  }

  async createTemplate(body: { name: string; body: string }): Promise<MessageTemplate> {
    const payload = await this.request<unknown>('POST', '/gateway/templates', { body })
    return templateData(payload, 'POST /gateway/templates')
  }

  async updateTemplate(id: string, body: { name?: string; body?: string }): Promise<MessageTemplate> {
    const payload = await this.request<unknown>('PATCH', `/gateway/templates/${encodeURIComponent(id)}`, {
      body,
    })
    return templateData(payload, 'PATCH /gateway/templates/:id')
  }

  async deleteTemplate(id: string): Promise<void> {
    await this.request<unknown>('DELETE', `/gateway/templates/${encodeURIComponent(id)}`)
  }

  async getUsage(signal?: AbortSignal): Promise<Usage> {
    const payload = await this.request<Usage | { data: Usage }>('GET', '/billing/usage', { signal })
    const usage: unknown = unwrapData(payload)
    if (!isPlainObject(usage)) {
      throw new UnexpectedResponseError('GET /billing/usage did not return plan and usage.')
    }
    return usage as Usage
  }

  async listWebhooks(signal?: AbortSignal): Promise<Webhook[]> {
    const payload = await this.request<{ data: Webhook[] }>('GET', '/webhooks', { signal })
    return listData<Webhook>(payload, 'GET /webhooks')
  }

  async createWebhook(
    body: WebhookChanges & { deliveryUrl: string; events: string[]; signingSecret: string },
    signal?: AbortSignal,
  ): Promise<Webhook> {
    const payload = await this.request<unknown>('POST', '/webhooks', { body, signal })
    return webhookData(payload, 'POST /webhooks')
  }

  async updateWebhook(
    id: string,
    body: WebhookChanges,
    signal?: AbortSignal,
  ): Promise<Webhook> {
    const payload = await this.request<unknown>('PATCH', `/webhooks/${encodeURIComponent(id)}`, {
      body,
      signal,
    })
    return webhookData(payload, 'PATCH /webhooks/:id')
  }

  async listConversations(query: ConversationQuery, signal?: AbortSignal): Promise<ConversationList> {
    // { data, nextCursor, hasMore } with no outer wrapper.
    const page = await this.request<ConversationList>('GET', '/gateway/conversations', {
      query: {
        search: query.search,
        deviceIds: query.deviceIds?.length ? query.deviceIds.join(',') : undefined,
        limit: query.limit,
        cursor: query.cursor,
      },
      signal,
    })
    const data = listData<Conversation>(page, 'GET /gateway/conversations')
    return {
      data,
      nextCursor: typeof page.nextCursor === 'string' ? page.nextCursor : null,
      hasMore: page.hasMore === true,
    }
  }

  async countUnreadConversations(signal?: AbortSignal): Promise<number> {
    const payload = await this.request<unknown>('GET', '/gateway/conversations/unread-count', { signal })
    const count = (unwrapData(payload) as { count?: unknown } | undefined)?.count
    if (typeof count !== 'number') {
      throw new UnexpectedResponseError('GET /gateway/conversations/unread-count did not return a count.')
    }
    return count
  }

  async markConversationRead(body: { contact: string; readAt?: string }): Promise<void> {
    await this.request<unknown>('POST', '/gateway/conversations/read', { body })
  }

  async createBulkJob(body: CreateBulkJobBody): Promise<{ id: string; status: string }> {
    const payload = await this.request<unknown>('POST', '/gateway/bulk-jobs', { body })
    const job = unwrapData(payload)
    if (!isPlainObject(job) || typeof job.id !== 'string') {
      throw new UnexpectedResponseError('POST /gateway/bulk-jobs did not return the job.')
    }
    return job as { id: string; status: string }
  }

  async addBulkJobRows(id: string, rows: BulkJobRow[]): Promise<AddBulkJobRowsResult> {
    const payload = await this.request<unknown>(
      'POST',
      `/gateway/bulk-jobs/${encodeURIComponent(id)}/rows`,
      { body: { rows } },
    )
    const result = unwrapData(payload)
    if (!isPlainObject(result) || typeof result.accepted !== 'number') {
      throw new UnexpectedResponseError('POST /gateway/bulk-jobs/:id/rows did not return the row counts.')
    }
    return {
      accepted: result.accepted,
      duplicates: typeof result.duplicates === 'number' ? result.duplicates : 0,
      invalid: Array.isArray(result.invalid) ? (result.invalid as AddBulkJobRowsResult['invalid']) : [],
      totalRows: typeof result.totalRows === 'number' ? result.totalRows : result.accepted,
    }
  }

  async startBulkJob(id: string): Promise<{ id: string; status: string; smsBatchId?: string }> {
    const payload = await this.request<unknown>('POST', `/gateway/bulk-jobs/${encodeURIComponent(id)}/start`)
    const job = unwrapData(payload)
    if (!isPlainObject(job) || typeof job.id !== 'string') {
      throw new UnexpectedResponseError('POST /gateway/bulk-jobs/:id/start did not return the job.')
    }
    return job as { id: string; status: string; smsBatchId?: string }
  }

  async listBulkJobs(
    query: { page?: number | undefined; limit?: number | undefined; status?: string | undefined },
    signal?: AbortSignal,
  ): Promise<BulkJobList> {
    // { data, meta } with no outer wrapper.
    const list = await this.request<BulkJobList>('GET', '/gateway/bulk-jobs', {
      query: { page: query.page, limit: query.limit, status: query.status },
      signal,
    })
    const data = listData<BulkJob>(list, 'GET /gateway/bulk-jobs')
    const meta = list.meta ?? {
      page: query.page ?? 1,
      limit: query.limit ?? data.length,
      total: data.length,
      totalPages: 1,
    }
    return { data, meta }
  }

  /** GET the job, or POST pause, resume or cancel. */
  async bulkJob(
    id: string,
    action?: 'pause' | 'resume' | 'cancel',
    signal?: AbortSignal,
  ): Promise<BulkJob> {
    const path = `/gateway/bulk-jobs/${encodeURIComponent(id)}${action ? `/${action}` : ''}`
    const payload = await this.request<unknown>(action ? 'POST' : 'GET', path, { signal })
    const job = unwrapData(payload)
    if (!isPlainObject(job) || typeof job.id !== 'string') {
      throw new UnexpectedResponseError(`${action ? 'POST' : 'GET'} ${path} did not return the job.`)
    }
    return job as unknown as BulkJob
  }

  async getStats(signal?: AbortSignal): Promise<AccountStats> {
    const payload = await this.request<unknown>('GET', '/gateway/stats', { signal })
    const stats = unwrapData(payload)
    if (!isPlainObject(stats)) {
      throw new UnexpectedResponseError('GET /gateway/stats did not return the totals.')
    }
    return stats as AccountStats
  }

  async listWebhookDeliveries(query: WebhookDeliveryQuery, signal?: AbortSignal): Promise<WebhookDeliveryList> {
    // { data: { data, meta } }
    const payload = await this.request<unknown>('GET', '/webhooks/notifications', {
      query: { ...query },
      signal,
    })
    const page = unwrapData(payload) as { data?: unknown; meta?: PageMeta } | undefined
    const data = listData<WebhookDelivery>(page, 'GET /webhooks/notifications')
    const meta = page?.meta ?? {
      page: query.page ?? 1,
      limit: query.limit ?? data.length,
      total: data.length,
      totalPages: 1,
    }
    return { data, meta }
  }

  async request<T>(method: string, path: string, init: ApiRequestInit = {}): Promise<T> {
    return (await this.#send<T>(method, path, init)).payload
  }

  /**
   * fetch keeps custom headers on a redirect, so the API key and host headers
   * would reach any origin a server redirects to. Redirects are followed here
   * only to the configured host, and only when the method and body stay
   * valid. http may move to https, never back. Any other redirect is an error.
   */
  async #fetchSameHost(url: URL, init: RequestInit): Promise<Response> {
    const base = new URL(this.#baseUrl)
    let current = url
    for (let hop = 0; ; hop++) {
      const response = await this.#fetch(current, { ...init, redirect: 'manual' }).catch(connectionError)
      if (!REDIRECT_STATUSES.has(response.status)) return response

      const next = redirectTarget(response.headers.get('location'), current)
      // Compared with the current hop, so https never drops back to http.
      // A user name or password in the target could hide which host it names.
      const sameHost =
        next !== undefined &&
        !next.username &&
        !next.password &&
        next.host === base.host &&
        (next.protocol === current.protocol ||
          (current.protocol === 'http:' && next.protocol === 'https:'))
      // 301, 302 and 303 turn other methods into GET without a body.
      const keepsMethod = response.status === 307 || response.status === 308 || init.method === 'GET'
      if (!next || !sameHost || !keepsMethod || hop >= MAX_REDIRECTS) {
        await response.body?.cancel().catch(() => {})
        const where = next && !sameHost ? ` to ${next.origin}` : ''
        throw new TextbeeError(
          response.status,
          `textbee redirected the request${where}, so it was not sent on. Set the base URL to the ` +
            'address the textbee API answers on.',
        )
      }
      await response.body?.cancel().catch(() => {})
      current = next
    }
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

    const response = await this.#fetchSameHost(url, {
      method,
      headers,
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      ...(init.signal ? { signal: init.signal } : {}),
    })

    const raw = await readBody(response).catch(brokenAnswer)
    const payload = this.#cleanAnswers ? cleanPayload(raw) : raw
    if (!response.ok) {
      const text = errorMessage(payload, response.status)
      const message = this.#cleanAnswers ? cleanText(text, 300) : text
      if (response.status === 404 && MISSING_ROUTE.test(message)) {
        throw new MissingRouteError(`${method} ${path}`)
      }
      throw new TextbeeError(response.status, message, payload)
    }
    return { payload: payload as T, response }
  }
}

const CONNECTION_ERRORS = new Set([
  'TimeoutError',
  'AbortError',
  'TypeError',
  'NotSentError',
  'UnexpectedResponseError',
])

/**
 * A host's fetch or a broken answer may fail with any error. All others become
 * the TypeError of the global fetch, so a write never looks as if it did not happen.
 */
function connectionError(err: unknown): never {
  if (err instanceof Error && CONNECTION_ERRORS.has(err.name)) throw err
  throw new TypeError(err instanceof Error ? err.message : 'fetch failed', { cause: err })
}

/** The server already answered, so the request went out, whatever the error says. */
function brokenAnswer(err: unknown): never {
  const timedOut = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')
  const error = new TypeError('The answer ended too early.')
  if (timedOut) error.name = err.name
  throw error
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308])
const MAX_REDIRECTS = 3

function templateData(payload: unknown, route: string): MessageTemplate {
  const template: unknown = unwrapData(payload)
  if (!isPlainObject(template) || typeof template.id !== 'string') {
    throw new UnexpectedResponseError(`${route} did not return the template.`)
  }
  return template as unknown as MessageTemplate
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

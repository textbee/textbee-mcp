import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildToolDefinitions } from '../src/tools.js'
import { staticCredentials } from '../src/credentials.js'
import type { BuildOptions, ToolResult } from '../src/types.js'

const KEY = 'sk-coverage-tools-test-key-00'
const silentLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
const fetchMock = vi.fn()

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function buildOptions(overrides?: Partial<BuildOptions>): BuildOptions {
  return {
    credentials: staticCredentials({
      apiKey: KEY,
      baseUrl: 'https://sms.example.com/api/v1',
      timeoutMs: 30_000,
    }),
    logger: silentLogger,
    ...overrides,
  }
}

function tool(name: string, opts?: Partial<BuildOptions>) {
  const def = buildToolDefinitions(buildOptions(opts)).find((t) => t.name === name)
  if (!def) throw new Error(`no tool ${name}`)
  return def
}

function text(result: ToolResult): string {
  return result.content.map((c) => c.text).join('\n')
}

function call(index: number): { url: URL; method: string; body: unknown } {
  const [url, init] = fetchMock.mock.calls[index] as [URL, RequestInit]
  return {
    url: new URL(String(url)),
    method: String(init.method),
    body: init.body === undefined ? undefined : JSON.parse(String(init.body)),
  }
}

/** Answers each request in order. */
function respondInOrder(...responses: Array<[number, unknown?]>) {
  let index = 0
  fetchMock.mockImplementation(async () => {
    const [status, body] = responses[Math.min(index, responses.length - 1)] as [number, unknown?]
    index++
    return jsonResponse(status, body)
  })
}

const JOB = {
  id: 'job1',
  status: 'draft',
  deviceId: 'dev1',
  totalRows: 3,
  validRows: 2,
  duplicateRows: 0,
  invalidRows: 1,
  queuedCount: 0,
  sentCount: 0,
  deliveredCount: 0,
  failedCount: 0,
  unknownCount: 0,
  cancelledCount: 0,
  createdAt: '2026-12-15T10:00:00.000Z',
  scheduledAt: null,
  startedAt: null,
  pausedAt: null,
  completedAt: null,
  cancelledAt: null,
  smsBatchId: null,
  error: null,
  messageTemplate: 'Hi {{ name | there }}',
  unknownVariables: [],
  strictVariables: false,
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

describe('list_conversations', () => {
  it('passes the filters and prints each contact with the next cursor', async () => {
    respondInOrder([
      200,
      {
        data: [
          {
            contact: '+15550100123',
            unread: true,
            lastMessage: { id: 'm1', message: 'See\nyou', direction: 'received', createdAt: '2026-12-15T10:00:00.000Z' },
          },
          { contact: 'mybank', unread: false, lastMessage: { id: 'm2', message: 'Code 1234', direction: 'received' } },
        ],
        nextCursor: 'c2',
        hasMore: true,
      },
    ])

    const out = text(
      await tool('list_conversations').handler({ search: '555', device_ids: ['d1', 'd2'], limit: 2 }, {}),
    )

    const { url } = call(0)
    expect(url.pathname).toBe('/api/v1/gateway/conversations')
    expect(url.searchParams.get('search')).toBe('555')
    expect(url.searchParams.get('deviceIds')).toBe('d1,d2')
    expect(url.searchParams.get('limit')).toBe('2')
    expect(out).toContain('2 conversations shown, newest first, 1 unread.')
    expect(out).toContain('- +15550100123  unread')
    expect(out).toContain('last received 2026-12-15T10:00:00.000Z: See you')
    expect(out).toContain('next_cursor: c2')
  })

  it('says when there are none', async () => {
    respondInOrder([200, { data: [], nextCursor: null, hasMore: false }])
    const out = text(await tool('list_conversations').handler({}, {}))
    expect(out).toBe('No conversations on this textbee account yet.')
  })
})

describe('count_unread_conversations and mark_conversation_read', () => {
  it('counts, with 100 meaning 100 or more', async () => {
    respondInOrder([200, { data: { count: 100 } }])
    expect(text(await tool('count_unread_conversations').handler(undefined, {}))).toContain(
      '100 or more unread conversations.',
    )
  })

  it('marks read with read_at as ISO text', async () => {
    respondInOrder([204])
    const out = text(
      await tool('mark_conversation_read').handler(
        { contact: '+15550100123', read_at: '2026-12-15T10:00:00Z' },
        {},
      ),
    )
    expect(call(0).method).toBe('POST')
    expect(call(0).url.pathname).toBe('/api/v1/gateway/conversations/read')
    expect(call(0).body).toEqual({ contact: '+15550100123', readAt: '2026-12-15T10:00:00.000Z' })
    expect(out).toBe('Marked read: +15550100123 up to 2026-12-15T10:00:00.000Z.')
  })

  it('refuses a read_at without a timezone before any request', async () => {
    const result = await tool('mark_conversation_read').handler(
      { contact: '+15550100123', read_at: '2026-12-15T10:00:00' },
      {},
    )
    expect(result.isError).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('create_bulk_job', () => {
  it('creates a draft, adds the rows, and asks for confirmation before start', async () => {
    respondInOrder(
      [201, { id: 'job1', status: 'draft' }],
      [200, { accepted: 2, duplicates: 0, invalid: [{ index: 2, reason: 'Not a phone number' }], totalRows: 3 }],
      [200, { data: JOB }],
    )

    const out = text(
      await tool('create_bulk_job').handler(
        {
          message: 'Hi {{ name | there }}',
          recipients: [
            { phone: '+15550100123', vars: { name: 'Ana', visits: 3 } },
            { phone: '+15550100124' },
            { phone: 'nope' },
          ],
          strict_variables: true,
          sim_number: 2,
        },
        {},
      ),
    )

    expect(call(0).url.pathname).toBe('/api/v1/gateway/bulk-jobs')
    expect(call(0).body).toEqual({ messageTemplate: 'Hi {{ name | there }}', simSlotIndex: 1, strictVariables: true })
    expect(call(1).url.pathname).toBe('/api/v1/gateway/bulk-jobs/job1/rows')
    expect(call(1).body).toEqual({
      rows: [
        { phone: '+15550100123', vars: { name: 'Ana', visits: '3' } },
        { phone: '+15550100124' },
        { phone: 'nope' },
      ],
    })
    expect(out).toContain('Nothing is sent yet.')
    expect(out).toContain('Text: Hi {{ name | there }}')
    expect(out).toContain('Valid recipients: 2.')
    expect(out).toContain('row 3: Not a phone number')
    expect(out).not.toContain('nope')
    expect(out).toContain('tell the user: 2 recipients will get this text')
    expect(out).toContain('start_bulk_job job_id=job1 recipient_count=2')
    // Nothing is started by create.
    expect(fetchMock.mock.calls.some(([u]) => String(u).endsWith('/start'))).toBe(false)
  })

  it('asks for get_bulk_job before approval when the template text did not load', async () => {
    respondInOrder(
      [201, { id: 'job1', status: 'draft' }],
      [200, { accepted: 1, duplicates: 0, invalid: [], totalRows: 1 }],
      [503, { message: 'Service Unavailable' }],
    )

    const out = text(
      await tool('create_bulk_job').handler({ template_id: 't1', recipients: [{ phone: '+15550100123' }] }, {}),
    )

    expect(out).toContain('job_id: job1')
    expect(out).toContain('The template text could not be loaded')
    expect(out).toContain('Call get_bulk_job job_id=job1 and show the user its text')
    expect(out).not.toContain('start_bulk_job')
  })

  it('cancels the draft when no row is valid', async () => {
    respondInOrder(
      [201, { id: 'job1', status: 'draft' }],
      [200, { accepted: 0, duplicates: 0, invalid: [{ index: 0, reason: 'Not a phone number' }], totalRows: 1 }],
      [200, { data: { ...JOB, status: 'cancelled' } }],
    )

    const result = await tool('create_bulk_job').handler({ message: 'Hi', recipients: [{ phone: 'x' }] }, {})

    expect(result.isError).toBe(true)
    expect(text(result)).toContain('The draft was cancelled.')
    expect(call(2).url.pathname).toBe('/api/v1/gateway/bulk-jobs/job1/cancel')
  })

  it('cancels the draft when adding rows fails', async () => {
    respondInOrder(
      [201, { id: 'job1', status: 'draft' }],
      [400, { message: 'A bulk send holds at most 100 recipients on your plan.' }],
      [200, { data: { ...JOB, status: 'cancelled' } }],
    )

    const result = await tool('create_bulk_job').handler({ message: 'Hi', recipients: [{ phone: '+15550100123' }] }, {})

    expect(result.isError).toBe(true)
    expect(text(result)).toContain('at most 100 recipients')
    expect(call(2).url.pathname).toBe('/api/v1/gateway/bulk-jobs/job1/cancel')
  })

  it('needs message or template_id, not both', async () => {
    const both = await tool('create_bulk_job').handler(
      { message: 'Hi', template_id: 't1', recipients: [{ phone: '+15550100123' }] },
      {},
    )
    const neither = await tool('create_bulk_job').handler({ recipients: [{ phone: '+15550100123' }] }, {})
    expect(both.isError).toBe(true)
    expect(neither.isError).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('start_bulk_job', () => {
  it('starts only when recipient_count matches the valid rows', async () => {
    respondInOrder([200, { data: JOB }])

    const result = await tool('start_bulk_job').handler({ job_id: 'job1', recipient_count: 3 }, {})

    expect(result.isError).toBe(true)
    expect(text(result)).toContain('has 2 valid recipients, not 3')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('starts a draft and gives the batch id', async () => {
    respondInOrder([200, { data: JOB }], [202, { id: 'job1', status: 'queued', smsBatchId: 'b1' }])

    const out = text(await tool('start_bulk_job').handler({ job_id: 'job1', recipient_count: 2 }, {}))

    expect(call(1).method).toBe('POST')
    expect(call(1).url.pathname).toBe('/api/v1/gateway/bulk-jobs/job1/start')
    expect(out).toContain('Bulk job job1 started: 2 recipients')
    expect(out).toContain('get_message_status sms_batch_id="b1"')
  })

  it('does not start a job that is not a draft', async () => {
    respondInOrder([200, { data: { ...JOB, status: 'running' } }])

    const result = await tool('start_bulk_job').handler({ job_id: 'job1', recipient_count: 2 }, {})

    expect(result.isError).toBe(true)
    expect(text(result)).toContain('is running, and only a draft can start')
    expect(text(result)).not.toContain('Hi {{ name')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('bulk job reads and actions', () => {
  it('lists jobs with the status filter and the next page', async () => {
    respondInOrder([
      200,
      { data: [{ ...JOB, status: 'running', sentCount: 1 }], meta: { page: 1, limit: 1, total: 2, totalPages: 2 } },
    ])

    const out = text(await tool('list_bulk_jobs').handler({ status: 'running', limit: 1 }, {}))

    expect(call(0).url.searchParams.get('status')).toBe('running')
    expect(out).toContain('2 running bulk jobs on this textbee account. Page 1 of 2.')
    expect(out).toContain('- job1  running  2 recipients')
    expect(out).toContain('call list_bulk_jobs with status=running page=2 limit=1')
  })

  it('shows a job with progress and next steps', async () => {
    respondInOrder([
      200,
      { data: { ...JOB, status: 'paused', sentCount: 1, queuedCount: 1, smsBatchId: 'b1', pausedAt: '2026-12-15T10:05:00.000Z' } },
    ])

    const out = text(await tool('get_bulk_job').handler({ job_id: 'job1' }, {}))

    expect(out).toContain('Bulk job job1: paused.')
    expect(out).toContain('Sent 1, delivered 0, failed 0, unknown 0, waiting 1, cancelled 0.')
    expect(out).toContain('resume_bulk_job job_id=job1')
  })

  it('describes the job id without create_bulk_job for a connected app', () => {
    for (const name of ['get_bulk_job', 'pause_bulk_job', 'cancel_bulk_job']) {
      const shape = tool(name, { connectedApp: true }).inputSchema as { job_id: { description?: string } }
      expect(shape.job_id.description, name).toBe('The bulk job id from list_bulk_jobs.')
      const full = tool(name).inputSchema as { job_id: { description?: string } }
      expect(full.job_id.description, name).toContain('create_bulk_job')
    }
  })

  it('names no left-out tool for a connected app', async () => {
    respondInOrder([200, { data: { ...JOB, status: 'paused' } }])

    const out = text(await tool('get_bulk_job', { connectedApp: true }).handler({ job_id: 'job1' }, {}))

    expect(out).not.toContain('resume_bulk_job')
    expect(out).toContain('The user can resume it in the textbee dashboard.')
  })

  it.each([
    ['pause_bulk_job', 'pause', 'paused'],
    ['resume_bulk_job', 'resume', 'resumed'],
    ['cancel_bulk_job', 'cancel', 'cancelled'],
  ])('%s posts the action', async (name, action, done) => {
    respondInOrder([200, { data: { ...JOB, status: 'running' } }])

    const out = text(await tool(name).handler({ job_id: 'job/1' }, {}))

    expect(call(0).method).toBe('POST')
    expect(call(0).url.pathname).toBe(`/api/v1/gateway/bulk-jobs/job%2F1/${action}`)
    expect(out.split('\n')[0]).toBe(`Bulk job ${done}.`)
  })

  it('resume_bulk_job resumes a paused job and shows its next steps', async () => {
    respondInOrder([200, { data: { ...JOB, status: 'running', sentCount: 1, queuedCount: 1, smsBatchId: 'b1' } }])

    const out = text(await tool('resume_bulk_job').handler({ job_id: 'job1' }, {}))

    expect(call(0).method).toBe('POST')
    expect(call(0).url.pathname).toBe('/api/v1/gateway/bulk-jobs/job1/resume')
    expect(call(0).body).toBeUndefined()
    expect(out.split('\n')[0]).toBe('Bulk job resumed.')
    expect(out).toContain('Bulk job job1: running.')
    expect(out).toContain('pause_bulk_job job_id=job1')
    expect(tool('resume_bulk_job').annotations.readOnlyHint).toBe(false)
  })

  it('caps the list page at 10,000', () => {
    const shape = tool('list_bulk_jobs').inputSchema as { page: { safeParse: (v: unknown) => { success: boolean } } }
    expect(shape.page.safeParse(10_000).success).toBe(true)
    expect(shape.page.safeParse(10_001).success).toBe(false)
  })

  it('explains a conflict without a retry', async () => {
    respondInOrder([409, { message: 'Only a running job can be paused.' }])

    const result = await tool('pause_bulk_job').handler({ job_id: 'job1' }, {})

    expect(result.isError).toBe(true)
    expect(text(result)).toContain('Not paused: Only a running job can be paused.')
  })

  it('explains an unknown job id', async () => {
    respondInOrder([404, { message: 'Bulk job not found' }])
    const result = await tool('get_bulk_job').handler({ job_id: 'nope' }, {})
    expect(text(result)).toContain('No bulk job with id nope')
  })

  it('marks cancel destructive and the reads read-only', () => {
    expect(tool('cancel_bulk_job').annotations.destructiveHint).toBe(true)
    expect(tool('list_bulk_jobs').annotations.readOnlyHint).toBe(true)
    expect(tool('get_bulk_job').annotations.readOnlyHint).toBe(true)
    expect(tool('start_bulk_job').annotations.readOnlyHint).toBe(false)
  })

  it('tells the agent to confirm count and text before a start', () => {
    expect(tool('create_bulk_job').description).toContain('Nothing is sent.')
    expect(tool('create_bulk_job').description).toContain('show the user the number of recipients and the text')
    expect(tool('start_bulk_job').description).toContain('said yes')
  })
})

describe('get_account_stats and get_plan_and_usage', () => {
  it('prints the totals', async () => {
    respondInOrder([
      200,
      { data: { totalSentSMSCount: 12000, totalReceivedSMSCount: 4, totalDeviceCount: 1, totalApiKeyCount: 2 } },
    ])
    const out = text(await tool('get_account_stats').handler(undefined, {}))
    expect(call(0).url.pathname).toBe('/api/v1/gateway/stats')
    expect(out).toBe('Messages sent: 12,000.\nMessages received: 4.\nDevices: 1. API keys: 2.')
  })

  it('shows templates in use', async () => {
    respondInOrder([
      200,
      { plan: { name: 'free' }, status: 'active', devices: { used: 1, limit: 1 }, templates: { used: 1, limit: 1 } },
    ])
    const out = text(await tool('get_plan_and_usage').handler(undefined, {}))
    expect(out).toContain('Templates: 1 of 1.')
  })
})

describe('list_webhook_deliveries', () => {
  it('passes the filters and prints each delivery', async () => {
    respondInOrder([
      200,
      {
        data: {
          data: [
            {
              _id: 'n1',
              webhookSubscription: 'wh1',
              webhookSubscriptionData: { name: 'Orders' },
              event: 'MESSAGE_RECEIVED',
              computedStatus: 'retrying',
              deliveryAttemptCount: 2,
              httpStatusCode: 500,
              responseBody: 'Internal\nServer Error',
              createdAt: '2026-12-15T10:00:00.000Z',
              nextDeliveryAttemptAt: '2026-12-15T10:05:00.000Z',
            },
          ],
          meta: { page: 1, limit: 10, total: 11, totalPages: 2 },
        },
      },
    ])

    const out = text(
      await tool('list_webhook_deliveries').handler(
        {
          status: 'retrying',
          event: 'MESSAGE_RECEIVED',
          webhook_id: 'wh1',
          from: '2026-12-01T00:00:00Z',
          to: '2026-12-16T00:00:00Z',
        },
        {},
      ),
    )

    const { url } = call(0)
    expect(url.pathname).toBe('/api/v1/webhooks/notifications')
    expect(url.searchParams.get('status')).toBe('retrying')
    expect(url.searchParams.get('eventType')).toBe('MESSAGE_RECEIVED')
    expect(url.searchParams.get('webhookSubscriptionId')).toBe('wh1')
    expect(url.searchParams.get('start')).toBe('2026-12-01T00:00:00.000Z')
    expect(url.searchParams.get('end')).toBe('2026-12-16T00:00:00.000Z')
    expect(out).toContain('11 deliveries found, newest first. Page 1 of 2.')
    expect(out).toContain('- n1  MESSAGE_RECEIVED  retrying  2 attempts  HTTP 500')
    expect(out).toContain('webhook: wh1 (Orders)')
    expect(out).toContain('next attempt: 2026-12-15T10:05:00.000Z')
    expect(out).toContain('answer: Internal Server Error')
    expect(out).toContain('page=2')
  })

  it('needs from and to together', async () => {
    const result = await tool('list_webhook_deliveries').handler({ from: '2026-12-01T00:00:00Z' }, {})
    expect(result.isError).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('send_sms short wait for the phone', () => {
  const SENT = jsonResponse
  function row(recipient: string, status: string, extra: Record<string, unknown> = {}) {
    return {
      _id: `m-${recipient}`,
      recipient,
      status,
      direction: 'sent',
      type: 'SENT',
      createdAt: '2026-12-15T10:00:00.000Z',
      device: { _id: 'dev1', name: 'Pixel 8' },
      ...extra,
    }
  }

  /** The send answer first, then one batch read per poll. */
  function answers(recipientCount: number, ...reads: Array<unknown[] | Error>) {
    let call = 0
    fetchMock.mockImplementation(async (url: URL) => {
      const path = new URL(String(url)).pathname
      if (path.endsWith('/send-sms')) {
        return SENT(200, { data: { success: true, smsBatchId: 'b1', recipientCount } })
      }
      const read = reads[Math.min(call++, reads.length - 1)]
      if (read instanceof Error) throw read
      return SENT(200, { data: read, meta: { limit: 100 } })
    })
  }

  function batchReads(): number {
    return fetchMock.mock.calls.filter(([u]) => new URL(String(u)).pathname.endsWith('/messages')).length
  }

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-12-15T10:00:00.000Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns as soon as no recipient is pending or dispatched', async () => {
    answers(1, [row('+15550100123', 'pending')], [row('+15550100123', 'sent', { sentAt: '2026-12-15T10:00:03.000Z' })])

    const pending = tool('send_sms').handler({ message: 'hi', recipients: ['+15550100123'] }, {})
    await vi.advanceTimersByTimeAsync(3_000)
    const out = text(await pending)

    expect(batchReads()).toBe(2)
    expect(out).toContain('Sent by the phone (Pixel 8): 1 of 1.')
    expect(out).toContain('Sent at 2026-12-15T10:00:03.000Z.')
    expect(out).not.toContain('rarely changes')
    expect(out.trim().split('\n').pop()).toBe(
      'Delivery reports usually arrive within a minute. Offer the user to check with ' +
        'get_message_status sms_batch_id="b1".',
    )
    const read = call(1).url
    expect(read.searchParams.get('smsBatchId')).toBe('b1')
  })

  it('reads the batch once per poll for many recipients and counts by status', async () => {
    answers(5, [
      row('+15550100121', 'sent'),
      row('+15550100122', 'delivered'),
      row('+15550100123', 'sent'),
      row('+15550100124', 'sent'),
      row('+15550100125', 'pending'),
    ])

    const pending = tool('send_sms').handler(
      { message: 'hi', recipients: ['+15550100121', '+15550100122', '+15550100123', '+15550100124', '+15550100125'] },
      {},
    )
    await vi.advanceTimersByTimeAsync(11_000)
    const out = text(await pending)

    expect(out).toContain('4 of 5 sent (Pixel 8), 1 still waiting for the phone.')
    // Polls every 1.5 s, and stops at 10 s.
    expect(batchReads()).toBeGreaterThanOrEqual(6)
    expect(batchReads()).toBeLessThanOrEqual(7)
  })

  it('stops at 10 s and says the phone has not picked it up', async () => {
    answers(1, [row('+15550100123', 'pending')])

    const pending = tool('send_sms').handler({ message: 'hi', recipients: ['+15550100123'] }, {})
    await vi.advanceTimersByTimeAsync(9_000)
    let done = false
    void pending.then(() => (done = true))
    await vi.advanceTimersByTimeAsync(0)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1_500)
    const out = text(await pending)

    expect(out).toContain('The phone (Pixel 8) has not picked up the message yet. It may be offline or asleep.')
    expect(out).toContain('get_message_status sms_batch_id="b1"')
  })

  it('does not wait for more than 100 recipients and says so', async () => {
    answers(101, [row('+15550100123', 'pending')])
    const recipients = Array.from({ length: 101 }, (_, i) => `+1555010${String(i).padStart(4, '0')}`)

    const out = text(await tool('send_sms').handler({ message: 'hi', recipients }, {}))

    expect(batchReads()).toBe(0)
    expect(out).toContain('Not waiting for the phone: the status check covers at most 100 recipients.')
    expect(out).toContain('get_message_status sms_batch_id="b1"')
  })

  it('does not wait with wait false', async () => {
    answers(1, [row('+15550100123', 'pending')])

    const out = text(await tool('send_sms').handler({ message: 'hi', recipients: ['+15550100123'], wait: false }, {}))

    expect(batchReads()).toBe(0)
    expect(out).toContain('Accepted for delivery to 1 recipient.')
    expect(out).toContain('Offer the user to check with get_message_status sms_batch_id="b1".')
  })

  it('does not wait for a scheduled send', async () => {
    answers(1, [row('+15550100123', 'pending')])

    const out = text(
      await tool('send_sms').handler(
        { message: 'hi', recipients: ['+15550100123'], scheduled_at: '2026-12-16T09:00:00Z' },
        {},
      ),
    )

    expect(batchReads()).toBe(0)
    expect(out).toContain(
      'After 2026-12-16T09:00:00Z, offer the user to check delivery with get_message_status sms_batch_id="b1".',
    )
  })

  it('keeps the send accepted when the status read fails', async () => {
    answers(1, new Error('connection reset'))

    const pending = tool('send_sms').handler({ message: 'hi', recipients: ['+15550100123'] }, {})
    await vi.advanceTimersByTimeAsync(2_000)
    const result = await pending

    expect(result.isError).toBeUndefined()
    const out = text(result)
    expect(out).toContain('Accepted for delivery to 1 recipient.')
    expect(out).toContain('The send status could not be read just now. The send itself was accepted.')
    expect(out).toContain('get_message_status sms_batch_id="b1"')
  })

  it('lists a failed recipient with its reason', async () => {
    answers(2, [
      row('+15550100123', 'sent'),
      row('+15550100124', 'failed', { errorCode: 'SIM_SLOT_EMPTY', errorMessage: 'No SIM in slot 2' }),
    ])

    const pending = tool('send_sms').handler({ message: 'hi', recipients: ['+15550100123', '+15550100124'] }, {})
    await vi.advanceTimersByTimeAsync(2_000)
    const out = text(await pending)

    expect(out).toContain('1 of 2 sent (Pixel 8), 1 failed.')
    expect(out).toContain('- +15550100124 failed: No SIM in slot 2')
  })
})

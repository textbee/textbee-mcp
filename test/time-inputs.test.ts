import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildToolDefinitions } from '../src/tools.js'
import { staticCredentials } from '../src/credentials.js'
import { TIME_INPUT_HINT, parseIsoTime } from '../src/call-env.js'
import type { ToolResult } from '../src/types.js'

const KEY = 'sk-time-inputs-test-key-0000'
const silentLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() }
const fetchMock = vi.fn()
const NOW = new Date('2026-12-15T10:00:00.000Z')

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function tool(name: string) {
  const def = buildToolDefinitions({
    credentials: staticCredentials({
      apiKey: KEY,
      baseUrl: 'https://sms.example.com/api/v1',
      timeoutMs: 30_000,
    }),
    logger: silentLogger,
  }).find((t) => t.name === name)
  if (!def) throw new Error(`no tool ${name}`)
  return def
}

function text(result: ToolResult): string {
  return result.content.map((c) => c.text).join('\n')
}

/** The first request, or the first one whose path ends with pathEnd: its URL and JSON body. */
function firstCall(pathEnd = ''): { url: URL; body: unknown } {
  const found = fetchMock.mock.calls.find(([u]) => new URL(String(u)).pathname.endsWith(pathEnd))
  if (!found) throw new Error(`no request to ${pathEnd}`)
  const [url, init] = found as [URL, RequestInit]
  return {
    url: new URL(String(url)),
    body: init?.body === undefined ? undefined : JSON.parse(String(init.body)),
  }
}

/** Answers each request in order; the last answer repeats. */
function respondInOrder(...responses: Array<[number, unknown?]>) {
  let index = 0
  fetchMock.mockImplementation(async () => {
    const [status, body] = responses[Math.min(index, responses.length - 1)] as [number, unknown?]
    index++
    return jsonResponse(status, body)
  })
}

interface TimeCase {
  tool: string
  field: string
  /** The other inputs a valid call needs. */
  base: Record<string, unknown>
  /** Words that say what did not happen, before the field name. */
  lead: string
  /** Two accepted values that mean the same moment: one in Z, one with +03:00. */
  zulu: string
  offset: string
  answer: () => void
  /** Checks that the request carried the time. */
  sent: (value: string) => void
}

const JOB = {
  id: 'job1',
  status: 'draft',
  totalRows: 1,
  validRows: 1,
  duplicateRows: 0,
  invalidRows: 0,
  createdAt: '2026-12-15T10:00:00.000Z',
  scheduledAt: '2026-12-16T09:00:00.000Z',
  messageTemplate: 'hi',
  unknownVariables: [],
}

const CASES: TimeCase[] = [
  {
    tool: 'send_sms',
    field: 'scheduled_at',
    base: { message: 'hi', recipients: ['+15550100123'] },
    lead: 'Not sent. ',
    zulu: '2026-12-16T09:00:00Z',
    offset: '2026-12-16T12:00:00+03:00',
    answer: () => respondInOrder([200, { data: { success: true, smsBatchId: 'b1', recipientCount: 1 } }]),
    sent: (value) => expect((firstCall('/send-sms').body as { scheduledAt?: string }).scheduledAt).toBe(value),
  },
  {
    tool: 'create_bulk_job',
    field: 'scheduled_at',
    base: { message: 'hi', recipients: [{ phone: '+15550100123' }] },
    lead: 'Nothing created. ',
    zulu: '2026-12-16T09:00:00Z',
    offset: '2026-12-16T12:00:00+03:00',
    answer: () =>
      respondInOrder(
        [201, { id: 'job1', status: 'draft' }],
        [200, { accepted: 1, duplicates: 0, invalid: [], totalRows: 1 }],
        [200, { data: JOB }],
      ),
    sent: (value) => expect((firstCall('/bulk-jobs').body as { scheduledAt?: string }).scheduledAt).toBe(value),
  },
  {
    tool: 'get_messages',
    field: 'from',
    base: {},
    lead: '',
    zulu: '2026-12-14T21:00:00Z',
    offset: '2026-12-15T00:00:00+03:00',
    answer: () => respondInOrder([200, { data: [], meta: { limit: 25 } }]),
    sent: (value) => expect(firstCall().url.searchParams.get('from')).toBe(value),
  },
  {
    tool: 'get_messages',
    field: 'to',
    base: {},
    lead: '',
    zulu: '2026-12-15T09:00:00Z',
    offset: '2026-12-15T12:00:00+03:00',
    answer: () => respondInOrder([200, { data: [], meta: { limit: 25 } }]),
    sent: (value) => expect(firstCall().url.searchParams.get('to')).toBe(value),
  },
  {
    tool: 'list_webhook_deliveries',
    field: 'from',
    base: { to: '2026-12-15T09:00:00Z' },
    lead: '',
    zulu: '2026-12-14T21:00:00Z',
    offset: '2026-12-15T00:00:00+03:00',
    answer: () =>
      respondInOrder([200, { data: { data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } } }]),
    sent: () => expect(firstCall().url.searchParams.get('start')).toBe('2026-12-14T21:00:00.000Z'),
  },
  {
    tool: 'list_webhook_deliveries',
    field: 'to',
    base: { from: '2026-12-14T00:00:00Z' },
    lead: '',
    zulu: '2026-12-15T09:00:00Z',
    offset: '2026-12-15T12:00:00+03:00',
    answer: () =>
      respondInOrder([200, { data: { data: [], meta: { page: 1, limit: 10, total: 0, totalPages: 0 } } }]),
    sent: () => expect(firstCall().url.searchParams.get('end')).toBe('2026-12-15T09:00:00.000Z'),
  },
  {
    tool: 'mark_conversation_read',
    field: 'read_at',
    base: { contact: '+15550100123' },
    lead: '',
    zulu: '2026-12-15T09:00:00Z',
    offset: '2026-12-15T12:00:00+03:00',
    answer: () => respondInOrder([204]),
    sent: () => expect((firstCall().body as { readAt?: string }).readAt).toBe('2026-12-15T09:00:00.000Z'),
  },
  {
    tool: 'wait_for_incoming_sms',
    field: 'since',
    base: { from: ['+15550100123'] },
    lead: '',
    zulu: '2026-12-15T09:00:00Z',
    offset: '2026-12-15T12:00:00+03:00',
    answer: () =>
      respondInOrder([
        200,
        {
          data: [
            {
              _id: 'm1',
              message: 'yes',
              direction: 'received',
              type: 'RECEIVED',
              status: 'received',
              sender: '+15550100123',
              createdAt: '2026-12-15T09:30:00.000Z',
              receivedAt: '2026-12-15T09:30:00.000Z',
              device: { _id: 'dev1', name: 'Pixel 8' },
            },
          ],
          meta: { limit: 100 },
        },
      ]),
    sent: () => expect(firstCall().url.searchParams.get('from')).toBe('2026-12-15T09:00:00.000Z'),
  },
]

beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe.each(CASES)('$tool $field', (c) => {
  it.each([
    ['a date alone', '2026-12-15'],
    ['a time without an offset', '2026-12-15T10:00:00'],
    ['a date that does not exist', '2026-02-30T10:00:00Z'],
  ])('refuses %s before any request', async (_label, value) => {
    const result = await tool(c.tool).handler({ ...c.base, [c.field]: value }, {})

    expect(result.isError).toBe(true)
    expect(text(result)).toBe(`${c.lead}${c.field} needs a date, a time and a UTC offset. ${TIME_INPUT_HINT}`)
    expect(text(result)).toContain(
      "Give a full time with the user's UTC offset, such as 2026-12-15T00:00:00+03:00, or a time ending in Z.",
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each<[string, 'zulu' | 'offset']>([
    ['a time ending in Z', 'zulu'],
    ['a time with +03:00', 'offset'],
  ])('accepts %s', async (_label, which) => {
    const value = c[which]
    c.answer()

    const result = await tool(c.tool).handler({ ...c.base, [c.field]: value }, {})

    expect(text(result)).not.toContain(TIME_INPUT_HINT)
    expect(fetchMock).toHaveBeenCalled()
    c.sent(value)
  })

  it.each<[string, 'zulu' | 'offset', string, string]>([
    ['milliseconds and Z', 'zulu', 'Z', '.000Z'],
    ['a fraction of a second and +03:00', 'offset', '+03:00', '.5+03:00'],
  ])('accepts a time with %s', async (_label, which, ending, replacement) => {
    const value = c[which].slice(0, -ending.length) + replacement
    expect(value.endsWith(replacement)).toBe(true)
    c.answer()

    const result = await tool(c.tool).handler({ ...c.base, [c.field]: value }, {})

    expect(text(result)).not.toContain(TIME_INPUT_HINT)
    expect(fetchMock).toHaveBeenCalled()
  })

  it('says in the description that a full time with an offset is needed', () => {
    const shape = tool(c.tool).inputSchema as Record<string, { description?: string }>
    const description = shape[c.field]?.description ?? ''
    expect(description).toContain("A full time with the user's UTC offset")
    expect(description).toContain('A date alone or a time without an offset is refused.')
  })
})

describe('parseIsoTime', () => {
  it.each([
    ['2026-12-15T09:00:00.000Z', Date.UTC(2026, 11, 15, 9, 0, 0, 0)],
    ['2026-12-15T09:00:00.5+03:00', Date.UTC(2026, 11, 15, 6, 0, 0, 500)],
    ['2026-12-15T09:00:00Z', Date.UTC(2026, 11, 15, 9, 0, 0, 0)],
    ['2026-12-15T12:00:00+03:00', Date.UTC(2026, 11, 15, 9, 0, 0, 0)],
  ])('reads %s', (value, ms) => {
    expect(parseIsoTime(value)).toBe(ms)
  })

  it.each(['2026-02-30T10:00:00Z', '2026-12-15', '2026-12-15T10:00:00', 'yesterday'])('refuses %s', (value) => {
    expect(parseIsoTime(value)).toBeUndefined()
  })
})

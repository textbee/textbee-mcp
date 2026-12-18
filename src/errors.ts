import { TextbeeError } from '@textbee/sdk'
import type { Logger, ToolResult } from './types.js'

/** Configuration problem the caller can fix. The message is shown verbatim. */
export class TextbeeConfigError extends Error {
  override name = 'TextbeeConfigError'
}

/**
 * instanceof alone is unreliable when a dependency tree carries two copies of
 * the SDK, so the brand on `name` is checked as well.
 */
export function isTextbeeError(err: unknown): err is TextbeeError {
  if (err instanceof TextbeeError) return true
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { name?: unknown }).name === 'TextbeeError'
  )
}

interface ErrorContext {
  baseUrl: string
  logger: Logger
  /** See BuildOptions.selfHostedConnection. */
  selfHostedConnection?: boolean | undefined
}

const UPDATE_SERVER =
  'Your textbee server does not have this feature yet. Update your textbee server to the ' +
  'latest version, then try again.'

const CLOUD_HOST = 'api.textbee.dev'

function isCloud(baseUrl: string): boolean {
  return URL.canParse(baseUrl) && new URL(baseUrl).hostname === CLOUD_HOST
}

// Node connection errors that come before anything is sent.
const NOT_SENT_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'UND_ERR_CONNECT_TIMEOUT',
])

/**
 * Whether textbee may have done a write that failed: a timeout, a dropped
 * connection, a server error or a 2xx with other data (a proxy's page) can come
 * after it did. A 4xx means it did not, and so does a failed connect.
 */
export function mayHaveApplied(err: unknown): boolean {
  if (isTextbeeError(err)) return err.status >= 500
  if (!(err instanceof Error)) return false
  const code = (err.cause as { code?: unknown } | undefined)?.code
  if (typeof code === 'string' && NOT_SENT_CODES.has(code)) return false
  return ['TimeoutError', 'AbortError', 'TypeError', 'UnexpectedResponseError'].includes(err.name)
}

export function errorResult(err: unknown, ctx: ErrorContext): ToolResult {
  return {
    isError: true,
    content: [{ type: 'text', text: describeError(err, ctx) }],
  }
}

/**
 * The base URL as shown in an error: scheme, host and path only. A host's
 * credential resolver may put a token in the user name or query string.
 */
export function displayBaseUrl(raw: string): string {
  const value = raw.trim()
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`)
    return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, '')}`
  } catch {
    return '(not a valid URL)'
  }
}

function describeError(err: unknown, rawCtx: ErrorContext): string {
  const ctx = { ...rawCtx, baseUrl: displayBaseUrl(rawCtx.baseUrl) }
  if (err instanceof TextbeeConfigError) {
    return err.message
  }

  if (isTextbeeError(err)) {
    return describeApiError(err, ctx)
  }

  if (err instanceof Error && err.name === 'MissingRouteError') {
    return isCloud(ctx.baseUrl)
      ? `textbee returned 404: the API has no ${err.message}.`
      : `${UPDATE_SERVER} Missing: ${err.message}. If the server is up to date, check its address: ${ctx.baseUrl}.`
  }

  if (err instanceof Error && err.name === 'UnexpectedResponseError') {
    if (ctx.selfHostedConnection) {
      return (
        `Your textbee server answered with something other than the expected data: ${err.message} ` +
        `Server: ${ctx.baseUrl}. Check that this address is the textbee API, and that the server is up to date.`
      )
    }
    return (
      `textbee answered with something other than the expected data: ${err.message} ` +
      `Base URL in use: ${ctx.baseUrl}. If self-hosting, check that TEXTBEE_BASE_URL points at the textbee API.`
    )
  }

  // From a host's `fetch`: it refused or failed before the request went out.
  if (err instanceof Error && err.name === 'NotSentError') {
    return `Could not reach your textbee server. ${err.message} Server: ${ctx.baseUrl}. Nothing was sent.`
  }

  if (err instanceof Error) {
    // AbortSignal.timeout rejects fetch with a DOMException named TimeoutError;
    // an explicit abort is named AbortError.
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      if (ctx.selfHostedConnection) {
        return `Your textbee server did not answer in time. Server: ${ctx.baseUrl}. Check that it is running, then try again.`
      }
      return (
        `The request to textbee timed out. The API may be slow or unreachable. ` +
        `Base URL in use: ${ctx.baseUrl}. Try again; raise TEXTBEE_TIMEOUT_MS if this keeps happening.`
      )
    }
    // Global fetch wraps network failures in a TypeError. The SDK does not
    // wrap them further.
    if (err.name === 'TypeError') {
      if (ctx.selfHostedConnection) {
        // The name only: the message may hold the address of the server.
        if (err.cause instanceof Error) ctx.logger.error('connection error:', err.cause.name)
        return (
          `Could not reach your textbee server. Server: ${ctx.baseUrl}. Check that it is running ` +
          'and that its public https address works.'
        )
      }
      return (
        `Could not reach the textbee API. Base URL in use: ${ctx.baseUrl}. ` +
        `Check the network and, if self-hosting, that TEXTBEE_BASE_URL points at your instance.`
      )
    }
  }

  ctx.logger.error(
    'unexpected error:',
    err instanceof Error ? (err.stack ?? err.message) : err,
  )
  return `Unexpected error: ${err instanceof Error ? err.message : String(err)}`
}

/** A limit message from the API without its offer to buy a larger plan. A tool result states facts and does not sell. */
export function withoutUpgradeOffer(message: string): string {
  return message
    .replace(/, upgrade your plan, or /g, ', or ')
    .replace(/\bupgrade your plan or /g, '')
    .replace(/,? or upgrade your plan(?: at https?:\/\/\S+?| to [^.]*)?(?=\.?(?:\s|$))/g, '')
}

function describeApiError(err: TextbeeError, ctx: ErrorContext): string {
  const body =
    typeof err.body === 'object' && err.body !== null
      ? (err.body as Record<string, unknown>)
      : {}

  const who = ctx.selfHostedConnection ? 'Your textbee server' : 'textbee'

  if (err.status === 401 && ctx.selfHostedConnection) {
    return (
      `Your textbee server rejected the API key (401). Server: ${ctx.baseUrl}. The key may be ` +
      'revoked. Connect textbee again in your app with an active key.'
    )
  }

  if (err.status === 401) {
    return (
      `textbee rejected the API key (401). Check that TEXTBEE_API_KEY is a current key ` +
      `from https://textbee.dev/dashboard and has not been revoked. Base URL in use: ${ctx.baseUrl}.`
    )
  }

  if (err.status === 429) {
    // The plan quota carries hasReachedLimit plus the numeric limits; the
    // separate IP throttle carries neither.
    if (body.hasReachedLimit === true) {
      const parts: string[] = [`textbee plan limit reached: ${withoutUpgradeOffer(err.message)}`]
      if (typeof body.dailyRemaining === 'number' && typeof body.dailyLimit === 'number') {
        parts.push(`Remaining today: ${body.dailyRemaining} of ${body.dailyLimit}.`)
      }
      if (typeof body.monthlyRemaining === 'number' && typeof body.monthlyLimit === 'number') {
        parts.push(`Remaining this month: ${body.monthlyRemaining} of ${body.monthlyLimit}.`)
      }
      if (typeof body.bulkSendLimit === 'number') {
        parts.push(`Max recipients per send: ${body.bulkSendLimit}.`)
      }
      parts.push(
        ctx.selfHostedConnection
          ? 'Do not retry this send as it is. The limit is set on your own textbee server.'
          : 'Do not retry this send as it is: it fails again while this limit applies. get_plan_and_usage shows the limits and what is left.',
      )
      return parts.join(' ')
    }
    return (
      `textbee is rate limiting this client (429). This is a request-rate throttle, ` +
      `not a plan limit. Wait a few seconds and retry.`
    )
  }

  if (err.status === 404) {
    return `${who} returned 404: ${err.message}. The id may be wrong, or it may belong to a different account.`
  }

  if (err.status === 400) {
    if (err.message.includes('No enabled device found')) {
      return (
        `${err.message} Call list_devices to see the account's phones, or enable one in the ` +
        `textbee Android app or ${ctx.selfHostedConnection ? 'in the dashboard of your textbee server' : 'at https://textbee.dev/dashboard'}.`
      )
    }
    return `${who} rejected the request (400): ${withoutUpgradeOffer(err.message)}`
  }

  if (err.status >= 500) {
    return (
      `${ctx.selfHostedConnection ? who : 'The textbee API'} returned ${err.status}: ${err.message}. This is a server-side ` +
      `problem; wait a moment and retry. Base URL in use: ${ctx.baseUrl}.`
    )
  }

  return `${ctx.selfHostedConnection ? `${who} answered with an error` : 'textbee API error'} (${err.status}): ${withoutUpgradeOffer(err.message)}`
}

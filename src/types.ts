export interface Logger {
  info: (...args: unknown[]) => void
  warn: (...args: unknown[]) => void
  error: (...args: unknown[]) => void
}

export interface TextContent {
  type: 'text'
  text: string
}

export interface ToolResult {
  content: TextContent[]
  isError?: boolean
}

/**
 * Structural slice of the MCP SDK's RequestHandlerExtra, so no SDK type
 * crosses this package's boundary. The stdio bin ignores most of it; the
 * remote host injects per-request credentials through `authInfo.extra`.
 */
export interface ToolCallContext {
  signal?: AbortSignal | undefined
  sessionId?: string | undefined
  authInfo?:
    | {
        token: string
        clientId?: string | undefined
        extra?: Record<string, unknown> | undefined
      }
    | undefined
  requestInfo?:
    | { headers: Record<string, string | string[] | undefined> }
    | undefined
}

export interface ResolvedCredentials {
  apiKey: string
  baseUrl: string
}

/** Called once per tool call. Must throw when credentials are absent, never fall back. */
export type CredentialResolver = (
  ctx: ToolCallContext,
) => ResolvedCredentials | Promise<ResolvedCredentials>

/** Cross-request duplicate-send store. See createMemorySendDedupe. */
export interface SendDedupe {
  /** Returns the earlier result and its age when an identical send is inside the window. */
  check(key: string): { text: string; ageMs: number } | undefined
  put(key: string, text: string): void
}

/** The part of fetch this package uses. */
export type FetchLike = (url: URL, init: RequestInit) => Promise<Response>

export interface BuildOptions {
  credentials: CredentialResolver
  logger?: Logger | undefined
  serverInfo?: { name?: string; version?: string } | undefined
  /**
   * Name and version of the host app, for example `my-host/1.0.0`. Sent to
   * the textbee API ahead of this package's own name.
   */
  clientName?: string | undefined
  /**
   * Suppress an identical send repeated within the store's window. Intended
   * for the hosted remote, where HTTP clients retry timed-out calls and would
   * double-send. Omit for stdio.
   */
  sendDedupe?: SendDedupe | undefined
  /**
   * Fixed headers added to every request to the textbee API, for example a
   * service header from a hosted server. Set by the host, never from tool
   * input. They go to whatever base URL the credentials resolve to, so a host
   * that sets a secret here must pin the base URL. The API key and client
   * headers cannot be overridden. Omit for stdio.
   */
  requestHeaders?: Record<string, string> | undefined
  /**
   * Set by a host whose API keys belong to connected apps, such as the hosted
   * remote server. Such keys cannot create, start or resume bulk jobs or read
   * webhook deliveries, so those tools are left out and no tool text names
   * them. See CONNECTED_APP_EXCLUDED_TOOLS. Omit for stdio.
   */
  connectedApp?: boolean | undefined
  /**
   * Replaces the global fetch for every request to the textbee API. For a host
   * that lets users name their own server and must check each connection.
   * Redirects arrive as 3xx answers (`redirect: 'manual'`). An error
   * named NotSentError means the request never went out. It must set its own
   * timeout: installFetchTimeout covers only the global fetch. Omit for stdio.
   */
  fetch?: FetchLike | undefined
  /**
   * Set by a hosted server when this connection goes to the user's own textbee
   * server. Error texts then point at the connection in the app, not at
   * environment variables or the textbee cloud. Omit for stdio.
   */
  selfHostedConnection?: boolean | undefined
}

export interface ToolAnnotations {
  readOnlyHint?: boolean
  destructiveHint?: boolean
  idempotentHint?: boolean
  openWorldHint?: boolean
}

export interface TextbeeToolDefinition {
  name: string
  title: string
  description: string
  /** Raw zod shape (field name to validator), or undefined for a no-argument tool. */
  inputSchema: Record<string, unknown> | undefined
  annotations: ToolAnnotations
  handler: (input: unknown, ctx: ToolCallContext) => Promise<ToolResult>
}

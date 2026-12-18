# CLAUDE.md

Project instructions for Claude when working in the textbee-mcp repo.

## What this is

`@textbee/mcp`: a stdio MCP server that lets Claude Desktop, Claude Code, Cursor, and
any MCP client send and read SMS through a textbee.dev account. A thin wrapper over
the textbee API. `src/api.ts` is the only HTTP client: it sends the same headers as
`@textbee/sdk` and throws the SDK's `TextbeeError`, and it adds what the SDK lacks
(host request headers, abort signals, newer routes). The SDK still provides types,
`TextbeeError` and SMS segment counting. There is no code generation.

## Hard rules

- NEVER use em dashes or en dashes anywhere: code, comments, docs, commit messages.
- Branding is lowercase "textbee" / "textbee.dev"; PascalCase identifiers use Textbee.
- Acronyms are words in identifiers: `sendSms`, never `sendSMS`.
- stdout is the MCP JSON-RPC channel. No `console.log` in `src/`; diagnostics go to
  stderr via `stderrLogger`.
- Never log, echo, or embed API key values, phone numbers, or message bodies in errors.
- Nothing throws across the MCP boundary: every handler returns `isError: true` with an
  actionable message via `errorResult`.
- Never expose or document the deprecated device-scoped routes (send or history).
  Agent-facing surfaces show only account-level `POST /gateway/send-sms` and
  `GET /gateway/messages`.
- The library entry (`src/index.ts`) must stay side-effect free: no process globals, no
  transport, no fetch patching. Only `src/bin.ts` touches `process`.
- Tool handlers never close over a process-global API key; credentials come from the
  per-call `CredentialResolver`.
- Webhook signing secrets are printed only once, by `create_webhook` and by
  `update_webhook` with `new_signing_secret`. Every other output masks them.

## Commands

- `pnpm build` compiles to `dist/`.
- `pnpm test` runs vitest (capped at 2 workers).
- `pnpm run typecheck` checks src and tests.
- `pnpm run check:hygiene` enforces the dash, casing, and console.log rules.
- `pnpm inspect` lists the tools through the MCP Inspector CLI.

## Architecture (one bullet per src file)

- `bin.ts` stdio bootstrap: loads env config, installs the fetch timeout, connects.
- `index.ts` library entry, re-exports only.
- `tools.ts` the tool list, the send, read and device tools, `withClient`, and the McpServer factory.
- `api.ts` the HTTP client every tool uses; `requestHeaders` reach every request here.
- `call-env.ts` per-call environment and small result and time helpers.
- `wait.ts` `wait_for_incoming_sms`: polling, back-off, cancellation, result text.
- `number-match.ts` the loose number rule (ending match, 7-digit minimum, sender names exact).
- `message-status.ts`, `usage.ts`, `webhooks.ts`, `templates.ts`, `conversation.ts`,
  `conversations.ts`, `bulk-jobs.ts` one tool family each.
- `config.ts` env parsing, `normalizeBaseUrl`, VERSION, stderr logger.
- `credentials.ts` static (stdio) and authInfo-extra (remote host) credential resolvers.
- `errors.ts` the single error-to-text mapper, including the two distinct 429s.
- `format.ts` message and device rendering; `messageDirection` is the only place that
  reads a message's direction.
- `dedupe.ts` cross-request duplicate-send store for HTTP hosts.
- `fetch-timeout.ts` opt-in process-wide fetch timeout, entrypoints only.

`plugin/` holds the plugin for Claude Code, Codex and Cursor, and `gemini-extension.json` the
Gemini CLI extension. Both use the hosted server and are not in the npm package. They share one
version, apart from the npm version: raise it in every manifest when a skill or manifest changes.
Gemini CLI installs the latest GitHub release, so a change there also needs a release.

## Verification before claiming done

1. `pnpm build` exits 0.
2. `pnpm test`, `pnpm run typecheck`, `pnpm run check:hygiene` all pass.
3. `node -e "import('./dist/index.js').then(()=>console.error('ok'))"` prints ok and
   exits; if it hangs, the library entry gained a side effect.
4. `pnpm inspect` shows exactly 26 tools: send_sms, get_messages, list_devices,
   wait_for_incoming_sms, get_message_status, get_plan_and_usage, list_webhooks,
   create_webhook, update_webhook, list_templates, create_template, update_template,
   delete_template, get_conversation, list_conversations, count_unread_conversations,
   mark_conversation_read, create_bulk_job, start_bulk_job, list_bulk_jobs,
   get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job, get_account_stats,
   list_webhook_deliveries. With `connectedApp: true`, 22: the 4 in
   CONNECTED_APP_EXCLUDED_TOOLS are left out.
5. Keyless `node dist/bin.js` prints one stderr ready line and nothing on stdout.

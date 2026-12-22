# Changelog

## 0.7.1 (2026-12-22)

- `send_sms` no longer says that each SMS segment counts against the quota. textbee counts one message per recipient, also when a long text goes out as several segments.
- Shorter descriptions for `send_sms`, `get_messages`, `wait_for_incoming_sms` and `update_webhook`, so the tool list takes less of the model's context. The tools work as before.

## 0.7.0 (2026-12-18)

- A self-hosted server that is older than a tool now gets a clear answer: "Your textbee server does not have this feature yet. Update your textbee server to the latest version, then try again." Before, some tools said that the id was wrong. `get_plan_and_usage` now returns this as an error.
- New `fetch` build option: a host can check and make the requests itself.
- New `selfHostedConnection` build option: error texts name the connection in the app, not environment variables or the textbee cloud, and text from the server is cleaned and cut before the model reads it.
- An error that comes before a request goes out (the connection was refused, the name does not resolve) no longer says that the SMS may still go out.
- The duplicate-send check counts the same send on two servers as two sends.

## 0.6.3 (2026-12-18)

- Every tool sets `readOnlyHint`, `destructiveHint`, `idempotentHint` and `openWorldHint`. Reads stay inside the account. `send_sms`, `start_bulk_job` and `resume_bulk_job` are marked destructive, because a sent SMS cannot be taken back, so some apps ask before they run.
- `get_plan_and_usage` shows the plan, limits and usage without the price. Limit messages say what the limit is, and no longer suggest an upgrade.
- When `send_sms` times out or gets a server error, the result says that the message may still go out and how to check. Before, it said to try again, which could send the message twice.
- Tool descriptions state more of what a tool does and what follows from it, and fewer orders to the agent.
- New plugin for Claude Code, Codex and Cursor, and an extension for Gemini CLI, in this repository. They connect the hosted server. The plugin adds the skills `send-sms`, `sms-inbox` and `add-sms-to-app`. It is not part of the npm package.

## 0.6.2 (2026-12-18)

- The MCP Registry entry lists the hosted server, `https://mcp.textbee.dev/mcp`, next to the npm package. Apps that read the registry can offer the hosted server with sign-in. The tools do not change.

## 0.6.1 (2026-12-15)

- Every time input refuses a date alone and a time without an offset: `scheduled_at` in `send_sms` and `create_bulk_job`, `from` and `to` in `get_messages` and `list_webhook_deliveries`, `since` in `wait_for_incoming_sms` and `read_at` in `mark_conversation_read`. Before, a date alone was read as UTC midnight. The error tells the agent to send a full time with the user's UTC offset, or a time ending in Z.

## 0.6.0 (2026-12-15)

- `send_sms` waits up to 10 seconds for the phone to send a queued message and reports the result by status, then gives the user a next step. New `wait` input, default true; pass false for many sends in a row. Scheduled sends, and sends to more than 100 recipients, do not wait.
- Conversations: `list_conversations`, `count_unread_conversations` and `mark_conversation_read`.
- Bulk jobs: `create_bulk_job` makes a draft with its recipients and sends nothing. `start_bulk_job` needs the recipient count the user agreed to. `list_bulk_jobs`, `get_bulk_job`, `pause_bulk_job`, `resume_bulk_job` and `cancel_bulk_job` follow and control jobs.
- `get_account_stats` shows the account totals. `get_plan_and_usage` also shows templates in use.
- `list_webhook_deliveries` shows webhook delivery history.
- New `connectedApp` build option, for hosts whose keys belong to connected apps. It leaves out the tools those keys cannot call, listed in `CONNECTED_APP_EXCLUDED_TOOLS`.

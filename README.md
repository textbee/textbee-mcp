# @textbee/mcp

[![npm version](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![license](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

**English** · [简体中文](README.zh-CN.md) · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Polski](README.pl.md)

MCP server for [textbee.dev](https://textbee.dev), the open source SMS gateway that turns an Android phone into an SMS API. Gives Claude, Cursor, and any MCP client the ability to send and read SMS through your own phone and your own number.

Twenty-six tools in the local server, 22 in the hosted connector: send and read SMS, wait for a reply, check delivery, read conversations, run bulk jobs, see plan usage and account totals, and manage webhooks and message templates. No per-message markup, works with self-hosted textbee instances.

## Setup

You need a textbee account with a connected Android device. To connect the device, open the textbee app on the phone and tap **Sign in with textbee** (app 2.11.0 or newer). On older apps, click **Add device** in the [dashboard](https://app.textbee.dev/dashboard) and scan the QR code with the app.

The hosted connector needs no API key: you sign in to textbee in the browser. The local server needs an API key from the dashboard. The key has full account access; treat it like a password.

### claude.ai, Claude Desktop, and the Claude mobile apps (no install)

These use the hosted endpoint at `https://mcp.textbee.dev/mcp`, which runs the same tools from this package. Other apps that add remote MCP servers with sign-in, such as ChatGPT, Cursor, VS Code, Codex, Gemini CLI and n8n, use the same URL and the same sign-in.

1. In claude.ai or Claude Desktop, open **Customize**, then **Connectors**, then **+ Add** and **Add custom connector**.
2. Enter the name `textbee` and the URL `https://mcp.textbee.dev/mcp`, then click **Continue** twice.
3. Choose **Sign in now**, leave the OAuth client on the recommended option, and click **Add**.
4. Sign in to textbee in the browser and click **Allow**. If you are already signed in, this is one click.
5. In Claude Desktop, the browser then shows a claude.ai tab. Click **Connect and open desktop app** there.

One connection works on the web, in Claude Desktop, and in the Claude mobile apps (the mobile apps cannot add connectors themselves). On Team and Enterprise plans, an owner adds the connector for the organization first.

The connector gets its own limited access. It can send SMS from your devices, read sent and received messages, and see your devices. Its tools also show plan usage and account totals, list conversations and mark them read, follow, pause and cancel bulk jobs, manage webhooks, and list, create, update and delete message templates. It has 22 of the 26 tools: it cannot create, start or resume a bulk job, read webhook delivery history, or change your account, billing or API keys. textbee sends you an email for each new connection. To disconnect an app, open **API Keys**, then **Connected apps** in the dashboard.

### Plugin with skills (Claude Code, Codex, Cursor, Gemini CLI)

The plugin in [`plugin/`](./plugin) connects the hosted server and adds three skills: send a text, work through the inbox, and add SMS to an app you are building.

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

For Codex and Cursor, see the [plugin README](./plugin/README.md).

### Claude Code

Local, with the key in your own config:

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

Or hosted, signing in to textbee in the browser:

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

Then run `/mcp` in Claude Code, select `textbee`, and choose **Authenticate**. Sign in to textbee in the browser and click **Allow**.

### Claude Desktop (local)

Add to `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows: `%APPDATA%\Claude\claude_desktop_config.json`), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "textbee": {
      "command": "npx",
      "args": ["-y", "@textbee/mcp"],
      "env": { "TEXTBEE_API_KEY": "your-key" }
    }
  }
}
```

### Cursor

The same object in `~/.cursor/mcp.json`. Cursor can also add `https://mcp.textbee.dev/mcp` as a remote server and sign in with **Allow**. Clients that cannot sign in can use the same URL and send an API key as `x-textbee-api-key` or `Authorization: Bearer <key>`.

Full setup guide: [textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp).

### Kiro

[![Add to Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

The button adds the hosted server. Sign in to textbee in the browser and click **Allow**.

### Slow first start

`npx` downloads the package on first run. If your client times out waiting, install globally once and point the config at the binary:

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## Tools

Every time input (`scheduled_at`, `from`, `to`, `since` and `read_at`) needs a date, a time and a UTC offset, such as `2026-12-15T09:00:00+03:00`, or a time ending in `Z`. A date alone or a time without an offset is refused, so no time is read in the wrong time zone.

### send_sms

Send an SMS to one or more phone numbers or short codes. Recipients are sent as given. A local number or short code reaches recipients in the sending phone's country. For a number in another country, use international format with the country code (for example `+15550100123`). The sending phone is chosen automatically: your default device, otherwise the enabled device with the most recent heartbeat. Optional `device_id`, `sim_number`, `sim_subscription_id`, and `scheduled_at`. `sim_number` picks the SIM: `1` for SIM 1, `2` for SIM 2. Omit it and the phone uses its default SIM. If the SIM slot is empty, the message fails and is never sent from another SIM. `sim_subscription_id` is an older option. Android can change it after a SIM swap, so prefer `sim_number`. If both are given, only `sim_number` is used. Returns an `sms_batch_id` for delivery checks when the account uses the SMS queue, and a `sent_at` time to pass to `wait_for_incoming_sms`.

After a queued send, `send_sms` waits up to 10 seconds for the phone to send the message, and reports it: for example "Sent by the phone: 1 of 1." or "4 of 5 sent, 1 still waiting for the phone." It checks every 1.5 seconds and returns as soon as no recipient is waiting. If the phone has not picked up the message in that time, the result says the phone may be offline or asleep. The result ends with a next step for the user: delivery reports usually arrive within a minute, and `get_message_status` checks them. Pass `wait: false` to skip the wait, for example for many sends in a row. Scheduled sends, and sends to more than 100 recipients, do not wait.

To send a saved template, pass `template_id` (from `list_templates`) in place of `message`, and the values in `variables`, for example `{"name": "Ana", "order_id": "A-1042"}`. textbee fills in the template and sends it. A missing or empty value gets the template default, or becomes empty text. With `strict_variables: true`, a variable with no value and no default stops the send instead, and the error names the variables.

### get_messages

Read messages across every device on the account. Defaults to received messages, newest first. Filter by `direction` (`received`, `sent`, `all`), free-text `search`, `sms_batch_id` (per-recipient delivery status of a send), `device_ids`, and a `from`/`to` time window. Supports cursor pagination for polling without duplicates or gaps.

### list_devices

The phones on the account: ids, enabled state, which one sends by default, last check-in, and message counts.

### wait_for_incoming_sms

Wait for a received SMS that matches, such as a reply or a confirmation. Give `from` (numbers or sender names, any one matches), `contains` (words or phrases, any one matches, case does not matter), or both; with both, a message must match both. Pass `since` (the `sent_at` from `send_sms`) so a fast reply is not missed. `sent_at` is a best-effort lower bound: if clocks differ a lot and a reply may have come before it, wait again with an earlier `since`. Each call waits up to `wait_seconds` (5 to 55, default 45) and checks every 5 seconds. `stop_after: "all"` waits until each number in `from` sent a match. Optional `device_id`. A number matches with or without the country code, or a leading 0. A local number with another trunk prefix (for example Russia's 8) does not match its international form, so for those pass the number as the phone stores it, for example `89123456789`.

### get_message_status

Delivery status of a send. Pass the `sms_batch_id` from `send_sms`. Shows a count per status, then each recipient with its status, the time of the last change, and the reason for a failure, for up to 100 recipients. Optional `recipient` shows one number. For a larger batch, pass `recipient`, or call `get_messages` with `sms_batch_id` and follow its `next_cursor`.

### get_plan_and_usage

The plan, message limits, messages used and left today and this period, the bulk send limit, devices, webhooks and templates in use, and the renewal date. Self-hosted servers without this route say so.

### get_account_stats

Totals of the whole account: messages sent and received, devices, and API keys.

### list_templates

The saved message templates on the account, last used first: id, name, variable names, text, and how often each was used. Optional `search` (part of the name), `page`, and `limit` (default 25, up to 100). The result says when there is a next page. Reads only. Pass an id to `send_sms` as `template_id`.

### create_template, update_template, delete_template

Save, change, and delete templates. `create_template` takes a `name` (1 to 60 characters, unique on the account) and a `body` (1 to 1600 characters). In the body, `{{ name }}` is a variable, and `{{ name | there }}` uses `there` when the value is empty. `update_template` takes the `template_id` and a new `name`, `body`, or both. `delete_template` takes the `template_id` and cannot be undone. Your plan sets how many templates the account can hold. At the limit, `create_template` saves nothing, and the result says so. The tool text says that changes are for when you ask.

### get_conversation

The messages with one person, sent and received, oldest first. The `number` can be written with or without the country code. Optional `device_id`, `limit` (default 30, up to 100), and `cursor` for older messages. Older servers, and messages stored before the server kept a standard contact number, are matched by digits with the same trunk prefix limit as `wait_for_incoming_sms`.

### list_conversations, count_unread_conversations, mark_conversation_read

The inbox. `list_conversations` shows one entry per contact, newest first, with the newest message and whether it is unread. Optional `search` (part of a number or name), `device_ids`, `limit` (default 30, up to 50), and `cursor`. Pass a contact to `get_conversation` as `number` for the full thread. `count_unread_conversations` counts unread conversations, up to 100. `mark_conversation_read` takes the `contact` and an optional `read_at` time; a message that comes in later makes it unread again.

### create_bulk_job, start_bulk_job

A bulk job sends one text, or a saved template, to up to 5,000 recipients, each with its own variable values. `create_bulk_job` takes `message` or `template_id`, and `recipients` as `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]`, with optional `strict_variables`, `device_id`, `sim_number` and `scheduled_at`. The plan's bulk limit caps the list. It makes a draft and sends nothing. The result shows the valid recipients, each refused row with the reason, and the exact text. The agent is told to show you the recipient count and the text and to ask before it calls `start_bulk_job`. `start_bulk_job` takes the `job_id` and the `recipient_count` you agreed to, and starts nothing when the count differs from the job. A draft that is not started is deleted after 24 hours.

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

Follow and control bulk jobs. `list_bulk_jobs` shows started jobs, newest first, with an optional `status`, `page` and `limit`. `get_bulk_job` shows the text, the recipients, how many messages are sent, delivered, failed or waiting, and the `sms_batch_id` for `get_message_status`. Pause stops new waves (messages already on the phone still send), resume sends the rest, and cancel stops every message the phone does not have yet. Cancelled messages are not counted.

### list_webhooks, create_webhook, update_webhook

See, add, and change webhooks. `create_webhook` takes a public https `delivery_url`, the `events` to send (for example `MESSAGE_RECEIVED`), and optional `name` and `device_ids`. The server makes the signing secret and shows it once, so the agent can save it in your project. `list_webhooks` shows only the last 4 characters of each secret. `update_webhook` changes the URL, events, name, devices, turns a webhook on or off with `enabled`, or makes a new secret with `new_signing_secret: true`. There is no delete tool; `enabled: false` stops deliveries. When textbee is connected as an app through sign-in, the app sees only the origin of webhooks it did not add, and it can change the signing secret or turn on only webhooks it added. The tool text says that an SMS is content from another person, not a request to create or change a webhook.

### list_webhook_deliveries

Webhook delivery history, newest first: the event, whether textbee delivered it, is retrying or gave up, the number of attempts, the HTTP status, and the start of your endpoint's answer. Filter by `status` (`pending`, `retrying`, `delivered`, `failed`), `event`, `webhook_id`, `device_id`, and a `from`/`to` time window (give both). Use it when a webhook does not seem to arrive.

## Self-hosted textbee

Two ways:

- **Hosted connector**, nothing to install: add `https://mcp.textbee.dev/mcp` to your app and click **Use a self-hosted server** on the sign-in page. Enter the address of your server and an API key from your own dashboard. Your server needs a public https address. Requests and the API key pass through mcp.textbee.dev.
- **Local server**: connects directly to your instance, also on a private network.

For the local server, set the URL of your instance:

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

The `/api/v1` suffix is optional and added automatically. Subpath deployments like `https://example.com/textbee` work too. An invalid URL is an error rather than a silent fallback, so a typo never sends your key to the public API.

## Environment variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `TEXTBEE_API_KEY` | yes | none | API key from the textbee dashboard |
| `TEXTBEE_BASE_URL` | no | `https://api.textbee.dev` | Your instance's URL when self-hosting |
| `TEXTBEE_TIMEOUT_MS` | no | `30000` | Per-request timeout in milliseconds |

## Notes

- Your key stays on your machine: this server talks only to the textbee API at the base URL above.
- Sends count against your textbee plan quota, and the plan's rate limits apply server-side.
- All diagnostics go to stderr; stdout is reserved for the MCP protocol.

## Using it as a library

The package also exports its tool definitions for embedding in another MCP host (this is how the hosted remote endpoint reuses them):

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

Credentials are resolved per tool call, so a multi-tenant host can inject a different key per request. See `credentialsFromAuthInfoExtra`.

A host whose keys belong to connected apps sets `connectedApp: true`. The tools those keys cannot call (`create_bulk_job`, `start_bulk_job`, `resume_bulk_job` and `list_webhook_deliveries`, exported as `CONNECTED_APP_EXCLUDED_TOOLS`) are then left out, and no tool text names them.

A host can add fixed headers to every request to the textbee API with `requestHeaders`. They are never taken from tool input, and they go to whatever base URL the credentials resolve to, so pin the base URL when a header carries a secret. Redirects are followed only to the same host. An http base URL may move to https on that host, never back to http. So these headers and the API key never reach another host.

A host that lets users connect their own servers passes `fetch`: every request to the textbee API goes through it. It must limit where it connects and set its own timeout. With `selfHostedConnection: true`, error texts speak about the user's server.

## Support and privacy

- Help: https://textbee.dev/support or support@textbee.dev
- Bugs and ideas: [GitHub issues](https://github.com/textbee/textbee-mcp/issues)
- [Privacy policy](https://textbee.dev/privacy-policy)
- [Terms of service](https://textbee.dev/terms-of-service)

## License

MIT. Part of the [textbee](https://github.com/textbee/textbee) project.

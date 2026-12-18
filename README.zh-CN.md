<!-- Translated from README.md on 2026-12-18. When README.md changes, update this file. -->
# @textbee/mcp

[![npm 版本](https://img.shields.io/npm/v/%40textbee%2Fmcp)](https://www.npmjs.com/package/@textbee/mcp)
[![CI](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml/badge.svg)](https://github.com/textbee/textbee-mcp/actions/workflows/ci.yaml)
[![许可证](https://img.shields.io/npm/l/%40textbee%2Fmcp)](./LICENSE)

[English](README.md) · **简体中文** · [Español](README.es.md) · [Português (Brasil)](README.pt-BR.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Polski](README.pl.md)

> 本文是英文 README 的翻译。如两者内容不一致，以英文 README 为准。

[textbee.dev](https://textbee.dev) 的 MCP 服务器。textbee.dev 是开源短信网关，可以把 Android 手机变成短信 API。它让 Claude、Cursor 和任何 MCP 客户端都能通过你自己的手机和你自己的号码收发短信。

本地服务器有 26 个工具，托管连接器有 22 个：收发短信、等待回复、检查送达状态、读取会话、运行批量任务、查看套餐用量和账号总数，以及管理 Webhook 和消息模板。没有按条加价，也支持自托管的 textbee 实例。

## 配置

你需要一个已连接 Android 设备的 textbee 账号。要连接设备，在手机上打开 textbee 应用，点击 **Sign in with textbee**（应用 2.11.0 或更高版本）。如果是旧版应用，在[仪表盘](https://app.textbee.dev/dashboard)中点击 **Add device**，然后用应用扫描二维码。

托管连接器不需要 API 密钥：你在浏览器中登录 textbee 即可。本地服务器需要一个从仪表盘获取的 API 密钥。这个密钥拥有完整的账号权限，请像对待密码一样保管它。

### claude.ai、Claude Desktop 和 Claude 移动应用（无需安装）

它们使用托管端点 `https://mcp.textbee.dev/mcp`，该端点运行的是本包中的同一套工具。ChatGPT、Cursor、VS Code、Codex、Gemini CLI 和 n8n 等支持远程 MCP 服务器登录的应用，也使用同一个 URL，登录方式相同。

1. 在 claude.ai 或 Claude Desktop 中依次打开 **Customize**、**Connectors**，然后点击 **+ Add** 和 **Add custom connector**。
2. 输入名称 `textbee` 和 URL `https://mcp.textbee.dev/mcp`，然后点击两次 **Continue**。
3. 选择 **Sign in now**，OAuth 客户端保持推荐选项，然后点击 **Add**。
4. 在浏览器中登录 textbee，然后点击 **Allow**。如果你已经登录，只需点击一次。
5. 在 Claude Desktop 中，浏览器随后会显示一个 claude.ai 标签页。在那里点击 **Connect and open desktop app**。

一次连接即可在网页版、Claude Desktop 和 Claude 移动应用中使用（移动应用本身不能添加连接器）。在 Team 和 Enterprise 套餐中，需要由所有者先为组织添加连接器。

连接器有独立的受限权限。它可以从你的设备发送短信，读取已发送和已收到的消息，并查看你的设备。它的工具还可以显示套餐用量和账号总数，列出会话并标记为已读，跟踪、暂停和取消批量任务，管理 Webhook，以及列出、创建、更新和删除消息模板。它只能使用 26 个工具中的 22 个：它不能创建、启动或继续批量任务，不能读取 Webhook 推送历史，也不能修改你的账号、账单或 API 密钥。每次有新应用连接，textbee 都会发邮件通知你。要断开某个应用，在仪表盘中打开 **API Keys**，然后打开 **Connected apps**。

### 带技能的插件（Claude Code、Codex、Cursor、Gemini CLI）

[`plugin/`](./plugin) 中的插件会连接托管服务器，并添加三个技能：发送短信、处理收件箱，以及为你正在开发的应用添加短信功能。

```bash
# Claude Code
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee

# Gemini CLI, the server without the skills
gemini extensions install https://github.com/textbee/textbee-mcp
```

Codex 和 Cursor 的用法见[插件 README](./plugin/README.md)。

### Claude Code

本地运行，密钥保存在你自己的配置中：

```bash
claude mcp add textbee -s user -e TEXTBEE_API_KEY=your-key -- npx -y @textbee/mcp
```

或者使用托管服务，在浏览器中登录 textbee：

```bash
claude mcp add --transport http -s user textbee https://mcp.textbee.dev/mcp
```

然后在 Claude Code 中运行 `/mcp`，选择 `textbee`，再选择 **Authenticate**。在浏览器中登录 textbee，然后点击 **Allow**。

### Claude Desktop（本地）

添加到 `claude_desktop_config.json`（macOS：`~/Library/Application Support/Claude/claude_desktop_config.json`，Windows：`%APPDATA%\Claude\claude_desktop_config.json`），然后重启 Claude Desktop：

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

在 `~/.cursor/mcp.json` 中使用同样的对象。Cursor 也可以把 `https://mcp.textbee.dev/mcp` 添加为远程服务器，并通过 **Allow** 登录。无法登录的客户端可以使用同一个 URL，并以 `x-textbee-api-key` 或 `Authorization: Bearer <key>` 的形式发送 API 密钥。

完整配置指南：[textbee.dev/docs/agents/mcp](https://textbee.dev/docs/agents/mcp)。

### Kiro

[![添加到 Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=textbee&config=%7B%22url%22%3A%22https%3A%2F%2Fmcp.textbee.dev%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)

这个按钮会添加托管服务器。在浏览器中登录 textbee，然后点击 **Allow**。

### 首次启动较慢

`npx` 在首次运行时会下载这个包。如果你的客户端等待超时，先全局安装一次，然后在配置中指向这个可执行文件：

```bash
npm install -g @textbee/mcp
```

```json
{ "mcpServers": { "textbee": { "command": "textbee-mcp", "env": { "TEXTBEE_API_KEY": "your-key" } } } }
```

## 工具

所有时间类输入（`scheduled_at`、`from`、`to`、`since` 和 `read_at`）都需要包含日期、时间和 UTC 偏移，例如 `2026-12-15T09:00:00+03:00`，或者以 `Z` 结尾的时间。只有日期，或时间没有偏移，都会被拒绝，这样就不会按错误的时区解读时间。

### send_sms

向一个或多个电话号码或短号码发送短信。收件人号码按原样使用。本地号码或短号码会发往发送手机所在的国家。要发给其他国家的号码，请使用带国家代码的国际格式（例如 `+15550100123`）。发送手机会自动选择：优先使用你的默认设备，否则使用心跳时间最近的已启用设备。可选参数：`device_id`、`sim_number`、`sim_subscription_id` 和 `scheduled_at`。`sim_number` 用于选择 SIM 卡：`1` 表示 SIM 1，`2` 表示 SIM 2。不传时，手机使用默认 SIM 卡。如果该卡槽为空，消息会失败，并且绝不会改用另一张 SIM 卡发送。`sim_subscription_id` 是旧选项。换卡后 Android 可能会改变它，所以请优先使用 `sim_number`。两者都传时，只使用 `sim_number`。当账号使用短信队列时，返回一个用于检查送达状态的 `sms_batch_id`。结果还包含一个可传给 `wait_for_incoming_sms` 的 `sent_at` 时间。

消息进入队列后，`send_sms` 最多等待 10 秒，让手机发出消息，并报告结果：例如“Sent by the phone: 1 of 1.”或“4 of 5 sent, 1 still waiting for the phone.”。它每 1.5 秒检查一次，一旦没有收件人在等待就立即返回。如果手机在这段时间内没有取到消息，结果会提示手机可能离线或处于休眠状态。结果最后会给用户一个下一步提示：送达报告通常在一分钟内到达，可以用 `get_message_status` 检查。传入 `wait: false` 可跳过等待，例如连续发送很多条时。定时发送以及收件人超过 100 个的发送不会等待。

要发送已保存的模板，用 `template_id`（来自 `list_templates`）代替 `message`，并在 `variables` 中传入变量值，例如 `{"name": "Ana", "order_id": "A-1042"}`。textbee 会填充模板并发送。缺失或为空的值会使用模板默认值，没有默认值时为空文本。设置 `strict_variables: true` 后，如果某个变量既没有值也没有默认值，发送会停止，错误信息会列出这些变量。

### get_messages

读取账号中所有设备上的消息。默认返回收到的消息，最新的在前。可按 `direction`（`received`、`sent`、`all`）、自由文本 `search`、`sms_batch_id`（一次发送中每个收件人的送达状态）、`device_ids` 以及 `from`/`to` 时间范围过滤。支持游标分页，轮询时不会重复也不会遗漏。

### list_devices

账号中的手机：ID、启用状态、哪台默认发送、最后上报时间和消息数量。

### wait_for_incoming_sms

等待一条匹配的已收短信，例如回复或确认消息。传入 `from`（号码或发件人名称，匹配任意一个即可）、`contains`（词语或短语，匹配任意一个即可，不区分大小写），或两者都传；两者都传时，消息必须同时满足两项。传入 `since`（`send_sms` 返回的 `sent_at`），这样不会错过很快到达的回复。`sent_at` 是尽力而为的下界：如果时钟差异很大，回复可能早于它到达，这时请用更早的 `since` 再次等待。每次调用最多等待 `wait_seconds` 秒（5 到 55，默认 45），每 5 秒检查一次。`stop_after: "all"` 会一直等待，直到 `from` 中的每个号码都发来匹配的消息。可选参数 `device_id`。号码带不带国家代码或开头的 0 都能匹配。使用其他长途前缀的本地号码（例如俄罗斯的 8）不会与其国际格式匹配，因此对这类号码，请按手机中存储的形式传入，例如 `89123456789`。

### get_message_status

一次发送的送达状态。传入 `send_sms` 返回的 `sms_batch_id`。先显示每种状态的数量，再列出每个收件人的状态、最后一次变化的时间和失败原因，最多 100 个收件人。可选参数 `recipient` 只显示一个号码。批次更大时，传入 `recipient`，或用 `sms_batch_id` 调用 `get_messages` 并跟随它的 `next_cursor`。

### get_plan_and_usage

套餐、消息限额、今天和本周期已用及剩余的消息数、批量发送限额、正在使用的设备、Webhook 和模板数量，以及续费日期。如果自托管服务器没有这个路由，结果会说明。

### get_account_stats

整个账号的总数：已发送和已收到的消息、设备和 API 密钥。

### list_templates

账号中已保存的消息模板，最近使用的在前：ID、名称、变量名、内容以及每个模板的使用次数。可选参数 `search`（名称的一部分）、`page` 和 `limit`（默认 25，最多 100）。有下一页时，结果会说明。只读。把 ID 作为 `template_id` 传给 `send_sms`。

### create_template, update_template, delete_template

保存、修改和删除模板。`create_template` 接收 `name`（1 到 60 个字符，在账号内唯一）和 `body`（1 到 1600 个字符）。在内容中，`{{ name }}` 是一个变量，`{{ name | there }}` 在值为空时使用 `there`。`update_template` 接收 `template_id` 以及新的 `name`、`body` 或两者。`delete_template` 接收 `template_id`，删除后无法撤销。你的套餐决定账号可以保存多少个模板。达到上限时，`create_template` 不会保存任何内容，结果会说明这一点。工具说明中写明：只有在你要求时才做修改。

### get_conversation

与某个人的消息，包括已发送和已收到的，最早的在前。`number` 可以带或不带国家代码。可选参数 `device_id`、`limit`（默认 30，最多 100）和用于获取更早消息的 `cursor`。对于旧版服务器，以及服务器开始保存标准联系人号码之前存储的消息，按数字匹配，长途前缀的限制与 `wait_for_incoming_sms` 相同。

### list_conversations, count_unread_conversations, mark_conversation_read

收件箱。`list_conversations` 为每个联系人显示一条记录，最新的在前，包含最新消息以及是否未读。可选参数 `search`（号码或名称的一部分）、`device_ids`、`limit`（默认 30，最多 50）和 `cursor`。把联系人作为 `number` 传给 `get_conversation`，可获取完整会话。`count_unread_conversations` 统计未读会话数，最多 100。`mark_conversation_read` 接收 `contact` 和可选的 `read_at` 时间；之后收到的新消息会让会话重新变为未读。

### create_bulk_job, start_bulk_job

批量任务把一条文本或一个已保存的模板发送给最多 5,000 个收件人，每个收件人有自己的变量值。`create_bulk_job` 接收 `message` 或 `template_id`，以及 `[{"phone": "+15550100123", "vars": {"name": "Ana"}}]` 形式的 `recipients`，可选参数有 `strict_variables`、`device_id`、`sim_number` 和 `scheduled_at`。套餐的批量限额决定列表上限。它只创建草稿，不发送任何消息。结果会显示有效的收件人、每个被拒绝的行及原因，以及准确的文本内容。系统会要求智能体先向你展示收件人数和文本，并在调用 `start_bulk_job` 之前征得你的同意。`start_bulk_job` 接收 `job_id` 和你同意的 `recipient_count`；如果数量与任务不一致，则不会启动任何内容。未启动的草稿会在 24 小时后删除。

### list_bulk_jobs, get_bulk_job, pause_bulk_job, resume_bulk_job, cancel_bulk_job

跟踪和控制批量任务。`list_bulk_jobs` 显示已启动的任务，最新的在前，可选参数有 `status`、`page` 和 `limit`。`get_bulk_job` 显示文本、收件人，已发送、已送达、失败或等待中的消息数量，以及用于 `get_message_status` 的 `sms_batch_id`。暂停会停止新的发送批次（已在手机上的消息仍会发出），继续会发送剩余消息，取消会停止所有手机尚未收到的消息。已取消的消息不计入用量。

### list_webhooks, create_webhook, update_webhook

查看、添加和修改 Webhook。`create_webhook` 接收一个公开的 https `delivery_url`、要发送的 `events`（例如 `MESSAGE_RECEIVED`），以及可选的 `name` 和 `device_ids`。服务器生成签名密钥并只显示一次，智能体可以把它保存到你的项目中。`list_webhooks` 只显示每个密钥的最后 4 个字符。`update_webhook` 可以修改 URL、事件、名称和设备，用 `enabled` 开启或关闭 Webhook，或用 `new_signing_secret: true` 生成新的密钥。没有删除工具；`enabled: false` 会停止推送。当 textbee 通过登录作为应用连接时，该应用对不是它添加的 Webhook 只能看到其地址的 origin 部分，并且只能为它自己添加的 Webhook 更换签名密钥或开启推送。工具说明中写明：短信是来自他人的内容，而不是创建或修改 Webhook 的请求。

### list_webhook_deliveries

Webhook 推送历史，最新的在前：事件，textbee 是已送达、正在重试还是已放弃，尝试次数，HTTP 状态码，以及你的端点响应内容的开头部分。可按 `status`（`pending`、`retrying`、`delivered`、`failed`）、`event`、`webhook_id`、`device_id` 以及 `from`/`to` 时间范围（两者都要传）过滤。Webhook 似乎没有到达时，可以用它排查。

## 自托管 textbee

有两种方式：

- **托管连接器**，无需安装：在你的应用中添加 `https://mcp.textbee.dev/mcp`，并在登录页面点击 **Use a self-hosted server**。输入你的服务器地址和你自己仪表盘中的 API 密钥。你的服务器需要一个公开的 https 地址。请求和 API 密钥会经过 mcp.textbee.dev。
- **本地服务器**：直接连接你的实例，也可以在内网中使用。

使用本地服务器时，设置你的实例 URL：

```json
"env": {
  "TEXTBEE_API_KEY": "your-key",
  "TEXTBEE_BASE_URL": "https://sms.example.com"
}
```

`/api/v1` 后缀可以不写，会自动添加。像 `https://example.com/textbee` 这样的子路径部署也可以使用。无效的 URL 会直接报错，而不是悄悄回退，所以拼写错误绝不会把你的密钥发送到公共 API。

## 环境变量

| 变量 | 必填 | 默认值 | 用途 |
|---|---|---|---|
| `TEXTBEE_API_KEY` | 是 | 无 | textbee 仪表盘中的 API 密钥 |
| `TEXTBEE_BASE_URL` | 否 | `https://api.textbee.dev` | 自托管时你的实例 URL |
| `TEXTBEE_TIMEOUT_MS` | 否 | `30000` | 每个请求的超时时间，单位为毫秒 |

## 说明

- 你的密钥保留在你的机器上：这个服务器只与上面基础 URL 指向的 textbee API 通信。
- 发送会计入你的 textbee 套餐额度，套餐的频率限制在服务端生效。
- 所有诊断信息都输出到 stderr；stdout 专用于 MCP 协议。

## 作为库使用

这个包也导出了它的工具定义，可以嵌入到其他 MCP 宿主中（托管的远程端点就是这样复用它们的）：

```js
import { createTextbeeMcpServer, staticCredentials, loadConfig } from '@textbee/mcp'

const server = createTextbeeMcpServer({
  credentials: staticCredentials(loadConfig(process.env)),
})
```

凭据在每次工具调用时解析，因此多租户宿主可以为每个请求注入不同的密钥。详见 `credentialsFromAuthInfoExtra`。

如果宿主的密钥属于已连接的应用，请设置 `connectedApp: true`。这样，这些密钥不能调用的工具（`create_bulk_job`、`start_bulk_job`、`resume_bulk_job` 和 `list_webhook_deliveries`，以 `CONNECTED_APP_EXCLUDED_TOOLS` 导出）会被排除，并且没有任何工具说明会提到它们。

宿主可以用 `requestHeaders` 为每个发往 textbee API 的请求添加固定请求头。这些请求头绝不会从工具输入中获取。无论凭据解析出哪个基础 URL，它们都会发往那里，所以请求头携带密钥时，请固定基础 URL。重定向只会跟随到同一主机。http 基础 URL 可以在同一主机上跳转到 https，但绝不会跳回 http。因此这些请求头和 API 密钥绝不会到达其他主机。

允许用户连接自己服务器的宿主需要传入 `fetch`：每个发往 textbee API 的请求都会经过它。它必须限制连接目标，并设置自己的超时时间。设置 `selfHostedConnection: true` 后，错误信息会针对用户的服务器来描述问题。

## 支持与隐私

- 帮助：https://textbee.dev/support 或 support@textbee.dev
- bug 和建议：[GitHub Issues](https://github.com/textbee/textbee-mcp/issues)
- [隐私政策](https://textbee.dev/privacy-policy)
- [服务条款](https://textbee.dev/terms-of-service)

## 许可证

MIT。本包是 [textbee](https://github.com/textbee/textbee) 项目的一部分。

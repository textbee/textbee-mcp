# textbee plugin

Send and read SMS from your own phone number, inside your AI app. [textbee](https://textbee.dev) is an open-source SMS gateway. It sends and receives through an Android phone you own.

The plugin connects the hosted textbee MCP server, `https://mcp.textbee.dev/mcp`, and adds three skills:

| Skill | What it does |
|---|---|
| `send-sms` | Sends a text now or later, uses a saved template, and checks delivery |
| `sms-inbox` | Shows who wrote, sums up what is new, and drafts replies |
| `add-sms-to-app` | Adds sending, receiving and delivery tracking to the code you work on |

## What you need

- A textbee account: https://app.textbee.dev
- An Android phone with the textbee app, connected to the account: https://textbee.dev/docs

## Install

Claude Code:

```bash
claude plugin marketplace add textbee/textbee-mcp
claude plugin install textbee@textbee
```

Then run `/mcp`, select textbee and choose **Authenticate**.

Codex:

```bash
codex plugin marketplace add textbee/textbee-mcp
```

Then open `/plugins` in Codex, install textbee, and start a new session.

Cursor: copy the `plugin` folder of this repository to `~/.cursor/plugins/local/textbee`, then run **Developer: Reload Window**.

Gemini CLI (the MCP server without the skills, it asks you to sign in on the first connect):

```bash
gemini extensions install https://github.com/textbee/textbee-mcp
```

To sign in, your app opens textbee in the browser. Sign in there and click **Allow**. No API key is needed.

## Try it

- "Text +15550100123 that I am running ten minutes late."
- "Show my unread texts and draft replies."
- "Send a text when an order ships, and store the replies."

## What the app can do

A connected app can send SMS, read sent and received messages, see your devices and usage, and manage templates and webhooks. It cannot change your account, billing or API keys. To disconnect, open **API Keys**, then **Connected apps** in the dashboard. Webhooks that the app added keep running until you delete them under **Webhooks**.

Messages go through textbee to your phone, and your carrier sends them. Text only people who expect to hear from you.

## Help

- Guide: https://textbee.dev/docs/agents/mcp
- Support: https://textbee.dev/support
- Privacy policy: https://textbee.dev/privacy-policy

---
name: add-sms-to-app
description: "Add SMS to a codebase with textbee: send, receive by webhook, track delivery. Use when the user builds an app that sends or gets texts."
---

# Add SMS to an app with textbee

textbee is an open-source SMS gateway. It sends and receives through an Android phone the user owns. The app calls a REST API, or an SDK.

## Before the code

- The user needs a textbee account with a connected device, and an API key from https://app.textbee.dev/dashboard.
- Keep the key on the server in `TEXTBEE_API_KEY`. Never put it in client code or in git, and never print it.
- Self-hosted: the base URL is the user's own server. The default is `https://api.textbee.dev/api/v1`.

## Send

JavaScript (`npm install @textbee/sdk`):

```js
import { Textbee } from '@textbee/sdk'

const textbee = new Textbee({ apiKey: process.env.TEXTBEE_API_KEY })

await textbee.sendSms({
  recipients: ['+15550100123'],
  message: 'Your order is ready',
  idempotencyKey: `order-ready-${order.id}`,
})
```

Python (`pip install textbee`):

```python
import os
from textbee import Textbee

textbee = Textbee(api_key=os.environ["TEXTBEE_API_KEY"])

textbee.send_sms(
    recipients=["+15550100123"],
    message="Your order is ready",
    idempotency_key=f"order-ready-{order_id}",
)
```

Any other language:

```bash
curl -X POST https://api.textbee.dev/api/v1/gateway/send-sms \
  -H "x-api-key: $TEXTBEE_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-ready-1042" \
  -d '{"recipients": ["+15550100123"], "message": "Your order is ready"}'
```

- Set an idempotency key on every send that can be retried. The same key with the same request sends once in 24 hours.
- Send from a background job, not inside a page request.
- On HTTP 429 with `hasReachedLimit: true`, do not retry. Without it, wait and try again.
- Use `scheduledAt` (`scheduled_at` in Python) to send up to 72 hours later. For a longer wait, keep the job in your own scheduler.

## Receive

1. Create a webhook with the event `MESSAGE_RECEIVED`: with the `create_webhook` tool, in the dashboard, or with the API. The URL must be public HTTPS. A tunnel works for local tests.
2. Store the signing secret in `TEXTBEE_WEBHOOK_SECRET`.
3. Check the signature on the raw body, before any JSON parsing:

```js
import express from 'express'
import { verifyWebhookRequest } from '@textbee/sdk'

const app = express()

app.post('/webhooks/textbee', express.raw({ type: 'application/json' }), async (req, res) => {
  const valid = await verifyWebhookRequest({
    payload: req.body,
    headers: req.headers,
    signingSecret: process.env.TEXTBEE_WEBHOOK_SECRET,
  })
  if (!valid) return res.status(401).end()

  const event = JSON.parse(req.body.toString('utf8'))
  res.status(200).end()
  // event.webhookEvent, event.sender, event.message, event.idempotencyKey
})
```

Python has the same check in `verify_webhook_request`. Other languages: the header `X-Textbee-Signature` is `t=<unix seconds>,v1=<hex>`, where `v1` is the HMAC-SHA256 of `<t>.<raw body>`. Compare in constant time, and refuse a `t` more than 5 minutes away.

- Answer with a 2xx fast, and do slow work in a job.
- A retry keeps its `idempotencyKey`. Store it and skip the ones you have seen.
- Honor STOP and similar replies before the next send to that number.

## Track delivery

Add `MESSAGE_SENT`, `MESSAGE_DELIVERED` and `MESSAGE_FAILED` to the webhook, or read `GET /gateway/messages?smsBatchId=<id>` with the batch id from the send. Not every carrier reports delivery, so do not treat a missing report as a failure.

## Test

Send one message to the user's own number, after they say yes. Then reply from that phone and check that the webhook gets it.

## Docs

- API reference: https://textbee.dev/docs/api-reference
- Sending: https://textbee.dev/docs/sending-sms/sending-sms
- Webhooks: https://textbee.dev/docs/webhooks
- Event payloads: https://textbee.dev/docs/webhooks/events

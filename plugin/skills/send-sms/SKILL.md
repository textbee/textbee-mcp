---
name: send-sms
description: Send an SMS from the user's own number with textbee, now or later, and check delivery. Use when the user asks to text someone or asks if a text arrived.
---

# Send an SMS

textbee sends SMS through an Android phone the user owns, from the user's own number. Use the textbee tools.

## Steps

1. **Get the recipient and the text.** Take the number as the user wrote it. A local number works in the country of the sending phone. For another country, the number needs the country code, such as `+15550100123`. If the user gave a name and no number, ask for the number.
2. **Show the final text and the recipient** before the first send, unless the user already gave both word for word. A sent SMS cannot be taken back.
3. **Send once** with `send_sms`. Leave out `device_id`: textbee picks the phone.
4. **Report what the result says.** It shows if the phone sent the message, and gives the next step.
5. **Check delivery** with `get_message_status` and the `sms_batch_id` when the user wants to know if it arrived. Carrier reports usually come within a minute. Some carriers never send one, so "sent" can be the last status.

## Options

| The user wants | Do this |
|---|---|
| Send later | Pass `scheduled_at` with a date, a time and a UTC offset, such as `2026-12-20T09:00:00+01:00`, up to 72 hours ahead. Ask for the time zone if it is not clear. |
| A saved text | Find it with `list_templates`. Pass `template_id` and a value for each variable in `variables`, with `strict_variables: true` so no gap goes out. |
| The second SIM | Pass `sim_number: 2`. |
| A certain phone | Get the id from `list_devices` and pass `device_id`. |
| Wait for the answer | Call `wait_for_incoming_sms` with `from` set to the number and `since` set to the `sent_at` of the send. |

## When a send fails

- A timeout does not mean that nothing was sent. Look with `get_messages` and `direction: "sent"` before any second try.
- "No enabled device": the user opens the textbee app on the phone and turns the device on. `list_devices` shows when each phone last checked in.
- "Waiting for the phone": the phone can be offline or asleep. The message goes out when it is back. Do not send it again.
- "Limit reached": tell the user, and stop. `get_plan_and_usage` shows when the limit resets.
- More help: https://textbee.dev/docs/troubleshooting/messages-not-sending

Send only to people who expect a message from the user.

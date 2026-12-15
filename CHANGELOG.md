# Changelog

## 0.6.0 (2026-12-15)

- `send_sms` waits up to 10 seconds for the phone to send a queued message and reports the result by status, then gives the user a next step. New `wait` input, default true; pass false for many sends in a row. Scheduled sends, and sends to more than 100 recipients, do not wait.
- Conversations: `list_conversations`, `count_unread_conversations` and `mark_conversation_read`.
- Bulk jobs: `create_bulk_job` makes a draft with its recipients and sends nothing. `start_bulk_job` needs the recipient count the user agreed to. `list_bulk_jobs`, `get_bulk_job`, `pause_bulk_job`, `resume_bulk_job` and `cancel_bulk_job` follow and control jobs.
- `get_account_stats` shows the account totals. `get_plan_and_usage` also shows templates in use.
- `list_webhook_deliveries` shows webhook delivery history.
- New `connectedApp` build option, for hosts whose keys belong to connected apps. It leaves out the tools those keys cannot call, listed in `CONNECTED_APP_EXCLUDED_TOOLS`.

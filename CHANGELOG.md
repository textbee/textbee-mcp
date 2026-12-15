# Changelog

## Unreleased

- Conversations: `list_conversations`, `count_unread_conversations` and `mark_conversation_read`.
- Bulk jobs: `create_bulk_job` makes a draft with its recipients and sends nothing. `start_bulk_job` needs the recipient count the user agreed to. `list_bulk_jobs`, `get_bulk_job`, `pause_bulk_job`, `resume_bulk_job` and `cancel_bulk_job` follow and control jobs.
- `get_account_stats` shows the account totals. `get_plan_and_usage` also shows templates in use.
- `list_webhook_deliveries` shows webhook delivery history.
- New `connectedApp` build option, for hosts whose keys belong to connected apps. It leaves out the tools those keys cannot call, listed in `CONNECTED_APP_EXCLUDED_TOOLS`.

# Connect Make, Google Sheets and Gmail

Use an existing Google account and a Make scenario. Keep the Sheet private and use an email address you control as the first approved recipient.

1. Create a Sheet tab called Reports with columns `request_id`, `submitted_at`, `email`, `role`, `score`, `consent`, `status`.
2. Create a Make scenario starting with Webhooks → Custom webhook. Enable API key authentication and create a key. Keep the webhook URL and key private. Set the schedule to Immediately. Leave Process data in order off because Make does not support the Webhook response module in sequential mode. Enable Keep data confidential.
3. Define the incoming shape below. Filter out requests without consent or a request ID, and require an integer score from 0 through 100. Use a filter to restrict the recipient to addresses you control.
4. Add Google Sheets → Add a Row directly after the webhook. Map the fields below and write `pending` as the status. Use raw input mode where available. Keep the returned row number for the update. The app atomically claims each request ID in Redis before invoking Make, so no separate Sheet lookup is needed.
5. Use Gmail → Send an Email. Map **To** to `recipient`. Use the fixed subject `CareerMatch AI report`. Send `email_text` as plain text. If it uses Raw HTML, map the server-escaped `email_html` field instead.
6. Update the original row to `sent`, then add Webhooks → Webhook response with status 200, header `Content-Type: application/json`, and body `{"status":"sent","request_id":"<mapped request_id>"}`. The app rejects an already claimed report before calling Make. On a failure, return a non-200 response and mark the pending row `failed` if possible.
7. Add the following Production variables in Vercel and redeploy. Leave delivery unconfigured until the scenario is ready.

| Variable | Value |
|---|---|
| MAKE_WEBHOOK_URL | The generated HTTPS Make webhook URL |
| MAKE_WEBHOOK_SECRET | The webhook authentication key |
| REPORT_SIGNING_SECRET | A unique random secret of at least 32 characters, independent of the webhook key |
| DEMO_EMAIL_ALLOWLIST | Comma-separated approved addresses |

## Incoming fields

| Field | Use |
|---|---|
| request_id | Unique request identifier and Sheet lookup key |
| submitted_at | ISO timestamp |
| recipient | Gmail recipient |
| sheet_email | Email value for the Sheet |
| sheet_role | Role value for the Sheet |
| score | Numeric compatibility estimate |
| consent | Must be true |
| email_text | Server-generated plain-text report |
| email_html | HTML-escaped report for the Gmail Raw HTML body |

The app submits a request once per signed report and caps requests to three per recipient per UTC day. Tokens expire after 15 minutes. No raw resume or job description is added to the webhook payload. If Vercel times out or Make returns an unexpected response, check Make history, the Sheet row and Gmail before starting a fresh report. The app keeps its duplicate lock because Gmail may already have delivered. Disable storage of webhook payloads in Make where supported and restrict access to the Sheet and Gmail connection.

## End-to-end verification

1. Use a fictional resume and job description that differ from the built-in sample and run live analysis.
2. Enter the approved address, check consent, and send. Verify Vercel shows confirmation only after Make returns the matching receipt.
3. Verify the Gmail message and one Sheet row with the same request ID and status `sent`.
4. Verify missing consent is rejected, unapproved recipients are rejected, and resubmission of the same token does not send a second email.

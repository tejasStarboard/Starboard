# Outlook ingest

## Layers

Mailbox connect, fetch, subscribe, and later send belong on a template `MailboxPort`. Outlook and Gmail are adapters on that port, the same way Resend is an adapter on `EmailPort`.

Starboard owns email-sync-svc, stored freight mail, Jev classify, extract schema, CRM resolve, and quote create.

`modules/email` stays outbound Resend. It is not the forwarder’s inbox.

## Job

A customer emails the forwarder. Starboard stores the mail, decides whether it is a quote request, attaches a CRM customer, and creates a draft quote. Other mail stays on the desk so an operator can convert a miss.

Vendor rate-request mail is a later chapter.

## Slice

In this slice:

- Template mailbox port, Outlook as the first adapter
- Connect Outlook, subscribe the inbox, receive webhooks
- Store every inbound message
- Classify quote vs other
- Quote mail resolves or creates the CRM customer, then creates a filled draft
- Non-quotes stay stored. The quote desk can convert them

Later:

- Gmail adapter
- Outlook add-in and Gmail extension
- Send quote replies and vendor RFRs from the connected mailbox
- Shared mailboxes

## Target flow

```mermaid
flowchart TD
  settings[Settings Email Agent]
  outlook[Outlook Graph]
  webhook[Public webhook and OAuth callback]
  sync[email-sync-svc]
  port[MailboxPort]
  store[email_sync.email_messages]
  classify[Jev classify]
  extract[AiPort extract]
  crm[crm-svc match or create]
  quotes[quotes-svc internal RFQ]
  desk[Quote desk inbox]

  settings --> sync
  outlook --> webhook
  webhook --> sync
  sync --> port
  port --> outlook
  sync --> store
  store --> classify
  classify -->|quote| extract
  extract --> crm
  crm --> quotes
  classify -->|other| desk
  desk -->|Create quote| extract
```

## Port

New template module `modules/mailbox`, same shape as `modules/fx`.

Normalized message: provider id, conversation id, RFC 5322 Message-ID, subject, from, recipients, received time, text body, attachment metadata.

This slice needs connect, token refresh, inbox subscribe and renew, notification parse, fetch message and attachment, and delta catch-up.

Send stays off the port until quote reply and RFR work.

Outlook adapter:

- Delegated OAuth on `login.microsoftonline.com/common`
- Scopes: `offline_access`, `User.Read`, `Mail.Read`
- Inbox subscription, signed `clientState`, about 47 hour expiry
- Refresh tokens in Vault. Mailbox rows keep a vault path

## Store

Starboard `email-sync-svc` and `email_sync` tables:

- Mailbox: vault path, subscription, expiry, delta cursor, `needs_reauth`. Unique `(org_id, provider, email_address)`
- Message: conversation id, RFC id, body, classification, reason, confidence, attachments, CRM account and contact ids

Classification never deletes the row. Duplicate webhook is idempotent on `(mailbox_id, provider_message_id)`.

On connect, seed the delta cursor at now. Do not dump historical mail.

## Gateway

Today `/api/v1/emails` is fully public. Split the template mount:

- Public: webhook and OAuth callback
- Session and org: mailbox list, connect, disconnect, inbox, message detail, convert

## CRM

CRM owns customer identity. Quotes keep snapshots. Freight match rules live in Starboard crm-svc and the CRM pack.

Match order:

1. Exact contact email
2. Business sender domain on account `emailDomain`. Skip freemail and the connected mailbox domain
3. Extracted company name, only when domain search found no one

Rules:

- Header `from` is the sender
- Resolve only after the message is a quote, including manual convert
- Unknown sender with a usable name: create customer account and contact
- Near-miss name: stamp snapshots, set `needs_attention`, let the operator pick the account
- Write a CRM email activity on a successful resolve

## Classify and extract

1. Fetch and store the real message
2. Cheap gates: bounce, auto-reply, mail from the connected mailbox itself
3. If the conversation already has a quote, mark other
4. Starboard Jev client classifies the body. Mint only `customer_rate_request` above a measured bar
5. Template AiPort extract fills company, incoterm, lanes, cargo
6. CRM ensure
7. `POST /internal/rfqs` with lanes, cargo, customer ids, and status

If Jev is missing or fails, leave the message `pending`. Do not invent a quote.

If classification succeeds and the generative key is missing, still create the quote from sender, subject, and CRM customer, set `needs_attention`, and leave lanes for the operator.

Incomplete extract still creates the draft as `needs_attention`.

## Desk

Quotes inbox at `/quotes/inbox` lists stored mail with no quote. Open the body. Create quote runs the same extract path with classification forced to quote.

Settings Email Agent: connect Outlook, show status, disconnect.

## Operator setup for a live pass

1. Entra app with redirect `/api/v1/emails/oauth/outlook/callback`
2. `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `EMAIL_SYNC_PUBLIC_URL`, `QUOTES_INTERNAL_TOKEN`, `CRM_INTERNAL_TOKEN`, `JEV_API_KEY`, `AI_GATEWAY_API_KEY`
3. Public HTTPS URL Graph can reach
4. Connect Outlook, send a known-customer rate request, send an unknown sender, send unrelated mail, convert the miss

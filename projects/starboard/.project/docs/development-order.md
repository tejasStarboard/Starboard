# Development order

Build the quoting loop first. Price it next. Close send after that. Leave later desks until the loop works.

Template work lands first when Starboard depends on it. Product work stays in `projects/starboard`.

## Sequence

```mermaid
flowchart TD
  ai[SB-2 SB-3 template AI port]
  mail[SB-4 SB-5 mailbox port and Outlook connect]
  crm[SB-6 CRM resolve]
  ingest[SB-7 SB-8 SB-9 ingest desk worker]
  rates[SB-10 SB-11 rate sheets]
  charges[SB-12 LCL and air charges]
  book[SB-13 extension booking]
  send[SB-14 SB-15 PDF and mailbox send]
  rfr[SB-16 vendor RFR]
  clients[SB-17 SB-18 add-in Gmail]
  later[SB-19 SB-20 later surfaces]

  ai --> ingest
  mail --> ingest
  crm --> ingest
  ingest --> rates
  rates --> charges
  charges --> send
  book --> send
  send --> rfr
  rfr --> clients
  clients --> later
```

## Waves

### Wave 1 — Template model platform

Strengthen the template AiPort first. Starboard extract depends on structured output. Jev stays a Starboard client in the ingest tickets.

### Wave 2 — Outlook quoting

Template mailbox port can start beside the AI port. Starboard connect, classification, CRM, quote create, inbox, and the worker finish the slice.

Done when: connect Outlook, a customer rate request becomes a CRM-linked draft, other mail stays on the inbox, and convert creates one quote.

### Wave 3 — Price the quote

Rate-sheet ingest and amendments on Starboard `contract-svc`. Then LCL and air charges. Extension booking can proceed in parallel with rate sheets.

Done when: an operator can upload a sheet, review it, search those rates on a quote, and book a spot offer from the extension.

### Wave 4 — Close the loop

Real PDF, then send the quote from the connected Outlook mailbox through MailboxPort.

### Wave 5 — Vendor mail and in-mail desks

RFR send and reply match. Then Outlook add-in and Gmail.

### Wave 6 — Later

Public API, analytics, billing, network, OS, Legolas, leftover settings.

## Parallel work

- SB-2 and SB-4 can start together
- SB-13 can run beside wave 3
- Do not start add-in, Gmail, RFR, or Legolas before the Outlook ingest slice stores real mail and creates real quotes
- Template changes must keep Pathology Lab and a future product able to boot

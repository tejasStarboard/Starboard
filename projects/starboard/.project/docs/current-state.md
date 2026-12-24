# Current state

`PRODUCT.md` still describes CRM as an empty state. That file is stale. CRM is a working Starboard desk.

The template already runs: gateway, auth, flags, console, kernels, shell, and ports. Starboard is the product using them.

## Working Starboard desks

- Quote list, board, detail, lanes, FCL charges, contract rate search, spot rates via the extension, history, send status, revise, outcome, booking request
- Contract desk: create a rate contract, add lanes by hand, search rates
- CRM desk: accounts, contacts, pipeline, sourcing rate requests
- Booking records and carrier booking forms
- Templates
- Geodata catalog and places
- Carrier credential settings
- Spot Rates extension for FCL search on five carriers

## Weak or stub

| Surface                                                           | Layer          | What happens today                                                                       |
| ----------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------- |
| email-sync-svc                                                    | Starboard      | Graph handshake works. Extract invents a subject and always creates an empty email quote |
| Gateway `/api/v1/emails`                                          | template mount | Entire mount is public                                                                   |
| Settings Email Agent                                              | Starboard      | Empty “not ready” page                                                                   |
| modules/ai                                                        | template       | AI SDK 5. Port leaks `LanguageModel` and `streamText`. Text only                         |
| Gateway `/ai/chat`                                                | template       | Stub, or `model_not_wired`                                                               |
| quotes-svc send                                                   | Starboard      | Changes status. Does not mail the customer                                               |
| Quote PDF                                                         | Starboard      | Writes stub PDF bytes                                                                    |
| browser-worker                                                    | Starboard      | Registers no product workflows                                                           |
| LCL and air charges                                               | Starboard      | Dialogs say charge entry is not implemented                                              |
| network-svc                                                       | Starboard      | In-memory fixture offers                                                                 |
| public-api-svc, os-svc, billing-svc, analytics-svc, companion-svc | Starboard      | Health or echo                                                                           |
| outlook-addin, gmail-extension                                    | Starboard      | Package stubs                                                                            |
| Internal RFQ create                                               | Starboard      | Accepts subject and customer snapshots. No lanes, cargo, or `customerCompanyId`          |
| Quote desk save                                                   | Starboard      | Form and save payload omit `customerEmailSnapshot`                                       |

## What Starboard-2 still does that this product does not

- Live Outlook and Gmail ingest
- Quote vs other classification
- CRM match or create from the sender
- Rate-sheet upload, parse, review, commit, amendment
- Send quote mail from the connected inbox
- Real quote PDF
- Vendor rate-request mail
- Outlook add-in and Gmail extension as the in-mail desk
- Analytics, product billing, network marketplace, OS
- Public quotes and rate API

Spot search and booking stay on the extension. Companion stays out.

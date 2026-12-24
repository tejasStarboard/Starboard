# Services and workers

Sort work by owner. Put only long work on a worker. Do not rebuild Foundry as one kitchen-sink process.

Template workers do not exist as product fleets. Starboard workers run Starboard jobs through template JobsPort.

## Owner rule

A person uploads, reviews, searches, or sends on a Starboard service. A Starboard worker parses a file, catches up a mailbox, renders a PDF, or renews a subscription.

One Starboard worker can register several workflows. Each workflow still belongs to the service that owns the data.

## Spot, booking, Companion

Starboard-2 Foundry ran carrier browsers: spot search, booking, session keepers, precache, public-API spot, WebCargo, Truxweb.

This product already has `spotrates-extension` for FCL search on Maersk, MSC, Hapag-Lloyd, ONE, and OOCL. Booking belongs on that extension. Companion was a fallback when Foundry search failed. Both Foundry spot and Companion stay out.

CMA, air, and trucking are not in the extension catalog yet. Add them there if Starboard needs them.

## Rate contracts

Needed. This is the missing half of Rate Management.

Today the contract desk stores lanes by hand and searches them. There is no upload.

Owner: Starboard `contract-svc`, on the catalog kernel.

- Upload record, review draft, commit, live contract
- Worker parses the file into the same lane shape
- An amendment is a new upload against an existing contract: review the delta, then merge or replace lanes
- Delete, revert, cartage polygon upgrade, and geo checks are ingest hygiene on the same owner

Quotes only read committed rates.

## CRM search

CRM ES reconcile is not a current job.

Starboard-2 kept a second Elasticsearch copy of companies and reconciled it nightly. This CRM desk searches Postgres with `ILIKE`. Template `SearchPort` exists on the gateway. CRM does not index or query it.

Keep Postgres search until the list is slow or needs fuzzy match. If that day comes, index on write through `SearchPort`. Add a reconcile job only after Elasticsearch is the search source.

## Legolas fills

Different job from rate-sheet ingest. A spreadsheet comes in both times. The direction is opposite.

- Rate-sheet ingest: vendor sheet in, buy rates stored
- Legolas: customer RFP workbook in, prices written out into the customer’s columns from rates already stored

Starboard-2 ran the long fill on Foundry. Here it is a later Starboard quotes/RFP desk. It needs committed contract rates first.

## What still needs a home

| Job                             | Owner                                            | Worker?                  |
| ------------------------------- | ------------------------------------------------ | ------------------------ |
| Outlook ingest                  | Starboard email-sync-svc on template MailboxPort | extract, catch-up, renew |
| Classify and extract            | Starboard Jev plus template AiPort               | yes, as part of extract  |
| CRM resolve                     | Starboard crm-svc                                | no                       |
| Create quote from mail          | Starboard quotes-svc                             | no                       |
| Rate-sheet ingest and amendment | Starboard contract-svc                           | parse                    |
| Quote send from mailbox         | quotes-svc plus MailboxPort send                 | optional                 |
| Real quote PDF                  | quotes-svc and templates                         | yes                      |
| Vendor RFR                      | quotes-svc, crm-svc, mailbox send                | send and reply match     |
| Outlook add-in, Gmail           | Starboard clients plus MailboxPort               | no                       |
| LCL and air charges             | quotes-svc and quotes-mfe                        | no                       |
| Extension booking               | spotrates-extension                              | no                       |
| Public contract-rate API        | public-api-svc reading contract-svc              | no                       |
| Analytics, billing, network, OS | those remotes and services                       | later                    |

## Skip

- Companion
- Foundry scrapers, precache, Maersk session keeper, public-API spot through a server browser
- CRM ES reconcile
- Rate-choice training, auto-margin retrains, freight index, carrier-variant miner
- Gimli, OS, CargoWise, Legolas until those desks exist

## Later product surfaces

- Vendor RFR
- Outlook add-in and Gmail
- Analytics, billing, network
- Remaining empty settings pages

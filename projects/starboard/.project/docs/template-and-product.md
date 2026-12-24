# Template and product

## Two layers

This repository is an industry-agnostic and product-agnostic template. Starboard is one product built inside it.

The template supplies ports, adapters, kernels, chrome, gateway, auth, and the console. A product supplies remotes, domain services, workers, and industry packs.

Starboard is the product in this workspace.

## Template

These stay at the repo root and must stay usable by any product:

| Folder              | Role                                                                               |
| ------------------- | ---------------------------------------------------------------------------------- |
| `modules/`          | Ports and adapters: AI, email send, jobs, storage, search, vault, auth, db, config |
| `internals/`        | UI kit, product shell, shell kit, Module Federation, API client                    |
| `platform/`         | Gateway, auth, feature flags                                                       |
| `console/`          | Superadmin host and remotes                                                        |
| `domains/quotes`    | Quoting kernel (`@workspace/quotes-kernel`)                                        |
| `domains/bookings`  | Booking kernel                                                                     |
| `domains/catalog`   | Catalog kernel                                                                     |
| `domains/crm`       | CRM kernel                                                                         |
| `domains/documents` | Document kernel                                                                    |

Template code has no freight words: no FCL, UN/LOCODE, Outlook classify, Jev, or carrier portals.

## Starboard product

Starboard lives in `projects/starboard/`:

| Folder      | Role                                                                   |
| ----------- | ---------------------------------------------------------------------- |
| `product/`  | Shell, remotes, spot-rates extension, add-in and Gmail stubs           |
| `services/` | quotes, contracts, CRM, bookings, geodata, email-sync, and stub desks  |
| `workers/`  | browser-worker, geodata-worker                                         |
| `domains/`  | Freight packs on the kernels: quotes, bookings, contract, CRM, geodata |

Starboard packs own freight meaning in `details` and product tables. Kernels own the generic quote, booking, catalog, and CRM spine.

## Placement rules

1. A new port or adapter that another product could use goes in `modules/`.
2. Freight classify, extract schemas, UN/LOCODE, carrier search, and Jev stay in Starboard.
3. Gateway and console stay template. Starboard only adds mounts and env for its services.
4. Product remotes import `@workspace/ui`, `@workspace/product-shell`, and template ports. They do not fork chrome.
5. `APP_PROFILE=starboard` may fill provider defaults. The template default stays `template`.
6. Do not put Starboard workflow meaning into `modules/ai`, `modules/jobs`, or `modules/email`.

## Where the planned work lands

| Work                                                    | Template                                          | Starboard                                            |
| ------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------- |
| Strong AiPort, AI SDK 7, `@workspace/ai-react`          | `modules/ai`, `modules/ai-react`, gateway `/ai/*` | Call the port from email-sync and later desks        |
| MailboxPort, memory adapter, Outlook and Gmail adapters | `modules/mailbox`                                 | email-sync-svc connect, store, webhook               |
| Outbound Resend                                         | `modules/email` stays send-only                   | Quote send uses mailbox send, not Resend             |
| Jev classify client                                     | none                                              | Starboard client used by email-sync                  |
| Freight extract schema                                  | none                                              | Starboard quotes pack and email-sync                 |
| CRM resolve                                             | CRM kernel stays generic                          | crm-svc freight match, `emailDomain` in pack details |
| JobsPort / DBOS                                         | `modules/jobs`                                    | browser-worker registers Starboard workflows         |
| Rate-sheet ingest                                       | catalog kernel                                    | contract-svc and contract pack                       |
| Spot search and booking                                 | none                                              | spotrates-extension                                  |

## What “this repo is the refactor” means

Starboard-2 is the live Starboard product. This monorepo is the template plus the Starboard product rebuild. The rebuild uses the template. It does not turn the template into Starboard.

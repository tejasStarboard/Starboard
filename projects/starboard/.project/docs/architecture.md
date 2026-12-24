# Architecture

Starboard runs on the shared template. Pathology Lab uses the same gateway, auth, kernels, and shell pattern.

## Shape

```mermaid
flowchart TD
  template[Template modules internals platform]
  shell[Starboard shell]
  remotes[Starboard remotes]
  gateway[Gateway]
  services[Starboard services]
  worker[Starboard worker]
  ports[Template ports]

  template --> shell
  template --> gateway
  template --> ports
  shell --> remotes
  remotes --> gateway
  gateway --> services
  services --> ports
  services -->|"enqueue long work"| worker
  worker --> ports
```

The Starboard shell mounts Starboard remotes. Remotes call `/api/v1` on the template gateway. The gateway session-gates product APIs and proxies each path to one Starboard service. Services own tables. Workers run durable jobs through the template JobsPort.

## Template runtime

| Piece                     | Role                                  |
| ------------------------- | ------------------------------------- |
| `platform/gateway`        | Session proxy, public mounts, `/ai/*` |
| `platform/auth`           | Better Auth                           |
| `platform/feature-flags`  | Flags                                 |
| `console/`                | Superadmin                            |
| `internals/product-shell` | Shared product chrome                 |
| `modules/*`               | Ports and adapters                    |

## Starboard remotes

| Remote                                          | Path         | Role today                             |
| ----------------------------------------------- | ------------ | -------------------------------------- |
| quotes-mfe                                      | `/quotes`    | Quote desk                             |
| contract-mfe                                    | contracts    | Rate contracts and rate search         |
| crm-mfe                                         | CRM          | Accounts, contacts, pipeline, sourcing |
| bookings-mfe                                    | bookings     | Booking records                        |
| templates-mfe                                   | templates    | Quote templates                        |
| settings-mfe                                    | `/settings`  | Org, carriers, unfinished sections     |
| analytics-mfe, billing-mfe, network-mfe, os-mfe | matching nav | Empty states                           |

Non-federation Starboard clients:

- `spotrates-extension` — FCL spot search on Maersk, MSC, Hapag-Lloyd, ONE, OOCL
- `outlook-addin` — stub
- `gmail-extension` — stub
- `companion-ui` — stub, and out of the product plan

## Starboard services

| Service                                                                        | Owns                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------- |
| quotes-svc                                                                     | Quotes, lanes, charges, send status, PDF export         |
| contract-svc                                                                   | Rate contracts and contract rate search                 |
| crm-svc                                                                        | Accounts, contacts, leads, opportunities, rate requests |
| bookings-svc                                                                   | Booking records                                         |
| geodata-svc                                                                    | UN/LOCODE catalog and places                            |
| settings-svc                                                                   | Members, carrier credentials                            |
| email-sync-svc                                                                 | Mailboxes, inbound notifications, stored messages       |
| analytics-svc, billing-svc, network-svc, os-svc, public-api-svc, companion-svc | Health or fixture stubs                                 |

## Starboard workers

| Worker         | Role today                                                     |
| -------------- | -------------------------------------------------------------- |
| browser-worker | DBOS shell. Workflow names exist. `registerWorkflows` is empty |
| geodata-worker | One-shot UN/LOCODE registry load                               |

Long jobs belong on a Starboard worker. The service that owns the data still owns the API and the write. The worker uses template JobsPort.

## Ports

| Port        | Layer             | Use                                               |
| ----------- | ----------------- | ------------------------------------------------- |
| AiPort      | template          | Generative text, and later structured extract     |
| EmailPort   | template          | Outbound Resend                                   |
| MailboxPort | template, planned | Inbox connect, fetch, later send                  |
| JobsPort    | template          | Memory locally, DBOS when configured              |
| StoragePort | template          | Attachments and PDFs                              |
| SearchPort  | template          | Elasticsearch adapter exists. CRM does not use it |
| Vault       | template          | Refresh tokens and carrier secrets                |
| Jev client  | Starboard         | Quote vs other classification                     |

## Trust

- Browser calls go through the gateway with a session and org.
- Provider webhooks and OAuth callbacks are public, with provider checks.
- Service-to-service calls use an internal token. Quotes already has `POST /internal/rfqs`. CRM needs the same pattern for customer resolve.

# Starboard refactor

## Purpose

Starboard is a freight operating system for forwarders. Customers email rate requests. The forwarder turns each request into a quote, prices it from contracts and spot rates, sends it back, and later books the won shipment.

Starboard-2 is the live product: one FastAPI backend, a Next.js webapp, Foundry as the background worker, plus Outlook add-in, Gmail, and carrier tools.

This monorepo is the template. Starboard is rebuilt as a product on that template:

- Product remotes behind the shared shell
- Domain services behind the shared gateway
- Workers for long jobs
- Template ports for AI, mail, jobs, storage, search, and auth

See [template-and-product.md](template-and-product.md).

## Rules for the rebuild

1. Keep the quoting job. Change the implementation.
2. Do not copy Starboard-2 service-for-service.
3. Keep the template product-agnostic. Freight meaning stays in `projects/starboard`.
4. Each fact has one owner. Quotes own quotes. CRM owns customers. Contracts own stored rates. Email-sync owns mailbox I/O.
5. A request handler stays short. Parse, catch-up, PDF, and similar work go to a worker.
6. Spot rate search and booking live in the Starboard Chrome extension. Companion is out. Foundry scrapers stay out.
7. Unfinished surfaces stay labeled as not ready until they work.

## Reference repo

Starboard-2 lives beside this checkout at `Desktop/Starboard/starboard-2`. Use it for product behavior, glossary, and live flows. Do not treat its process layout as the target architecture.

## Decisions already made

| Topic                   | Decision                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------- |
| First mail slice        | Connect Outlook, ingest, classify, create quotes, recover misses on the quote desk |
| Quote from mail         | Draft filled with CRM customer, subject, extracted lanes and cargo                 |
| Unknown sender          | Create a CRM customer account and contact                                          |
| Classification          | Jev for quote vs other. Generative model only for extraction                       |
| AI                      | Strong template AiPort on AI SDK 7. Jev stays a Starboard client                   |
| Spot search and booking | `spotrates-extension`                                                              |
| Companion               | Out of scope                                                                       |
| CRM search              | Postgres is enough for now. No Elasticsearch reconcile job                         |
| Rate sheets             | Contract ingest and amendment. Not a Foundry copy                                  |
| Legolas / RFP fill      | Later. It fills a customer workbook from rates already stored                      |

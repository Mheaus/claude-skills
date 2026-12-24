---
name: qonto-facture-maintenance
description: Prepare the monthly maintenance invoices in Qonto from their recurring Linear tickets — one draft per client, copied from the last invoice of that client, with an optional line for extra work summarised from git history — then update the tickets. Use when the user names a "Contrat de maintenance - Facturer" ticket, asks to invoice a maintenance contract, or wants the recurring invoices of the month.
argument-hint: [Linear ticket id, or client name, or nothing for every ticket that is due]
---

Turn each recurring "invoice the maintenance" ticket into a Qonto draft invoice, let the
user send it, then close the ticket. Chat in French; the invoice text is French.

The per-client data (Qonto client, price per day, wording, repository) lives in
`reference.local.md` next to this file. That file is not tracked. If it is absent, or a
client is missing from it, read the last invoices of the client and ask the user for the
price and the repository, then write the entry.

## Prerequisites

For the tickets, follow [`../wn/linear.md`](../wn/linear.md): it names the Linear actions and says
how to find the tools. Load the Qonto tools in one call:

```
ToolSearch("select:mcp__qonto-mcp__list_clients,mcp__qonto-mcp__list_client_invoices,mcp__qonto-mcp__list_bank_accounts,mcp__qonto-mcp__create_client_invoice,mcp__qonto-mcp__update_client_invoice")
```

## 1. Find the tickets

- With a ticket id: read it.
- Without one: search the tickets of the team for "maintenance" and keep the tickets
  whose title asks to invoice, that are not Done or Canceled, and whose due date is in
  the past or in the next few days. One ticket per client per month.
- Ignore the tickets whose due date is next month: the recurrence creates them one month
  ahead.

The label of the ticket names the client.

## 2. Read the history in Qonto, not the ticket

The ticket text can be stale. The last invoices of the client are the source of truth.

- `list_clients(filter={"name": ...})` gives the `client_id`.
- `list_client_invoices(sort_by="issue_date:desc")` gives the last invoices of the client.
  Take the newest one that carries the usual single maintenance line as the model.
- `list_bank_accounts` gives the IBAN of the main account.

Work out the period: the month after the one the last invoice covers. If the last
invoice has no written period, infer it from its issue date and say so. If a month looks
skipped or billed twice, stop and ask.

## 3. Ask only what the history cannot say

Ask in one `AskUserQuestion`, and only when the answer is not obvious:

- the number of days, when the ticket and the history disagree;
- whether the month carries extra work beyond the quota, and how many days.

Do not ask about the wording, the dates or the price per day: copy them.

## 4. Extra work, summarised from git

When the user wants a line for extra work:

```bash
git -C <repo> log --since=<first day of the month worked> --until=<first day of the next month> --pretty='%ad %s' --date=short
```

Write the summary for the client, not for a developer:

- 4 to 6 bullets, one theme each, in French, in the client's vocabulary;
- no ticket number, no library name the client never chose, no CI or tooling work unless
  it changes something they can see;
- **300 characters maximum** for the whole description — Qonto rejects more.

Title: `Prestations supplémentaires réalisées en <mois> <année> (équivalent N jour)`.
Price: N × the price per day of the client. The extra work belongs to the month before
the period of the invoice; the title says which.

## 5. Create the draft

`create_client_invoice` with:

- `status: "draft"` — always. Never `unpaid`, never finalize, never send. A finalized
  invoice has a legal number and cannot be deleted.
- no `number`: Qonto numbers it.
- `issue_date` today, `due_date` at the same distance as on the model invoice.
- `header`, `terms_and_conditions`, item title, description, price and VAT rate copied
  from the model, with only the dates of the period changed. If the model has no header
  or no conditions, send none.
- no `quote_id` unless the model was created from the quote.
- `unit_price` as an object `{value, currency}`, `quantity` and `vat_rate` as strings.

Then report, per client: the draft number, the link, the total without and with VAT, the
lines, and what was copied from which invoice. Mention any older invoice of that client
that is still unpaid past its due date — do not chase it and do not change it.

## 6. After the user sends it

The user finalizes and sends from Qonto. When they say it is sent:

- read the invoice again to get its final number (the `-PROFORMA` suffix goes away);
- comment on the ticket: number, date, totals, lines, link;
- set the ticket to Done.

While an invoice is still a draft, comment with the draft link and leave the ticket in
its state.

## Gotchas

- The MCP server exposes no way to edit a Linear recurring issue or its schedule. To
  correct the text of the future tickets, edit the description of the newest ticket the
  recurrence already created, and tell the user to check the recurrence in the Linear UI.
- A ticket moved from another tool can carry a wrong year and an old quota. Trust the
  invoices.
- Sequential numbers are shared across clients: create the drafts in the order the user
  wants them numbered.
- `reference.local.md` is the only place for a client name, an address, a price or an
  invoice reference. This repository is public.

# Data model

`src/domain/schema.ts` is the only definition. Types, defaults, form checks and backup checks all come from it.
Fixed lists, such as deal stages, are in `src/domain/constants.ts`. The current schema version is 2.

## Conventions

- Money is a whole number of US cents, in fields ending `Cents`. $25.00 is `2500`.
- Dates are `YYYY-MM-DD` in the business timezone. An empty string means not set.
- Every record has `id`, `createdAt` and `updatedAt`.
- A field ending `Id` links to another record. An empty string means no link.
- `null` in a number field means unknown, which is different from zero.

## Tables

| Table | Holds | Links to |
| --- | --- | --- |
| `clients` | Contact details, status, priority, source, follow-up dates, `archived` | |
| `communications` | Contact history: date, channel, direction, summary | client |
| `deals` | Stage, estimated and agreed value, probability, next action, loss reason | client, project |
| `projects` | Status, `agreement` (Conditional, Confirmed, Cancelled), agreed price, deliverables, milestones, payment schedule, revisions | client |
| `tasks` | Area, status, priority, due date, recurrence, `nextTaskId` | client, project, deal |
| `events` | Calendar entries you add yourself | client, project |
| `transactions` | Income, Refund, Expense or Transfer; Completed, Pending or Cancelled; amount, category, method | client, project, invoice, Upwork job, Connects purchase |
| `invoices` | Number, state (Draft, Issued, Cancelled), items, discount, tax, dates | client, project |
| `documents` | Proposals, agreements and their templates, as titled sections | client, deal, project |
| `upworkJobs` | Job details, Connects spent, status, interview, scoring inputs | |
| `connects` | Connects purchases and adjustments | |
| `portfolio` | Link and images, plus four independent facts: client relationship (`kind`), website status (`publication`), `upworkProfile`, and `permission` to publish | |
| `goals` | Metric, target, dates, milestones; `history` for manual goals only | |
| `savings` | Personal or family contribution, opening balance, withdrawal | |
| `reviews` | Founder Mode day: up to three priorities, wins, blockers, tomorrow | tasks |
| `activity` | What changed and when | client, project |
| `templates` | Reusable messages and proposals | |
| `closings` | A month's figures as they stood when it was closed, with a note | |
| `plans` | Weekly and monthly aims, for work or for me | |
| `days` | Personal: prayers, checklist, sleep, weight, notes for one date | |
| `subjects`, `study` | Personal: subjects, study sessions, exams and scores | study to subject |
| `workouts` | Personal: exercises and sets | |
| `settings` | One record: company details, invoice prefix, Connects budget, vehicle target and scenarios | |

Personal sections (`days`, `subjects`, `study`, `workouts`), savings, plans and reviews are never in a business export.

The browser database also has `kv` (the schema version) and `snapshots` (the last five safety copies).

## Calculated, never stored

| Figure | Calculation |
| --- | --- |
| Received revenue | Completed Income minus completed Refund |
| Net profit | Received revenue minus completed Expense |
| Invoice total | Items, minus discount, plus tax on the discounted amount |
| Invoice balance and status | Invoice total minus its completed payments, plus refunds; Overdue also needs a past due date |
| Weighted pipeline | Open deal value multiplied by its own probability, or by the stage default |
| Savings balance | Opening balance and contributions, minus withdrawals |
| Financial goal progress | Read from transactions, projects or clients |

Money owed is **confirmed** for issued invoices and confirmed projects, and **conditional** for projects not yet
agreed. They are shown separately. An invoice linked to a project is not counted twice.

## Rules across records

- A payment cannot exceed the invoice balance, and needs an issued invoice.
- A refund cannot exceed what was received.
- Invoice numbers are unique. An invoice with payments cannot become a draft or be cancelled.
- Withdrawals cannot exceed savings.
- Clients and projects with transactions or invoices cannot be deleted; archive them instead.
- A Connects purchase and its expense are created and deleted together.
- Deleting any other record keeps the records that pointed to it and removes the link.

## Backup file

```json
{ "app": "aurex-command-center", "schemaVersion": 2, "exportedAt": "…", "data": { "clients": [], "settings": [{}] } }
```

## Changing the model

A new field with a default needs nothing else. For any other change, raise `SCHEMA_VERSION` and add a step to
`src/data/migrations.ts`. The same step upgrades the browser's records and older backups.

| Version | Change |
| --- | --- |
| 2 | `portfolio.upworkProfile` added; the ten starting pieces set to Published |

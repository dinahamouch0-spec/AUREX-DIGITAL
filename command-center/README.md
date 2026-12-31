# AUREX Command Center

A private business workspace for AUREX DIGITAL: clients, sales, projects, tasks, calendar, finance, invoices,
proposals and agreements, Upwork, portfolio, analytics, goals, vehicle savings and a daily Founder Mode.

It runs in one of two ways: **local**, where records stay in one browser, or **signed in**, where they sync through your
own Supabase project behind a password and an authenticator code. There is no analytics or tracking.

**This repository is public.** Real client, financial and savings records must never be committed. They live in
`private/` (ignored by git), in downloaded backups, and in your browser.

## Install and run

You need Node.js 22.

```bash
cd command-center
npm install
npm run dev        # development, prints the local address
```

| Command | What it does |
| --- | --- |
| `npm run build` | Type-checks, then writes the production app to `dist/` |
| `npm run build:standalone` | Writes one HTML file to `dist-standalone/` that opens with a double-click |
| `npm run preview` | Serves the production build at http://localhost:4173 |
| `npm test` | Unit tests |
| `npm run test:cloud` | Tests sign-in and sync with two devices. Needs Playwright |
| `npm run test:e2e` | Builds, then drives the app in Chromium. Needs Playwright: `npm i -D playwright && npx playwright install chromium` |

### Without installing anything

Open `AUREX-Command-Center.html` in Chrome or Edge on a computer. It makes no network requests. Keep in mind:

- Chrome shares storage between local HTML files, so do not open HTML files you do not trust.
- It cannot be installed on a phone. An iPhone only previews HTML files.
- Its records are separate from those of any other copy. Move them with a backup.

## First run

- **Load a private file** opens `aurex-starter.json`, or any backup.
- **Start a new workspace** starts with company defaults, ten portfolio links, and two templates.

Records belong to one browser and one address. `localhost:4173`, `localhost:5173` and a deployed site each have
their own. Choose one address for real work, and move records with a backup.

To install the app, use the install button in Chrome or Edge, or Share, Add to Home Screen on an iPhone. It
then opens offline.

## Backup and restore

- **Back up:** Settings, Backup and restore, **Export backup**. Do this weekly and before clearing browser data.
  The file is readable text containing everything, so store it somewhere private.
- **Restore:** choose the file on the same page. The app checks every record and shows a summary first. A
  restore replaces the current records. If any record is invalid, nothing changes.
- **Safety copies:** the app keeps the last five automatic copies in the same browser. They help after a
  mistake, but not if browser data is cleared or the device is lost.
- **CSV:** export from the list pages. Clients can also be imported. CSV is for spreadsheets, not backup.

## Private deployment

The recommended route, with real sign-in and sync, is in the [deployment plan](docs/DEPLOYMENT-PLAN.md). What follows
covers today's version.

This section is about the local version. It has no login, and does not pretend to have one. A visitor to a deployed copy gets an empty workspace, not
your records, but the app itself should still be private.

1. **On your own computer (simplest).** Build and preview, or run it with `npm run dev`.
2. **Hosted behind real access control (for phone use).** Deploy `dist/` to Cloudflare Pages and protect it with a
   Cloudflare Access policy that allows only your email address. Its free
   plan asks for payment details. Netlify's password protection also works, if your
   plan includes it.

The build writes its security headers to `dist/_headers`, which Cloudflare Pages and Netlify apply. Other hosts need
the same headers. Do not add the app to the public storefront's site.

Never put `private/` or a backup in `public/` or `dist/`. Anyone who can unlock your device and browser can read the
records, so use a device passcode and disk encryption.

## Folder structure

```
src/domain/     Data model and every calculation. No interface or storage code.
src/data/       Storage, migrations, backup, CSV, business rules, all writes
src/entities/   Form definitions and the shared create/edit dialogs
src/ui/         Reusable components: tables, boards, charts, inputs
src/layout/     Navigation, header, command palette, quick actions
src/pages/      One file per module
src/lib/        Files, print and PDF
tests/          Unit and end-to-end tests
docs/           Data model and architecture
private/        Your own files, ignored by git
```

More detail: [data model](docs/DATA-MODEL.md), [architecture](docs/ARCHITECTURE.md).

## How the money works

- Revenue is completed income minus completed refunds. Deals, contracts and invoices never count as revenue.
- Profit is revenue minus completed expenses. Transfers between your own accounts affect neither.
- An invoice's Paid, Partially paid or Overdue status comes from its payments and cannot be typed in.
- Personal savings are separate records. Business income never changes them.
- The Connects budget is a plan. Only a recorded purchase is an expense.
- Pipeline probabilities are planning assumptions, not measured results.

## Tested feature checklist

Tested in Chromium against the production build, with temporary data in throwaway browser profiles.

- [x] Create a client, deal and linked project; invalid input is refused
- [x] Move a deal by dragging and by menu; no stage creates revenue
- [x] $50 invoice, $25 deposit: revenue rises by $25 and the balance is $25; overpayment is refused
- [x] Remaining $25: revenue is $50. After a $10 expense, profit is $40 and savings are unchanged
- [x] A $20 savings contribution raises savings by $20 and leaves revenue unchanged
- [x] Records survive a refresh
- [x] Backup export, erase and restore; a foreign file is refused
- [x] Deleting asks first, protects financial history and recalculates
- [x] Client CSV import and export, including duplicates and invalid rows
- [x] Image upload, including a broken file
- [x] Recurring tasks, Founder Mode review, goals, vehicle target and income scenario
- [x] Connects purchase recorded once, as one expense; job score
- [x] Agreement from a template; invoice and agreement PDF
- [x] Command palette, search and all eight Quick Create actions
- [x] Portfolio: Upwork status, client relationship and permission are recorded separately
- [x] Older backups are upgraded on loading
- [x] The standalone file passes the same end-to-end run, opened from disk
- [x] Service worker installs and the app opens offline with its data
- [x] Every main page on desktop, light mode, tablet, iPhone 13 and iPhone SE sizes: no cut-off content, broken
      values or console errors
- [x] 42 unit tests, including the database access rules run in a real Postgres engine
- [x] Signed-in version, on a stand-in service: sign-in, second factor, two-device sync, conflicts, lost connections,
      offline reading and sign-out; plus the whole list above while signed in

Not tested:

- [ ] A physical iPhone, Safari or Firefox (phone sizes were emulated in Chromium)
- [ ] A live deployment, or the real Supabase service
- [ ] Screen readers

## Known limitations

- **The local version has no sync.** A phone and a computer hold separate records. Move them with a backup; a restore
  replaces rather than merges.
- **Records are not encrypted by the app**, and backups are plain text.
- **iPhone storage:** Safari may remove data from sites unused for some time. Install the app to the Home Screen and
  keep backups.
- **Reminders appear only inside the app.** There are no push notifications or emails.
- **Upwork is entered by hand.** The app never connects to Upwork, applies or sends messages.
- **Agreements are documents to sign, not electronic signatures**, and the template is not legal advice.
- **Arabic text in PDFs** goes through the browser's print window: choose Save as PDF. The interface is in English.
- **US dollars only.** Convert other currencies before recording them.
- **Lost deals** do not remember the stage they reached, so the funnel cannot show where they dropped out.
- **Portfolio links** are recorded as published on Upwork. Client relationship, website status and permission start as
  Pending review: confirm each one yourself.

# Private deployment and sync: plan

Status: **approved and built, not deployed**. The app and the database rules pass their tests on a stand-in service
that runs the real `supabase/setup.sql`. The live checks (`tests/cloud/live.mjs`) are still to be run.

## Recommendation

| Part | Choice | Why |
| --- | --- | --- |
| Hosting | Cloudflare Pages, new project | Static requests are free and unlimited. Separate from the storefront's Netlify account, where free credits are shared by the whole team and running out pauses every site |
| Sign-in | Supabase Auth: password plus an authenticator app | Checked by a server. New sign-ups are switched off |
| Records | Supabase Postgres with Row Level Security | The database itself refuses anyone who is not the owner |

The app's code is already public in this repository, so its address is not a secret. What must be protected is the
records, and they are only ever sent to the signed-in owner. Someone else opening the address sees a sign-in page.

**Alternative without sync:** Cloudflare Access in front of today's app. It hides the whole app, but its free plan
asks for payment details at sign-up, and the phone and computer would keep separate records.

## What changes in the database

One `records` table: owner, section (clients, invoices and so on), record ID, contents, time changed. One `workspace`
row per owner holds a revision number. The existing schema still checks every record before it is saved.

- Row Level Security on both tables, forced, with policies for the owner's ID **and** a completed second factor.
- No access at all for visitors who are not signed in.
- All writes go through one database function that runs with the caller's own rights. It saves every change or none.
- Images stay inside the records, under the same rules. Each device downloads only what changed.
- The browser receives only the project URL and the publishable key, which are designed to be public. The secret
  (service-role) key is never used by the app, requested, or stored.

## How sync behaves

- **Two devices at once:** each save states the revision it was based on. If another device saved first, the app loads
  the newer records, repeats the checks and tries again. An invoice cannot be overpaid from two devices. If both
  edited the same record, the app asks which version to keep.
- **Offline:** the last loaded records stay readable. Saving waits for a connection. The app says so, and never shows
  something as saved when it was not.
- **Sign out** removes the records from that device. **Sign out everywhere** ends other sessions too; a device that is
  open can keep access for up to an hour, until its short-lived pass runs out.

## Steps

1. Build the sign-in page and a `SupabaseRepository` behind the existing `Repository` interface. The local-only and
   standalone versions keep working.
2. Test the database rules on a local Postgres with two users: neither can read, change or delete the other's records,
   nor can a visitor, nor a user who has not completed the second factor.
3. Run every existing test, plus new ones for sign-in, two devices, conflicts and lost connections.
4. Deploy with an **empty** database. Repeat the access checks against the live address with invented records, then
   delete those.
5. The owner signs in and chooses **Load a private file**. The file goes from their device to their own database over
   an encrypted connection. It never passes through GitHub or the hosting.
6. Compare record counts and the revenue, profit, receivable and savings totals with the file.
7. Install on the iPhone and check that a change on one device appears on the other.

**Going back:** export a backup and open it in the local version. The local app and its data are not altered.

## Limits to accept

- A device that stays signed in holds a copy of the records for offline reading. Its passcode protects that copy.
- Supabase's free plan pauses a project after about a week of low activity. Daily use normally prevents it. A paused
  project is restarted from the Supabase dashboard.
- The free plan has no automatic backups. Keep exporting a backup every week.
- Supabase stores the records encrypted on its disks, but its systems can technically read them.
- Losing the authenticator means a reset through the Supabase dashboard, so protect that account with its own second
  factor and add a second authenticator device to the app.

# Upgrading, going back and recovery

## Upgrading to version 2

Export a backup first. Then, in either order:

1. **App:** publish the new build. Installed copies update themselves the next time they are opened.
2. **Database:** run `supabase/setup.sql` in the Supabase SQL Editor. It changes access rules and the two save functions,
   and adds one small table. It never changes or deletes a record, and is safe to run again.

Version 1 of the app works with the new database rules, and version 2 works with the old ones. Until step 2 is done, the
signed-in owner's own session could still write to the tables without the revision check. Nobody else can.

The data version is still 2. New fields and sections were added, and nothing was renamed or removed.

## Going back

| What | How |
| --- | --- |
| App | In Cloudflare, open the project, Deployments, choose the earlier one, **Rollback to this deployment**. Or check out the earlier commit, build and publish it |
| Database | Run `supabase/v1-rollback.sql`. Records are not touched. This allows direct writes by the owner again, so use it only if the new rules misbehave |
| Records | Settings, Restore from file, with a backup from before the change |

Version 1 opens version 2 records, but does not know the newer fields and sections. **If a record is edited while version
1 is running, that record loses its newer fields**, such as project links or a savings step. Export a backup from version
2 before going back.

## Recovery

- **Lost phone with the authenticator:** sign in with the second authenticator, if one was added in Settings. If not, open
  the Supabase dashboard, Authentication, Users, choose the user and remove the factor. The next sign-in sets up a new one.
  Whoever controls the Supabase account can do this, so protect it with its own second factor.
- **Forgotten password:** set a new one for the user in the same place.
- **Lost device:** on another device, choose Settings, **Sign out everywhere**. A device that is already open can keep access
  for up to an hour, and an offline copy stays readable on it until it connects.
- **Paused Supabase project:** restart it from the dashboard. Records are kept.
- **Mistake in the records:** use Undo, or a safety copy in Settings, or a backup.

## What is and is not encrypted

- **In transit:** HTTPS everywhere.
- **In Supabase:** encrypted on its disks. Supabase's systems can technically read the records.
- **On the device:** the offline copy and safety copies are **not** encrypted by the app. They rely on the device passcode.
- **Backups:** plain, readable text. Keep them somewhere private.

App-level encryption of the offline copy was considered and left out. The key would have to be stored in the same browser,
which protects nothing, or be typed at every start, including offline, where a forgotten password would make the copy
unreadable. Three real options exist instead: keep no copy on the device (Settings, **Keep a copy for offline use**), lock
after a quiet spell, and sign out, which removes the copy.

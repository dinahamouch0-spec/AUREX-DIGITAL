# Architecture

React, TypeScript, Vite, Tailwind CSS, Recharts, Zod, Zustand and Dexie (IndexedDB).

```
pages, forms  ->  data/actions + data/store (commit)  ->  Repository  ->  IndexedDB
      ^                        |
      +---- domain/ calculations over the records in memory
```

- **`domain/` is pure.** Every figure on every page comes from here, so two pages cannot disagree.
- **`commit()` is the only write path.** It checks the records, saves all of them or none, updates the screen, tells
  other open tabs, and returns an undo function.
- **`Repository`** (`data/repository.ts`) is the storage boundary. Pages do not know about IndexedDB.
- **Records load into memory at start.** This suits a small agency's thousands of records, not millions.
- **Routes use `#`**, so any static host works without redirect rules.
- **Security headers** are in `netlify.toml` and `vite.config.ts`; keep the two the same. The policy allows scripts and
  connections only from the app's own address. The end-to-end tests run under it.
- **PDF code** loads only when a PDF is requested.

## Moving to Supabase

This is not implemented. It would add sign-in and sync between devices. The work:

1. Create one Postgres table per schema table, each with a `user_id` column.
2. Turn on Row Level Security for **every** table before adding data, with policies for select, insert, update and
   delete that require `auth.uid() = user_id`.
3. Use Supabase Auth, with multi-factor sign-in on and public sign-ups off.
4. Write a `SupabaseRepository` that implements `Repository`. `apply` must stay all-or-nothing, so send its changes to
   one Postgres function that runs as the caller, not with elevated rights.
5. Put the project URL and publishable key in environment variables. The service-role key must never be in the app, in
   a `VITE_` variable or in this repository.
6. Add the Supabase address to `connect-src` in both header files.
7. Decide how simultaneous edits and offline changes are resolved. Today the last save wins.
8. Move images to a private storage bucket, then bring records over with a backup file.

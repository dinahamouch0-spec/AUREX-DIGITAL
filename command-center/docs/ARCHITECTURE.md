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
- **Security headers** are in `vite.config.ts`, which also writes them to `dist/_headers`. The policy allows scripts and
  connections only from the app's own address. The end-to-end tests run under it.
- **The standalone file** is the same app packed into one HTML page by a small plugin in `vite.config.ts`. Its policy
  blocks every network request.
- **PDF code** loads only when a PDF is requested.

## Signed-in version

Setting `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time turns on sign-in and sync. Without them
the app is local-only and contains no Supabase code.

- `supabase/setup.sql`: tables, access rules and the two functions the app calls
- `cloud/session.ts`: sign-in, authenticator codes, sign-out
- `cloud/repository.ts`: the `Repository` for Supabase, with a local copy for offline reading
- `data/store.ts`: when another device saved first, loads its changes, checks the rules again and retries. It asks
  before replacing a record that changed elsewhere

`npm run test:cloud` tests two devices together. `CLOUD=1 node tests/e2e/run.mjs` runs the main suite signed in. More
in the [deployment plan](DEPLOYMENT-PLAN.md).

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
- **Security headers** are in `public/_headers`, `netlify.toml` and `vite.config.ts`; keep the three the same. The policy allows scripts and
  connections only from the app's own address. The end-to-end tests run under it.
- **The standalone file** is the same app packed into one HTML page by a small plugin in `vite.config.ts`. Its policy
  blocks every network request.
- **PDF code** loads only when a PDF is requested.

## Moving to Supabase

Not implemented. See the [deployment plan](DEPLOYMENT-PLAN.md).

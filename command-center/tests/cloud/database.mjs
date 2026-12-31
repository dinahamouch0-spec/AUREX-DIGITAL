/** The real setup.sql in a real Postgres engine, with the parts of Supabase it relies on. */
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

export async function createDatabase(file = 'setup.sql') {
  const db = new PGlite();
  // Supabase's older, more permissive defaults, so the test proves setup.sql closes them by itself.
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  const run = (name) => db.exec(readFileSync(new URL(`../../supabase/${name}`, import.meta.url), 'utf8'));
  await run(file); await run(file);
  /** Run as the API would: a limited role, with the caller's verified claims. */
  const as = (claims, sql, params = []) => db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims ? JSON.stringify(claims) : '']);
    await tx.exec(`set local role ${claims ? 'authenticated' : 'anon'}`);
    return (await tx.query(sql, params)).rows;
  });
  return { db, as, run, addUser: (id) => db.query('insert into auth.users values ($1)', [id]) };
}

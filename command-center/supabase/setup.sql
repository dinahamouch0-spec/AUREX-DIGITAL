-- AUREX Command Center: private database setup, version 2.
-- Run in the Supabase dashboard: SQL Editor, New query, paste all of this, Run.
-- Safe on a new project and on one that already holds records: it never changes or deletes a record,
-- it is safe to run again, and the version 1 app keeps working after it.
-- It contains no records, passwords or keys.
begin;

-- The two save functions run with the rights of whoever runs this script, so stop before changing
-- anything if that role would not be able to write past Row Level Security.
do $$ begin
  if not (select rolsuper or rolbypassrls from pg_catalog.pg_roles where rolname = current_user) then
    raise exception 'Run this in the Supabase SQL Editor, as the postgres role. Nothing was changed.';
  end if;
end $$;

-- One row per owner. The revision rises by one with every save, so a device can tell when it is out of date.
create table if not exists public.workspace (
  owner uuid primary key references auth.users (id) on delete cascade,
  revision bigint not null default 0,
  schema_version integer,
  last_operation uuid
);

-- Every business record. A deleted record keeps its row with no contents, so other devices learn of the deletion.
create table if not exists public.records (
  owner uuid not null references auth.users (id) on delete cascade,
  section text not null check (section ~ '^[a-zA-Z]{1,40}$'),
  id text not null check (length(id) between 1 and 80),
  data jsonb,
  revision bigint not null,
  primary key (owner, section, id),
  check (data is null or (jsonb_typeof(data) = 'object' and data ->> 'id' = id))
);
create index if not exists records_by_revision on public.records (owner, revision);

-- Saves of the last few days, so repeating one whose answer was lost is recognised even after other saves.
create table if not exists public.operations (
  owner uuid not null references auth.users (id) on delete cascade,
  operation uuid not null,
  revision bigint not null,
  saved_at timestamptz not null default now(),
  primary key (owner, operation)
);

-- Row Level Security: only the owner, only after the authenticator code, and only to read.
alter table public.workspace enable row level security;
alter table public.workspace force row level security;
alter table public.records enable row level security;
alter table public.records force row level security;
alter table public.operations enable row level security;
alter table public.operations force row level security;

drop policy if exists "owner with second factor" on public.workspace;
drop policy if exists "owner reads with second factor" on public.workspace;
create policy "owner reads with second factor" on public.workspace for select to authenticated
  using (owner = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "owner with second factor" on public.records;
drop policy if exists "owner reads with second factor" on public.records;
create policy "owner reads with second factor" on public.records for select to authenticated
  using (owner = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

-- Table rights. Visitors get none. The owner may read. Nobody can write to a table directly:
-- sync_push is the only way in, so its revision check cannot be skipped.
revoke all on public.workspace, public.records, public.operations from public, anon, authenticated;
grant select on public.workspace, public.records to authenticated;

-- Everything that changed after a revision, as one consistent picture. Runs with the caller's own rights.
create or replace function public.sync_pull(since bigint) returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if (select auth.uid()) is null or (select auth.jwt() ->> 'aal') is distinct from 'aal2' then
    raise exception 'second factor required' using errcode = '42501';
  end if;
  return (select jsonb_build_object(
    'revision', w.revision,
    'schemaVersion', w.schema_version,
    'changes', coalesce((
      select jsonb_agg(jsonb_build_object('section', r.section, 'id', r.id, 'data', r.data))
      from public.records r where r.owner = w.owner and r.revision > coalesce(since, 0)), '[]'::jsonb))
  from public.workspace w where w.owner = (select auth.uid()));
end
$$;

-- Save changes: all of them or none. Refused when another device saved first.
-- Runs with the table owner's rights, so every statement below names the caller's own rows.
create or replace function public.sync_push(
  expected bigint, operation uuid, version integer, puts jsonb, dels jsonb, replace_all boolean default false
) returns bigint
language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  w public.workspace%rowtype;
  done bigint;
  new_revision bigint;
begin
  if me is null or (select auth.jwt() ->> 'aal') is distinct from 'aal2' then
    raise exception 'second factor required' using errcode = '42501';
  end if;
  -- Check the request before touching anything.
  puts := coalesce(puts, '[]'::jsonb); dels := coalesce(dels, '[]'::jsonb); replace_all := coalesce(replace_all, false);
  if expected is null or operation is null or jsonb_typeof(puts) <> 'array' or jsonb_typeof(dels) <> 'array' then
    raise exception 'invalid_request' using errcode = 'PT400';
  end if;
  if version is null and (not replace_all or jsonb_array_length(puts) > 0) or version not between 1 and 1000 then
    raise exception 'invalid_version' using errcode = 'PT400';
  end if;
  if jsonb_array_length(puts) > 50000 or jsonb_array_length(dels) > 50000
    or pg_catalog.octet_length(puts::text) > 60000000 or pg_catalog.octet_length(dels::text) > 10000000 then
    raise exception 'too_large' using errcode = 'PT413';
  end if;
  if exists (select 1 from jsonb_array_elements(puts) p where jsonb_typeof(p) <> 'object'
      or coalesce(p ->> 'section', '') !~ '^[a-zA-Z]{1,40}$' or coalesce(jsonb_typeof(p -> 'data'), '') <> 'object'
      or coalesce(jsonb_typeof(p -> 'data' -> 'id'), '') <> 'string' or length(p -> 'data' ->> 'id') not between 1 and 80)
    or exists (select 1 from jsonb_array_elements(dels) d where jsonb_typeof(d) <> 'object'
      or coalesce(d ->> 'section', '') !~ '^[a-zA-Z]{1,40}$' or length(coalesce(d ->> 'id', '')) not between 1 and 80)
    or (select count(*) <> count(distinct (p ->> 'section', p -> 'data' ->> 'id')) from jsonb_array_elements(puts) p) then
    raise exception 'invalid_record' using errcode = 'PT400';
  end if;

  insert into public.workspace (owner) values (me) on conflict (owner) do nothing;
  select * into strict w from public.workspace where owner = me for update;
  select o.revision into done from public.operations o where o.owner = me and o.operation = sync_push.operation;
  if found then return done; end if;
  if w.last_operation = operation then return w.revision; end if;
  if w.revision <> expected then raise exception 'revision_conflict' using errcode = 'PT409'; end if;
  if not replace_all and w.schema_version is distinct from version then
    raise exception 'version_mismatch' using errcode = 'PT412';
  end if;
  new_revision := w.revision + 1;

  if replace_all then
    update public.records r set data = null, revision = new_revision where r.owner = me and r.data is not null;
  end if;
  update public.records r set data = null, revision = new_revision
    from jsonb_array_elements(dels) d
    where r.owner = me and r.section = d ->> 'section' and r.id = d ->> 'id';
  insert into public.records (owner, section, id, data, revision)
    select me, p ->> 'section', p -> 'data' ->> 'id', p -> 'data', new_revision from jsonb_array_elements(puts) p
    on conflict (owner, section, id) do update set data = excluded.data, revision = excluded.revision;

  update public.workspace set revision = new_revision, last_operation = operation,
    schema_version = case when replace_all then version else schema_version end
    where owner = me;
  delete from public.operations o where o.owner = me and o.saved_at < now() - interval '3 days';
  insert into public.operations (owner, operation, revision) values (me, operation, new_revision);
  return new_revision;
end
$$;

revoke all on function public.sync_pull(bigint) from public, anon, authenticated;
revoke all on function public.sync_push(bigint, uuid, integer, jsonb, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.sync_pull(bigint) to authenticated;
grant execute on function public.sync_push(bigint, uuid, integer, jsonb, jsonb, boolean) to authenticated;

commit;

-- The result should show three rows, each with row_security true and direct_writes false.
select c.relname as table_name, c.relrowsecurity and c.relforcerowsecurity as row_security,
  has_table_privilege('authenticated', c.oid, 'insert') or has_table_privilege('authenticated', c.oid, 'update') or has_table_privilege('authenticated', c.oid, 'delete') as direct_writes
  from pg_class c where c.oid in ('public.workspace'::regclass, 'public.records'::regclass, 'public.operations'::regclass);

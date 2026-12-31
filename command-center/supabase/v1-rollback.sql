-- ROLLBACK ONLY: the version 1 database rules, exactly as first deployed. Records are not touched.
-- This reopens direct table writes to the signed-in owner, so use it only if version 2 of setup.sql misbehaves.
begin;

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

-- Row Level Security: only the owner, and only after the authenticator code.
alter table public.workspace enable row level security;
alter table public.workspace force row level security;
alter table public.records enable row level security;
alter table public.records force row level security;

drop policy if exists "owner with second factor" on public.workspace;
create policy "owner with second factor" on public.workspace for all to authenticated
  using (owner = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2')
  with check (owner = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

drop policy if exists "owner with second factor" on public.records;
create policy "owner with second factor" on public.records for all to authenticated
  using (owner = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2')
  with check (owner = (select auth.uid()) and (select auth.jwt() ->> 'aal') = 'aal2');

-- Table rights. Visitors who are not signed in get none at all. Nobody can delete rows or empty a table.
revoke all on public.workspace, public.records from public, anon, authenticated;
grant select, insert, update on public.workspace, public.records to authenticated;

-- Everything that changed after a revision, as one consistent picture.
create or replace function public.sync_pull(since bigint) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'revision', w.revision,
    'schemaVersion', w.schema_version,
    'changes', coalesce((
      select jsonb_agg(jsonb_build_object('section', r.section, 'id', r.id, 'data', r.data))
      from public.records r where r.owner = w.owner and r.revision > since), '[]'::jsonb))
  from public.workspace w where w.owner = (select auth.uid())
$$;

-- Save changes: all of them or none. Refused when another device saved first.
-- Repeating an operation whose reply was lost is recognised and not applied twice.
create or replace function public.sync_push(
  expected bigint, operation uuid, version integer, puts jsonb, dels jsonb, replace_all boolean default false
) returns bigint
language plpgsql volatile security invoker set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  w public.workspace%rowtype;
  new_revision bigint;
begin
  if me is null or (select auth.jwt() ->> 'aal') is distinct from 'aal2' then
    raise exception 'second factor required' using errcode = '42501';
  end if;
  insert into public.workspace (owner) values (me) on conflict (owner) do nothing;
  select * into strict w from public.workspace where owner = me for update;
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
  return new_revision;
end
$$;

revoke all on function public.sync_pull(bigint) from public, anon, authenticated;
revoke all on function public.sync_push(bigint, uuid, integer, jsonb, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.sync_pull(bigint) to authenticated;
grant execute on function public.sync_push(bigint, uuid, integer, jsonb, jsonb, boolean) to authenticated;

commit;

-- The result should show two rows, both with row_security and forced set to true.
select relname as table_name, relrowsecurity as row_security, relforcerowsecurity as forced
  from pg_class where oid in ('public.workspace'::regclass, 'public.records'::regclass);

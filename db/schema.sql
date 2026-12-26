-- Top Set's own table, in the same Supabase project as Working Set. One row per program, session, exercise or setting.
create table public.top_set_docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  list text not null check (list in ('programs','sessions','exercises','settings')),
  id text not null check (length(id) between 1 and 120),
  doc jsonb, -- null means deleted; the row stays so other devices learn of it
  updated bigint not null check (updated > 0),
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, list, id),
  check (doc is null or (jsonb_typeof(doc) = 'object' and pg_column_size(doc) < 262144))
);
create index top_set_docs_pull on public.top_set_docs (user_id, synced_at, list, id);
alter table public.top_set_docs enable row level security;
revoke all on public.top_set_docs from anon, authenticated;
grant select, insert, update on public.top_set_docs to authenticated;
create policy own_read on public.top_set_docs for select to authenticated using (user_id = (select auth.uid()));
create policy own_insert on public.top_set_docs for insert to authenticated with check (user_id = (select auth.uid()));
create policy own_update on public.top_set_docs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create function public.top_set_push(rows jsonb) returns void language sql security invoker set search_path = '' as $$
  insert into public.top_set_docs as t (user_id, list, id, doc, updated, synced_at)
  select auth.uid(), r.list, r.id, r.doc, r.updated, clock_timestamp()
  from jsonb_to_recordset(rows) as r(list text, id text, doc jsonb, updated bigint)
  on conflict (user_id, list, id) do update
    set doc = excluded.doc, updated = excluded.updated, synced_at = excluded.synced_at
    where excluded.updated > t.updated;
$$;
revoke all on function public.top_set_push(jsonb) from public, anon;
grant execute on function public.top_set_push(jsonb) to authenticated;

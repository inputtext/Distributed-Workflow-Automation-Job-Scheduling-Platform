create table public.workflows (
 id uuid primary key default gen_random_uuid(),
 owner_id text not null default (auth.jwt()->>'sub'),
 name text not null check (length(trim(name)) between 1 and 200),
 nodes jsonb not null default '[]'::jsonb check (jsonb_typeof(nodes)='array'),
 edges jsonb not null default '[]'::jsonb check (jsonb_typeof(edges)='array'),
 created_at timestamptz not null default now()
);
alter table public.workflows enable row level security;
revoke all on public.workflows from anon;
grant select,insert,update,delete on public.workflows to authenticated;
create policy owner_access on public.workflows for all to authenticated using (owner_id = (select auth.jwt()->>'sub')) with check (owner_id = (select auth.jwt()->>'sub'));
create index workflows_owner_idx on public.workflows(owner_id);

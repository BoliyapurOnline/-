-- Tusher Nihongo Academy: private per-user learning data
-- Run this entire script in Supabase SQL Editor.
create table if not exists public.user_private_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_private_data enable row level security;

drop policy if exists "Users can read their own learning data" on public.user_private_data;
create policy "Users can read their own learning data"
  on public.user_private_data for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own learning data" on public.user_private_data;
create policy "Users can insert their own learning data"
  on public.user_private_data for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own learning data" on public.user_private_data;
create policy "Users can update their own learning data"
  on public.user_private_data for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.user_private_data to authenticated;
revoke all on public.user_private_data from anon;

-- No service_role key is required by the website.

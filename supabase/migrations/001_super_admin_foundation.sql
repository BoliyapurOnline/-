-- ============================================================================
-- TUSHER NIHONGO ACADEMY — SUPER ADMIN CONTROL CENTER
-- Migration: 001_super_admin_foundation.sql
--
-- IMPORTANT SAFETY GUARANTEE:
-- * STRICTLY ADDITIVE — does NOT drop, truncate, or modify public.user_private_data.
-- * Zero service_role keys or passwords belong in frontend code or Git.
-- * All privileged checks are enforced inside Postgres RLS + SECURITY DEFINER RPCs.
-- * Run in Supabase SQL Editor AFTER backing up your existing project.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ROLE-BASED ACCESS CONTROL (RBAC)
-- ----------------------------------------------------------------------------
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'STUDENT'
    check (role in ('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'STUDENT')),
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz not null default now(),
  notes text,
  updated_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

-- Helper functions (SECURITY DEFINER with locked search_path)
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then 'VISITOR'
    else coalesce(
      (select ur.role from public.user_roles ur where ur.user_id = auth.uid()),
      'STUDENT'
    )
  end;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'SUPER_ADMIN'
  );
$$;

create or replace function public.has_admin_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = any(allowed_roles)
  );
$$;

-- RLS on user_roles:
-- * Users can read ONLY their own role.
-- * SUPER_ADMIN can read all roles.
-- * Public signup / students can NEVER insert, update, or delete roles.
drop policy if exists "Users read own role or super admin reads all" on public.user_roles;
create policy "Users read own role or super admin reads all"
  on public.user_roles for select
  to authenticated
  using (auth.uid() = user_id or public.is_super_admin());

drop policy if exists "Only super admin inserts roles" on public.user_roles;
create policy "Only super admin inserts roles"
  on public.user_roles for insert
  to authenticated
  with check (public.is_super_admin());

drop policy if exists "Only super admin updates roles" on public.user_roles;
create policy "Only super admin updates roles"
  on public.user_roles for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

grant select, insert, update on public.user_roles to authenticated;
revoke delete on public.user_roles from authenticated, anon;
revoke all on public.user_roles from anon;

-- Prevent removing or demoting the last SUPER_ADMIN
create or replace function public.protect_last_super_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'SUPER_ADMIN' and new.role <> 'SUPER_ADMIN' then
    if (select count(*) from public.user_roles where role = 'SUPER_ADMIN' and user_id <> old.user_id) = 0 then
      raise exception 'Cannot demote the last SUPER_ADMIN account.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_last_super_admin on public.user_roles;
create trigger trg_protect_last_super_admin
  before update on public.user_roles
  for each row execute function public.protect_last_super_admin();

-- ----------------------------------------------------------------------------
-- 2. SAFE NON-SENSITIVE STUDENT PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.student_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  jlpt_level text not null default 'N5'
    check (jlpt_level in ('N5', 'N4', 'N3', 'N2', 'N1', 'ALL')),
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended')),
  suspended_reason text,
  suspended_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.student_profiles enable row level security;

drop policy if exists "Students read own profile or admin reads all" on public.student_profiles;
create policy "Students read own profile or admin reads all"
  on public.student_profiles for select
  to authenticated
  using (auth.uid() = user_id or public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

drop policy if exists "Students insert own profile" on public.student_profiles;
create policy "Students insert own profile"
  on public.student_profiles for insert
  to authenticated
  with check (auth.uid() = user_id and account_status = 'active');

drop policy if exists "Students update own safe fields or admin updates" on public.student_profiles;
create policy "Students update own safe fields or admin updates"
  on public.student_profiles for update
  to authenticated
  using (auth.uid() = user_id or public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']))
  with check (auth.uid() = user_id or public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

-- Block students from self-changing account_status / suspension fields
create or replace function public.protect_student_profile_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']) then
    if current_setting('role', true) <> 'service_role' then
      new.account_status := old.account_status;
      new.suspended_reason := old.suspended_reason;
      new.suspended_at := old.suspended_at;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_student_profile_status on public.student_profiles;
create trigger trg_protect_student_profile_status
  before update on public.student_profiles
  for each row execute function public.protect_student_profile_status();

grant select, insert, update on public.student_profiles to authenticated;
revoke delete on public.student_profiles from authenticated, anon;
revoke all on public.student_profiles from anon;

-- Automatically create a safe default profile & STUDENT role for new signups
create or replace function public.handle_new_academy_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.student_profiles (user_id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (user_id) do nothing;

  insert into public.user_roles (user_id, role, notes)
  values (new.id, 'STUDENT', 'Default role assigned on signup')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_academy on auth.users;
create trigger on_auth_user_created_academy
  after insert on auth.users
  for each row execute function public.handle_new_academy_user();

-- ----------------------------------------------------------------------------
-- 3. IMMUTABLE ADMIN ACTIVITY LOGS
-- ----------------------------------------------------------------------------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  actor_role text,
  action text not null,
  entity_type text not null,
  entity_id text,
  result text not null default 'success'
    check (result in ('success', 'denied', 'failed', 'warning')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_activity_logs_created_at
  on public.admin_activity_logs(created_at desc);
create index if not exists idx_admin_activity_logs_entity
  on public.admin_activity_logs(entity_type, entity_id);

alter table public.admin_activity_logs enable row level security;

drop policy if exists "Admins read activity logs" on public.admin_activity_logs;
create policy "Admins read activity logs"
  on public.admin_activity_logs for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

drop policy if exists "Authorized staff insert activity logs" on public.admin_activity_logs;
create policy "Authorized staff insert activity logs"
  on public.admin_activity_logs for insert
  to authenticated
  with check (
    public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'])
    and actor_id = auth.uid()
  );

-- Logs are strictly append-only (no update or delete from client roles)
grant select, insert on public.admin_activity_logs to authenticated;
revoke update, delete on public.admin_activity_logs from authenticated, anon;
revoke all on public.admin_activity_logs from anon;

create or replace function public.log_admin_action(
  p_action text,
  p_entity_type text,
  p_entity_id text default null,
  p_result text default 'success',
  p_metadata jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_email text;
  v_log_id uuid;
  v_safe_meta jsonb;
begin
  v_role := public.get_my_role();
  if v_role not in ('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER') then
    raise exception 'Unauthorized: admin role required.';
  end if;

  select email into v_email from auth.users where id = auth.uid();

  -- Strip any accidental sensitive keys before storing metadata
  v_safe_meta := coalesce(p_metadata, '{}'::jsonb)
    - 'password' - 'token' - 'access_token' - 'refresh_token'
    - 'service_role' - 'secret' - 'api_key' - 'authorization';

  insert into public.admin_activity_logs (
    actor_id, actor_email, actor_role, action, entity_type, entity_id, result, metadata
  ) values (
    auth.uid(), v_email, v_role, p_action, p_entity_type, p_entity_id,
    case when p_result in ('success', 'denied', 'failed', 'warning') then p_result else 'warning' end,
    v_safe_meta
  ) returning id into v_log_id;

  return v_log_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. BACKUP CHECKPOINTS (VERIFIED METADATA ONLY)
-- ----------------------------------------------------------------------------
create table if not exists public.backup_checkpoints (
  id uuid primary key default gen_random_uuid(),
  backup_type text not null
    check (backup_type in ('database_export', 'cms_snapshot', 'git_checkpoint', 'migration_checkpoint')),
  label text not null,
  git_sha text,
  checksum_sha256 text,
  record_counts jsonb not null default '{}'::jsonb,
  storage_ref text,
  verified boolean not null default false,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.backup_checkpoints enable row level security;

drop policy if exists "Admins read backup checkpoints" on public.backup_checkpoints;
create policy "Admins read backup checkpoints"
  on public.backup_checkpoints for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

drop policy if exists "Super admin creates backup checkpoints" on public.backup_checkpoints;
create policy "Super admin creates backup checkpoints"
  on public.backup_checkpoints for insert
  to authenticated
  with check (public.is_super_admin());

grant select, insert on public.backup_checkpoints to authenticated;
revoke update, delete on public.backup_checkpoints from authenticated, anon;
revoke all on public.backup_checkpoints from anon;

-- ----------------------------------------------------------------------------
-- 5. HYBRID CMS CONTENT & REVISION HISTORY (ZERO-DATA-LOSS OVERLAY)
-- Existing static JS files remain intact as baseline fallback.
-- ----------------------------------------------------------------------------
create table if not exists public.cms_items (
  id uuid primary key default gen_random_uuid(),
  content_type text not null
    check (content_type in (
      'lesson', 'vocabulary', 'grammar', 'kanji', 'video',
      'quiz', 'resource', 'japan_history', 'announcement',
      'notice', 'category', 'media'
    )),
  source_key text,
  jlpt_level text not null default 'ALL'
    check (jlpt_level in ('N5', 'N4', 'N3', 'N2', 'N1', 'ALL')),
  lesson_number integer,
  sort_order integer not null default 0,
  title text not null,
  subtitle text,
  summary text,
  body_json jsonb not null default '{}'::jsonb,
  media_url text,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id) on delete set null,
  delete_reason text,
  version integer not null default 1,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_cms_items_source_unique
  on public.cms_items(content_type, source_key)
  where source_key is not null and deleted_at is null;

create index if not exists idx_cms_items_type_status
  on public.cms_items(content_type, status, deleted_at, jlpt_level, sort_order);

alter table public.cms_items enable row level security;

drop policy if exists "Public reads published cms items" on public.cms_items;
create policy "Public reads published cms items"
  on public.cms_items for select
  to anon, authenticated
  using (status = 'published' and deleted_at is null);

drop policy if exists "Staff reads all cms items" on public.cms_items;
create policy "Staff reads all cms items"
  on public.cms_items for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Staff inserts cms items" on public.cms_items;
create policy "Staff inserts cms items"
  on public.cms_items for insert
  to authenticated
  with check (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']));

drop policy if exists "Staff updates cms items" on public.cms_items;
create policy "Staff updates cms items"
  on public.cms_items for update
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']));

-- Direct DELETE is blocked; permanent deletion requires safe_permanent_delete_cms_item()
grant select on public.cms_items to anon;
grant select, insert, update on public.cms_items to authenticated;
revoke delete on public.cms_items from anon, authenticated;

-- Append-only revision history table
create table if not exists public.cms_revisions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null,
  version integer not null,
  operation text not null check (operation in ('insert', 'update', 'archive', 'restore', 'pre_permanent_delete')),
  snapshot jsonb not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index if not exists idx_cms_revisions_item on public.cms_revisions(item_id, version desc);
alter table public.cms_revisions enable row level security;

drop policy if exists "Staff reads cms revisions" on public.cms_revisions;
create policy "Staff reads cms revisions"
  on public.cms_revisions for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']));

grant select on public.cms_revisions to authenticated;
revoke insert, update, delete on public.cms_revisions from authenticated, anon;
revoke all on public.cms_revisions from anon;

create or replace function public.capture_cms_revision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_op text;
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(new.created_by, auth.uid());
    new.updated_by := coalesce(new.updated_by, auth.uid());
    new.version := 1;
    insert into public.cms_revisions (item_id, version, operation, snapshot, changed_by)
    values (new.id, 1, 'insert', to_jsonb(new), auth.uid());
    return new;
  elsif tg_op = 'UPDATE' then
    new.updated_at := now();
    new.updated_by := coalesce(auth.uid(), new.updated_by);
    new.version := old.version + 1;
    v_op := case
      when old.deleted_at is null and new.deleted_at is not null then 'archive'
      when old.deleted_at is not null and new.deleted_at is null then 'restore'
      else 'update'
    end;
    insert into public.cms_revisions (item_id, version, operation, snapshot, changed_by)
    values (new.id, new.version, v_op, to_jsonb(new), auth.uid());
    return new;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_capture_cms_revision on public.cms_items;
create trigger trg_capture_cms_revision
  before insert or update on public.cms_items
  for each row execute function public.capture_cms_revision();

-- Safeguarded permanent delete (SUPER_ADMIN + verified backup + archived first + phrase + audit log)
create or replace function public.safe_permanent_delete_cms_item(
  p_item_id uuid,
  p_backup_checkpoint_id uuid,
  p_confirm_phrase text,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item public.cms_items%rowtype;
  v_backup public.backup_checkpoints%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'Unauthorized: only SUPER_ADMIN can permanently delete CMS records.';
  end if;

  if p_confirm_phrase <> 'DELETE PERMANENTLY' then
    raise exception 'Confirmation phrase mismatch. Type DELETE PERMANENTLY.';
  end if;

  select * into v_backup from public.backup_checkpoints
  where id = p_backup_checkpoint_id and verified = true;
  if not found then
    raise exception 'A verified backup checkpoint is required before permanent deletion.';
  end if;

  select * into v_item from public.cms_items where id = p_item_id;
  if not found then
    raise exception 'CMS item not found.';
  end if;

  if v_item.deleted_at is null and v_item.status <> 'archived' then
    raise exception 'Archive or soft-delete this record before permanent deletion.';
  end if;

  -- Save final recovery snapshot
  insert into public.cms_revisions (item_id, version, operation, snapshot, changed_by)
  values (v_item.id, v_item.version + 1, 'pre_permanent_delete', to_jsonb(v_item), auth.uid());

  perform public.log_admin_action(
    'cms.permanent_delete',
    v_item.content_type,
    v_item.id::text,
    'success',
    jsonb_build_object(
      'title', v_item.title,
      'source_key', v_item.source_key,
      'backup_checkpoint_id', v_backup.id,
      'reason', left(coalesce(p_reason, ''), 300)
    )
  );

  delete from public.cms_items where id = p_item_id;

  return jsonb_build_object('deleted', true, 'id', p_item_id, 'title', v_item.title);
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. WEBSITE SETTINGS (ALLOWLISTED NON-SECRET KEYS ONLY)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  setting_key text primary key
    check (setting_key in (
      'site_title',
      'site_description',
      'homepage_announcement',
      'notice_banner',
      'footer_text',
      'contact_info',
      'maintenance_notice',
      'visible_sections',
      'analytics_config',
      'privacy_notice'
    )),
  setting_value jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Public reads public site settings" on public.site_settings;
create policy "Public reads public site settings"
  on public.site_settings for select
  to anon, authenticated
  using (is_public = true or public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings"
  on public.site_settings for all
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']))
  with check (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

grant select on public.site_settings to anon;
grant select, insert, update on public.site_settings to authenticated;
revoke delete on public.site_settings from anon, authenticated;

-- Seed default non-destructive settings
insert into public.site_settings (setting_key, setting_value, is_public) values
  ('site_title', '{"value":"Tusher Nihongo Academy"}', true),
  ('site_description', '{"value":"Complete Japanese learning platform for JLPT N5 to N1."}', true),
  ('homepage_announcement', '{"enabled":false,"text":"","type":"info"}', true),
  ('notice_banner', '{"enabled":false,"text":"","link":""}', true),
  ('maintenance_notice', '{"enabled":false,"message":""}', true),
  ('footer_text', '{"value":"Tusher Nihongo Academy · Built with care by MD Tusher"}', true),
  ('contact_info', '{"email":"","facebook":"","youtube":"","website":""}', true),
  ('visible_sections', '{"lessons":true,"grammar":true,"n3":true,"kanji":true,"radical":true,"listening":true,"listeningN4":true,"mockCenter":true,"quiz":true,"review":true,"reference":true,"japanHistory":true,"japanNews":true,"entertainment":true}', true),
  ('analytics_config', '{"enabled":true,"provider":"supabase","cloudflare_beacon_token":"","umami_website_id":"","umami_script_url":""}', true),
  ('privacy_notice', '{"enabled":true,"text":"We collect anonymous page-view statistics (no passwords, notes, or raw IP addresses) to improve learning content."}', true)
on conflict (setting_key) do nothing;

-- ----------------------------------------------------------------------------
-- 7. PRIVACY-CONSCIOUS VISITOR ANALYTICS (NO RAW IPs, NO PII)
-- ----------------------------------------------------------------------------
create table if not exists public.analytics_visits (
  id uuid primary key default gen_random_uuid(),
  visitor_hash text not null,
  session_id text not null,
  is_new_visitor boolean not null default true,
  path text not null,
  page_title text,
  referrer_domain text,
  source_bucket text not null default 'Direct / Unknown'
    check (source_bucket in (
      'Direct / Unknown', 'Google Search', 'Other Search',
      'Facebook', 'YouTube', 'External Referral'
    )),
  device_type text not null default 'Desktop'
    check (device_type in ('Desktop', 'Mobile', 'Tablet', 'Unknown')),
  country_code text,
  region text,
  duration_sec integer not null default 0 check (duration_sec >= 0 and duration_sec <= 86400),
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_visits_created_at
  on public.analytics_visits(created_at desc);
create index if not exists idx_analytics_visits_visitor
  on public.analytics_visits(visitor_hash, created_at desc);
create index if not exists idx_analytics_visits_path
  on public.analytics_visits(path, created_at desc);

alter table public.analytics_visits enable row level security;

drop policy if exists "Only admins read analytics" on public.analytics_visits;
create policy "Only admins read analytics"
  on public.analytics_visits for select
  to authenticated
  using (public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']));

-- No direct SELECT/INSERT/UPDATE/DELETE by anon; writes go via validated RPC or Edge Function
grant select on public.analytics_visits to authenticated;
revoke insert, update, delete on public.analytics_visits from anon, authenticated;
revoke select on public.analytics_visits from anon;

create or replace function public.record_page_visit(
  p_visitor_hash text,
  p_session_id text,
  p_path text,
  p_page_title text default '',
  p_referrer_domain text default null,
  p_source_bucket text default 'Direct / Unknown',
  p_device_type text default 'Unknown',
  p_country_code text default null,
  p_region text default null,
  p_duration_sec integer default 0,
  p_is_new_visitor boolean default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_is_new boolean;
  v_source text;
  v_device text;
  v_clean_path text;
begin
  if p_visitor_hash is null or length(trim(p_visitor_hash)) < 8 then
    raise exception 'Invalid visitor hash.';
  end if;
  if p_session_id is null or length(trim(p_session_id)) < 8 then
    raise exception 'Invalid session id.';
  end if;

  v_clean_path := left(coalesce(nullif(trim(p_path), ''), '/'), 200);
  v_source := case when p_source_bucket in (
    'Direct / Unknown', 'Google Search', 'Other Search',
    'Facebook', 'YouTube', 'External Referral'
  ) then p_source_bucket else 'Direct / Unknown' end;

  v_device := case when p_device_type in ('Desktop', 'Mobile', 'Tablet', 'Unknown')
    then p_device_type else 'Unknown' end;

  if p_is_new_visitor is null then
    v_is_new := not exists (
      select 1 from public.analytics_visits
      where visitor_hash = left(p_visitor_hash, 128)
      limit 1
    );
  else
    v_is_new := p_is_new_visitor;
  end if;

  insert into public.analytics_visits (
    visitor_hash, session_id, is_new_visitor, path, page_title,
    referrer_domain, source_bucket, device_type, country_code, region, duration_sec
  ) values (
    left(p_visitor_hash, 128),
    left(p_session_id, 128),
    v_is_new,
    v_clean_path,
    left(coalesce(p_page_title, ''), 160),
    nullif(left(coalesce(p_referrer_domain, ''), 120), ''),
    v_source,
    v_device,
    nullif(upper(left(coalesce(p_country_code, ''), 4)), ''),
    nullif(left(coalesce(p_region, ''), 80), ''),
    greatest(0, least(coalesce(p_duration_sec, 0), 86400))
  ) returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.record_page_visit(text,text,text,text,text,text,text,text,text,integer,boolean) to anon, authenticated;

-- Comprehensive Analytics Summary RPC (ADMIN / SUPER_ADMIN only)
create or replace function public.get_analytics_summary(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  v_since timestamptz := now() - make_interval(days => v_days);
  v_result jsonb;
begin
  if not public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']) then
    raise exception 'Unauthorized: admin access required.';
  end if;

  select jsonb_build_object(
    'range_days', v_days,
    'active_now_15m', (select count(distinct session_id) from public.analytics_visits where created_at >= now() - interval '15 minutes'),
    'visitors_today', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= date_trunc('day', now())),
    'visitors_yesterday', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= date_trunc('day', now()) - interval '1 day' and created_at < date_trunc('day', now())),
    'visitors_week', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= now() - interval '7 days'),
    'visitors_month', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= now() - interval '30 days'),
    'total_recorded_visitors', (select count(distinct visitor_hash) from public.analytics_visits),
    'unique_visitors_range', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= v_since),
    'new_visitors_range', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= v_since and is_new_visitor = true),
    'returning_visitors_range', (select count(distinct visitor_hash) from public.analytics_visits where created_at >= v_since and is_new_visitor = false),
    'total_page_views', (select count(*) from public.analytics_visits),
    'page_views_range', (select count(*) from public.analytics_visits where created_at >= v_since),
    'hourly_series', coalesce((
      select jsonb_agg(row_to_json(h) order by h.bucket) from (
        select date_trunc('hour', created_at) as bucket,
               count(*) as page_views,
               count(distinct visitor_hash) as unique_visitors
        from public.analytics_visits
        where created_at >= now() - interval '24 hours'
        group by 1
      ) h
    ), '[]'::jsonb),
    'daily_series', coalesce((
      select jsonb_agg(row_to_json(d) order by d.bucket) from (
        select date_trunc('day', created_at)::date as bucket,
               count(*) as page_views,
               count(distinct visitor_hash) as unique_visitors,
               count(distinct visitor_hash) filter (where is_new_visitor) as new_visitors,
               count(distinct visitor_hash) filter (where not is_new_visitor) as returning_visitors
        from public.analytics_visits
        where created_at >= v_since
        group by 1
      ) d
    ), '[]'::jsonb),
    'monthly_series', coalesce((
      select jsonb_agg(row_to_json(m) order by m.bucket) from (
        select date_trunc('month', created_at)::date as bucket,
               count(*) as page_views,
               count(distinct visitor_hash) as unique_visitors
        from public.analytics_visits
        where created_at >= now() - interval '12 months'
        group by 1
      ) m
    ), '[]'::jsonb),
    'top_pages', coalesce((
      select jsonb_agg(row_to_json(p)) from (
        select path,
               max(coalesce(nullif(page_title, ''), path)) as page_title,
               count(*) as page_views,
               count(distinct visitor_hash) as unique_visitors,
               round(avg(nullif(duration_sec, 0)))::integer as avg_engagement_sec
        from public.analytics_visits
        where created_at >= v_since
        group by path
        order by page_views desc
        limit 20
      ) p
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(row_to_json(s)) from (
        select source_bucket as source, count(distinct visitor_hash) as visitors, count(*) as page_views
        from public.analytics_visits
        where created_at >= v_since
        group by source_bucket
        order by page_views desc
      ) s
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(row_to_json(dv)) from (
        select device_type as device, count(distinct visitor_hash) as visitors, count(*) as page_views
        from public.analytics_visits
        where created_at >= v_since
        group by device_type
        order by page_views desc
      ) dv
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(row_to_json(c)) from (
        select coalesce(country_code, 'UNKNOWN') as country_code,
               count(distinct visitor_hash) as visitors,
               count(*) as page_views
        from public.analytics_visits
        where created_at >= v_since
        group by 1
        order by page_views desc
        limit 20
      ) c
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_analytics_summary(integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 8. SAFE READ-ONLY DATABASE OVERVIEW & DASHBOARD SUMMARY RPCs
-- ----------------------------------------------------------------------------
create or replace function public.get_db_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tables jsonb;
begin
  if not public.has_admin_role(array['SUPER_ADMIN', 'ADMIN']) then
    raise exception 'Unauthorized: admin access required.';
  end if;

  select coalesce(jsonb_agg(row_to_json(t) order by t.table_name), '[]'::jsonb)
  into v_tables
  from (
    select
      c.relname as table_name,
      c.relrowsecurity as rls_enabled,
      coalesce(s.n_live_tup, 0)::bigint as approx_rows,
      pg_total_relation_size(c.oid)::bigint as total_bytes,
      obj_description(c.oid, 'pg_class') as description
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_stat_user_tables s on s.relid = c.oid
    where n.nspname = 'public'
      and c.relkind = 'r'
  ) t;

  return jsonb_build_object(
    'tables', v_tables,
    'checked_at', now(),
    'note', 'Read-only metadata view. Arbitrary SQL execution and schema deletion are intentionally disabled.'
  );
end;
$$;

grant execute on function public.get_db_overview() to authenticated;

create or replace function public.get_admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.has_admin_role(array['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']) then
    raise exception 'Unauthorized: admin or content manager role required.';
  end if;

  return jsonb_build_object(
    'role', public.get_my_role(),
    'cms_total', (select count(*) from public.cms_items where deleted_at is null),
    'cms_published', (select count(*) from public.cms_items where status = 'published' and deleted_at is null),
    'cms_draft', (select count(*) from public.cms_items where status = 'draft' and deleted_at is null),
    'cms_archived', (select count(*) from public.cms_items where deleted_at is not null or status = 'archived'),
    'students_total', (select count(*) from public.student_profiles),
    'students_active', (select count(*) from public.student_profiles where account_status = 'active'),
    'students_suspended', (select count(*) from public.student_profiles where account_status = 'suspended'),
    'admins_total', (select count(*) from public.user_roles where role in ('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER')),
    'last_backup', (
      select row_to_json(b) from (
        select id, backup_type, label, verified, checksum_sha256, created_at
        from public.backup_checkpoints
        where verified = true
        order by created_at desc
        limit 1
      ) b
    ),
    'recent_logs', coalesce((
      select jsonb_agg(row_to_json(l)) from (
        select id, actor_email, actor_role, action, entity_type, entity_id, result, created_at
        from public.admin_activity_logs
        order by created_at desc
        limit 10
      ) l
    ), '[]'::jsonb),
    'rls_protected_tables', (
      select count(*) from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = true
    )
  );
end;
$$;

grant execute on function public.get_admin_dashboard_summary() to authenticated;

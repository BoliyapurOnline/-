-- ============================================================================
-- TUSHER NIHONGO ACADEMY — ONE-TIME SUPER ADMIN BOOTSTRAP
--
-- Official Owner Identity:
--   NAME:  Tusher
--   EMAIL: mdtusherahmedsrijon@gmail.com
--   ROLE:  SUPER_ADMIN
--
-- SAFETY REQUIREMENTS:
-- 1. Sign up and CONFIRM mdtusherahmedsrijon@gmail.com via Supabase Auth FIRST.
-- 2. This script does NOT silently create accounts or email passwords.
-- 3. Run this ONLY in Supabase SQL Editor after 001_super_admin_foundation.sql.
-- ============================================================================

do $$
declare
  v_owner_email constant text := 'mdtusherahmedsrijon@gmail.com';
  v_user_id uuid;
  v_confirmed timestamptz;
begin
  select id, email_confirmed_at
  into v_user_id, v_confirmed
  from auth.users
  where lower(email) = lower(v_owner_email)
  limit 1;

  if v_user_id is null then
    raise exception
      'Owner account (%) does not exist in auth.users yet. Please create and verify this account via Supabase Auth first, then re-run this script.',
      v_owner_email;
  end if;

  if v_confirmed is null then
    raise exception
      'Owner account (%) exists, but its email is NOT confirmed yet. Confirm the email link in Supabase Auth first, then re-run this script.',
      v_owner_email;
  end if;

  -- Assign SUPER_ADMIN role
  insert into public.user_roles (user_id, role, granted_by, notes)
  values (v_user_id, 'SUPER_ADMIN', v_user_id, 'Verified website owner bootstrap')
  on conflict (user_id) do update
    set role = 'SUPER_ADMIN',
        notes = 'Verified website owner bootstrap',
        updated_at = now();

  -- Ensure safe profile exists
  insert into public.student_profiles (user_id, display_name, jlpt_level, account_status)
  values (v_user_id, 'Tusher', 'ALL', 'active')
  on conflict (user_id) do update
    set display_name = coalesce(nullif(public.student_profiles.display_name, ''), 'Tusher'),
        account_status = 'active',
        updated_at = now();

  -- Record bootstrap in immutable activity log
  insert into public.admin_activity_logs (
    actor_id, actor_email, actor_role, action, entity_type, entity_id, result, metadata
  ) values (
    v_user_id, v_owner_email, 'SUPER_ADMIN',
    'auth.super_admin_bootstrap', 'user_roles', v_user_id::text, 'success',
    jsonb_build_object('verified_email', true)
  );

  raise notice 'SUCCESS: % (%) is now configured as SUPER_ADMIN.', v_owner_email, v_user_id;
end $$;

# Tusher Nihongo Academy — Super Admin Setup & Deployment Guide

Follow these steps in order to activate the backend safely with **zero data loss**.

## Step 1: Backup Existing Supabase Data
1. Open your Supabase Dashboard (`fqberthfsphbcbalmrit`).
2. Go to **Database → Backups** (or Table Editor → Export CSV) and save a snapshot of `public.user_private_data`.
3. Verify that `public.user_private_data` exists and has RLS enabled.

## Step 2: Run Additive Database Migration
1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Paste and run the entire contents of:
   `supabase/migrations/001_super_admin_foundation.sql`
3. This migration is **strictly additive** — it never alters or deletes `public.user_private_data`.

## Step 3: Verify Official Owner Account & Bootstrap `SUPER_ADMIN`
1. Make sure **`mdtusherahmedsrijon@gmail.com`** has already signed up and **confirmed its email** in Supabase Authentication (`auth.users.email_confirmed_at` is set).
2. In **SQL Editor → New query**, paste and run:
   `supabase/bootstrap_super_admin.sql`
3. Confirm you see:
   `SUCCESS: mdtusherahmedsrijon@gmail.com (...) is now configured as SUPER_ADMIN.`

## Step 4: Deploy Supabase Edge Functions (Keeps `service_role` Key Server-Side Only)
Install the Supabase CLI on your computer, then run:

```bash
supabase login
supabase link --project-ref fqberthfsphbcbalmrit
supabase functions deploy admin-students
supabase functions deploy admin-backup
supabase functions deploy track-visit
```

Supabase automatically injects `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` into deployed Edge Functions. **Never paste `service_role` into GitHub, HTML, or frontend JS.**

## Step 5: Optional Third-Party Geographic Analytics (Later)
Inside **`/-/admin/` → Website Settings → Analytics Configuration**, you can optionally add:
- **Cloudflare Web Analytics** Beacon Token, or
- **Umami** Website ID & Script URL

Leave those blank to use only the built-in privacy-safe Supabase + Edge Function analytics.

## Step 6: Open the Private Admin Portal
After merging this feature branch into `main`:
- Live student portal: `https://boliyapuronline.github.io/-/`
- Private Super Admin Control Center: **`https://boliyapuronline.github.io/-/admin/`**

Sign in with **`mdtusherahmedsrijon@gmail.com`**. Ordinary students and logged-out visitors are blocked at both the UI and Postgres RLS / Edge Function layers.

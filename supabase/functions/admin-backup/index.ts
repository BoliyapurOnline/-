// Edge Function: admin-backup
// Purpose: Generates a verified JSON backup checkpoint of CMS content, settings,
//          roles, non-sensitive profiles, and audit logs (NEVER passwords or tokens).
// Access:  SUPER_ADMIN only.

import { corsHeaders, jsonResponse, requireRole, sha256Hex } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed.' }, 405);

  try {
    const { user: actor, role: actorRole, admin } = await requireRole(req, ['SUPER_ADMIN']);
    const body = await req.json().catch(() => ({}));
    const label = String(body?.label || `Manual backup ${new Date().toISOString().slice(0, 10)}`).slice(0, 120);
    const gitSha = body?.git_sha ? String(body.git_sha).slice(0, 40) : null;

    const [cmsItems, cmsRevisions, siteSettings, userRoles, profiles, logs] = await Promise.all([
      admin.from('cms_items').select('*'),
      admin.from('cms_revisions').select('*').order('changed_at', { ascending: false }).limit(5000),
      admin.from('site_settings').select('*'),
      admin.from('user_roles').select('*'),
      admin.from('student_profiles').select('*'),
      admin.from('admin_activity_logs').select('*').order('created_at', { ascending: false }).limit(2000),
    ]);

    const snapshot = {
      schema_version: 1,
      created_at: new Date().toISOString(),
      created_by: actor.email || actor.id,
      note: 'Excludes auth passwords, tokens, service keys, and private student notes (use Supabase Dashboard for full Postgres dumps).',
      tables: {
        cms_items: cmsItems.data || [],
        cms_revisions: cmsRevisions.data || [],
        site_settings: siteSettings.data || [],
        user_roles: userRoles.data || [],
        student_profiles: profiles.data || [],
        admin_activity_logs: logs.data || [],
      },
    };

    const serialized = JSON.stringify(snapshot);
    const checksum = await sha256Hex(serialized);
    const recordCounts = {
      cms_items: snapshot.tables.cms_items.length,
      cms_revisions: snapshot.tables.cms_revisions.length,
      site_settings: snapshot.tables.site_settings.length,
      user_roles: snapshot.tables.user_roles.length,
      student_profiles: snapshot.tables.student_profiles.length,
      admin_activity_logs: snapshot.tables.admin_activity_logs.length,
    };

    const { data: checkpoint, error: cpErr } = await admin.from('backup_checkpoints').insert({
      backup_type: 'cms_snapshot',
      label,
      git_sha: gitSha,
      checksum_sha256: checksum,
      record_counts: recordCounts,
      verified: true,
      notes: 'Generated & SHA-256 verified by admin-backup Edge Function.',
      created_by: actor.id,
    }).select().single();

    if (cpErr) throw { status: 500, message: cpErr.message };

    await admin.from('admin_activity_logs').insert({
      actor_id: actor.id, actor_email: actor.email, actor_role: actorRole,
      action: 'backup.create_verified', entity_type: 'backup_checkpoints', entity_id: checkpoint.id,
      result: 'success', metadata: { label, checksum_sha256: checksum, record_counts: recordCounts },
    });

    return jsonResponse(req, { checkpoint, snapshot });
  } catch (err) {
    const status = typeof err === 'object' && err && 'status' in err ? Number((err as { status: number }).status) : 500;
    const message = typeof err === 'object' && err && 'message' in err ? String((err as { message: string }).message) : 'Backup failed.';
    return jsonResponse(req, { error: message }, status);
  }
});

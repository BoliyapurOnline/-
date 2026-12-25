// Edge Function: admin-students
// Purpose: Safe student management & role administration (SUPER_ADMIN / ADMIN only).
// Privacy: Explicitly strips private student notes (jls_lesson_notes_v1, jls_study_notes_v1)
//          and NEVER returns passwords, hashes, or auth tokens.

import { corsHeaders, jsonResponse, requireRole } from '../_shared/auth.ts';

function summarizeProgress(raw: Record<string, unknown> | null | undefined) {
  if (!raw || typeof raw !== 'object') {
    return { vocab_count: 0, kanji_practiced: 0, flashcards_count: 0, listening_n5: 0, listening_n4: 0, quiz_stats: null };
  }
  const countObj = (val: unknown) => (val && typeof val === 'object' ? Object.keys(val as Record<string, unknown>).length : 0);
  // Private notes keys are deliberately ignored here.
  return {
    vocab_count: countObj(raw['jls_vocab_study_status_v1']),
    kanji_practiced: countObj(raw['jls_kanji_practice_v1']),
    flashcards_count: countObj(raw['jls_kanji_flashcards_v1']),
    radical_practiced: countObj(raw['jls_radical_practice_v1']),
    listening_n5: countObj(raw['jls_n5_listening_attempts_v1']),
    listening_n4: countObj(raw['jls_n4_listening_attempts_v1']),
    quiz_stats: raw['jls_kanji_quiz_stats'] && typeof raw['jls_kanji_quiz_stats'] === 'object'
      ? raw['jls_kanji_quiz_stats']
      : null,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });

  try {
    const { user: actor, role: actorRole, admin } = await requireRole(req, ['SUPER_ADMIN', 'ADMIN']);

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      const level = (url.searchParams.get('level') || '').trim().toUpperCase();
      const status = (url.searchParams.get('status') || '').trim().toLowerCase();
      const page = Math.max(1, Number(url.searchParams.get('page') || 1));
      const perPage = Math.min(100, Math.max(5, Number(url.searchParams.get('per_page') || 25)));

      const [{ data: authList, error: authErr }, { data: profiles }, { data: roles }, { data: progressRows }] = await Promise.all([
        admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
        admin.from('student_profiles').select('*'),
        admin.from('user_roles').select('*'),
        admin.from('user_private_data').select('user_id, data, updated_at'),
      ]);
      if (authErr) throw { status: 500, message: authErr.message };

      const profileMap = new Map((profiles || []).map((p) => [p.user_id, p]));
      const roleMap = new Map((roles || []).map((r) => [r.user_id, r.role]));
      const progressMap = new Map((progressRows || []).map((r) => [r.user_id, { summary: summarizeProgress(r.data), updated_at: r.updated_at }]));

      const allUsers = (authList?.users || []).map((u) => {
        const p = profileMap.get(u.id);
        const r = roleMap.get(u.id) || 'STUDENT';
        const pr = progressMap.get(u.id);
        return {
          id: u.id,
          email: u.email || '',
          display_name: p?.display_name || (u.user_metadata?.full_name as string) || (u.email?.split('@')[0] ?? 'Student'),
          email_verified: Boolean(u.email_confirmed_at),
          jlpt_level: p?.jlpt_level || 'N5',
          account_status: p?.account_status || (u.banned_until ? 'suspended' : 'active'),
          suspended_reason: p?.suspended_reason || null,
          role: r,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at || null,
          progress: pr?.summary || summarizeProgress(null),
          progress_updated_at: pr?.updated_at || null,
        };
      });

      const stats = {
        total_registered: allUsers.length,
        verified: allUsers.filter((u) => u.email_verified).length,
        unverified: allUsers.filter((u) => !u.email_verified).length,
        active: allUsers.filter((u) => u.account_status === 'active').length,
        suspended: allUsers.filter((u) => u.account_status === 'suspended').length,
        new_last_30d: allUsers.filter((u) => new Date(u.created_at).getTime() >= Date.now() - 30 * 86400_000).length,
        levels: allUsers.reduce<Record<string, number>>((acc, u) => {
          acc[u.jlpt_level] = (acc[u.jlpt_level] || 0) + 1;
          return acc;
        }, {}),
      };

      const filtered = allUsers.filter((u) => {
        if (search && !u.email.toLowerCase().includes(search) && !u.display_name.toLowerCase().includes(search)) return false;
        if (level && level !== 'ALL' && u.jlpt_level !== level) return false;
        if (status && status !== 'all' && u.account_status !== status) return false;
        return true;
      });

      const start = (page - 1) * perPage;
      const items = filtered.slice(start, start + perPage);

      return jsonResponse(req, { stats, total: filtered.length, page, per_page: perPage, items });
    }

    if (req.method === 'POST') {
      const body = await req.json();
      const action = String(body?.action || '');
      const targetUserId = String(body?.user_id || '').trim();
      if (!targetUserId) return jsonResponse(req, { error: 'user_id is required.' }, 400);

      if (action === 'update_profile') {
        const displayName = String(body?.display_name || '').trim().slice(0, 80);
        const jlptLevel = String(body?.jlpt_level || 'N5').toUpperCase();
        if (!['N5', 'N4', 'N3', 'N2', 'N1', 'ALL'].includes(jlptLevel)) {
          return jsonResponse(req, { error: 'Invalid JLPT level.' }, 400);
        }
        const { error } = await admin.from('student_profiles').upsert({
          user_id: targetUserId,
          display_name: displayName || null,
          jlpt_level: jlptLevel,
          updated_at: new Date().toISOString(),
        });
        if (error) throw { status: 500, message: error.message };

        await admin.from('admin_activity_logs').insert({
          actor_id: actor.id, actor_email: actor.email, actor_role: actorRole,
          action: 'student.update_profile', entity_type: 'student_profile', entity_id: targetUserId,
          result: 'success', metadata: { jlpt_level: jlptLevel, display_name: displayName },
        });
        return jsonResponse(req, { ok: true });
      }

      if (action === 'suspend' || action === 'reactivate') {
        if (targetUserId === actor.id) {
          return jsonResponse(req, { error: 'You cannot suspend your own administrator account.' }, 400);
        }
        const { data: targetRole } = await admin.from('user_roles').select('role').eq('user_id', targetUserId).maybeSingle();
        if (targetRole?.role === 'SUPER_ADMIN' && actorRole !== 'SUPER_ADMIN') {
          return jsonResponse(req, { error: 'Only SUPER_ADMIN can modify another SUPER_ADMIN.' }, 403);
        }

        const isSuspend = action === 'suspend';
        const reason = String(body?.reason || '').trim().slice(0, 300);

        const { error: authBanErr } = await admin.auth.admin.updateUserById(targetUserId, {
          ban_duration: isSuspend ? '87600h' : 'none',
        });
        if (authBanErr) throw { status: 500, message: authBanErr.message };

        await admin.from('student_profiles').upsert({
          user_id: targetUserId,
          account_status: isSuspend ? 'suspended' : 'active',
          suspended_reason: isSuspend ? (reason || 'Suspended by administrator') : null,
          suspended_at: isSuspend ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        });

        await admin.from('admin_activity_logs').insert({
          actor_id: actor.id, actor_email: actor.email, actor_role: actorRole,
          action: isSuspend ? 'student.suspend' : 'student.reactivate',
          entity_type: 'student_profile', entity_id: targetUserId,
          result: 'success', metadata: { reason },
        });
        return jsonResponse(req, { ok: true, status: isSuspend ? 'suspended' : 'active' });
      }

      if (action === 'set_role') {
        if (actorRole !== 'SUPER_ADMIN') {
          return jsonResponse(req, { error: 'Only SUPER_ADMIN can assign or modify user roles.' }, 403);
        }
        const newRole = String(body?.role || '').toUpperCase();
        if (!['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER', 'STUDENT'].includes(newRole)) {
          return jsonResponse(req, { error: 'Invalid role.' }, 400);
        }
        if (targetUserId === actor.id && newRole !== 'SUPER_ADMIN') {
          return jsonResponse(req, { error: 'You cannot demote yourself from SUPER_ADMIN.' }, 400);
        }
        const { error } = await admin.from('user_roles').upsert({
          user_id: targetUserId,
          role: newRole,
          granted_by: actor.id,
          notes: String(body?.notes || 'Updated via Super Admin Control Center').slice(0, 200),
          updated_at: new Date().toISOString(),
        });
        if (error) throw { status: 500, message: error.message };

        await admin.from('admin_activity_logs').insert({
          actor_id: actor.id, actor_email: actor.email, actor_role: actorRole,
          action: 'role.update', entity_type: 'user_roles', entity_id: targetUserId,
          result: 'success', metadata: { new_role: newRole },
        });
        return jsonResponse(req, { ok: true, role: newRole });
      }

      return jsonResponse(req, { error: 'Unsupported action.' }, 400);
    }

    return jsonResponse(req, { error: 'Method not allowed.' }, 405);
  } catch (err) {
    const status = typeof err === 'object' && err && 'status' in err ? Number((err as { status: number }).status) : 500;
    const message = typeof err === 'object' && err && 'message' in err ? String((err as { message: string }).message) : 'Server error.';
    return jsonResponse(req, { error: message }, status);
  }
});

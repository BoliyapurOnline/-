import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://boliyapuronline.github.io',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5500',
];

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin',
  };
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function getServiceClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('Missing server-side Supabase environment variables.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function requireRole(
  req: Request,
  allowedRoles: string[],
): Promise<{ user: { id: string; email?: string }; role: string; admin: ReturnType<typeof getServiceClient> }> {
  const authHeader = req.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw { status: 401, message: 'Missing bearer token.' };
  }
  const token = authHeader.slice(7).trim();
  const admin = getServiceClient();

  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userData?.user) {
    throw { status: 401, message: 'Invalid or expired authentication session.' };
  }

  const { data: roleRow, error: roleErr } = await admin
    .from('user_roles')
    .select('role')
    .eq('user_id', userData.user.id)
    .maybeSingle();

  if (roleErr) {
    throw { status: 500, message: 'Failed to verify user role.' };
  }

  const role = roleRow?.role || 'STUDENT';
  if (!allowedRoles.includes(role)) {
    // Audit unauthorized attempts
    await admin.from('admin_activity_logs').insert({
      actor_id: userData.user.id,
      actor_email: userData.user.email || null,
      actor_role: role,
      action: 'auth.unauthorized_admin_call',
      entity_type: 'edge_function',
      entity_id: new URL(req.url).pathname,
      result: 'denied',
      metadata: { required_roles: allowedRoles },
    });
    throw { status: 403, message: 'Forbidden: insufficient administrative permissions.' };
  }

  return { user: { id: userData.user.id, email: userData.user.email }, role, admin };
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

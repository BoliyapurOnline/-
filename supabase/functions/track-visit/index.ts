// Edge Function: track-visit
// Purpose: Privacy-conscious visitor & page-view collector.
//          Uses edge/CDN country headers when available WITHOUT storing raw IP addresses.

import { corsHeaders, getServiceClient, jsonResponse } from '../_shared/auth.ts';

function classifySource(referrerDomain: string): string {
  const ref = referrerDomain.toLowerCase();
  if (!ref) return 'Direct / Unknown';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('bing.') || ref.includes('duckduckgo.') || ref.includes('yahoo.') || ref.includes('yandex.')) {
    return 'Other Search';
  }
  if (ref.includes('facebook.') || ref.includes('fb.com') || ref.includes('m.facebook.')) return 'Facebook';
  if (ref.includes('youtube.') || ref.includes('youtu.be')) return 'YouTube';
  return 'External Referral';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse(req, { error: 'Method not allowed.' }, 405);

  try {
    const body = await req.json();
    const visitorHash = String(body?.visitor_hash || '').trim().slice(0, 128);
    const sessionId = String(body?.session_id || '').trim().slice(0, 128);
    if (visitorHash.length < 8 || sessionId.length < 8) {
      return jsonResponse(req, { error: 'Invalid anonymous identifiers.' }, 400);
    }

    const rawRef = String(body?.referrer_domain || '').trim().slice(0, 120);
    const sourceBucket = rawRef ? classifySource(rawRef) : 'Direct / Unknown';
    const device = ['Desktop', 'Mobile', 'Tablet', 'Unknown'].includes(String(body?.device_type))
      ? String(body.device_type)
      : 'Unknown';

    // Read aggregated geo country header only — NEVER store raw IP address.
    const countryCode = (
      req.headers.get('cf-ipcountry') ||
      req.headers.get('x-vercel-ip-country') ||
      req.headers.get('x-country-code') ||
      ''
    ).toUpperCase().slice(0, 4) || null;
    const region = (req.headers.get('cf-region') || req.headers.get('x-vercel-ip-country-region') || '').slice(0, 80) || null;

    const admin = getServiceClient();
    const { data, error } = await admin.rpc('record_page_visit', {
      p_visitor_hash: visitorHash,
      p_session_id: sessionId,
      p_path: String(body?.path || '/').slice(0, 200),
      p_page_title: String(body?.page_title || '').slice(0, 160),
      p_referrer_domain: rawRef || null,
      p_source_bucket: sourceBucket,
      p_device_type: device,
      p_country_code: countryCode === 'XX' ? null : countryCode,
      p_region: region,
      p_duration_sec: Math.max(0, Math.min(86400, Number(body?.duration_sec || 0))),
      p_is_new_visitor: typeof body?.is_new_visitor === 'boolean' ? body.is_new_visitor : null,
    });

    if (error) return jsonResponse(req, { error: error.message }, 500);
    return jsonResponse(req, { ok: true, id: data });
  } catch (err) {
    return jsonResponse(req, { error: err instanceof Error ? err.message : 'Failed to record visit.' }, 400);
  }
});

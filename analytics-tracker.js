/* ============================================================================
 * TUSHER NIHONGO ACADEMY — PRIVACY-CONSCIOUS VISITOR ANALYTICS
 * * Tracks unique visitors vs returning visitors vs page views cleanly.
 * * NEVER collects passwords, private student notes, messages, or raw IPs.
 * * Includes lightweight privacy notice + opt-out toggle.
 * ============================================================================ */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://fqberthfsphbcbalmrit.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxYmVydGhmc3BoYmNiYWxtcml0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxMzU0ODgsImV4cCI6MjExMzcxMTQ4OH0.2Wo8dwu4B9-FCUZOSVeh2mdLbURCpbJP7k_CPD-hPLQ';
  const VID_KEY = 'tna_anon_vid_v1';
  const SID_KEY = 'tna_anon_sid_v1';
  const SEEN_KEY = 'tna_anon_seen_before_v1';
  const OPT_OUT_KEY = 'tna_analytics_optout';
  const NOTICE_DISMISS_KEY = 'tna_privacy_notice_ack_v1';

  const VIEW_TITLES = {
    progress: 'Learning Dashboard',
    lessons: 'Lessons & Vocabulary',
    grammar: 'Grammar Center',
    n3: 'N3 Weekly Video Classroom',
    kanji: 'Kanji Master N5-N1',
    radical: 'Radical Guide',
    listening: 'N5 Listening Center',
    listeningN4: 'N4 Listening Center',
    mockCenter: 'JLPT Mock Test Center',
    quiz: 'Quiz Arena',
    review: 'Smart Vocabulary Review',
    savedWords: 'Saved Vocabulary',
    notes: 'Personal Study Notes',
    reference: 'Japanese Reference Library',
    japanHistory: 'Japan History Knowledge Center',
    japanNews: 'Japan Student Visa & News',
    entertainment: 'TUSHER PLAY · Video & Music',
    settings: 'Settings & Data',
  };

  let lastViewPath = null;
  let lastViewStart = Date.now();
  let analyticsDisabledByAdmin = false;

  function randomId(prefix) {
    if (window.crypto?.randomUUID) return prefix + '_' + window.crypto.randomUUID().replace(/-/g, '');
    return prefix + '_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function getIds() {
    let vid = localStorage.getItem(VID_KEY);
    let isNew = false;
    if (!vid) {
      vid = randomId('v');
      localStorage.setItem(VID_KEY, vid);
      isNew = !localStorage.getItem(SEEN_KEY);
    }
    localStorage.setItem(SEEN_KEY, '1');
    let sid = sessionStorage.getItem(SID_KEY);
    if (!sid) {
      sid = randomId('s');
      sessionStorage.setItem(SID_KEY, sid);
    }
    return { vid, sid, isNew };
  }

  function getDeviceType() {
    const ua = (navigator.userAgent || '').toLowerCase();
    if (/ipad|tablet/.test(ua) || (window.innerWidth >= 600 && window.innerWidth <= 1024 && /android/.test(ua))) {
      return 'Tablet';
    }
    if (/mobi|iphone|ipod|android/.test(ua)) return 'Mobile';
    return 'Desktop';
  }

  function getReferrerDomain() {
    try {
      if (!document.referrer) return '';
      const host = new URL(document.referrer).hostname.toLowerCase();
      if (host === location.hostname.toLowerCase()) return '';
      return host.slice(0, 120);
    } catch (_) { return ''; }
  }

  function classifySource(ref) {
    const r = (ref || '').toLowerCase();
    if (!r) return 'Direct / Unknown';
    if (r.includes('google.')) return 'Google Search';
    if (r.includes('bing.') || r.includes('duckduckgo.') || r.includes('yahoo.') || r.includes('yandex.')) return 'Other Search';
    if (r.includes('facebook.') || r.includes('fb.com')) return 'Facebook';
    if (r.includes('youtube.') || r.includes('youtu.be')) return 'YouTube';
    return 'External Referral';
  }

  async function sendVisit(path, title, durationSec = 0) {
    if (analyticsDisabledByAdmin || localStorage.getItem(OPT_OUT_KEY) === '1') return;
    if (location.pathname.includes('/admin')) return;
    const { vid, sid, isNew } = getIds();
    const refDomain = getReferrerDomain();
    const payload = {
      visitor_hash: vid,
      session_id: sid,
      is_new_visitor: isNew,
      path: String(path || '/').slice(0, 200),
      page_title: String(title || document.title || '').slice(0, 160),
      referrer_domain: refDomain || null,
      source_bucket: classifySource(refDomain),
      device_type: getDeviceType(),
      duration_sec: Math.max(0, Math.min(86400, Math.round(durationSec))),
    };

    // Primary: track-visit Edge Function (captures aggregated country header, zero raw IP)
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/track-visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
        body: JSON.stringify(payload),
        keepalive: true,
      });
      if (res.ok) return;
    } catch (_) { /* Fall back to direct RPC below */ }

    // Fallback: validated Supabase RPC if Edge Function is not deployed yet
    try {
      if (!window.supabase?.createClient) return;
      const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      await client.rpc('record_page_visit', {
        p_visitor_hash: payload.visitor_hash,
        p_session_id: payload.session_id,
        p_path: payload.path,
        p_page_title: payload.page_title,
        p_referrer_domain: payload.referrer_domain,
        p_source_bucket: payload.source_bucket,
        p_device_type: payload.device_type,
        p_country_code: null,
        p_region: null,
        p_duration_sec: payload.duration_sec,
        p_is_new_visitor: payload.is_new_visitor,
      });
    } catch (_) { /* Never disrupt student learning experience */ }
  }

  function trackView(viewName) {
    const now = Date.now();
    const durationSec = lastViewPath ? (now - lastViewStart) / 1000 : 0;
    const path = viewName ? `/#${viewName}` : '/#home';
    if (path === lastViewPath) return;
    lastViewPath = path;
    lastViewStart = now;
    const title = VIEW_TITLES[viewName] || 'Home · Tusher Nihongo Academy';
    sendVisit(path, title, durationSec);
  }

  function showPrivacyNotice(notice) {
    if (!notice || notice.enabled === false) return;
    if (localStorage.getItem(NOTICE_DISMISS_KEY) === '1') return;
    if (document.getElementById('tnaPrivacyToast')) return;
    const el = document.createElement('div');
    el.id = 'tnaPrivacyToast';
    el.setAttribute('style', 'position:fixed;left:14px;bottom:14px;z-index:990;max-width:360px;background:#10203d;color:#eef3ff;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:12px 14px;box-shadow:0 12px 32px rgba(0,0,0,.28);font:400 12px/1.45 "Hind Siliguri",system-ui,sans-serif;');
    const txt = notice.text || 'We use anonymous, privacy-friendly page-view analytics (no passwords, notes, or raw IP addresses) to improve learning content.';
    const optedOut = localStorage.getItem(OPT_OUT_KEY) === '1';
    el.innerHTML = `<div style="margin-bottom:8px;"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button id="tnaPrivOpt" type="button" style="background:transparent;color:#d0dcf5;border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:5px 10px;font-size:11px;cursor:pointer;">${optedOut ? 'Enable Analytics' : 'Opt Out'}</button>
        <button id="tnaPrivOk" type="button" style="background:#2d62e8;color:#fff;border:0;border-radius:8px;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;">OK</button>
      </div>`;
    el.firstElementChild.textContent = txt;
    document.body.appendChild(el);
    el.querySelector('#tnaPrivOk').addEventListener('click', () => {
      localStorage.setItem(NOTICE_DISMISS_KEY, '1');
      el.remove();
    });
    el.querySelector('#tnaPrivOpt').addEventListener('click', () => {
      const next = localStorage.getItem(OPT_OUT_KEY) === '1' ? '0' : '1';
      localStorage.setItem(OPT_OUT_KEY, next);
      localStorage.setItem(NOTICE_DISMISS_KEY, '1');
      el.remove();
    });
  }

  function hookSwitchView() {
    if (typeof window.switchView === 'function' && !window.switchView.__tnaTracked) {
      const orig = window.switchView;
      const wrapped = function (view, btn) {
        const res = orig.apply(this, arguments);
        try { trackView(String(view || 'home')); } catch (_) {}
        return res;
      };
      wrapped.__tnaTracked = true;
      window.switchView = wrapped;
    }
  }

  function init() {
    hookSwitchView();
    window.addEventListener('tna:cms-ready', (e) => {
      const cfg = e.detail?.settings?.analytics_config;
      if (cfg && cfg.enabled === false) analyticsDisabledByAdmin = true;
      showPrivacyNotice(e.detail?.settings?.privacy_notice);
    });
    // Record initial landing view once per page load
    setTimeout(() => {
      hookSwitchView();
      trackView((location.hash || '').replace(/^#/, '') || 'home');
    }, 600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();

  window.TNA_ANALYTICS = { trackView, optOut: () => localStorage.setItem(OPT_OUT_KEY, '1'), optIn: () => localStorage.setItem(OPT_OUT_KEY, '0') };
})();

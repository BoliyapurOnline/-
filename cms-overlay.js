/* ============================================================================
 * TUSHER NIHONGO ACADEMY — HYBRID CMS OVERLAY (NON-BREAKING)
 * Safely layers published Supabase cms_items & site_settings on top of the
 * existing static site. If Supabase tables are not deployed yet or offline,
 * the site continues operating 100% normally with zero errors.
 * ============================================================================ */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://fqberthfsphbcbalmrit.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxYmVydGhmc3BoYmNiYWxtcml0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxMzU0ODgsImV4cCI6MjExMzcxMTQ4OH0.2Wo8dwu4B9-FCUZOSVeh2mdLbURCpbJP7k_CPD-hPLQ';
  const OPT_OUT_KEY = 'tna_analytics_optout';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  function injectBanner(id, text, styleType, linkUrl) {
    if (!text || document.getElementById(id)) return;
    if (sessionStorage.getItem('dismiss_' + id) === '1') return;
    const bar = document.createElement('div');
    bar.id = id;
    const colors = styleType === 'warning'
      ? 'background:#fff4db;color:#7a4900;border-bottom:1px solid #f0cf8c;'
      : 'background:#16294f;color:#f5f8ff;border-bottom:1px solid rgba(255,255,255,.15);';
    bar.setAttribute('style', `${colors}padding:9px 16px;font:500 13px/1.4 'Hind Siliguri',system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:12px;position:relative;z-index:500;text-align:center;flex-wrap:wrap;`);
    const safeLink = linkUrl && /^https?:\/\//i.test(linkUrl)
      ? `<a href="${esc(linkUrl)}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;font-weight:700;">Learn more ↗</a>`
      : '';
    bar.innerHTML = `<span>${esc(text)} ${safeLink}</span><button type="button" aria-label="Dismiss" style="background:transparent;border:0;color:inherit;font-size:18px;cursor:pointer;line-height:1;opacity:.8;">×</button>`;
    bar.querySelector('button').addEventListener('click', () => {
      sessionStorage.setItem('dismiss_' + id, '1');
      bar.remove();
    });
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function loadOptionalThirdPartyAnalytics(cfg) {
    if (!cfg || localStorage.getItem(OPT_OUT_KEY) === '1') return;
    // Optional Cloudflare Web Analytics beacon (public token only)
    if (cfg.cloudflare_beacon_token && /^[a-zA-Z0-9_-]{8,80}$/.test(cfg.cloudflare_beacon_token)) {
      if (!document.querySelector('script[data-cf-beacon]')) {
        const s = document.createElement('script');
        s.defer = true;
        s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
        s.setAttribute('data-cf-beacon', JSON.stringify({ token: cfg.cloudflare_beacon_token }));
        document.head.appendChild(s);
      }
    }
    // Optional Umami Analytics (public website ID & HTTPS URL only)
    if (cfg.umami_website_id && cfg.umami_script_url && /^https:\/\//i.test(cfg.umami_script_url)) {
      if (!document.querySelector('script[data-website-id]')) {
        const s = document.createElement('script');
        s.defer = true;
        s.src = cfg.umami_script_url;
        s.setAttribute('data-website-id', cfg.umami_website_id);
        document.head.appendChild(s);
      }
    }
  }

  function applySettings(settingsMap) {
    const titleObj = settingsMap.site_title;
    if (titleObj && titleObj.value) document.title = String(titleObj.value);

    const maint = settingsMap.maintenance_notice;
    if (maint && maint.enabled && maint.message) {
      injectBanner('tnaMaintenanceBanner', maint.message, 'warning', '');
    }

    const ann = settingsMap.homepage_announcement;
    const notice = settingsMap.notice_banner;
    if (ann && ann.enabled && ann.text) {
      injectBanner('tnaAnnouncementBanner', ann.text, 'info', notice?.link || '');
    }

    const visible = settingsMap.visible_sections;
    if (visible && typeof visible === 'object') {
      Object.keys(visible).forEach((key) => {
        if (visible[key] === false) {
          document.querySelectorAll(`.sidebar .nav[data-view="${key}"]`).forEach((el) => {
            el.style.display = 'none';
          });
        }
      });
    }

    if (settingsMap.analytics_config) {
      loadOptionalThirdPartyAnalytics(settingsMap.analytics_config);
    }
  }

  async function init() {
    if (!window.supabase?.createClient) return;
    try {
      const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const [settingsRes, cmsRes] = await Promise.all([
        client.from('site_settings').select('setting_key, setting_value').eq('is_public', true),
        client.from('cms_items').select('id, content_type, source_key, jlpt_level, lesson_number, sort_order, title, subtitle, summary, body_json, media_url, updated_at').eq('status', 'published').is('deleted_at', null).order('sort_order', { ascending: true }),
      ]);
      const settingsMap = {};
      if (!settingsRes.error && Array.isArray(settingsRes.data)) {
        settingsRes.data.forEach((r) => { settingsMap[r.setting_key] = r.setting_value; });
        applySettings(settingsMap);
      }
      const items = !cmsRes.error && Array.isArray(cmsRes.data) ? cmsRes.data : [];
      window.TNA_CMS_OVERLAY = { ready: true, settings: settingsMap, items };
      window.dispatchEvent(new CustomEvent('tna:cms-ready', { detail: window.TNA_CMS_OVERLAY }));
    } catch (_) {
      // Silently ignore when Supabase migration has not been applied yet
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

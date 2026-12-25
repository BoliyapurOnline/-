/* ============================================================================
 * TUSHER NIHONGO ACADEMY — SUPER ADMIN CONTROL CENTER
 * Security: Uses ONLY the public Supabase anon key. ALL privileged access is
 * enforced server-side by Supabase Auth + Postgres RLS + Edge Functions.
 * Never add service_role keys or hardcoded passwords here.
 * ============================================================================ */
(function () {
  'use strict';

  const SUPABASE_URL = 'https://fqberthfsphbcbalmrit.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxYmVydGhmc3BoYmNiYWxtcml0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxMzU0ODgsImV4cCI6MjExMzcxMTQ4OH0.2Wo8dwu4B9-FCUZOSVeh2mdLbURCpbJP7k_CPD-hPLQ';
  const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'];
  const CMS_TYPES = [
    ['lesson', 'Lessons'],
    ['vocabulary', 'Vocabulary'],
    ['grammar', 'Grammar'],
    ['kanji', 'Kanji'],
    ['video', 'Videos'],
    ['quiz', 'Quizzes'],
    ['resource', 'Learning Resources'],
    ['japan_history', 'Japan History'],
    ['announcement', 'Announcements'],
    ['notice', 'Notices'],
    ['category', 'Categories'],
    ['media', 'Media & Files'],
  ];
  const SECTION_META = {
    overview: ['Dashboard Overview', 'Real-time operational summary for Tusher Nihongo Academy'],
    analytics: ['Website Analytics', 'Unique visitors, page views, traffic sources, devices & geography'],
    visitors: ['Visitor Management', 'Privacy-conscious session monitoring & consent settings'],
    students: ['Student Management', 'Safe student administration (private notes remain hidden by default)'],
    permissions: ['User Permissions', 'Role-based access control (RBAC) — SUPER_ADMIN managed'],
    'cms-all': ['All Content Hub', 'Create, edit, publish, archive, restore & bulk manage records'],
    'cms-lesson': ['Lesson Management', 'Manage Japanese lessons while preserving existing numbering'],
    'cms-vocabulary': ['Vocabulary Management', 'Japanese words, Bangla & English meanings, examples'],
    'cms-grammar': ['Grammar Management', 'Grammar patterns, explanations, and example sentences'],
    'cms-kanji': ['Kanji Management', 'Kanji entries, readings, meanings, and stroke notes'],
    'cms-video': ['Video Management', 'Manage video links while preserving existing URLs & Drive IDs'],
    'cms-quiz': ['Quiz Management', 'Manage quiz questions, options, answers, and mock sets'],
    'cms-resource': ['Resources & Japan History', 'Study materials, PDFs, links, and Japan History entries'],
    'cms-announcement': ['Announcements & Notices', 'Public homepage announcements and notice banners'],
    'cms-media': ['Media and Files', 'Preserve & manage external video/PDF/image/Drive references'],
    database: ['Database Management', 'Safe read-only database health, table counts & RLS overview'],
    security: ['Security Center', 'Auth status, RBAC admins, RLS health & configuration warnings'],
    logs: ['Activity Logs', 'Immutable audit trail of all administrative actions'],
    backups: ['Backup and Recovery', 'Verified backup checkpoints & snapshot export workflow'],
    settings: ['Website Settings', 'Manage public site metadata, banners, sections & analytics config'],
  };

  let client = null;
  let currentUser = null;
  let currentRole = 'VISITOR';
  let currentSection = 'overview';
  let analyticsDays = 30;
  let selectedCmsIds = new Set();

  const $ = (id) => document.getElementById(id);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
  const fmtDate = (iso) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString(); } catch (_) { return String(iso); }
  };
  const fmtBytes = (n) => {
    const b = Number(n || 0);
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(2) + ' MB';
  };

  function toast(msg, type = 'info') {
    const stack = $('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  function setAuthStatus(msg, isError = false) {
    const el = $('authStatus');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('is-error', isError);
  }

  function openModal(title, bodyHtml, footerButtons = []) {
    $('modalTitle').textContent = title;
    $('modalBody').innerHTML = bodyHtml;
    const foot = $('modalFooter');
    foot.innerHTML = '';
    footerButtons.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = b.type || 'button';
      btn.className = 'btn ' + (b.className || 'btn-outline');
      btn.textContent = b.label;
      btn.addEventListener('click', () => b.onClick && b.onClick(btn));
      foot.appendChild(btn);
    });
    $('modalBackdrop').hidden = false;
  }
  function closeModal() { $('modalBackdrop').hidden = true; }

  async function invokeEdge(name, { method = 'GET', query = {}, body = null } = {}) {
    const { data: sessionData } = await client.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) throw new Error('Authentication session expired. Please sign in again.');
    const qs = new URLSearchParams(query).toString();
    const url = `${SUPABASE_URL}/functions/v1/${name}${qs ? '?' + qs : ''}`;
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json?.error || `Edge function ${name} failed (${res.status}).`);
    return json;
  }

  async function logAction(action, entityType, entityId = null, metadata = {}) {
    try {
      await client.rpc('log_admin_action', {
        p_action: action,
        p_entity_type: entityType,
        p_entity_id: entityId ? String(entityId) : null,
        p_result: 'success',
        p_metadata: metadata,
      });
    } catch (_) { /* Never crash UI on secondary log call */ }
  }

  // ---------- AUTH GATE ----------
  async function checkAccess(session) {
    $('authChecking').hidden = false;
    $('adminLoginForm').hidden = true;
    $('accessDeniedBox').hidden = true;
    setAuthStatus('');

    if (!session?.user) {
      currentUser = null;
      currentRole = 'VISITOR';
      $('authGate').hidden = false;
      $('adminShell').hidden = true;
      $('authChecking').hidden = true;
      $('adminLoginForm').hidden = false;
      return;
    }

    currentUser = session.user;
    // Backend-enforced role verification via RPC (NOT frontend email comparison)
    const { data: role, error } = await client.rpc('get_my_role');
    if (error) {
      $('authChecking').hidden = true;
      $('accessDeniedBox').hidden = false;
      $('accessDeniedMsg').textContent =
        'Could not verify admin role from Supabase backend. Make sure 001_super_admin_foundation.sql has been executed. (' + error.message + ')';
      return;
    }

    currentRole = role || 'STUDENT';
    if (!ADMIN_ROLES.includes(currentRole)) {
      $('authChecking').hidden = true;
      $('accessDeniedBox').hidden = false;
      $('accessDeniedMsg').textContent =
        `Signed in as ${currentUser.email || 'user'} (role: ${currentRole}). Only authorized administrators can enter this control center.`;
      return;
    }

    $('authGate').hidden = true;
    $('adminShell').hidden = false;
    $('sidebarUserEmail').textContent = currentUser.email || 'Authorized Admin';
    $('sidebarUserRole').textContent = currentRole;
    applyRoleNavVisibility();
    navigate(currentSection);
  }

  function applyRoleNavVisibility() {
    const restricted = new Set(['students', 'permissions', 'database', 'security', 'logs', 'backups', 'settings', 'analytics', 'visitors']);
    document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => {
      const sec = btn.dataset.section;
      const hide = currentRole === 'CONTENT_MANAGER' && restricted.has(sec);
      btn.hidden = hide;
    });
  }

  // ---------- NAVIGATION ----------
  function navigate(section) {
    if (!SECTION_META[section]) section = 'overview';
    currentSection = section;
    const [title, sub] = SECTION_META[section];
    $('pageTitle').textContent = title;
    $('pageSubtitle').textContent = sub;
    document.querySelectorAll('#sidebarNav .nav-item').forEach((b) => b.classList.toggle('active', b.dataset.section === section));
    $('adminSidebar').classList.remove('open');
    $('mobileBackdrop').hidden = true;
    selectedCmsIds.clear();
    renderSection(section);
  }

  async function renderSection(section) {
    const root = $('contentRoot');
    root.innerHTML = '<div class="loading-box">Loading…</div>';
    try {
      if (section === 'overview') return await renderOverview(root);
      if (section === 'analytics') return await renderAnalytics(root);
      if (section === 'visitors') return await renderVisitors(root);
      if (section === 'students') return await renderStudents(root);
      if (section === 'permissions') return await renderPermissions(root);
      if (section.startsWith('cms-')) return await renderCms(root, section.replace('cms-', ''));
      if (section === 'database') return await renderDatabase(root);
      if (section === 'security') return await renderSecurity(root);
      if (section === 'logs') return await renderLogs(root);
      if (section === 'backups') return await renderBackups(root);
      if (section === 'settings') return await renderSettings(root);
    } catch (err) {
      root.innerHTML = `<div class="alert alert-danger"><strong>Unable to load this section</strong><p>${esc(err.message || err)}</p></div>`;
    }
  }

  // ---------- SIMPLE SVG CHARTS ----------
  function renderLineChart(series, valueKey = 'page_views', secondKey = 'unique_visitors') {
    if (!series || !series.length) return '<div class="empty-state"><strong>No visitor data yet</strong>Data will appear here once visitors browse the live site.</div>';
    const w = 680, h = 210, pad = 28;
    const maxV = Math.max(1, ...series.map((d) => Math.max(Number(d[valueKey] || 0), Number(d[secondKey] || 0))));
    const stepX = series.length > 1 ? (w - pad * 2) / (series.length - 1) : 0;
    const toPt = (val, i) => {
      const x = series.length > 1 ? pad + i * stepX : w / 2;
      const y = h - pad - ((Number(val || 0) / maxV) * (h - pad * 2));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };
    const path1 = series.map((d, i) => toPt(d[valueKey], i)).join(' ');
    const path2 = secondKey ? series.map((d, i) => toPt(d[secondKey], i)).join(' ') : '';
    const labels = series.filter((_, i) => i === 0 || i === series.length - 1 || i === Math.floor(series.length / 2))
      .map((d) => {
        const i = series.indexOf(d);
        const x = series.length > 1 ? pad + i * stepX : w / 2;
        const txt = String(d.bucket || '').slice(5, 16).replace('T', ' ');
        return `<text x="${x}" y="${h - 8}" text-anchor="middle" fill="#6b7a93" font-size="10">${esc(txt)}</text>`;
      }).join('');
    return `
      <svg viewBox="0 0 ${w} ${h}" class="chart-svg" role="img" aria-label="Traffic chart">
        <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#dfe6f2"/>
        <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#dfe6f2"/>
        <text x="${pad - 6}" y="${pad + 4}" text-anchor="end" fill="#6b7a93" font-size="10">${maxV}</text>
        <text x="${pad - 6}" y="${h - pad}" text-anchor="end" fill="#6b7a93" font-size="10">0</text>
        <polyline fill="none" stroke="#2554d9" stroke-width="2.5" stroke-linejoin="round" points="${path1}"/>
        ${path2 ? `<polyline fill="none" stroke="#0d8a64" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="5 3" points="${path2}"/>` : ''}
        ${labels}
      </svg>
      <div class="btn-row small muted" style="margin-top:6px">
        <span><b style="color:#2554d9">━━</b> Page Views</span>
        ${secondKey ? '<span><b style="color:#0d8a64">┄┄</b> Unique Visitors</span>' : ''}
      </div>`;
  }

  function renderBars(rows, labelKey, valueKey, colorClass = '') {
    if (!rows || !rows.length) return '<div class="empty-state small">No data collected yet.</div>';
    const max = Math.max(1, ...rows.map((r) => Number(r[valueKey] || 0)));
    return `<div class="bar-list">${rows.map((r) => {
      const val = Number(r[valueKey] || 0);
      const pct = Math.max(2, Math.round((val / max) * 100));
      return `<div>
        <div class="bar-row-head"><span>${esc(r[labelKey] || 'Unknown')}</span><strong>${val}</strong></div>
        <div class="bar-track"><div class="bar-fill ${colorClass}" style="width:${pct}%"></div></div>
      </div>`;
    }).join('')}</div>`;
  }

  // ---------- 1. OVERVIEW ----------
  async function renderOverview(root) {
    const { data: sum, error } = await client.rpc('get_admin_dashboard_summary');
    if (error) throw error;
    let analytics = null;
    if (currentRole !== 'CONTENT_MANAGER') {
      const { data: aData } = await client.rpc('get_analytics_summary', { p_days: 30 });
      analytics = aData;
    }

    const lastBackup = sum.last_backup
      ? `<span class="badge badge-success">Verified</span> ${esc(fmtDate(sum.last_backup.created_at))}`
      : '<span class="badge badge-warning">No verified backup yet</span>';

    root.innerHTML = `
      ${!sum.last_backup ? `<div class="alert alert-warning"><strong>Backup Reminder:</strong> Create your first verified backup checkpoint inside <a href="#" data-jump="backups">Backup and Recovery</a> before performing permanent deletions or major changes.</div>` : ''}
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label"><span class="kpi-live">Active Visitors (15m)</span></div>
          <div class="kpi-value">${analytics ? analytics.active_now_15m : '—'}</div>
          <div class="kpi-foot">${analytics ? `${analytics.visitors_today} unique today` : 'Admin role required'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Page Views</div>
          <div class="kpi-value">${analytics ? analytics.total_page_views : '—'}</div>
          <div class="kpi-foot">${analytics ? `${analytics.total_recorded_visitors} unique visitors total` : 'Admin role required'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Registered Students</div>
          <div class="kpi-value">${sum.students_total}</div>
          <div class="kpi-foot">${sum.students_active} active · ${sum.students_suspended} suspended</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Managed CMS Records</div>
          <div class="kpi-value">${sum.cms_total}</div>
          <div class="kpi-foot">${sum.cms_published} published · ${sum.cms_draft} draft · ${sum.cms_archived} archived</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">RLS Protected Tables</div>
          <div class="kpi-value">${sum.rls_protected_tables}</div>
          <div class="kpi-foot">${sum.admins_total} authorized staff accounts</div>
        </div>
      </div>

      <div class="panel-grid">
        <div class="panel">
          <div class="panel-head"><h3>Quick Actions</h3></div>
          <div class="btn-row">
            <button class="btn btn-primary" data-jump="cms-lesson">+ Add / Manage Lessons</button>
            <button class="btn btn-outline" data-jump="cms-announcement">+ Post Announcement</button>
            <button class="btn btn-outline" data-jump="students">Manage Students</button>
            <button class="btn btn-outline" data-jump="analytics">View Analytics</button>
            <button class="btn btn-outline" data-jump="backups">Create Backup</button>
          </div>
          <p class="small muted" style="margin:14px 0 0">Last verified backup: ${lastBackup}</p>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Daily Traffic Trend (30 Days)</h3></div>
          ${analytics ? renderLineChart(analytics.daily_series) : '<div class="muted small">Analytics are available to ADMIN & SUPER_ADMIN roles.</div>'}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>Recent Administrative Activity</h3>
          <button class="btn btn-ghost btn-sm" data-jump="logs">View All Logs →</button>
        </div>
        ${(sum.recent_logs || []).length ? `
          <div class="table-wrap"><table>
            <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Result</th></tr></thead>
            <tbody>${sum.recent_logs.map((l) => `
              <tr>
                <td class="small muted">${esc(fmtDate(l.created_at))}</td>
                <td>${esc(l.actor_email || 'system')} <span class="badge">${esc(l.actor_role || '')}</span></td>
                <td class="mono">${esc(l.action)}</td>
                <td>${esc(l.entity_type)} ${l.entity_id ? `<span class="muted mono">${esc(String(l.entity_id).slice(0, 12))}</span>` : ''}</td>
                <td><span class="badge ${l.result === 'success' ? 'badge-success' : l.result === 'denied' ? 'badge-danger' : 'badge-warning'}">${esc(l.result)}</span></td>
              </tr>`).join('')}
            </tbody>
          </table></div>` : '<div class="empty-state"><strong>No activity logs yet</strong>Actions performed in the Control Center will be recorded here.</div>'}
      </div>`;

    root.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(el.dataset.jump);
    }));
  }

  // ---------- 2. WEBSITE ANALYTICS ----------
  async function renderAnalytics(root) {
    const { data: a, error } = await client.rpc('get_analytics_summary', { p_days: analyticsDays });
    if (error) throw error;

    root.innerHTML = `
      <div class="toolbar">
        <strong>Date Range:</strong>
        <select id="analyticsRange" class="select">
          <option value="7" ${analyticsDays === 7 ? 'selected' : ''}>Last 7 Days</option>
          <option value="30" ${analyticsDays === 30 ? 'selected' : ''}>Last 30 Days</option>
          <option value="90" ${analyticsDays === 90 ? 'selected' : ''}>Last 90 Days</option>
          <option value="365" ${analyticsDays === 365 ? 'selected' : ''}>Last 365 Days</option>
        </select>
        <div class="toolbar-spacer"></div>
        <span class="badge badge-success">Privacy-Safe · No Raw IPs Stored</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label"><span class="kpi-live">Active Now (15m)</span></div><div class="kpi-value">${a.active_now_15m}</div><div class="kpi-foot">Active unique sessions</div></div>
        <div class="kpi-card"><div class="kpi-label">Visitors Today</div><div class="kpi-value">${a.visitors_today}</div><div class="kpi-foot">Yesterday: ${a.visitors_yesterday}</div></div>
        <div class="kpi-card"><div class="kpi-label">This Week / Month</div><div class="kpi-value">${a.visitors_week} / ${a.visitors_month}</div><div class="kpi-foot">Unique anonymous visitors</div></div>
        <div class="kpi-card"><div class="kpi-label">New vs Returning (${a.range_days}d)</div><div class="kpi-value">${a.new_visitors_range} / ${a.returning_visitors_range}</div><div class="kpi-foot">Unique in range: ${a.unique_visitors_range}</div></div>
        <div class="kpi-card"><div class="kpi-label">Page Views (${a.range_days}d)</div><div class="kpi-value">${a.page_views_range}</div><div class="kpi-foot">All-time views: ${a.total_page_views}</div></div>
      </div>

      <div class="panel-grid">
        <div class="panel"><div class="panel-head"><h3>Daily Visitors & Page Views</h3></div>${renderLineChart(a.daily_series)}</div>
        <div class="panel"><div class="panel-head"><h3>Hourly Activity (Last 24 Hours)</h3></div>${renderLineChart(a.hourly_series)}</div>
      </div>

      <div class="panel"><div class="panel-head"><h3>Monthly Trend (Last 12 Months)</h3></div>${renderLineChart(a.monthly_series)}</div>

      <div class="panel-grid three">
        <div class="panel"><div class="panel-head"><h3>Traffic Sources</h3></div>${renderBars(a.sources, 'source', 'page_views')}</div>
        <div class="panel"><div class="panel-head"><h3>Device Analytics</h3></div>${renderBars(a.devices, 'device', 'visitors', 'gold')}</div>
        <div class="panel"><div class="panel-head"><h3>Aggregated Countries</h3></div>${renderBars(a.countries, 'country_code', 'visitors', 'green')}<p class="small muted" style="margin:10px 0 0">Requires <code>track-visit</code> Edge Function country header or optional Cloudflare/Umami integration.</p></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Most Visited Pages</h3></div>
        ${(a.top_pages || []).length ? `<div class="table-wrap"><table>
          <thead><tr><th>Page Title</th><th>URL / View</th><th>Page Views</th><th>Unique Visitors</th><th>Avg Engagement</th></tr></thead>
          <tbody>${a.top_pages.map((p) => `
            <tr>
              <td><strong>${esc(p.page_title)}</strong></td>
              <td class="mono muted">${esc(p.path)}</td>
              <td>${p.page_views}</td>
              <td>${p.unique_visitors}</td>
              <td>${p.avg_engagement_sec ? `${p.avg_engagement_sec}s` : '—'}</td>
            </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-state"><strong>No page views yet</strong>Once analytics-tracker.js is live on the site, pages will rank here.</div>'}
      </div>`;

    $('analyticsRange').addEventListener('change', (e) => {
      analyticsDays = Number(e.target.value);
      renderAnalytics(root);
    });
  }

  // ---------- 3. VISITOR MANAGEMENT ----------
  async function renderVisitors(root) {
    const [{ data: visits, error }, { data: settingsRow }] = await Promise.all([
      client.from('analytics_visits').select('id, created_at, path, page_title, source_bucket, device_type, country_code, is_new_visitor, duration_sec').order('created_at', { ascending: false }).limit(50),
      client.from('site_settings').select('setting_value').eq('setting_key', 'privacy_notice').maybeSingle(),
    ]);
    if (error) throw error;
    const notice = settingsRow?.setting_value || { enabled: true, text: '' };

    root.innerHTML = `
      <div class="alert alert-info"><strong>Privacy-First Tracking:</strong> No passwords, private student notes, personal messages, or raw IP addresses are stored. Visitors are represented solely by anonymous daily/local hashed IDs.</div>
      <div class="panel">
        <div class="panel-head">
          <h3>Recent Anonymous Visits (Last 50)</h3>
          <button class="btn btn-outline btn-sm" id="editPrivacyBtn">Edit Privacy Notice</button>
        </div>
        <p class="small muted">Notice banner status: <span class="badge ${notice.enabled ? 'badge-success' : ''}">${notice.enabled ? 'Enabled' : 'Disabled'}</span> ${esc(notice.text || '')}</p>
        ${(visits || []).length ? `<div class="table-wrap"><table>
          <thead><tr><th>Time</th><th>Page</th><th>Type</th><th>Source</th><th>Device</th><th>Country</th><th>Duration</th></tr></thead>
          <tbody>${visits.map((v) => `
            <tr>
              <td class="small muted">${esc(fmtDate(v.created_at))}</td>
              <td class="cell-title"><strong>${esc(v.page_title || v.path)}</strong><small class="mono">${esc(v.path)}</small></td>
              <td><span class="badge ${v.is_new_visitor ? 'badge-primary' : 'badge-success'}">${v.is_new_visitor ? 'New' : 'Returning'}</span></td>
              <td>${esc(v.source_bucket)}</td>
              <td>${esc(v.device_type)}</td>
              <td>${esc(v.country_code || '—')}</td>
              <td>${v.duration_sec ? `${v.duration_sec}s` : '—'}</td>
            </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-state"><strong>No visits recorded yet</strong>Visit the live academy site after enabling the tracker to see anonymous records.</div>'}
      </div>`;

    $('editPrivacyBtn').addEventListener('click', () => navigate('settings'));
  }

  // ---------- 4. STUDENT MANAGEMENT ----------
  async function renderStudents(root, opts = {}) {
    const search = opts.search || '';
    const level = opts.level || 'ALL';
    const status = opts.status || 'all';
    let data;
    try {
      data = await invokeEdge('admin-students', { method: 'GET', query: { search, level, status, page: opts.page || 1, per_page: 25 } });
    } catch (e) {
      root.innerHTML = `<div class="alert alert-warning"><strong>Edge Function Setup Required:</strong> <code>admin-students</code> is not reachable yet (${esc(e.message)}). Deploy it with <code>supabase functions deploy admin-students</code> (see <code>supabase/DEPLOYMENT_GUIDE.md</code>).</div>`;
      return;
    }

    const s = data.stats;
    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Registered Students</div><div class="kpi-value">${s.total_registered}</div><div class="kpi-foot">${s.new_last_30d} new (30d)</div></div>
        <div class="kpi-card"><div class="kpi-label">Verified / Unverified</div><div class="kpi-value">${s.verified} / ${s.unverified}</div><div class="kpi-foot">Email confirmation status</div></div>
        <div class="kpi-card"><div class="kpi-label">Active / Suspended</div><div class="kpi-value">${s.active} / ${s.suspended}</div><div class="kpi-foot">Account standing</div></div>
        <div class="kpi-card"><div class="kpi-label">Level Distribution</div><div class="kpi-value small" style="font-size:13px;font-weight:600;line-height:1.8">${Object.entries(s.levels || {}).map(([k, v]) => `<span class="badge badge-primary">${esc(k)}: ${v}</span>`).join(' ') || '—'}</div></div>
      </div>

      <div class="panel">
        <div class="toolbar">
          <input id="stuSearch" class="input" placeholder="Search name or email…" value="${esc(search)}">
          <select id="stuLevel" class="select">
            <option value="ALL" ${level === 'ALL' ? 'selected' : ''}>All Levels</option>
            ${['N5', 'N4', 'N3', 'N2', 'N1'].map((l) => `<option value="${l}" ${level === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <select id="stuStatus" class="select">
            <option value="all" ${status === 'all' ? 'selected' : ''}>All Statuses</option>
            <option value="active" ${status === 'active' ? 'selected' : ''}>Active</option>
            <option value="suspended" ${status === 'suspended' ? 'selected' : ''}>Suspended</option>
          </select>
          <button id="stuFilterBtn" class="btn btn-primary btn-sm">Filter</button>
          <div class="toolbar-spacer"></div>
          <span class="small muted">Private student notes are hidden by default</span>
        </div>

        <div class="table-wrap"><table>
          <thead><tr><th>Student</th><th>Level</th><th>Role</th><th>Verified</th><th>Status</th><th>Progress Summary</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>${(data.items || []).map((u) => `
            <tr>
              <td class="cell-title"><strong>${esc(u.display_name)}</strong><small>${esc(u.email)}</small></td>
              <td><span class="badge badge-primary">${esc(u.jlpt_level)}</span></td>
              <td><span class="badge ${u.role === 'SUPER_ADMIN' ? 'badge-gold' : ''}">${esc(u.role)}</span></td>
              <td><span class="badge ${u.email_verified ? 'badge-success' : 'badge-warning'}">${u.email_verified ? 'Verified' : 'Unverified'}</span></td>
              <td><span class="badge ${u.account_status === 'active' ? 'badge-success' : 'badge-danger'}">${esc(u.account_status)}</span></td>
              <td class="small muted">Vocab: ${u.progress.vocab_count} · Kanji: ${u.progress.kanji_practiced} · Listen: ${u.progress.listening_n5 + u.progress.listening_n4}</td>
              <td class="small muted">${esc(String(u.created_at || '').slice(0, 10))}</td>
              <td>
                <div class="btn-row">
                  <button class="btn btn-outline btn-xs" data-stu-view="${esc(u.id)}">View</button>
                  <button class="btn btn-outline btn-xs" data-stu-edit="${esc(u.id)}">Edit</button>
                  ${u.id !== currentUser.id ? `<button class="btn ${u.account_status === 'active' ? 'btn-warning' : 'btn-primary'} btn-xs" data-stu-toggle="${esc(u.id)}" data-next="${u.account_status === 'active' ? 'suspend' : 'reactivate'}">${u.account_status === 'active' ? 'Suspend' : 'Reactivate'}</button>` : ''}
                </div>
              </td>
            </tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:24px">No matching students found.</td></tr>'}
          </tbody>
        </table></div>
      </div>`;

    $('stuFilterBtn').addEventListener('click', () => renderStudents(root, {
      search: $('stuSearch').value.trim(), level: $('stuLevel').value, status: $('stuStatus').value,
    }));
    const itemById = (id) => (data.items || []).find((x) => x.id === id);

    root.querySelectorAll('[data-stu-view]').forEach((b) => b.addEventListener('click', () => {
      const u = itemById(b.dataset.stuView);
      if (!u) return;
      openModal(`Student Profile · ${u.display_name}`, `
        <div class="form-grid">
          <div><small class="muted">Email</small><p><b>${esc(u.email)}</b></p></div>
          <div><small class="muted">Role / Status</small><p><span class="badge">${esc(u.role)}</span> <span class="badge ${u.account_status === 'active' ? 'badge-success' : 'badge-danger'}">${esc(u.account_status)}</span></p></div>
          <div><small class="muted">JLPT Level</small><p><b>${esc(u.jlpt_level)}</b></p></div>
          <div><small class="muted">Last Sign-In</small><p>${esc(fmtDate(u.last_sign_in_at))}</p></div>
        </div>
        <div class="alert alert-info" style="margin-top:10px"><strong>Safe Progress Summary (Private notes & passwords excluded):</strong><br>
          Vocabulary studied: <b>${u.progress.vocab_count}</b> · Kanji practiced: <b>${u.progress.kanji_practiced}</b> · Flashcards: <b>${u.progress.flashcards_count}</b> · Radicals: <b>${u.progress.radical_practiced || 0}</b><br>
          N5 Listening attempts: <b>${u.progress.listening_n5}</b> · N4 Listening attempts: <b>${u.progress.listening_n4}</b><br>
          Quiz Stats: <span class="mono">${esc(u.progress.quiz_stats ? JSON.stringify(u.progress.quiz_stats) : 'No quiz stats synced yet')}</span>
        </div>`, [{ label: 'Close', className: 'btn-outline', onClick: closeModal }]);
    }));

    root.querySelectorAll('[data-stu-edit]').forEach((b) => b.addEventListener('click', () => {
      const u = itemById(b.dataset.stuEdit);
      if (!u) return;
      openModal(`Edit Profile · ${u.display_name}`, `
        <label class="field"><span>Display Name</span><input id="editStuName" value="${esc(u.display_name)}"></label>
        <label class="field"><span>JLPT Level</span><select id="editStuLevel">${['N5', 'N4', 'N3', 'N2', 'N1', 'ALL'].map((l) => `<option value="${l}" ${u.jlpt_level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`,
        [
          { label: 'Cancel', onClick: closeModal },
          { label: 'Save Changes', className: 'btn-primary', onClick: async () => {
            await invokeEdge('admin-students', { method: 'POST', body: { action: 'update_profile', user_id: u.id, display_name: $('editStuName').value.trim(), jlpt_level: $('editStuLevel').value } });
            closeModal(); toast('Student profile updated.', 'success'); renderStudents(root, opts);
          }},
        ]);
    }));

    root.querySelectorAll('[data-stu-toggle]').forEach((b) => b.addEventListener('click', () => {
      const u = itemById(b.dataset.stuToggle);
      const act = b.dataset.next;
      if (!u) return;
      openModal(`${act === 'suspend' ? 'Suspend' : 'Reactivate'} Account`, `
        <p>You are about to <b>${act}</b> <b>${esc(u.email)}</b>. Existing learning history is preserved.</p>
        ${act === 'suspend' ? '<label class="field"><span>Reason (recorded in Activity Logs)</span><input id="suspReason" placeholder="Optional reason"></label>' : ''}`,
        [
          { label: 'Cancel', onClick: closeModal },
          { label: act === 'suspend' ? 'Confirm Suspend' : 'Confirm Reactivate', className: act === 'suspend' ? 'btn-danger' : 'btn-primary', onClick: async () => {
            await invokeEdge('admin-students', { method: 'POST', body: { action: act, user_id: u.id, reason: $('suspReason')?.value || '' } });
            closeModal(); toast(`Account ${act}d.`, 'success'); renderStudents(root, opts);
          }},
        ]);
    }));
  }

  // ---------- 5. USER PERMISSIONS ----------
  async function renderPermissions(root) {
    let data;
    try {
      data = await invokeEdge('admin-students', { method: 'GET', query: { per_page: 100 } });
    } catch (e) {
      root.innerHTML = `<div class="alert alert-warning">Deploy <code>admin-students</code> Edge Function to manage user roles securely (${esc(e.message)}).</div>`;
      return;
    }

    root.innerHTML = `
      <div class="alert alert-info"><strong>RBAC Protection:</strong> Only verified <b>SUPER_ADMIN</b> accounts can assign or change roles. Public signup always receives <code>STUDENT</code>, and self-demotion from the last <code>SUPER_ADMIN</code> is blocked in Postgres.</div>
      <div class="panel">
        <div class="table-wrap"><table>
          <thead><tr><th>User</th><th>Verified</th><th>Current Role</th><th>Change Role</th></tr></thead>
          <tbody>${(data.items || []).map((u) => `
            <tr>
              <td class="cell-title"><strong>${esc(u.display_name)}</strong><small>${esc(u.email)}</small></td>
              <td><span class="badge ${u.email_verified ? 'badge-success' : 'badge-warning'}">${u.email_verified ? 'Yes' : 'No'}</span></td>
              <td><span class="badge ${u.role === 'SUPER_ADMIN' ? 'badge-gold' : u.role === 'STUDENT' ? '' : 'badge-primary'}">${esc(u.role)}</span></td>
              <td>
                ${currentRole === 'SUPER_ADMIN' && u.id !== currentUser.id ? `
                  <div class="btn-row">
                    <select class="select" data-role-sel="${esc(u.id)}" style="min-width:160px">
                      ${['STUDENT', 'CONTENT_MANAGER', 'ADMIN', 'SUPER_ADMIN'].map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                    </select>
                    <button class="btn btn-primary btn-sm" data-role-save="${esc(u.id)}">Apply</button>
                  </div>` : `<span class="small muted">${u.id === currentUser.id ? 'Current owner session' : 'SUPER_ADMIN required'}</span>`}
              </td>
            </tr>`).join('')}</tbody>
        </table></div>
      </div>`;

    root.querySelectorAll('[data-role-save]').forEach((b) => b.addEventListener('click', async () => {
      const uid = b.dataset.roleSave;
      const newRole = root.querySelector(`[data-role-sel="${uid}"]`).value;
      openModal('Confirm Role Change', `<p>Change this user's role to <b>${esc(newRole)}</b>? This action is recorded in Activity Logs.</p>`, [
        { label: 'Cancel', onClick: closeModal },
        { label: 'Confirm Change', className: 'btn-primary', onClick: async () => {
          await invokeEdge('admin-students', { method: 'POST', body: { action: 'set_role', user_id: uid, role: newRole } });
          closeModal(); toast('Role updated.', 'success'); renderPermissions(root);
        }},
      ]);
    }));
  }

  // ---------- 6. CONTENT MANAGEMENT (CRUD + ARCHIVE + RESTORE + SAFE PERMANENT DELETE) ----------
  async function renderCms(root, typeFilter = 'all', state = {}) {
    const search = state.search || '';
    const statusFilter = state.status || 'active_all';
    const levelFilter = state.level || 'ALL';

    let query = client.from('cms_items').select('*').order('sort_order', { ascending: true }).order('updated_at', { ascending: false }).limit(200);
    if (typeFilter !== 'all') query = query.eq('content_type', typeFilter);
    if (levelFilter !== 'ALL') query = query.eq('jlpt_level', levelFilter);
    if (statusFilter === 'active_all') query = query.is('deleted_at', null);
    else if (statusFilter === 'archived') query = query.or('status.eq.archived,deleted_at.not.is.null');
    else query = query.eq('status', statusFilter).is('deleted_at', null);

    const { data: rows, error } = await query;
    if (error) throw error;
    const filtered = (rows || []).filter((r) => {
      if (!search) return true;
      const hay = `${r.title} ${r.subtitle || ''} ${r.source_key || ''} ${r.summary || ''}`.toLowerCase();
      return hay.includes(search.toLowerCase());
    });

    root.innerHTML = `
      <div class="alert alert-info"><strong>Zero-Data-Loss Hybrid Mode:</strong> Existing static lessons in <code>data.js</code>, <code>kanji-data.js</code>, and <code>grammar-*.js</code> remain completely intact. Records added/edited here overlay cleanly on the live site by <code>source_key</code>, with full revision history & safe restore.</div>
      <div class="panel">
        <div class="toolbar">
          <input id="cmsSearch" class="input" placeholder="Search title or source key…" value="${esc(search)}">
          <select id="cmsStatus" class="select">
            <option value="active_all" ${statusFilter === 'active_all' ? 'selected' : ''}>Draft & Published</option>
            <option value="published" ${statusFilter === 'published' ? 'selected' : ''}>Published Only</option>
            <option value="draft" ${statusFilter === 'draft' ? 'selected' : ''}>Drafts Only</option>
            <option value="archived" ${statusFilter === 'archived' ? 'selected' : ''}>Archived / Deleted</option>
          </select>
          <select id="cmsLevel" class="select">
            <option value="ALL" ${levelFilter === 'ALL' ? 'selected' : ''}>All Levels</option>
            ${['N5', 'N4', 'N3', 'N2', 'N1'].map((l) => `<option value="${l}" ${levelFilter === l ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
          <button id="cmsFilterBtn" class="btn btn-outline btn-sm">Apply</button>
          <div class="toolbar-spacer"></div>
          <button id="cmsBulkArchiveBtn" class="btn btn-warning btn-sm" hidden>Archive Selected (0)</button>
          <button id="cmsAddBtn" class="btn btn-primary btn-sm">+ Create New</button>
        </div>

        ${filtered.length ? `<div class="table-wrap"><table>
          <thead><tr><th><input type="checkbox" id="cmsSelectAll"></th><th>Title & Source Key</th><th>Type</th><th>Level</th><th>Status</th><th>Ver</th><th>Updated</th><th>Actions</th></tr></thead>
          <tbody>${filtered.map((r) => `
            <tr>
              <td><input type="checkbox" data-cms-check="${esc(r.id)}"></td>
              <td class="cell-title"><strong>${esc(r.title)}</strong><small class="mono">${esc(r.source_key || 'new-item')}${r.lesson_number ? ` · Lesson ${r.lesson_number}` : ''}</small></td>
              <td><span class="badge">${esc(r.content_type)}</span></td>
              <td><span class="badge badge-primary">${esc(r.jlpt_level)}</span></td>
              <td><span class="badge ${r.deleted_at || r.status === 'archived' ? 'badge-danger' : r.status === 'published' ? 'badge-success' : 'badge-warning'}">${r.deleted_at ? 'soft-deleted' : esc(r.status)}</span></td>
              <td class="small muted">v${r.version}</td>
              <td class="small muted">${esc(String(r.updated_at || '').slice(0, 10))}</td>
              <td>
                <div class="btn-row">
                  <button class="btn btn-outline btn-xs" data-cms-edit="${esc(r.id)}">Edit</button>
                  ${!r.deleted_at && r.status !== 'archived' ? `
                    <button class="btn btn-outline btn-xs" data-cms-pub="${esc(r.id)}" data-target="${r.status === 'published' ? 'draft' : 'published'}">${r.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                    <button class="btn btn-warning btn-xs" data-cms-archive="${esc(r.id)}">Archive</button>` : `
                    <button class="btn btn-primary btn-xs" data-cms-restore="${esc(r.id)}">Restore</button>
                    ${currentRole === 'SUPER_ADMIN' ? `<button class="btn btn-danger btn-xs" data-cms-perm="${esc(r.id)}">Delete Permanently</button>` : ''}`}
                </div>
              </td>
            </tr>`).join('')}</tbody>
        </table></div>` : `<div class="empty-state"><strong>No CMS records in this view</strong>Click <b>+ Create New</b> to add a record or publish an announcement/override without editing source code.</div>`}
      </div>`;

    const refresh = () => renderCms(root, typeFilter, {
      search: $('cmsSearch').value.trim(), status: $('cmsStatus').value, level: $('cmsLevel').value,
    });
    $('cmsFilterBtn').addEventListener('click', refresh);
    $('cmsAddBtn').addEventListener('click', () => openCmsEditor(null, typeFilter === 'all' ? 'lesson' : typeFilter, refresh));

    const byId = (id) => filtered.find((x) => x.id === id);
    const updateBulkBtn = () => {
      const btn = $('cmsBulkArchiveBtn');
      btn.hidden = selectedCmsIds.size === 0;
      btn.textContent = `Archive Selected (${selectedCmsIds.size})`;
    };
    const selAll = $('cmsSelectAll');
    if (selAll) selAll.addEventListener('change', (e) => {
      selectedCmsIds.clear();
      root.querySelectorAll('[data-cms-check]').forEach((cb) => {
        cb.checked = e.target.checked;
        if (cb.checked) selectedCmsIds.add(cb.dataset.cmsCheck);
      });
      updateBulkBtn();
    });
    root.querySelectorAll('[data-cms-check]').forEach((cb) => cb.addEventListener('change', () => {
      if (cb.checked) selectedCmsIds.add(cb.dataset.cmsCheck); else selectedCmsIds.delete(cb.dataset.cmsCheck);
      updateBulkBtn();
    }));
    $('cmsBulkArchiveBtn').addEventListener('click', () => {
      const items = [...selectedCmsIds].map(byId).filter(Boolean);
      openModal(`Bulk Archive Preview (${items.length} items)`, `
        <p>The following records will be <b>soft-deleted (archived)</b> and can be restored anytime:</p>
        <ul class="small">${items.map((i) => `<li><b>${esc(i.title)}</b> (${esc(i.content_type)})</li>`).join('')}</ul>`,
        [
          { label: 'Cancel', onClick: closeModal },
          { label: `Archive ${items.length} Items`, className: 'btn-warning', onClick: async () => {
            const ids = items.map((i) => i.id);
            const { error: uErr } = await client.from('cms_items').update({ status: 'archived', deleted_at: new Date().toISOString(), deleted_by: currentUser.id }).in('id', ids);
            if (uErr) return toast(uErr.message, 'error');
            await logAction('cms.bulk_archive', typeFilter, ids.join(','), { count: ids.length });
            closeModal(); selectedCmsIds.clear(); toast(`Archived ${ids.length} items.`, 'success'); refresh();
          }},
        ]);
    });

    root.querySelectorAll('[data-cms-edit]').forEach((b) => b.addEventListener('click', () => openCmsEditor(byId(b.dataset.cmsEdit), null, refresh)));
    root.querySelectorAll('[data-cms-pub]').forEach((b) => b.addEventListener('click', async () => {
      const item = byId(b.dataset.cmsPub); const target = b.dataset.target;
      const { error: e } = await client.from('cms_items').update({ status: target }).eq('id', item.id);
      if (e) return toast(e.message, 'error');
      await logAction(`cms.${target}`, item.content_type, item.id, { title: item.title });
      toast(`Item set to ${target}.`, 'success'); refresh();
    }));
    root.querySelectorAll('[data-cms-archive]').forEach((b) => b.addEventListener('click', () => {
      const item = byId(b.dataset.cmsArchive);
      openModal('Archive / Soft-Delete Record', `
        <p>Archive <b>${esc(item.title)}</b> (<span class="mono">${esc(item.content_type)}</span>)?</p>
        <p class="small muted">Student learning history is preserved. You can restore this record anytime from the Archived view.</p>
        <label class="field"><span>Reason (optional)</span><input id="archReason" placeholder="e.g. Updating lesson video"></label>`,
        [
          { label: 'Cancel', onClick: closeModal },
          { label: 'Confirm Archive', className: 'btn-warning', onClick: async () => {
            const { error: e } = await client.from('cms_items').update({ status: 'archived', deleted_at: new Date().toISOString(), deleted_by: currentUser.id, delete_reason: $('archReason').value.trim() || null }).eq('id', item.id);
            if (e) return toast(e.message, 'error');
            await logAction('cms.archive', item.content_type, item.id, { title: item.title });
            closeModal(); toast('Record archived (recoverable).', 'success'); refresh();
          }},
        ]);
    }));
    root.querySelectorAll('[data-cms-restore]').forEach((b) => b.addEventListener('click', async () => {
      const item = byId(b.dataset.cmsRestore);
      const { error: e } = await client.from('cms_items').update({ status: 'draft', deleted_at: null, delete_reason: null }).eq('id', item.id);
      if (e) return toast(e.message, 'error');
      await logAction('cms.restore', item.content_type, item.id, { title: item.title });
      toast('Record restored to Draft.', 'success'); refresh();
    }));
    root.querySelectorAll('[data-cms-perm]').forEach((b) => b.addEventListener('click', async () => {
      const item = byId(b.dataset.cmsPerm);
      const { data: backups } = await client.from('backup_checkpoints').select('id, label, created_at').eq('verified', true).order('created_at', { ascending: false }).limit(10);
      if (!backups || !backups.length) {
        return openModal('Verified Backup Required', '<div class="alert alert-warning">You must create at least one <b>verified backup checkpoint</b> in <b>Backup and Recovery</b> before permanently deleting records.</div>', [{ label: 'Go to Backups', className: 'btn-primary', onClick: () => { closeModal(); navigate('backups'); } }]);
      }
      openModal('Permanent Deletion Safeguard', `
        <div class="alert alert-danger"><strong>Warning:</strong> Permanently deleting <b>${esc(item.title)}</b> removes it from <code>cms_items</code>. A recovery snapshot will still be written to <code>cms_revisions</code>.</div>
        <label class="field"><span>Select Verified Backup Checkpoint</span><select id="permBackupId">${backups.map((bk) => `<option value="${esc(bk.id)}">${esc(bk.label)} (${esc(String(bk.created_at).slice(0, 10))})</option>`).join('')}</select></label>
        <label class="field"><span>Reason</span><input id="permReason" required placeholder="Why permanently delete?"></label>
        <label class="field"><span>Type <code>DELETE PERMANENTLY</code> to confirm</span><input id="permPhrase" placeholder="DELETE PERMANENTLY"></label>`,
        [
          { label: 'Cancel', onClick: closeModal },
          { label: 'Permanently Delete', className: 'btn-danger', onClick: async () => {
            const { error: e } = await client.rpc('safe_permanent_delete_cms_item', {
              p_item_id: item.id,
              p_backup_checkpoint_id: $('permBackupId').value,
              p_confirm_phrase: $('permPhrase').value.trim(),
              p_reason: $('permReason').value.trim(),
            });
            if (e) return toast(e.message, 'error');
            closeModal(); toast('Record permanently deleted & logged.', 'success'); refresh();
          }},
        ]);
    }));
  }

  function openCmsEditor(item, defaultType, onSaved) {
    const isNew = !item;
    const bodyObj = item?.body_json || {};
    openModal(isNew ? 'Create CMS Record' : `Edit · ${item.title}`, `
      <div class="form-grid">
        <label class="field"><span>Content Type</span><select id="edType">${CMS_TYPES.map(([v, l]) => `<option value="${v}" ${(item?.content_type || defaultType) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>JLPT Level</span><select id="edLevel">${['N5', 'N4', 'N3', 'N2', 'N1', 'ALL'].map((l) => `<option value="${l}" ${(item?.jlpt_level || 'N5') === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field"><span>Source Key (optional — preserves existing ID)</span><input id="edSourceKey" value="${esc(item?.source_key || '')}" placeholder="e.g. lesson-01"></label>
        <label class="field"><span>Lesson # / Sort Order</span><div style="display:flex;gap:8px"><input id="edLessonNum" type="number" placeholder="#" value="${esc(item?.lesson_number ?? '')}"><input id="edSort" type="number" placeholder="Order" value="${esc(item?.sort_order ?? 0)}"></div></label>
        <label class="field full"><span>Title *</span><input id="edTitle" required value="${esc(item?.title || '')}" placeholder="Enter title (Japanese / Bangla / English)"></label>
        <label class="field full"><span>Subtitle / Reading</span><input id="edSubtitle" value="${esc(item?.subtitle || '')}"></label>
        <label class="field full"><span>Summary / Description</span><textarea id="edSummary">${esc(item?.summary || '')}</textarea></label>
        <label class="field full"><span>Media / Video / PDF URL</span><input id="edMediaUrl" value="${esc(item?.media_url || '')}" placeholder="https://… (preserves Drive/YouTube links)"></label>
        <label class="field full"><span>Structured Data (JSON — optional: japanese, bangla, english, examples)</span><textarea id="edJson" class="mono">${esc(JSON.stringify(bodyObj, null, 2))}</textarea></label>
        <label class="field"><span>Publish Status</span><select id="edStatus"><option value="draft" ${(item?.status || 'draft') === 'draft' ? 'selected' : ''}>Draft</option><option value="published" ${item?.status === 'published' ? 'selected' : ''}>Published</option></select></label>
      </div>`,
      [
        { label: 'Cancel', onClick: closeModal },
        { label: isNew ? 'Create Record' : 'Save Changes', className: 'btn-primary', onClick: async () => {
          const title = $('edTitle').value.trim();
          if (!title) return toast('Title is required.', 'error');
          let parsedJson = {};
          try { parsedJson = JSON.parse($('edJson').value || '{}'); } catch (_) { return toast('Invalid JSON in Structured Data field.', 'error'); }
          const payload = {
            content_type: $('edType').value,
            jlpt_level: $('edLevel').value,
            source_key: $('edSourceKey').value.trim() || null,
            lesson_number: $('edLessonNum').value ? Number($('edLessonNum').value) : null,
            sort_order: Number($('edSort').value || 0),
            title,
            subtitle: $('edSubtitle').value.trim() || null,
            summary: $('edSummary').value.trim() || null,
            media_url: $('edMediaUrl').value.trim() || null,
            body_json: parsedJson,
            status: $('edStatus').value,
          };
          const res = isNew
            ? await client.from('cms_items').insert(payload).select().single()
            : await client.from('cms_items').update(payload).eq('id', item.id).select().single();
          if (res.error) return toast(res.error.message, 'error');
          await logAction(isNew ? 'cms.create' : 'cms.update', payload.content_type, res.data.id, { title });
          closeModal(); toast(isNew ? 'Record created.' : 'Record updated (revision saved).', 'success'); onSaved();
        }},
      ]);
  }

  // ---------- 7. DATABASE MANAGEMENT (SAFE READ-ONLY) ----------
  async function renderDatabase(root) {
    const { data: ov, error } = await client.rpc('get_db_overview');
    if (error) throw error;
    root.innerHTML = `
      <div class="alert alert-info"><strong>Read-Only Safety Policy:</strong> Unrestricted SQL execution, one-click database resets, and schema deletion are intentionally disabled. Use reviewed migrations in <code>supabase/migrations/</code> for schema changes.</div>
      <div class="panel">
        <div class="panel-head"><h3>Public Schema Tables</h3><span class="small muted">Checked: ${esc(fmtDate(ov.checked_at))}</span></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Table Name</th><th>RLS Protection</th><th>Approx. Rows</th><th>Storage Size</th></tr></thead>
          <tbody>${(ov.tables || []).map((t) => `
            <tr>
              <td class="mono"><strong>public.${esc(t.table_name)}</strong></td>
              <td><span class="badge ${t.rls_enabled ? 'badge-success' : 'badge-danger'}">${t.rls_enabled ? 'RLS Enabled' : 'RLS OFF'}</span></td>
              <td>${t.approx_rows}</td>
              <td>${fmtBytes(t.total_bytes)}</td>
            </tr>`).join('')}</tbody>
        </table></div>
      </div>`;
  }

  // ---------- 8. SECURITY CENTER ----------
  async function renderSecurity(root) {
    const [{ data: sum }, { data: db }, { data: roles }, { data: denied }] = await Promise.all([
      client.rpc('get_admin_dashboard_summary'),
      client.rpc('get_db_overview'),
      client.from('user_roles').select('user_id, role, granted_at, notes').in('role', ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER']),
      client.from('admin_activity_logs').select('*').eq('result', 'denied').order('created_at', { ascending: false }).limit(10),
    ]);
    const unprotected = (db?.tables || []).filter((t) => !t.rls_enabled);

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Current Session</div><div class="kpi-value" style="font-size:18px">${esc(currentRole)}</div><div class="kpi-foot">${esc(currentUser.email || '')}</div></div>
        <div class="kpi-card"><div class="kpi-label">Authorized Staff</div><div class="kpi-value">${sum.admins_total}</div><div class="kpi-foot">RBAC enforced in Postgres</div></div>
        <div class="kpi-card"><div class="kpi-label">Unprotected Tables</div><div class="kpi-value" style="color:${unprotected.length ? 'var(--danger)' : 'var(--success)'}">${unprotected.length}</div><div class="kpi-foot">${sum.rls_protected_tables} protected by RLS</div></div>
        <div class="kpi-card"><div class="kpi-label">Denied Admin Attempts</div><div class="kpi-value">${(denied || []).length}</div><div class="kpi-foot">Recent audit window</div></div>
      </div>
      ${unprotected.length ? `<div class="alert alert-danger"><strong>RLS Warning:</strong> Tables without RLS: ${unprotected.map((t) => `<code>${esc(t.table_name)}</code>`).join(', ')}</div>` : '<div class="alert alert-success"><strong>All inspected public tables have Row Level Security (RLS) enabled.</strong> No service_role keys or passwords are exposed in frontend code.</div>'}
      <div class="panel">
        <div class="panel-head"><h3>Authorized Admin & Content Staff Accounts</h3></div>
        <div class="table-wrap"><table>
          <thead><tr><th>User ID</th><th>Role</th><th>Granted At</th><th>Notes</th></tr></thead>
          <tbody>${(roles || []).map((r) => `
            <tr><td class="mono">${esc(r.user_id)}</td><td><span class="badge ${r.role === 'SUPER_ADMIN' ? 'badge-gold' : 'badge-primary'}">${esc(r.role)}</span></td><td class="small muted">${esc(fmtDate(r.granted_at))}</td><td class="small">${esc(r.notes || '—')}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Recent Denied / Unauthorized Events</h3></div>
        ${(denied || []).length ? `<div class="table-wrap"><table>
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th></tr></thead>
          <tbody>${denied.map((d) => `<tr><td class="small muted">${esc(fmtDate(d.created_at))}</td><td>${esc(d.actor_email || d.actor_id)}</td><td class="mono">${esc(d.action)}</td><td>${esc(d.entity_id || '')}</td></tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-state small">No denied admin attempts recorded.</div>'}
      </div>`;
  }

  // ---------- 9. ACTIVITY LOGS ----------
  async function renderLogs(root) {
    const { data: logs, error } = await client.from('admin_activity_logs').select('*').order('created_at', { ascending: false }).limit(150);
    if (error) throw error;
    root.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Immutable Admin Activity Logs (Last 150)</h3><span class="badge badge-success">Append-Only</span></div>
        ${(logs || []).length ? `<div class="table-wrap"><table>
          <thead><tr><th>Date & Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Result</th><th>Metadata</th></tr></thead>
          <tbody>${logs.map((l) => `
            <tr>
              <td class="small muted">${esc(fmtDate(l.created_at))}</td>
              <td class="small"><b>${esc(l.actor_email || 'system')}</b><br><span class="badge">${esc(l.actor_role || '')}</span></td>
              <td class="mono">${esc(l.action)}</td>
              <td class="small">${esc(l.entity_type)}<br><span class="mono muted">${esc(String(l.entity_id || '').slice(0, 18))}</span></td>
              <td><span class="badge ${l.result === 'success' ? 'badge-success' : l.result === 'denied' ? 'badge-danger' : 'badge-warning'}">${esc(l.result)}</span></td>
              <td class="mono small muted">${esc(JSON.stringify(l.metadata || {}).slice(0, 90))}</td>
            </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-state">No activity logs recorded yet.</div>'}
      </div>`;
  }

  // ---------- 10. BACKUP & RECOVERY ----------
  async function renderBackups(root) {
    const { data: checkpoints, error } = await client.from('backup_checkpoints').select('*').order('created_at', { ascending: false }).limit(30);
    if (error) throw error;
    root.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3>Create Verified Backup Checkpoint</h3>
          ${currentRole === 'SUPER_ADMIN' ? `<button id="createBackupBtn" class="btn btn-primary btn-sm">+ Create & Download Backup</button>` : '<span class="badge">SUPER_ADMIN Only</span>'}
        </div>
        <p class="small muted">Exports non-sensitive CMS content, revisions, settings, roles, profiles, and logs with a verified SHA-256 checksum. Passwords, tokens, and private student notes are excluded (use Supabase Dashboard → Database Backups for full PostgreSQL dumps).</p>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Recorded Backup Checkpoints</h3></div>
        ${(checkpoints || []).length ? `<div class="table-wrap"><table>
          <thead><tr><th>Label</th><th>Type</th><th>Status</th><th>SHA-256 Checksum</th><th>Counts</th><th>Created</th></tr></thead>
          <tbody>${checkpoints.map((c) => `
            <tr>
              <td><strong>${esc(c.label)}</strong></td>
              <td><span class="badge">${esc(c.backup_type)}</span></td>
              <td><span class="badge ${c.verified ? 'badge-success' : 'badge-warning'}">${c.verified ? 'Verified' : 'Unverified'}</span></td>
              <td class="mono small muted">${esc(String(c.checksum_sha256 || '').slice(0, 20))}…</td>
              <td class="mono small muted">${esc(JSON.stringify(c.record_counts || {}))}</td>
              <td class="small muted">${esc(fmtDate(c.created_at))}</td>
            </tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-state"><strong>No backup checkpoints yet</strong>Create your first verified backup checkpoint above.</div>'}
      </div>`;

    const btn = $('createBackupBtn');
    if (btn) btn.addEventListener('click', async () => {
      btn.disabled = true; btn.textContent = 'Generating…';
      try {
        const res = await invokeEdge('admin-backup', { method: 'POST', body: { label: `Super Admin snapshot ${new Date().toISOString().slice(0, 16).replace('T', ' ')}` } });
        const blob = new Blob([JSON.stringify(res.snapshot, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `tusher-nihongo-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        toast('Verified backup created & downloaded!', 'success');
        renderBackups(root);
      } catch (e) {
        toast(e.message, 'error');
      } finally {
        btn.disabled = false; btn.textContent = '+ Create & Download Backup';
      }
    });
  }

  // ---------- 11. WEBSITE SETTINGS ----------
  async function renderSettings(root) {
    const { data: rows, error } = await client.from('site_settings').select('*').order('setting_key');
    if (error) throw error;
    const map = new Map((rows || []).map((r) => [r.setting_key, r.setting_value || {}]));
    const get = (k, def = {}) => map.get(k) || def;
    const ann = get('homepage_announcement');
    const nb = get('notice_banner');
    const maint = get('maintenance_notice');
    const contact = get('contact_info');
    const ac = get('analytics_config');
    const pn = get('privacy_notice');

    root.innerHTML = `
      <div class="alert alert-info">Only allowlisted public website settings are editable here. Secret API keys, database credentials, and authentication configuration can never be overwritten from this panel.</div>
      <div class="panel">
        <div class="panel-head"><h3>General Website Settings</h3></div>
        <div class="form-grid">
          <label class="field"><span>Website Title</span><input id="setTitle" value="${esc(get('site_title').value || 'Tusher Nihongo Academy')}"></label>
          <label class="field"><span>Footer Text</span><input id="setFooter" value="${esc(get('footer_text').value || '')}"></label>
          <label class="field full"><span>Website Description</span><textarea id="setDesc">${esc(get('site_description').value || '')}</textarea></label>
        </div>
        <div class="form-grid">
          <label class="field"><span>Homepage Announcement Banner</span><input id="setAnnText" value="${esc(ann.text || '')}" placeholder="e.g. New N4 lessons added!"></label>
          <label class="field"><span>Announcement Active?</span><select id="setAnnOn"><option value="false" ${!ann.enabled ? 'selected' : ''}>Disabled</option><option value="true" ${ann.enabled ? 'selected' : ''}>Enabled</option></select></label>
          <label class="field"><span>Maintenance Notice</span><input id="setMaintText" value="${esc(maint.message || '')}" placeholder="Shown only when enabled"></label>
          <label class="field"><span>Maintenance Banner Active?</span><select id="setMaintOn"><option value="false" ${!maint.enabled ? 'selected' : ''}>Disabled</option><option value="true" ${maint.enabled ? 'selected' : ''}>Enabled</option></select></label>
          <label class="field"><span>Notice Banner Link</span><input id="setNbLink" value="${esc(nb.link || '')}" placeholder="https://…"></label>
          <label class="field"><span>Contact Email (Public)</span><input id="setContactEmail" value="${esc(contact.email || '')}"></label>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Analytics & Privacy Configuration (Optional Cloudflare / Umami)</h3></div>
        <div class="form-grid">
          <label class="field"><span>Built-in Privacy-Safe Analytics</span><select id="setAnOn"><option value="true" ${ac.enabled !== false ? 'selected' : ''}>Enabled</option><option value="false" ${ac.enabled === false ? 'selected' : ''}>Disabled</option></select></label>
          <label class="field"><span>Cloudflare Web Analytics Beacon Token (Optional)</span><input id="setCfToken" value="${esc(ac.cloudflare_beacon_token || '')}" placeholder="Public beacon token only"></label>
          <label class="field"><span>Umami Website ID (Optional)</span><input id="setUmamiId" value="${esc(ac.umami_website_id || '')}"></label>
          <label class="field"><span>Umami Script URL (Optional)</span><input id="setUmamiUrl" value="${esc(ac.umami_script_url || '')}" placeholder="https://cloud.umami.is/script.js"></label>
          <label class="field full"><span>Visitor Privacy Notice</span><textarea id="setPrivacyText">${esc(pn.text || '')}</textarea></label>
          <label class="field"><span>Show Privacy Notice</span><select id="setPrivacyOn"><option value="true" ${pn.enabled !== false ? 'selected' : ''}>Enabled</option><option value="false" ${pn.enabled === false ? 'selected' : ''}>Disabled</option></select></label>
        </div>
        <button id="saveSettingsBtn" class="btn btn-primary">Save All Settings</button>
      </div>`;

    $('saveSettingsBtn').addEventListener('click', async () => {
      const updates = [
        { setting_key: 'site_title', setting_value: { value: $('setTitle').value.trim() } },
        { setting_key: 'site_description', setting_value: { value: $('setDesc').value.trim() } },
        { setting_key: 'footer_text', setting_value: { value: $('setFooter').value.trim() } },
        { setting_key: 'homepage_announcement', setting_value: { enabled: $('setAnnOn').value === 'true', text: $('setAnnText').value.trim(), type: 'info' } },
        { setting_key: 'notice_banner', setting_value: { enabled: !!$('setNbLink').value.trim(), text: nb.text || '', link: $('setNbLink').value.trim() } },
        { setting_key: 'maintenance_notice', setting_value: { enabled: $('setMaintOn').value === 'true', message: $('setMaintText').value.trim() } },
        { setting_key: 'contact_info', setting_value: { ...contact, email: $('setContactEmail').value.trim() } },
        { setting_key: 'analytics_config', setting_value: {
          enabled: $('setAnOn').value === 'true',
          provider: 'supabase',
          cloudflare_beacon_token: $('setCfToken').value.trim(),
          umami_website_id: $('setUmamiId').value.trim(),
          umami_script_url: $('setUmamiUrl').value.trim(),
        }},
        { setting_key: 'privacy_notice', setting_value: { enabled: $('setPrivacyOn').value === 'true', text: $('setPrivacyText').value.trim() } },
      ];
      for (const u of updates) {
        const { error: uErr } = await client.from('site_settings').upsert({ ...u, is_public: true, updated_by: currentUser.id, updated_at: new Date().toISOString() });
        if (uErr) return toast(uErr.message, 'error');
      }
      await logAction('settings.update', 'site_settings', 'bulk', { count: updates.length });
      toast('Website settings saved!', 'success');
    });
  }

  // ---------- INIT ----------
  function bindEvents() {
    document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => btn.addEventListener('click', () => navigate(btn.dataset.section)));
    $('openSidebarBtn').addEventListener('click', () => { $('adminSidebar').classList.add('open'); $('mobileBackdrop').hidden = false; });
    $('closeSidebarBtn').addEventListener('click', () => { $('adminSidebar').classList.remove('open'); $('mobileBackdrop').hidden = true; });
    $('mobileBackdrop').addEventListener('click', () => { $('adminSidebar').classList.remove('open'); $('mobileBackdrop').hidden = true; });
    $('refreshCurrentBtn').addEventListener('click', () => renderSection(currentSection));
    $('modalCloseBtn').addEventListener('click', closeModal);
    $('modalBackdrop').addEventListener('click', (e) => { if (e.target === $('modalBackdrop')) closeModal(); });

    $('adminLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      $('loginSubmitBtn').disabled = true;
      setAuthStatus('Signing in…');
      try {
        const { error } = await client.auth.signInWithPassword({
          email: $('loginEmail').value.trim(),
          password: $('loginPassword').value,
        });
        if (error) throw error;
      } catch (err) {
        setAuthStatus(err.message || 'Sign in failed.', true);
      } finally {
        $('loginSubmitBtn').disabled = false;
      }
    });
    $('googleLoginBtn').addEventListener('click', async () => {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: 'https://boliyapuronline.github.io/-/admin/' },
      });
      if (error) setAuthStatus(error.message, true);
    });
    const doSignOut = async () => { await client.auth.signOut(); };
    $('signOutBtn').addEventListener('click', doSignOut);
    $('deniedSignOutBtn').addEventListener('click', doSignOut);
  }

  async function init() {
    bindEvents();
    if (!window.supabase?.createClient) {
      $('authChecking').hidden = true;
      setAuthStatus('Supabase JS library failed to load. Check your internet connection.', true);
      return;
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    client.auth.onAuthStateChange((_ev, session) => { setTimeout(() => checkAccess(session), 0); });
    const { data, error } = await client.auth.getSession();
    if (error) { setAuthStatus(error.message, true); return; }
    await checkAccess(data.session);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

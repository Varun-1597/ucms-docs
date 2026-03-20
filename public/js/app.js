/* === AJ Knowledge Hub — App === */
(function () {
  'use strict';

  const SECTIONS = {
    overview:       { label: 'Overview',       icon: '◈' },
    'site-layout':  { label: 'Site Layout',    icon: '🖥' },
    features:       { label: 'Features',       icon: '⚡' },
    'page-templates':{ label: 'Page Templates', icon: '◻' },
    'post-types':   { label: 'Post Types',     icon: '📄' },
    'user-roles':   { label: 'User Roles',     icon: '👤' },
    taxonomies:     { label: 'Taxonomies',     icon: '🏷' },
    plugins:        { label: 'Plugins',        icon: '🧩' },
    'rest-api':     { label: 'REST API',       icon: '🔗' },
    architecture:   { label: 'Architecture',  icon: '🏗'  },
    releases:       { label: 'Releases',       icon: '🏷' },
    channels:       { label: 'Channels',       icon: '🌐' },
  };

  const state = {
    section: 'overview',
    site: 'all',
    viewMode: localStorage.getItem('aj-view-mode') || 'both',
    features: [], postTypes: [], restApi: [], architecture: [],
    sites: [], pageTemplates: [], userRoles: [], taxonomies: [], plugins: [], pageLayouts: [],
    releases: null,
    loaded: {}
  };

  // ─── DOM ─────────────────────────────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const $$ = sel => document.querySelectorAll(sel);

  const mainContent    = $('mainContent');
  const breadcrumb     = $('breadcrumb');
  const themeToggle    = $('themeToggle');
  const themeIcon      = $('themeIcon');
  const detailPanel    = $('detailPanel');
  const panelOverlay   = $('panelOverlay');
  const panelClose     = $('panelClose');
  const panelTitle     = $('panelTitle');
  const panelBadges    = $('panelBadges');
  const panelBody      = $('panelBody');
  const mobileMenuBtn  = $('mobileMenuBtn');
  const sidebar        = $('sidebar');
  const searchInput    = $('searchInput');
  const searchResults  = $('searchResults');
  const viewModeGroup  = $('viewModeGroup');

  // ─── Theme ───────────────────────────────────────────────────────────────────
  const savedTheme = localStorage.getItem('aj-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  themeIcon.textContent = savedTheme === 'dark' ? '☀' : '☾';

  themeToggle.addEventListener('click', () => {
    const curr = document.documentElement.getAttribute('data-theme');
    const next = curr === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('aj-theme', next);
    themeIcon.textContent = next === 'dark' ? '☀' : '☾';
  });

  // ─── View mode ───────────────────────────────────────────────────────────────
  applyViewMode(state.viewMode);

  viewModeGroup.addEventListener('click', e => {
    const btn = e.target.closest('.view-mode-btn');
    if (!btn) return;
    $$('.view-mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.viewMode = btn.dataset.mode;
    localStorage.setItem('aj-view-mode', state.viewMode);
    applyViewMode(state.viewMode);
  });

  // Sync active state on load
  $$('.view-mode-btn').forEach(b => {
    if (b.dataset.mode === state.viewMode) b.classList.add('active');
    else b.classList.remove('active');
  });

  function applyViewMode(mode) {
    document.body.setAttribute('data-view', mode);
  }

  // ─── Mobile menu ─────────────────────────────────────────────────────────────
  mobileMenuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
  document.addEventListener('click', e => {
    if (sidebar.classList.contains('open') && !sidebar.contains(e.target) && e.target !== mobileMenuBtn)
      sidebar.classList.remove('open');
  });

  // ─── Site filter ─────────────────────────────────────────────────────────────
  $('siteFilters').addEventListener('click', e => {
    const chip = e.target.closest('.site-chip');
    if (!chip) return;
    $$('.site-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    state.site = chip.dataset.site;
    render();
  });

  // ─── Nav ─────────────────────────────────────────────────────────────────────
  $$('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      $$('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      state.section = item.dataset.section;
      const sec = SECTIONS[state.section] || {};
      breadcrumb.textContent = sec.label || state.section;
      render();
      sidebar.classList.remove('open');
    });
  });

  // ─── Keyboard shortcut ───────────────────────────────────────────────────────
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
    if (e.key === 'Escape') {
      searchResults.style.display = 'none';
      closePanel();
    }
  });

  // ─── Search ──────────────────────────────────────────────────────────────────
  let searchIndex = [];

  function buildSearchIndex() {
    searchIndex = [];

    state.features.forEach(f => {
      searchIndex.push({
        type: 'Feature', icon: '⚡',
        id: f.id, section: 'features',
        title: f.title,
        desc: f.pmSummary || f.description || '',
        keywords: [f.title, f.description, f.pmSummary, ...(f.featureFlags||[])].join(' ')
      });
    });

    state.postTypes.forEach(t => {
      searchIndex.push({
        type: 'Post Type', icon: '📄',
        id: t.id, section: 'post-types',
        title: t.label,
        desc: t.description || '',
        keywords: [t.label, t.slug, t.description].join(' ')
      });
    });

    state.pageTemplates.forEach(t => {
      searchIndex.push({
        type: 'Page Template', icon: '◻',
        id: t.id, section: 'page-templates',
        title: t.title,
        desc: t.pmSummary || '',
        keywords: [t.title, t.pmSummary, t.slug].join(' ')
      });
    });

    state.userRoles.forEach(r => {
      searchIndex.push({
        type: 'User Role', icon: '👤',
        id: r.id, section: 'user-roles',
        title: r.title,
        desc: r.pmSummary || '',
        keywords: [r.title, r.pmSummary, r.whoIsThis, ...(r.canDo||[])].join(' ')
      });
    });

    state.taxonomies.forEach(t => {
      searchIndex.push({
        type: 'Taxonomy', icon: '🏷',
        id: t.id, section: 'taxonomies',
        title: t.label,
        desc: t.pmSummary || '',
        keywords: [t.label, t.slug, t.pmSummary, ...(t.examples||[])].join(' ')
      });
    });

    state.restApi.forEach(ep => {
      searchIndex.push({
        type: 'REST API', icon: '🔗',
        id: ep.path, section: 'rest-api',
        title: ep.path,
        desc: ep.description || '',
        keywords: [ep.path, ep.description, ep.method].join(' ')
      });
    });
  }

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim();
    if (!q) { searchResults.style.display = 'none'; return; }
    if (!searchIndex.length) buildSearchIndex();
    const results = doSearch(q);
    renderSearchResults(results, q);
  });

  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim() && searchResults.innerHTML) {
      searchResults.style.display = 'block';
    }
  });

  document.addEventListener('click', e => {
    if (!searchResults.contains(e.target) && e.target !== searchInput) {
      searchResults.style.display = 'none';
    }
  });

  function doSearch(q) {
    const lower = q.toLowerCase();
    const scored = searchIndex.map(item => {
      const kw = (item.keywords || '').toLowerCase();
      const titleMatch = item.title.toLowerCase().includes(lower);
      const score = titleMatch ? 2 : kw.includes(lower) ? 1 : 0;
      return { ...item, score };
    }).filter(i => i.score > 0);

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 20);
  }

  function renderSearchResults(results, q) {
    if (!results.length) {
      searchResults.innerHTML = `<div class="search-empty">No results for "<strong>${esc(q)}</strong>"</div>`;
      searchResults.style.display = 'block';
      return;
    }

    const groups = {};
    results.forEach(r => {
      if (!groups[r.type]) groups[r.type] = [];
      groups[r.type].push(r);
    });

    let html = '';
    Object.entries(groups).forEach(([type, items]) => {
      html += `<div class="search-group-label">${esc(type)}</div>`;
      items.forEach(item => {
        const highlightedTitle = highlightMatch(item.title, q);
        html += `
          <div class="search-result-item" data-section="${esc(item.section)}" data-id="${esc(item.id)}">
            <span class="search-result-icon">${item.icon}</span>
            <div class="search-result-text">
              <div class="search-result-title">${highlightedTitle}</div>
              <div class="search-result-desc">${esc(item.desc.slice(0, 90))}${item.desc.length > 90 ? '…' : ''}</div>
            </div>
            <span class="search-result-type">${esc(type)}</span>
          </div>
        `;
      });
    });

    searchResults.innerHTML = html;
    searchResults.style.display = 'block';

    searchResults.querySelectorAll('.search-result-item').forEach(el => {
      el.addEventListener('click', () => {
        const section = el.dataset.section;
        const id = el.dataset.id;
        searchResults.style.display = 'none';
        searchInput.value = '';
        navigateTo(section, id);
      });
    });
  }

  function highlightMatch(text, q) {
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return esc(text);
    return esc(text.slice(0, idx)) + '<mark>' + esc(text.slice(idx, idx + q.length)) + '</mark>' + esc(text.slice(idx + q.length));
  }

  function navigateTo(section, id) {
    // Switch section
    $$('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.section === section);
    });
    state.section = section;
    const sec = SECTIONS[section] || {};
    breadcrumb.textContent = sec.label || section;

    render().then(() => {
      // Try to open the panel for this item
      const item = findItemById(section, id);
      if (item) openDetailFor(section, item);
    });
  }

  function findItemById(section, id) {
    if (section === 'features') return state.features.find(f => f.id === id);
    if (section === 'post-types') return state.postTypes.find(t => t.id === id);
    if (section === 'page-templates') return state.pageTemplates.find(t => t.id === id);
    if (section === 'user-roles') return state.userRoles.find(r => r.id === id);
    if (section === 'taxonomies') return state.taxonomies.find(t => t.id === id);
    return null;
  }

  function openDetailFor(section, item) {
    if (section === 'features') openFeaturePanel(item);
    else if (section === 'post-types') openPostTypePanel(item);
    else if (section === 'page-templates') openTemplatePanel(item);
    else if (section === 'user-roles') openRolePanel(item);
    else if (section === 'taxonomies') openTaxonomyPanel(item);
  }

  // ─── Fetch ───────────────────────────────────────────────────────────────────
  async function fetchJSON(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
    return r.json();
  }

  async function loadData() {
    const tasks = [];
    if (!state.loaded.sites) tasks.push(fetchJSON('/api/sites').then(d => { state.sites = d; state.loaded.sites = true; }));
    if (!state.loaded.features) tasks.push(fetchJSON('/api/features').then(d => { state.features = d; state.loaded.features = true; }));
    if (!state.loaded.postTypes) tasks.push(fetchJSON('/api/post-types').then(d => { state.postTypes = d; state.loaded.postTypes = true; }));
    if (!state.loaded.restApi) tasks.push(fetchJSON('/api/rest-api').then(d => { state.restApi = d; state.loaded.restApi = true; }));
    if (!state.loaded.architecture) tasks.push(fetchJSON('/api/architecture').then(d => { state.architecture = d; state.loaded.architecture = true; }));
    if (!state.loaded.pageTemplates) tasks.push(fetchJSON('/api/page-templates').then(d => { state.pageTemplates = d; state.loaded.pageTemplates = true; }));
    if (!state.loaded.userRoles) tasks.push(fetchJSON('/api/user-roles').then(d => { state.userRoles = d; state.loaded.userRoles = true; }));
    if (!state.loaded.taxonomies) tasks.push(fetchJSON('/api/taxonomies').then(d => { state.taxonomies = d; state.loaded.taxonomies = true; }));
    if (!state.loaded.plugins) tasks.push(fetchJSON('/api/plugins').then(d => { state.plugins = d; state.loaded.plugins = true; }));
    if (!state.loaded.pageLayouts) tasks.push(fetchJSON('/api/page-layouts').then(d => { state.pageLayouts = d; state.loaded.pageLayouts = true; }));
    await Promise.all(tasks);

    // Update counts
    const counts = {
      featuresCount: state.features.length,
      templatesCount: state.pageTemplates.length,
      postTypesCount: state.postTypes.length,
      rolesCount: state.userRoles.length,
      taxonomiesCount: state.taxonomies.length,
      pluginsCount: state.plugins.length,
      restApiCount: state.restApi.length,
    };
    Object.entries(counts).forEach(([id, val]) => {
      const el = $(id);
      if (el) el.textContent = val;
    });

    // Rebuild search index on any load
    buildSearchIndex();
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  async function render() {
    mainContent.innerHTML = '<div class="loading-state">Loading…</div>';
    try {
      await loadData();
    } catch (err) {
      mainContent.innerHTML = `<div class="empty-state"><span class="empty-icon">⚠</span><div class="empty-title">Failed to load data</div><p>${esc(err.message)}</p></div>`;
      return;
    }

    const { section, site } = state;
    const bySite = arr => site === 'all' ? arr : arr.filter(i => i.sites && (i.sites.includes(site) || i.sites.includes('all')));

    if (section === 'overview')        renderOverview();
    else if (section === 'site-layout')     renderSiteLayout();
    else if (section === 'features')        renderFeatures(bySite(state.features));
    else if (section === 'page-templates')  renderPageTemplates(bySite(state.pageTemplates));
    else if (section === 'post-types')      renderPostTypes(bySite(state.postTypes));
    else if (section === 'user-roles')      renderUserRoles(state.userRoles);
    else if (section === 'taxonomies')      renderTaxonomies(state.taxonomies);
    else if (section === 'rest-api')        renderRestApi(state.restApi);
    else if (section === 'architecture')    renderArchitecture(state.architecture);
    else if (section === 'plugins')         renderPlugins(bySite(state.plugins));
    else if (section === 'releases')        renderReleases();
    else if (section === 'channels')        renderChannels(state.sites);
  }

  // ─── Overview ────────────────────────────────────────────────────────────────
  function renderOverview() {
    const totalFeatures = state.features.length;
    const totalPostTypes = state.postTypes.length;
    const totalRoles = state.userRoles.length;
    const totalEndpoints = state.restApi.length;
    const totalTemplates = state.pageTemplates.length;
    const totalTaxonomies = state.taxonomies.length;

    const quickLinks = [
      { section: 'features', icon: '⚡', title: 'Features', count: totalFeatures },
      { section: 'page-templates', icon: '◻', title: 'Page Templates', count: totalTemplates },
      { section: 'post-types', icon: '📄', title: 'Post Types', count: totalPostTypes },
      { section: 'user-roles', icon: '👤', title: 'User Roles', count: totalRoles },
      { section: 'taxonomies', icon: '🏷', title: 'Taxonomies', count: totalTaxonomies },
      { section: 'rest-api', icon: '🔗', title: 'REST API', count: totalEndpoints },
      { section: 'architecture', icon: '🏗', title: 'Architecture', count: null },
      { section: 'channels', icon: '🌐', title: 'Channels', count: 6 },
    ];

    const siteList = ['aja','aje','ajm','ajb','ajc','ajd'];

    // Build matrix rows — features × sites
    const matrixRows = state.features.map(f => {
      const cells = siteList.map(s => {
        const has = f.sites && (f.sites.includes(s) || f.sites.includes('all'));
        // Mark AJA TTS as WIP
        const wip = (f.id === 'listen-to-article' && s === 'aja');
        if (wip) return `<td><span class="matrix-wip" title="In Progress">🔜</span></td>`;
        return has
          ? `<td><span class="matrix-check" title="Enabled">✓</span></td>`
          : `<td><span class="matrix-none">—</span></td>`;
      }).join('');
      return `<tr><td>${esc(f.title)}</td>${cells}</tr>`;
    }).join('');

    const siteHeaders = siteList.map(s =>
      `<th class="site-${s}">${s.toUpperCase()}</th>`
    ).join('');

    mainContent.innerHTML = `
      <div class="overview-hero">
        <div class="overview-hero-title">AJ Knowledge Hub</div>
        <div class="overview-hero-desc">
          Single source of truth for the Al Jazeera Unified CMS platform. Covers all 6 channels, 3 repos
          (WordPress, GraphQL, Frontend), and serves both developers and product/editorial teams.
          Use the <strong>👤 Non-Tech</strong> / <strong>💻 Dev</strong> toggle to switch depth of detail.
        </div>
        <div class="overview-hero-meta">
          <div class="overview-stat"><div class="stat-num">6</div><div class="stat-label">Channels</div></div>
          <div class="overview-stat"><div class="stat-num">${totalFeatures}</div><div class="stat-label">Features</div></div>
          <div class="overview-stat"><div class="stat-num">${totalPostTypes}</div><div class="stat-label">Post Types</div></div>
          <div class="overview-stat"><div class="stat-num">${totalRoles}</div><div class="stat-label">User Roles</div></div>
          <div class="overview-stat"><div class="stat-num">${totalTaxonomies}</div><div class="stat-label">Taxonomies</div></div>
          <div class="overview-stat"><div class="stat-num">${totalEndpoints}</div><div class="stat-label">REST Endpoints</div></div>
          <div class="overview-stat"><div class="stat-num">3</div><div class="stat-label">Repos</div></div>
        </div>
      </div>

      <div class="quick-links" id="quickLinksRow">
        ${quickLinks.map(l => `
          <div class="quick-link-card" data-section="${l.section}">
            <div class="quick-link-icon">${l.icon}</div>
            <div class="quick-link-title">${l.title}</div>
            <div class="quick-link-count">${l.count !== null ? l.count + ' items' : 'Docs'}</div>
          </div>
        `).join('')}
      </div>

      <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:12px">
        <div style="font-size:15px;font-weight:700;color:var(--text)">Feature Availability Matrix</div>
        <div style="font-size:11px;color:var(--text-subtle)">
          <span style="color:var(--success);font-weight:700">✓</span> Enabled &nbsp;
          <span style="color:var(--warning)">🔜</span> In Progress &nbsp;
          <span style="color:var(--text-subtle)">—</span> Not Available
        </div>
      </div>
      <div class="matrix-wrap">
        <table class="matrix-table">
          <thead>
            <tr>
              <th>Feature</th>
              ${siteHeaders}
            </tr>
          </thead>
          <tbody>
            ${matrixRows}
          </tbody>
        </table>
      </div>
    `;

    // Quick link navigation
    mainContent.querySelectorAll('.quick-link-card').forEach(card => {
      card.addEventListener('click', () => {
        const section = card.dataset.section;
        $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.section === section));
        state.section = section;
        breadcrumb.textContent = SECTIONS[section]?.label || section;
        render();
      });
    });
  }

  // ─── Site Layout ─────────────────────────────────────────────────────────────
  function renderSiteLayout() {
    const layouts = state.pageLayouts;
    if (!layouts.length) { mainContent.innerHTML = emptyState('No layouts', 'No page layouts found.'); return; }

    // Pick active channel — if "all" selected default to AJA
    const activeChannel = state.site !== 'all' ? state.site : 'aja';
    const layout = layouts.find(l => l.channel === activeChannel) || layouts[0];

    const channelTabs = layouts.map(l => `
      <button class="layout-channel-tab${l.channel === layout.channel ? ' active' : ''}" data-channel="${l.channel}">
        <span class="site-badge site-badge-${l.channel}">${l.channel.toUpperCase()}</span>
        <span class="layout-tab-name">${l.name.split('(')[0].trim()}</span>
      </button>
    `).join('');

    const CATEGORY_COLORS = {
      navigation:   { bg: 'rgba(56,139,253,0.12)',  border: '#388bfd', label: '🧭 Navigation' },
      breaking:     { bg: 'rgba(220,38,38,0.12)',   border: '#ef4444', label: '🔴 Breaking News' },
      content:      { bg: 'rgba(22,163,74,0.1)',    border: '#22c55e', label: '📰 Content' },
      media:        { bg: 'rgba(139,92,246,0.12)',  border: '#a78bfa', label: '🎥 Media' },
      engagement:   { bg: 'rgba(245,158,11,0.12)',  border: '#f59e0b', label: '📧 Engagement' },
      distribution: { bg: 'rgba(6,182,212,0.12)',   border: '#22d3ee', label: '📱 Distribution' },
    };

    const sectionItems = layout.sections.map(s => {
      const col = CATEGORY_COLORS[s.category] || CATEGORY_COLORS.content;
      const featureTags = (s.features || []).map(fid => {
        const f = state.features.find(x => x.id === fid);
        return f ? `<span class="layout-feature-tag" data-fid="${fid}">⚡ ${esc(f.title)}</span>` : '';
      }).join('');

      const posNote = s.liveUrlNote ? `<span class="layout-section-pos-note">${esc(s.liveUrlNote)}</span>` : '';
      return `
        <div class="layout-section-item" data-sid="${esc(s.id)}"
             style="border-left-color:${col.border}">
          <div class="layout-section-item-header">
            <span class="layout-section-icon">${s.icon}</span>
            <div style="flex:1;min-width:0">
              <span class="layout-section-label">${esc(s.label)}</span>
              ${s.labelAr ? `<span class="layout-section-label-ar">${esc(s.labelAr)}</span>` : ''}
              ${posNote}
            </div>
            <a class="layout-section-live-link${s.pagePosition === 'own-page' ? ' layout-section-live-link--page' : ''}"
               href="${esc(s.liveUrl || layout.url)}"
               target="_blank" rel="noopener"
               title="${esc(s.liveUrlNote || s.liveUrl)}"
               onclick="event.stopPropagation()">↗</a>
          </div>
          <div class="layout-section-features">${featureTags || '<span style="color:var(--text-subtle);font-size:10px">No specific feature</span>'}</div>
        </div>
      `;
    }).join('');

    const wireframeSections = layout.sections.map(s => {
      const col = CATEGORY_COLORS[s.category] || CATEGORY_COLORS.content;
      const featureTags = (s.features || []).map(fid => {
        const f = state.features.find(x => x.id === fid);
        return f ? `<span class="wf-feature-pill">⚡ ${esc(f.title)}</span>` : '';
      }).join('');

      const posLabel = s.pagePosition === 'own-page' ? 'Own page ↗' : 'View live ↗';
      const posTitle = s.liveUrlNote || s.liveUrl;
      return `
        <div class="wf-section" id="wf-${esc(s.id)}"
             data-sid="${esc(s.id)}"
             style="height:${s.height}px; background:${col.bg}; border-bottom-color:${col.border}40">
          <div class="wf-section-inner">
            <span class="wf-section-icon">${s.icon}</span>
            <div class="wf-section-info">
              <div class="wf-section-name">${esc(s.label)}</div>
              <div class="wf-section-pills">${featureTags}</div>
            </div>
            <a class="wf-section-live${s.pagePosition === 'own-page' ? ' wf-section-live--page' : ''}"
               href="${esc(s.liveUrl || layout.url)}"
               target="_blank" rel="noopener"
               title="${esc(posTitle)}"
               onclick="event.stopPropagation()">${posLabel}</a>
          </div>
        </div>
      `;
    }).join('');

    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Site Layout</div>
        <div class="section-desc">Visual map of the homepage for each channel. Click any section to see what features power it.</div>
      </div>

      <div class="layout-channel-tabs">${channelTabs}</div>

      <div class="layout-main">

        <!-- Left: section list -->
        <div class="layout-list" id="layoutList">
          <div class="layout-list-header">
            <div class="layout-list-title">Page Sections</div>
            <a class="layout-live-link" href="${esc(layout.url)}" target="_blank" rel="noopener">
              Open ${esc(layout.channel.toUpperCase())} Live ↗
            </a>
          </div>
          <div class="layout-list-items">
            ${sectionItems}
          </div>
        </div>

        <!-- Right: wireframe -->
        <div class="layout-wireframe-wrap">
          <div class="layout-browser-chrome">
            <div class="layout-browser-dots"><span></span><span></span><span></span></div>
            <div class="layout-browser-bar">${esc(layout.url)}</div>
          </div>
          <div class="layout-wireframe" id="layoutWireframe" dir="${layout.rtl ? 'rtl' : 'ltr'}">
            ${wireframeSections}
          </div>
        </div>

      </div>

      <!-- Section detail card (appears on click) -->
      <div class="layout-detail-card hidden" id="layoutDetailCard"></div>
    `;

    // Channel tab switching
    mainContent.querySelectorAll('.layout-channel-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const newChannel = tab.dataset.channel;
        // Switch site filter and re-render
        $$('.site-chip').forEach(c => c.classList.toggle('active', c.dataset.site === newChannel));
        state.site = newChannel;
        renderSiteLayout();
      });
    });

    // Section click — list item
    mainContent.querySelectorAll('.layout-section-item').forEach(item => {
      item.addEventListener('click', () => activateSection(item.dataset.sid, layout));
    });

    // Section click — wireframe block
    mainContent.querySelectorAll('.wf-section').forEach(block => {
      block.addEventListener('click', () => activateSection(block.dataset.sid, layout));
    });

    // Feature tag click — open feature panel
    mainContent.querySelectorAll('.layout-feature-tag, .wf-feature-pill').forEach(tag => {
      tag.addEventListener('click', e => {
        e.stopPropagation();
        const fid = tag.dataset.fid || tag.closest('[data-fid]')?.dataset.fid;
        const f = state.features.find(x => x.id === fid);
        if (f) openFeaturePanel(f);
      });
    });
  }

  function activateSection(sid, layout) {
    const section = layout.sections.find(s => s.id === sid);
    if (!section) return;

    // Highlight list item
    mainContent.querySelectorAll('.layout-section-item').forEach(el => {
      el.classList.toggle('active', el.dataset.sid === sid);
    });

    // Highlight wireframe block + smooth scroll
    mainContent.querySelectorAll('.wf-section').forEach(el => {
      el.classList.toggle('active', el.dataset.sid === sid);
    });
    const wfBlock = document.getElementById(`wf-${sid}`);
    if (wfBlock) {
      wfBlock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // Show detail card
    const relatedFeatures = (section.features || [])
      .map(fid => state.features.find(x => x.id === fid))
      .filter(Boolean);

    const CATEGORY_COLORS = {
      navigation: '#388bfd', breaking: '#ef4444', content: '#22c55e',
      media: '#a78bfa', engagement: '#f59e0b', distribution: '#22d3ee'
    };
    const accent = CATEGORY_COLORS[section.category] || '#388bfd';

    // Build position indicator
    const POS_SEGMENTS = ['top', 'upper', 'middle', 'lower', 'bottom'];
    const posMap = { 'top': 0, 'upper': 1, 'middle': 2, 'lower': 3, 'bottom': 4, 'own-page': -1 };
    const posIdx = posMap[section.pagePosition] ?? 2;
    const isOwnPage = section.pagePosition === 'own-page';

    const posIndicator = isOwnPage
      ? `<span class="layout-pos-badge layout-pos-badge--page">📄 Dedicated page</span>`
      : `<span class="layout-pos-pill-wrap" title="${esc(section.liveUrlNote || '')}">
          ${POS_SEGMENTS.map((_, i) => `<span class="layout-pos-seg${i === posIdx ? ' active' : ''}"></span>`).join('')}
         </span>
         <span class="layout-pos-badge">${esc(section.liveUrlNote || '')}</span>`;

    const card = document.getElementById('layoutDetailCard');
    card.className = 'layout-detail-card';
    card.innerHTML = `
      <div class="layout-detail-header" style="border-left-color:${accent}">
        <span style="font-size:22px">${section.icon}</span>
        <div style="flex:1;min-width:0">
          <div class="layout-detail-title">${esc(section.label)}</div>
          ${section.labelAr ? `<div style="font-size:13px;color:var(--text-subtle);direction:rtl">${esc(section.labelAr)}</div>` : ''}
          <div class="layout-pos-row">${posIndicator}</div>
        </div>
        <a class="layout-detail-live-btn${isOwnPage ? ' layout-detail-live-btn--page' : ''}"
           href="${esc(section.liveUrl || layout.url)}"
           target="_blank" rel="noopener">
          ${isOwnPage ? '→ Open page' : '↗ Open live'}
        </a>
      </div>
      <p class="layout-detail-desc">${esc(section.description)}</p>
      ${relatedFeatures.length ? `
        <div class="layout-detail-features-title">Powered by:</div>
        <div class="layout-detail-features">
          ${relatedFeatures.map(f => `
            <div class="layout-detail-feature-card" data-fid="${f.id}">
              <div class="layout-detail-feature-name">⚡ ${esc(f.title)}</div>
              <div class="layout-detail-feature-pm">${esc(f.pmSummary || f.description)}</div>
            </div>
          `).join('')}
        </div>
      ` : `<p style="font-size:12px;color:var(--text-subtle)">This section is powered by the WordPress core content system — no specific custom feature.</p>`}
      ${section.contentTypes?.length ? `
        <div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">
          ${section.contentTypes.map(ct => `<span class="tag">📄 ${esc(ct)}</span>`).join('')}
        </div>
      ` : ''}
    `;

    // Feature card click — open feature panel
    card.querySelectorAll('.layout-detail-feature-card').forEach(fc => {
      fc.addEventListener('click', () => {
        const f = state.features.find(x => x.id === fc.dataset.fid);
        if (f) openFeaturePanel(f);
      });
    });
  }

  // ─── Features ────────────────────────────────────────────────────────────────
  function renderFeatures(features) {
    if (!features.length) { mainContent.innerHTML = emptyState('No features', 'No features found for this channel.'); return; }

    const siteInfo = state.site !== 'all' ? state.sites.find(s => s.code === state.site) : null;

    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Features</div>
        <div class="section-desc">Platform features and integrations${siteInfo ? ` for <strong>${siteInfo.name}</strong>` : ' across all channels'}.</div>
        <div class="section-meta"><span class="meta-count">${features.length} feature${features.length !== 1 ? 's' : ''}</span></div>
      </div>
      <div class="cards-grid">
        ${features.map(f => featureCardHtml(f)).join('')}
      </div>
    `;

    mainContent.querySelectorAll('.card[data-id]').forEach(card => {
      card.addEventListener('click', () => {
        const f = features.find(x => x.id === card.dataset.id);
        if (f) openFeaturePanel(f);
      });
    });
  }

  function featureCardHtml(f) {
    const statusClass = f.status === 'active' ? 'active' : f.status === 'beta' ? 'beta' : 'deprecated';
    return `
      <div class="card" data-id="${f.id}">
        <div class="card-top">
          <div class="card-title">${esc(f.title)}</div>
          <span class="card-status ${statusClass}">${f.status || 'active'}</span>
        </div>
        ${f.pmSummary ? `<div class="card-pm-summary">${esc(f.pmSummary)}</div>` : ''}
        ${f.description && !f.pmSummary ? `<div class="card-pm-summary">${esc(f.description)}</div>` : ''}
        ${f.whoUsesThis ? `<div class="card-who"><span class="card-who-label">Who: </span>${esc(f.whoUsesThis)}</div>` : ''}
        <div class="card-footer">
          ${siteBadgesHtml(f.sites || [])}
          ${f.featureFlags && f.featureFlags.length ? `<span class="tag" style="font-size:10px">${esc(f.featureFlags[0])}</span>` : ''}
        </div>
      </div>
    `;
  }

  function openFeaturePanel(f) {
    panelTitle.textContent = f.title;
    panelBadges.innerHTML = siteBadgesHtml(f.sites || []);

    // Set chat context
    if (typeof window.setChatContext === 'function') {
      window.setChatContext({ id: f.id, title: f.title, type: 'feature' });
    }

    // Tabs — always show preview tab (admin features get a different card)
    const resolvedUrl = resolvePreviewUrl(f);
    const hasPreview  = !!(resolvedUrl || f.previewType === 'admin');
    const tabsHtml = `
      <div class="panel-tabs" id="panelTabs">
        <button class="panel-tab active" data-tab="details">Details</button>
        <button class="panel-tab" data-tab="flow">Flow</button>
        ${hasPreview ? `<button class="panel-tab" data-tab="preview">Preview</button>` : ''}
      </div>
      <div class="panel-tab-content" id="tabDetails">
        ${buildFeatureDetailsHtml(f)}
      </div>
      <div class="panel-tab-content hidden" id="tabFlow">
        ${buildFlowDiagramHtml(f)}
      </div>
      ${hasPreview ? `
      <div class="panel-tab-content hidden" id="tabPreview">
        ${buildLivePreviewHtml(f)}
      </div>` : ''}
    `;

    panelBody.innerHTML = tabsHtml;

    // Tab switching
    panelBody.querySelectorAll('.panel-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        panelBody.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
        panelBody.querySelectorAll('.panel-tab-content').forEach(c => c.classList.add('hidden'));
        tab.classList.add('active');
        const target = document.getElementById('tab' + tab.dataset.tab.charAt(0).toUpperCase() + tab.dataset.tab.slice(1));
        if (target) target.classList.remove('hidden');
        if (tab.dataset.tab === 'flow') renderMermaidInPanel();
        if (tab.dataset.tab === 'preview') {
          const container = panelBody.querySelector('.live-preview-container');
          if (container) initLivePreview(container, resolvedUrl);
        }
      });
    });

    openPanel();
  }

  function buildFeatureDetailsHtml(f) {
    let html = '';

    // Non-tech block
    if (f.pmSummary) {
      html += `<div class="pm-block">
        <div class="pm-block-label">👤 Non-Tech — What it does</div>
        <p>${esc(f.pmSummary)}</p>
        ${f.userFacing ? `<p style="margin-top:8px"><strong>User sees:</strong> ${esc(f.userFacing)}</p>` : ''}
        ${f.whoUsesThis ? `<p style="margin-top:5px"><strong>Who:</strong> ${esc(f.whoUsesThis)}</p>` : ''}
      </div>`;
    }

    if (f.description && f.description !== f.pmSummary) {
      html += `<div class="dev-block">`;
      html += panelSection('Technical Description', `<p class="panel-desc">${esc(f.description)}</p>`);
      html += `</div>`;
    }

    if (f.plugin) {
      html += `<div class="dev-block">` + panelSection('Plugin', `<ul class="file-list"><li>${esc(f.plugin)}</li></ul>`) + `</div>`;
    }

    if (f.featureFlags && f.featureFlags.length) {
      html += `<div class="dev-block">` + panelSection('Feature Flags',
        `<div class="tags-row">${f.featureFlags.map(flag => `<span class="tag">${esc(flag)}</span>`).join('')}</div>`
      ) + `</div>`;
    }

    if (f.restEndpoints && f.restEndpoints.length) {
      html += `<div class="dev-block">` + panelSection('REST Endpoints',
        `<div class="tags-row">${f.restEndpoints.map(ep => `<span class="tag">${esc(ep)}</span>`).join('')}</div>`
      ) + `</div>`;
    }

    if (f.integrations && f.integrations.length) {
      html += panelSection('Integrations',
        `<div class="tags-row">${f.integrations.map(i => `<span class="tag">${esc(i)}</span>`).join('')}</div>`
      );
    }

    if (f.siteSpecific && Object.keys(f.siteSpecific).length) {
      const rows = Object.entries(f.siteSpecific).map(([site, val]) =>
        `<div class="info-item"><div class="info-item-label">${site.toUpperCase()}</div><div class="info-item-value">${esc(val)}</div></div>`
      ).join('');
      html += panelSection('Per-Channel Notes', `<div class="info-grid">${rows}</div>`);
    }

    if (f.postMeta && Object.keys(f.postMeta).length) {
      html += `<div class="dev-block">` + panelSection('Post Meta',
        `<div class="info-grid">${Object.entries(f.postMeta).map(([k,v]) =>
          `<div class="info-item"><div class="info-item-label" style="font-family:var(--font-mono)">${esc(k)}</div><div class="info-item-value">${esc(v)}</div></div>`
        ).join('')}</div>`
      ) + `</div>`;
    }

    if (f.files && f.files.length) {
      html += `<div class="dev-block">` + panelSection('Source Files',
        `<ul class="file-list">${f.files.map(file => `<li>${esc(file)}</li>`).join('')}</ul>`
      ) + `</div>`;
    }

    if (f.tickets && f.tickets.length) {
      const tix = f.tickets.map(t =>
        `<a href="https://aljazeera.atlassian.net/browse/${t}" target="_blank" class="tag" style="color:var(--accent)">${esc(t)}</a>`
      ).join('');
      html += panelSection('Jira Tickets', `<div class="tags-row">${tix}</div>`);
    }

    if (f.lastUpdated) {
      html += `<p style="font-size:11px;color:var(--text-subtle);margin-top:12px">Last updated: ${esc(f.lastUpdated)}</p>`;
    }
    return html;
  }

  function buildFlowDiagramHtml(f) {
    if (!f.flow || !f.flow.length) {
      return `<div class="empty-state"><span class="empty-icon">◌</span><div class="empty-title">No flow defined</div></div>`;
    }
    // Build Mermaid flowchart
    const safeStep = s => s.replace(/[()[\]{}"'`]/g, '').replace(/→/g, '').trim();
    const nodes = f.flow.map((step, i) => {
      const id = `S${i}`;
      const label = safeStep(step).slice(0, 60);
      if (i === 0) return `  ${id}([🟢 ${label}])`;
      if (i === f.flow.length - 1) return `  ${id}([✅ ${label}])`;
      return `  ${id}[${label}]`;
    });
    const edges = f.flow.slice(0, -1).map((_, i) => `  S${i} --> S${i + 1}`);
    const diagram = `flowchart TD\n${nodes.join('\n')}\n${edges.join('\n')}`;

    return `
      <div class="mermaid-wrap">
        <pre class="mermaid" data-diagram="${esc(diagram)}">${esc(diagram)}</pre>
      </div>
      <details style="margin-top:14px">
        <summary style="font-size:11.5px;color:var(--text-muted);cursor:pointer;padding:4px 0">Show as numbered list</summary>
        <ul class="flow-list" style="margin-top:8px">
          ${f.flow.map((step, i) => `<li><span class="step-num">${i + 1}</span>${esc(step)}</li>`).join('')}
        </ul>
      </details>
    `;
  }

  function renderMermaidInPanel() {
    if (typeof mermaid === 'undefined') return;
    panelBody.querySelectorAll('.mermaid[data-diagram]').forEach(el => {
      if (el.dataset.rendered) return;
      el.dataset.rendered = '1';
      const diag = el.dataset.diagram;
      el.removeAttribute('data-processed');
      mermaid.render(`mermaid-${Date.now()}`, diag).then(({ svg }) => {
        el.innerHTML = svg;
      }).catch(() => {
        el.innerHTML = `<p style="color:var(--text-subtle);font-size:11px">Diagram render failed — see list below.</p>`;
      });
    });
  }

  // Resolve the right preview URL based on currently selected channel.
  // When "All" is selected, prefer AJA (primary channel) then fall to default.
  function resolvePreviewUrl(feature) {
    const urls = feature.previewUrls || {};
    const site = state.site;
    if (site && site !== 'all' && urls[site]) return urls[site];
    // "All" selected — prefer AJA as primary channel, then named default
    return urls['aja'] || urls['default'] || feature.previewUrl || null;
  }

  function buildLivePreviewHtml(feature) {
    const url   = resolvePreviewUrl(feature);
    const title = feature.title;
    const isAdmin = feature.previewType === 'admin';
    const note  = feature.previewNote || '';

    // Admin-only features: show a helpful info card instead of a screenshot
    if (isAdmin) {
      const channelSite = state.sites.find(s => s.code === (state.site !== 'all' ? state.site : 'aja'));
      const wpAdminUrl  = channelSite?.wpAdmin || url || 'https://wordpress.aljazeera.net/wp-admin';
      const audience    = feature.featureAudience || 'editor';
      const audienceMap = {
        editor: { label: '✏️ Editor Tool',  desc: 'Used by <strong>editors and journalists</strong> inside the WordPress admin panel or TinyMCE editor. Not visible to readers on the public site.' },
        reader: { label: '👤 Reader Feature', desc: 'Visible to <strong>readers</strong> on the public-facing website.' },
        both:   { label: '✏️ + 👤 Editor & Reader', desc: 'Has <strong>both an editor-facing component</strong> (WP Admin) and a <strong>reader-facing component</strong> on the public site.' },
      };
      const aud = audienceMap[audience] || audienceMap.editor;
      return `
        <div class="live-preview-admin-card">
          <div class="live-preview-audience-badge live-preview-audience-${audience}">${aud.label}</div>
          <div class="live-preview-admin-icon">🔧</div>
          <div class="live-preview-admin-title">Admin / Editor Feature</div>
          <div class="live-preview-admin-desc">${aud.desc}</div>
          ${note ? `<div class="live-preview-admin-note">💡 ${esc(note)}</div>` : ''}
          <div class="live-preview-admin-links">
            <a class="live-preview-open-btn" href="${esc(wpAdminUrl)}" target="_blank" rel="noopener">Open WP Admin ↗</a>
            ${url && url !== wpAdminUrl ? `<a class="live-preview-open-btn live-preview-open-btn-ghost" href="${esc(url)}" target="_blank" rel="noopener">Go to page ↗</a>` : ''}
          </div>
        </div>
      `;
    }

    if (!url) {
      return `<div class="empty-state"><span class="empty-icon">🌐</span><div class="empty-title">No preview URL</div></div>`;
    }

    const channelSite  = state.sites.find(s => s.code === state.site);
    const channelLabel = channelSite ? `${channelSite.shortName}` : (state.site === 'all' ? 'AJA' : state.site.toUpperCase());
    const audience     = feature.featureAudience || 'reader';
    const audienceLabelMap = { editor: '✏️ Editor', reader: '👤 Reader', both: '✏️ + 👤 Both' };

    return `
      <div class="live-preview-container" data-url="${esc(url)}">
        <div class="live-preview-toolbar">
          <span class="live-preview-channel-badge">${esc(channelLabel)}</span>
          <span class="live-preview-audience-inline live-preview-audience-${audience}">${audienceLabelMap[audience] || ''}</span>
          ${note ? `<span class="live-preview-note-inline" title="${esc(note)}">ℹ ${esc(note.slice(0,50))}${note.length>50?'…':''}</span>` : ''}
          <a class="live-preview-open" href="${esc(url)}" target="_blank" rel="noopener">Open Live ↗</a>
        </div>
        <div class="live-preview-frame-wrap">
          <div class="live-preview-loading">
            <div class="live-preview-spinner"></div>
            <div class="live-preview-loading-text">Fetching screenshot…</div>
            <div class="live-preview-loading-sub">via Microlink — may take a few seconds</div>
          </div>
          <div class="live-preview-screenshot" style="display:none">
            <img class="live-preview-img" src="" alt="Screenshot of ${esc(title)}" />
            <div class="live-preview-caption">
              📸 <strong>${esc(title)}</strong> on <strong>${esc(channelLabel.replace(' — ', '') || 'live site')}</strong>
              &nbsp;·&nbsp;
              <a href="${esc(url)}" target="_blank" rel="noopener" style="color:var(--accent)">Open ↗</a>
            </div>
          </div>
          <div class="live-preview-error" style="display:none">
            <span style="font-size:32px">🛡️</span>
            <div class="live-preview-error-msg">Screenshot blocked by site security</div>
            <div class="live-preview-error-sub">Al Jazeera sites use Cloudflare WAF which blocks automated screenshot tools — this is expected.</div>
            <a class="live-preview-open-btn" href="${esc(url)}" target="_blank" rel="noopener">Open Live Site ↗</a>
          </div>
        </div>
      </div>
    `;
  }

  function initLivePreview(container, url) {
    if (!container || container.dataset.initiated) return;
    container.dataset.initiated = '1';

    const loading    = container.querySelector('.live-preview-loading');
    const screenshot = container.querySelector('.live-preview-screenshot');
    const errorEl    = container.querySelector('.live-preview-error');
    const img        = container.querySelector('.live-preview-img');

    if (!loading || !img) return; // admin card — nothing to load

    // AJ sites block iframing via X-Frame-Options/CSP, go straight to Microlink screenshot
    const microlinkUrl =
      `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&meta=false`;

    fetch(microlinkUrl)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(data => {
        const screenshotUrl = data?.data?.screenshot?.url;
        if (!screenshotUrl) throw new Error('No screenshot URL in response');

        img.onload = () => {
          loading.style.display    = 'none';
          screenshot.style.display = 'block';
        };
        img.onerror = () => {
          loading.style.display  = 'none';
          errorEl.style.display  = 'flex';
        };
        img.src = screenshotUrl;
      })
      .catch(() => {
        if (loading) loading.style.display  = 'none';
        if (errorEl) errorEl.style.display  = 'flex';
      });
  }

  // ─── Page Templates ──────────────────────────────────────────────────────────
  function renderPageTemplates(templates) {
    if (!templates.length) { mainContent.innerHTML = emptyState('No templates', 'No page templates found.'); return; }

    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Page Templates</div>
        <div class="section-desc">WordPress page templates that define the layout and purpose of each type of page on the site.</div>
        <div class="section-meta"><span class="meta-count">${templates.length} templates</span></div>
      </div>
      <div class="templates-grid">
        ${templates.map(t => templateCardHtml(t)).join('')}
      </div>
    `;

    mainContent.querySelectorAll('.template-card[data-id]').forEach(card => {
      card.addEventListener('click', () => {
        const t = templates.find(x => x.id === card.dataset.id);
        if (t) openTemplatePanel(t);
      });
    });
  }

  function templateCardHtml(t) {
    return `
      <div class="template-card" data-id="${t.id}">
        <div class="template-preview">${esc(t.layoutPreview || '')}</div>
        <div class="template-body">
          <div class="template-title">${esc(t.title)}</div>
          <div class="template-slug">${esc(t.slug)}</div>
          <div class="template-pm">${esc(t.pmSummary || '')}</div>
          <div class="template-meta">
            ${siteBadgesHtml(t.sites || [])}
            ${t.featureFlag ? `<span class="tag" style="font-size:10px">${esc(t.featureFlag)}</span>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function openTemplatePanel(t) {
    panelTitle.textContent = t.title;
    panelBadges.innerHTML = siteBadgesHtml(t.sites || []);

    // Set chat context
    if (typeof window.setChatContext === 'function') {
      window.setChatContext({ id: t.id, title: t.title, type: 'page-template' });
    }

    let html = '';

    html += `<div class="pm-block">
      <div class="pm-block-label">👤 Non-Tech — What it is</div>
      <p>${esc(t.pmSummary)}</p>
      ${t.userFacing ? `<p style="margin-top:8px"><strong>What users see:</strong> ${esc(t.userFacing)}</p>` : ''}
      ${t.whoUsesThis ? `<p style="margin-top:5px"><strong>Managed by:</strong> ${t.whoUsesThis.join(', ')}</p>` : ''}
    </div>`;

    if (t.layoutPreview) {
      html += panelSection('Layout Preview', `<div class="layout-preview">${esc(t.layoutPreview)}</div>`);
    }

    if (t.layoutVariants && t.layoutVariants.length) {
      const rows = t.layoutVariants.map(v =>
        `<div class="info-item">
          <div class="info-item-label">${esc(v.label)}</div>
          <div class="info-item-value" style="font-weight:400;font-size:11.5px;color:var(--text-muted)">${esc(v.desc)}</div>
        </div>`
      ).join('');
      html += panelSection('Layout Variants', `<div class="info-grid">${rows}</div>`);
    }

    if (t.zones && t.zones.length) {
      const steps = t.zones.map((z, i) =>
        `<li><span class="step-num">${i + 1}</span>${esc(z)}</li>`
      ).join('');
      html += panelSection('Page Zones / Anatomy', `<ul class="flow-list">${steps}</ul>`);
    }

    if (t.extras && t.extras.length) {
      html += panelSection('Special Features',
        `<div class="tags-row">${t.extras.map(e => `<span class="tag">${esc(e)}</span>`).join('')}</div>`
      );
    }

    if (t.managedVia) {
      html += panelSection('Where to manage', `<p class="panel-desc">${esc(t.managedVia)}</p>`);
    }

    if (t.relatedEndpoints && t.relatedEndpoints.length) {
      html += `<div class="dev-block">` + panelSection('REST Endpoints',
        `<div class="tags-row">${t.relatedEndpoints.map(ep => `<span class="tag">${esc(ep)}</span>`).join('')}</div>`
      ) + `</div>`;
    }

    if (t.file) {
      html += `<div class="dev-block">` + panelSection('Source File', `<ul class="file-list"><li>${esc(t.file)}</li></ul>`) + `</div>`;
    }

    panelBody.innerHTML = html;
    openPanel();
  }

  // ─── Post Types ──────────────────────────────────────────────────────────────
  function renderPostTypes(types) {
    if (!types.length) { mainContent.innerHTML = emptyState('No post types', 'No post types found for this channel.'); return; }
    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Post Types</div>
        <div class="section-desc">All registered WordPress content types in the uCMS.</div>
        <div class="section-meta"><span class="meta-count">${types.length} post types</span></div>
      </div>
      <div class="pt-grid">
        ${types.map(t => ptRowHtml(t)).join('')}
      </div>
    `;
    mainContent.querySelectorAll('.pt-row[data-id]').forEach(row => {
      row.addEventListener('click', () => {
        const pt = types.find(t => t.id === row.dataset.id);
        if (pt) openPostTypePanel(pt);
      });
    });
  }

  function ptRowHtml(t) {
    const audioBadges = [
      t.audioGeneration ? '<span class="audio-badge audio-gen">Auto TTS</span>' : '',
      t.audioPlayback ? '<span class="audio-badge audio-play">Audio Player</span>' : ''
    ].filter(Boolean).join('');
    return `
      <div class="pt-row" data-id="${t.id}">
        <div><div class="pt-name">${esc(t.label)}</div><div class="pt-slug">${esc(t.slug || t.id)}</div></div>
        <div class="pt-desc">${esc(t.description)}</div>
        <div class="pt-badges">${audioBadges}${siteBadgesHtml(t.sites || [])}</div>
      </div>
    `;
  }

  function openPostTypePanel(t) {
    panelTitle.textContent = t.label;
    panelBadges.innerHTML = siteBadgesHtml(t.sites || []);
    let html = '';
    html += panelSection('Description', `<p class="panel-desc">${esc(t.description)}</p>`);
    const infoItems = [
      ['Slug', t.slug || t.id],
      ['Permalink', t.permalink],
      ['Feature Flag', t.featureFlag || 'Always enabled'],
      ['Auto TTS', t.audioGeneration ? '✓ Yes' : '— No'],
      ['Audio Player', t.audioPlayback ? '✓ Yes' : '— No'],
    ].filter(([,v]) => v !== undefined);
    const infoGrid = infoItems.map(([label, val]) =>
      `<div class="info-item"><div class="info-item-label">${label}</div><div class="info-item-value">${esc(String(val))}</div></div>`
    ).join('');
    html += panelSection('Properties', `<div class="info-grid">${infoGrid}</div>`);
    if (t.extras) html += panelSection('Extras', `<div class="tags-row">${t.extras.map(e=>`<span class="tag">${esc(e)}</span>`).join('')}</div>`);
    if (t.notes) html += panelSection('Notes', `<p class="panel-desc">${esc(t.notes)}</p>`);
    if (t.file) html += `<div class="dev-block">` + panelSection('File', `<ul class="file-list"><li>${esc(t.file)}</li></ul>`) + `</div>`;
    panelBody.innerHTML = html;
    openPanel();
  }

  // ─── User Roles ──────────────────────────────────────────────────────────────
  function renderUserRoles(roles) {
    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">User Roles</div>
        <div class="section-desc">All WordPress user roles in the uCMS — from Administrator down to Users Viewer. Custom roles are marked as Custom.</div>
        <div class="section-meta"><span class="meta-count">${roles.length} roles</span></div>
      </div>
      <div class="roles-grid">
        ${roles.map(r => roleCardHtml(r)).join('')}
      </div>
    `;

    mainContent.querySelectorAll('.role-card[data-id]').forEach(card => {
      card.addEventListener('click', () => {
        const role = roles.find(r => r.id === card.dataset.id);
        if (role) openRolePanel(role);
      });
    });
  }

  function roleCardHtml(r) {
    const canItems = (r.canDo || []).slice(0, 3).map(c =>
      `<span class="can-do-item">${esc(c)}</span>`
    ).join('');
    const more = (r.canDo || []).length > 3 ? `<span class="can-do-item" style="background:var(--bg-input);color:var(--text-subtle);border-color:var(--border)">+${(r.canDo||[]).length - 3} more</span>` : '';

    return `
      <div class="role-card" data-id="${r.id}">
        <div class="role-header">
          <div class="role-tier">${r.tier || '?'}</div>
          <div>
            <div class="role-name">${esc(r.title)}</div>
            <div class="role-who">${esc(r.whoIsThis || '')}</div>
          </div>
          ${r.isCustom ? '<span class="role-custom-badge">Custom</span>' : ''}
        </div>
        <div class="role-pm">${esc(r.pmSummary || '')}</div>
        <div class="can-list">${canItems}${more}</div>
      </div>
    `;
  }

  function openRolePanel(r) {
    panelTitle.textContent = r.title;
    panelBadges.innerHTML = r.isCustom
      ? '<span class="site-badge site-badge-aje">Custom Role</span>'
      : '<span class="site-badge site-badge-all">Standard WP Role</span>';

    let html = '';

    html += `<div class="pm-block">
      <div class="pm-block-label">👤 Non-Tech — Who is this?</div>
      <p>${esc(r.pmSummary)}</p>
      <p style="margin-top:8px"><strong>Typically:</strong> ${esc(r.whoIsThis || '—')}</p>
    </div>`;

    if (r.canDo && r.canDo.length) {
      html += panelSection('Can do',
        `<div class="can-list" style="flex-direction:column;align-items:flex-start;gap:4px">
          ${r.canDo.map(c => `<span class="can-do-item">✓ ${esc(c)}</span>`).join('')}
        </div>`
      );
    }

    if (r.cannotDo && r.cannotDo.length) {
      html += panelSection('Cannot do',
        `<div class="can-list" style="flex-direction:column;align-items:flex-start;gap:4px">
          ${r.cannotDo.map(c => `<span class="cannot-do-item">✕ ${esc(c)}</span>`).join('')}
        </div>`
      );
    }

    const infoItems = [
      ['Tier', `${r.tier} / 9`],
      ['Type', r.isCustom ? 'Custom (uCMS-specific)' : 'Standard WordPress role'],
      ['Feature Flag', r.featureFlag || 'Always available'],
    ];
    html += panelSection('Properties',
      `<div class="info-grid">
        ${infoItems.map(([l,v]) => `<div class="info-item"><div class="info-item-label">${l}</div><div class="info-item-value">${esc(String(v))}</div></div>`).join('')}
      </div>`
    );

    panelBody.innerHTML = html;
    openPanel();
  }

  // ─── Taxonomies ──────────────────────────────────────────────────────────────
  function renderTaxonomies(taxonomies) {
    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Taxonomies</div>
        <div class="section-desc">All classification systems used to organise and tag content in the uCMS.</div>
        <div class="section-meta"><span class="meta-count">${taxonomies.length} taxonomies</span></div>
      </div>
      <div class="taxonomy-grid">
        ${taxonomies.map(t => taxonomyCardHtml(t)).join('')}
      </div>
    `;
    mainContent.querySelectorAll('.taxonomy-card[data-id]').forEach(card => {
      card.addEventListener('click', () => {
        const tax = taxonomies.find(t => t.id === card.dataset.id);
        if (tax) openTaxonomyPanel(tax);
      });
    });
  }

  function taxonomyCardHtml(t) {
    const examples = (t.examples || []).slice(0, 4).map(e =>
      `<span class="taxonomy-example">${esc(e)}</span>`
    ).join('');
    return `
      <div class="taxonomy-card" data-id="${t.id}">
        <div class="taxonomy-title">${esc(t.label)}</div>
        <div class="taxonomy-slug">${esc(t.slug)}</div>
        <div class="taxonomy-pm">${esc(t.pmSummary || '')}</div>
        ${examples ? `<div class="taxonomy-examples">${examples}</div>` : ''}
        <div class="tags-row">
          ${(t.usedBy||[]).map(u => `<span class="tag" style="font-size:10px">${esc(u)}</span>`).join('')}
        </div>
      </div>
    `;
  }

  function openTaxonomyPanel(t) {
    panelTitle.textContent = t.label;
    panelBadges.innerHTML = `<span class="tag">${esc(t.slug)}</span>
      ${t.hierarchical ? '<span class="site-badge site-badge-ajb">Hierarchical</span>' : ''}`;

    let html = '';
    html += `<div class="pm-block">
      <div class="pm-block-label">👤 Non-Tech — What it's for</div>
      <p>${esc(t.pmSummary)}</p>
    </div>`;

    if (t.examples && t.examples.length) {
      html += panelSection('Example Terms',
        `<div class="taxonomy-examples">${t.examples.map(e => `<span class="taxonomy-example">${esc(e)}</span>`).join('')}</div>`
      );
    }

    if (t.terms && t.terms.length) {
      html += panelSection('All Terms',
        `<div class="tags-row">${t.terms.map(term => `<span class="tag">${esc(term)}</span>`).join('')}</div>`
      );
    }

    if (t.usedBy && t.usedBy.length) {
      html += panelSection('Used by Post Types',
        `<div class="tags-row">${t.usedBy.map(u => `<span class="tag">${esc(u)}</span>`).join('')}</div>`
      );
    }

    const infoItems = [
      ['Slug', t.slug],
      ['Admin Label', t.adminLabel],
      ['Hierarchical', t.hierarchical ? 'Yes (like Categories)' : 'No (like Tags)'],
    ];
    html += `<div class="dev-block">` + panelSection('Properties',
      `<div class="info-grid">${infoItems.map(([l,v]) => `<div class="info-item"><div class="info-item-label">${l}</div><div class="info-item-value">${esc(String(v || ''))}</div></div>`).join('')}</div>`
    ) + `</div>`;

    if (t.notes) html += panelSection('Notes', `<p class="panel-desc">${esc(t.notes)}</p>`);

    panelBody.innerHTML = html;
    openPanel();
  }

  // ─── REST API ────────────────────────────────────────────────────────────────
  function renderRestApi(endpoints) {
    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">REST API Endpoints</div>
        <div class="section-desc">All <code style="background:var(--code-bg);padding:1px 6px;border-radius:4px;font-size:12px">/wp-json/arc/v1/</code> endpoints exposed by the uCMS WordPress backend.</div>
        <div class="section-meta"><span class="meta-count">${endpoints.length} endpoints</span></div>
      </div>
      <div class="api-table-wrap">
        <table class="api-table">
          <thead><tr><th>Method</th><th>Endpoint</th><th>Description</th><th>Auth</th></tr></thead>
          <tbody>
            ${endpoints.map(ep => `
              <tr>
                <td><span class="method-badge method-${ep.method.toLowerCase()}">${ep.method}</span></td>
                <td><span class="path-code">${esc(ep.path)}</span></td>
                <td>${esc(ep.description)}</td>
                <td>${ep.auth ? '<span title="Auth required" style="color:var(--warning)">🔒</span>' : ''}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // ─── Architecture ────────────────────────────────────────────────────────────
  function renderArchitecture(archData) {
    const overview = archData.find(a => a.id === 'overview');
    const integrations = archData.find(a => a.id === 'integrations');
    const workflow = archData.find(a => a.id === 'workflow');

    const archDiagram = `graph LR
  Editor["✏️ Editor<br/>WordPress CMS"] --> WP["🔧 WordPress<br/>PHP Backend"]
  WP --> DB[(MariaDB)]
  WP --> Cache["⚡ Memcached<br/>Object Cache"]
  WP --> GQL["⬡ GraphQL<br/>AJ-Harbinger-GraphQL"]
  GQL --> FE["🌐 Frontend<br/>Next.js / React"]
  WP --> CDN["☁️ CloudFront CDN"]
  WP --> GCP["☁️ GCP<br/>TTS / PubSub"]
  WP --> ES["🔍 Elasticsearch<br/>Content Search"]
  WP --> Amplitude["📊 Amplitude<br/>Analytics"]`;

    let html = `
      <div class="section-header">
        <div class="section-title">Architecture</div>
        <div class="section-desc">System overview, infrastructure and editorial workflow.</div>
      </div>
      <div class="mermaid-arch-wrap">
        <div class="arch-diagram-title">System Overview</div>
        <pre class="mermaid" data-diagram="${esc(archDiagram)}">${esc(archDiagram)}</pre>
      </div>
      <div class="arch-grid">`;

    if (overview) {
      const layers = (overview.layers || []).map(l => `
        <div class="layer-item">
          <div class="layer-name">${esc(l.name)}</div>
          <div class="layer-tech">${esc(l.tech)}</div>
          <div class="layer-desc">${esc(l.description)}</div>
        </div>`).join('');
      const infra = overview.infrastructure || {};
      const infraHtml = Object.entries(infra).map(([k,v]) =>
        `<div class="info-item"><div class="info-item-label">${esc(k)}</div><div class="info-item-value">${esc(v)}</div></div>`
      ).join('');
      html += `<div class="arch-card">
        <div class="arch-card-title">${esc(overview.title)}</div>
        <div class="arch-card-desc">${esc(overview.description)}</div>
        <div class="layer-grid">${layers}</div>
        ${infra ? `<div class="panel-section-title" style="margin:12px 0 8px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-subtle)">Infrastructure</div><div class="info-grid">${infraHtml}</div>` : ''}
      </div>`;
    }

    if (integrations) {
      const intItems = (integrations.integrations || []).map(i => `
        <div class="integration-item">
          <div class="integration-name">${esc(i.name)}</div>
          <div class="integration-purpose">${esc(i.purpose)}</div>
          ${i.used_by ? `<div style="margin-top:5px">${i.used_by.map(u => `<span class="tag" style="font-size:10px;margin-right:3px">${esc(u)}</span>`).join('')}</div>` : ''}
        </div>`).join('');
      html += `<div class="arch-card">
        <div class="arch-card-title">${esc(integrations.title)}</div>
        <div class="arch-card-desc">${esc(integrations.description)}</div>
        <div class="integrations-grid">${intItems}</div>
      </div>`;
    }

    if (workflow) {
      const statuses = (workflow.statuses || []).map(s => `
        <div class="info-item">
          <div class="info-item-label" style="font-family:var(--font-mono)">${esc(s.slug)}</div>
          <div class="info-item-value">${esc(s.label)}</div>
          ${s.description ? `<div style="font-size:11px;color:var(--text-muted);margin-top:3px">${esc(s.description)}</div>` : ''}
        </div>`).join('');
      html += `<div class="arch-card">
        <div class="arch-card-title">${esc(workflow.title)}</div>
        <div class="arch-card-desc">${esc(workflow.description)}</div>
        <div class="info-grid">${statuses}</div>
      </div>`;
    }

    html += '</div>';
    mainContent.innerHTML = html;

    // Render Mermaid arch diagram after DOM is ready
    requestAnimationFrame(() => {
      if (typeof mermaid !== 'undefined') {
        mainContent.querySelectorAll('.mermaid[data-diagram]').forEach(el => {
          if (el.dataset.rendered) return;
          el.dataset.rendered = '1';
          mermaid.render(`arch-${Date.now()}`, el.dataset.diagram).then(({ svg }) => {
            el.innerHTML = svg;
          }).catch(() => {
            el.style.display = 'none';
          });
        });
      }
    });
  }

  // ─── Plugins ─────────────────────────────────────────────────────────────────
  function renderPlugins(plugins) {
    if (!plugins.length) {
      mainContent.innerHTML = emptyState('No plugins', 'No plugins found for this filter.');
      return;
    }

    const categories = [...new Set(plugins.map(p => p.category))].sort();
    const grouped = {};
    categories.forEach(c => { grouped[c] = plugins.filter(p => p.category === c); });

    const inHouseCount  = plugins.filter(p => p.type === 'in-house').length;
    const thirdPartyCount = plugins.filter(p => p.type === 'third-party').length;

    const categoryBlocks = categories.map(cat => {
      const items = grouped[cat];
      return `
        <div class="plugin-category-group">
          <div class="plugin-category-label">${esc(cat)}</div>
          <div class="plugins-grid">
            ${items.map(p => pluginCardHtml(p)).join('')}
          </div>
        </div>
      `;
    }).join('');

    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Plugins & Packages</div>
        <div class="section-desc">All WordPress plugins (mu-plugins) powering the uCMS platform — both in-house and third-party.</div>
        <div class="section-meta">
          <span class="meta-count">${plugins.length} plugins total</span>
          <span class="meta-badge meta-badge-inhouse">🏠 ${inHouseCount} in-house</span>
          <span class="meta-badge meta-badge-thirdparty">📦 ${thirdPartyCount} third-party</span>
        </div>
      </div>
      ${categoryBlocks}
    `;

    mainContent.querySelectorAll('.plugin-card[data-id]').forEach(card => {
      card.addEventListener('click', () => {
        const p = plugins.find(x => x.id === card.dataset.id);
        if (p) openPluginPanel(p);
      });
    });
  }

  function pluginCardHtml(p) {
    const typeBadge = p.type === 'in-house'
      ? `<span class="plugin-type-badge plugin-type-inhouse">🏠 In-house</span>`
      : `<span class="plugin-type-badge plugin-type-third">📦 Third-party</span>`;
    return `
      <div class="plugin-card" data-id="${esc(p.id)}">
        <div class="plugin-card-header">
          <div class="plugin-card-name">${esc(p.name)}</div>
          ${typeBadge}
        </div>
        <div class="plugin-card-pm">${esc(p.pmSummary || p.description)}</div>
        <div class="plugin-card-footer">
          ${p.author ? `<span class="plugin-author">by ${esc(p.author)}</span>` : ''}
          ${siteBadgesHtml(p.sites || [])}
        </div>
      </div>
    `;
  }

  function openPluginPanel(p) {
    panelTitle.textContent = p.name;
    panelBadges.innerHTML = siteBadgesHtml(p.sites || []);

    if (typeof window.setChatContext === 'function') {
      window.setChatContext({ id: p.id, title: p.name, type: 'plugin' });
    }

    let html = '';

    const typeLabel = p.type === 'in-house' ? '🏠 In-house (Al Jazeera)' : `📦 Third-party${p.author ? ' — ' + p.author : ''}`;
    html += `<div class="pm-block">
      <div class="pm-block-label">👤 Non-Tech — What it does</div>
      <p>${esc(p.pmSummary || p.description)}</p>
      <p style="margin-top:8px"><strong>Type:</strong> ${typeLabel}</p>
      <p style="margin-top:4px"><strong>Category:</strong> ${esc(p.category)}</p>
    </div>`;

    html += `<div class="dev-block">` + panelSection('Technical Description',
      `<p class="panel-desc">${esc(p.description)}</p>`
    ) + `</div>`;

    if (p.keySubPlugins && p.keySubPlugins.length) {
      html += panelSection('Sub-Plugins / Modules',
        `<ul class="flow-list">${p.keySubPlugins.map((s, i) =>
          `<li><span class="step-num">${i + 1}</span>${esc(s)}</li>`
        ).join('')}</ul>`
      );
    }

    if (p.path) {
      html += `<div class="dev-block">` + panelSection('Path in Repo',
        `<ul class="file-list"><li>${esc(p.path)}</li></ul>`
      ) + `</div>`;
    }

    panelBody.innerHTML = html;
    openPanel();
  }

  // ─── Releases ────────────────────────────────────────────────────────────────
  async function renderReleases() {
    mainContent.innerHTML = '<div class="loading-state">Loading releases…</div>';

    let data;
    try {
      const resp = await fetch('/api/releases');
      data = await resp.json();
    } catch (err) {
      mainContent.innerHTML = emptyState('Failed to load', err.message);
      return;
    }

    const releases = data.releases || [];

    // Repo filter buttons
    const repos = ['All', 'WordPress', 'GraphQL', 'Frontend'];
    let activeRepo = 'All';

    const renderList = (filteredReleases) => {
      if (!filteredReleases.length) return emptyState('No releases found', 'No release tags found for this filter.');
      return filteredReleases.map(r => releaseCardHtml(r)).join('');
    };

    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Release Changelog</div>
        <div class="section-desc">Latest releases across all 3 repositories. Parsed Jira tickets link directly to Atlassian.</div>
        ${data.error ? `<div class="releases-warning">⚠ ${esc(data.error)} — ${esc(data.message || '')}</div>` : ''}
        ${(releases[0]?.isMock) ? `<div class="releases-mock-notice">📋 Showing sample data — configure GITHUB_PAT for live releases</div>` : ''}
      </div>
      <div class="releases-filter-row">
        ${repos.map(r => `<button class="releases-filter-btn${r === 'All' ? ' active' : ''}" data-repo="${r}">${r}</button>`).join('')}
      </div>
      <div class="releases-list" id="releasesList">
        ${renderList(releases)}
      </div>
    `;

    mainContent.querySelectorAll('.releases-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        mainContent.querySelectorAll('.releases-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeRepo = btn.dataset.repo;
        const filtered = activeRepo === 'All' ? releases : releases.filter(r => r.repo === activeRepo);
        document.getElementById('releasesList').innerHTML = renderList(filtered);
        // Bind collapsibles
        bindReleaseToggles();
      });
    });

    bindReleaseToggles();
  }

  function releaseCardHtml(r) {
    const ticketsHtml = (r.tickets || []).map(t =>
      `<a class="jira-ticket" href="https://aljazeera.atlassian.net/browse/${esc(t)}" target="_blank" rel="noopener">${esc(t)}</a>`
    ).join('');

    const bodyLines = (r.body || '').trim().split('\n').filter(Boolean).slice(0, 8);
    const bodyHtml = bodyLines.map(l => `<div class="release-body-line">${esc(l)}</div>`).join('');

    const repoBadgeClass = {
      WordPress: 'badge-wordpress',
      GraphQL: 'badge-graphql',
      Frontend: 'badge-frontend'
    }[r.repo] || '';

    return `
      <div class="release-card${r.isMock ? ' release-mock' : ''}">
        <div class="release-card-header">
          <div class="release-tag-row">
            <span class="release-tag">${esc(r.tag)}</span>
            <span class="release-repo-badge ${repoBadgeClass}">${esc(r.repo)}</span>
            ${r.prerelease ? '<span class="release-prerelease">pre-release</span>' : ''}
            ${r.isMock ? '<span class="release-mock-badge">sample</span>' : ''}
          </div>
          <div class="release-meta">
            ${r.author ? `<span class="release-author">👤 ${esc(r.author)}</span>` : ''}
            ${r.date ? `<span class="release-date">📅 ${esc(r.date)}</span>` : ''}
            ${r.htmlUrl ? `<a class="release-link" href="${esc(r.htmlUrl)}" target="_blank" rel="noopener">View on GitHub ↗</a>` : ''}
          </div>
        </div>
        ${ticketsHtml ? `<div class="release-tickets">${ticketsHtml}</div>` : ''}
        ${bodyHtml ? `
          <div class="release-body-toggle" data-id="${esc(r.tag)}-${esc(r.repo)}">
            <button class="release-toggle-btn">📋 Release notes <span class="release-toggle-icon">▼</span></button>
          </div>
          <div class="release-body hidden" id="rb-${esc(r.tag)}-${esc(r.repo)}">${bodyHtml}</div>
        ` : ''}
      </div>
    `;
  }

  function bindReleaseToggles() {
    mainContent.querySelectorAll('.release-body-toggle').forEach(tog => {
      tog.querySelector('.release-toggle-btn').addEventListener('click', () => {
        const id = tog.dataset.id;
        const body = document.getElementById(`rb-${id}`);
        if (!body) return;
        const isHidden = body.classList.toggle('hidden');
        tog.querySelector('.release-toggle-icon').textContent = isHidden ? '▼' : '▲';
      });
    });
  }

  // ─── Channels ────────────────────────────────────────────────────────────────
  function renderChannels(sites) {
    mainContent.innerHTML = `
      <div class="section-header">
        <div class="section-title">Channels</div>
        <div class="section-desc">All 6 Al Jazeera channels powered by a single uCMS codebase, differentiated by feature flags.</div>
      </div>
      <div class="channels-grid">
        ${sites.map(s => `
          <div class="channel-card" style="--channel-color:${s.color}">
            <div class="channel-header">
              <div>
                <div class="channel-abbr">${esc(s.shortName)}</div>
                <div class="channel-name">${esc(s.name)}${s.rtl ? '<span class="channel-rtl-tag">RTL</span>' : ''}</div>
                <div class="channel-lang">${esc(s.language)} · <span style="font-family:var(--font-mono);font-size:10.5px">${esc(s.featureSet)}</span></div>
              </div>
            </div>
            <div class="channel-desc">${esc(s.description)}</div>
            <div class="channel-links">
              <a class="channel-link" href="${s.website}" target="_blank">↗ Website</a>
              <a class="channel-link" href="${s.wpAdmin}" target="_blank">⚙ WP Admin</a>
              <a class="channel-link" href="${s.graphql}" target="_blank">⬡ GraphQL</a>
              ${s.environments?.develop?.frontend ? `<a class="channel-link" href="${s.environments.develop.frontend}" target="_blank">🔧 Dev</a>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // ─── Panel helpers ───────────────────────────────────────────────────────────
  function panelSection(title, bodyHtml) {
    return `<div class="panel-section"><div class="panel-section-title">${esc(title)}</div>${bodyHtml}</div>`;
  }

  function openPanel() {
    panelOverlay.classList.add('show');
    detailPanel.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closePanel() {
    panelOverlay.classList.remove('show');
    detailPanel.classList.remove('open');
    document.body.style.overflow = '';
    if (typeof window.setChatContext === 'function') window.setChatContext(null);
  }

  panelClose.addEventListener('click', closePanel);
  panelOverlay.addEventListener('click', closePanel);

  // ─── Utils ───────────────────────────────────────────────────────────────────
  function siteBadgesHtml(sites = []) {
    if (sites.includes('all') || sites.length >= 6) return '<span class="site-badge site-badge-all">All channels</span>';
    return sites.map(s => `<span class="site-badge site-badge-${s}">${s.toUpperCase()}</span>`).join('');
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function emptyState(title, msg) {
    return `<div class="empty-state"><span class="empty-icon">◌</span><div class="empty-title">${esc(title)}</div><p>${esc(msg)}</p></div>`;
  }

  // ─── Boot ────────────────────────────────────────────────────────────────────
  render();

})();

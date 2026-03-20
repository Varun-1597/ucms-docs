require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 4001;
const CONTENT_DIR = path.join(__dirname, 'content');
const SYNC_LOG = path.join(CONTENT_DIR, 'sync-log.json');

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function readJSON(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
}

function readDir(dir) {
  try {
    return fs.readdirSync(dir).filter(f => f.endsWith('.json'))
      .map(f => readJSON(path.join(dir, f))).filter(Boolean);
  } catch { return []; }
}

function httpsGet(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

function httpsPost(hostname, path_, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const options = {
      hostname, path: path_, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), ...headers }
    };
    const req = https.request(options, res => {
      let d = '';
      res.on('data', chunk => d += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(d) }); }
        catch { resolve({ status: res.statusCode, body: d }); }
      });
    });
    req.on('error', reject);
    req.setTimeout(30000, () => { req.destroy(); reject(new Error('Timeout')); });
    req.write(data);
    req.end();
  });
}

// ─── Sites ────────────────────────────────────────────────────────────────────
app.get('/api/sites', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'sites.json')) || []);
});

// ─── Features ─────────────────────────────────────────────────────────────────
app.get('/api/features', (req, res) => {
  const features = readDir(path.join(CONTENT_DIR, 'features'));
  const { site } = req.query;
  if (site && site !== 'all') {
    return res.json(features.filter(f => f.sites && (f.sites.includes(site) || f.sites.includes('all'))));
  }
  res.json(features);
});

app.get('/api/features/:id', (req, res) => {
  const feature = readJSON(path.join(CONTENT_DIR, 'features', `${req.params.id}.json`));
  if (!feature) return res.status(404).json({ error: 'Not found' });
  res.json(feature);
});

// ─── Post Types ───────────────────────────────────────────────────────────────
app.get('/api/post-types', (req, res) => {
  const types = readDir(path.join(CONTENT_DIR, 'post-types'));
  const { site } = req.query;
  if (site && site !== 'all') {
    return res.json(types.filter(t => !t.featureFlag || t.sites?.includes(site) || t.sites?.includes('all')));
  }
  res.json(types);
});

// ─── Architecture ─────────────────────────────────────────────────────────────
app.get('/api/architecture', (req, res) => {
  res.json(readDir(path.join(CONTENT_DIR, 'architecture')));
});

// ─── REST API ─────────────────────────────────────────────────────────────────
app.get('/api/rest-api', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'rest-api', 'endpoints.json')) || []);
});

// ─── Page Templates ───────────────────────────────────────────────────────────
app.get('/api/page-templates', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'page-templates.json')) || []);
});

// ─── User Roles ───────────────────────────────────────────────────────────────
app.get('/api/user-roles', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'user-roles.json')) || []);
});

// ─── Taxonomies ───────────────────────────────────────────────────────────────
app.get('/api/taxonomies', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'taxonomies.json')) || []);
});

// ─── Plugins ──────────────────────────────────────────────────────────────────
app.get('/api/plugins', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'plugins.json')) || []);
});

// ─── Page Layouts ─────────────────────────────────────────────────────────────
app.get('/api/page-layouts', (req, res) => {
  res.json(readJSON(path.join(CONTENT_DIR, 'page-layouts.json')) || []);
});


// ─── Sync ─────────────────────────────────────────────────────────────────────
app.get('/api/sync/status', (req, res) => {
  res.json(readJSON(SYNC_LOG) || { lastSync: null, changelog: [] });
});

app.post('/api/sync', (req, res) => {
  const hasClaudeKey = !!(process.env.CLAUDE_API_KEY?.startsWith('sk-ant-'));
  const hasGithubPAT = !!process.env.GITHUB_PAT;
  if (!hasClaudeKey) {
    return res.json({
      status: 'manual',
      message: 'Claude API key not configured. Chat with Cursor AI to sync manually.',
      repos: (process.env.GITHUB_REPOS || '').split(','),
      githubReady: hasGithubPAT,
      instructions: [
        '1. Open Cursor AI chat',
        '2. Say: "sync the AJ Knowledge Hub content from the repos"',
        '3. Cursor will read the repos and update the JSON files',
        '4. Refresh the site to see updates'
      ]
    });
  }
  res.json({ status: 'not_implemented', message: 'Auto-sync coming soon' });
});

// ─── AI Chat ──────────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const { message, context, mode, history = [] } = req.body;

  if (!message) return res.status(400).json({ error: 'Message required' });

  const claudeKey = process.env.CLAUDE_API_KEY;

  if (!claudeKey || !claudeKey.startsWith('sk-ant-')) {
    return res.json({
      reply: `I'd love to help! To enable AI chat, add your Claude API key to the \`.env\` file:\n\n\`CLAUDE_API_KEY=sk-ant-your-key-here\`\n\nGet your key at **console.anthropic.com**.\n\nIn the meantime, you can use Cursor's AI chat in the IDE and reference the AJ Knowledge Hub docs directly.`,
      model: null,
      configured: false
    });
  }

  // Build product context from JSON files
  const features = readDir(path.join(CONTENT_DIR, 'features'));
  const postTypes = readDir(path.join(CONTENT_DIR, 'post-types'));
  const roles = readJSON(path.join(CONTENT_DIR, 'user-roles.json')) || [];
  const taxonomies = readJSON(path.join(CONTENT_DIR, 'taxonomies.json')) || [];
  const templates = readJSON(path.join(CONTENT_DIR, 'page-templates.json')) || [];
  const sites = readJSON(path.join(CONTENT_DIR, 'sites.json')) || [];

  const featureSummary = features.map(f =>
    `- **${f.title}** (${(f.sites||[]).join(', ')}): ${f.pmSummary || f.description}`
  ).join('\n');

  const postTypeSummary = postTypes.map(t =>
    `- **${t.label}** (slug: ${t.slug || t.id}): ${t.description}`
  ).join('\n');

  const rolesSummary = roles.map(r =>
    `- **${r.title}**: ${r.pmSummary}`
  ).join('\n');

  const modeInstruction = mode === 'dev'
    ? 'The user prefers technical answers with file paths, code, feature flags, and implementation details.'
    : mode === 'pm'
      ? 'The user prefers non-technical answers in plain English without code or file paths. Focus on business purpose, user impact, and who uses the feature.'
      : 'Provide balanced answers — lead with plain English, then include technical details if relevant.';

  const systemPrompt = `You are the AI assistant for the AJ Knowledge Hub — the internal documentation platform for Al Jazeera's Unified CMS (uCMS).

${modeInstruction}

## Platform Overview
Al Jazeera's uCMS is a headless WordPress CMS powering 6 channels:
${sites.map(s => `- **${s.shortName}** (${s.name}): ${s.description} — ${s.language}${s.rtl ? ' RTL' : ''}`).join('\n')}

## Features (${features.length} total)
${featureSummary}

## Post Types (${postTypes.length} total)
${postTypeSummary}

## User Roles
${rolesSummary}

## Current Context
${context ? `The user is currently viewing: ${JSON.stringify(context)}` : 'The user is browsing the AJ Knowledge Hub.'}

Answer questions about the uCMS platform accurately and helpfully. If you don't know something specific, say so and suggest where to look in the codebase.`;

  const messages = [
    ...history.slice(-6).map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: message }
  ];

  try {
    const result = await httpsPost('api.anthropic.com', '/v1/messages', {
      model: 'claude-haiku-4-5',
      max_tokens: 1024,
      system: systemPrompt,
      messages
    }, {
      'x-api-key': claudeKey,
      'anthropic-version': '2023-06-01'
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ error: result.body?.error?.message || 'Claude API error' });
    }

    res.json({
      reply: result.body.content?.[0]?.text || 'No response',
      model: result.body.model,
      configured: true
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GitHub Releases ──────────────────────────────────────────────────────────
app.get('/api/releases', async (req, res) => {
  const PAT = process.env.GITHUB_PAT;
  const repos = [
    { owner: 'ALJAZEERAPLUS', name: 'AJ-Harbinger-WordPress', label: 'WordPress' },
    { owner: 'ALJAZEERAPLUS', name: 'AJ-Harbinger-GraphQL', label: 'GraphQL' },
    { owner: 'ALJAZEERAPLUS', name: 'ucms', label: 'Frontend' }
  ];

  const repoFilter = req.query.repo; // optional filter: 'wordpress' | 'graphql' | 'frontend'
  const selectedRepo = repoFilter
    ? repos.find(r => r.label.toLowerCase() === repoFilter.toLowerCase())
    : null;
  const targetRepos = selectedRepo ? [selectedRepo] : repos;

  const jiraPattern = /UCMS-\d+/gi;

  const parseTickets = (text = '') => {
    const matches = text.match(jiraPattern) || [];
    return [...new Set(matches.map(t => t.toUpperCase()))];
  };

  if (!PAT) {
    return res.json({
      error: 'GITHUB_PAT not configured',
      message: 'Add GITHUB_PAT to .env to enable release changelog',
      mock: true,
      releases: [
        {
          repo: 'WordPress',
          tag: 'v2.14.0',
          date: '2026-03-10',
          body: 'UCMS-21462: Add Chartbeat link tracking\nUCMS-21293: Performance column in listings\nUCMS-21506: Arabic TTS feature flag',
          tickets: ['UCMS-21462', 'UCMS-21293', 'UCMS-21506'],
          author: 'varun.mahalingam',
          authorAvatar: null,
          isMock: true
        },
        {
          repo: 'WordPress',
          tag: 'v2.13.2',
          date: '2026-03-01',
          body: 'UCMS-21100: Fix live blog timestamp\nUCMS-21050: Update Brevo newsletter integration',
          tickets: ['UCMS-21100', 'UCMS-21050'],
          author: 'abhijit.rakas',
          authorAvatar: null,
          isMock: true
        }
      ]
    });
  }

  const headers = {
    'Authorization': `token ${PAT}`,
    'User-Agent': 'AJ-Knowledge-Hub/1.0',
    'Accept': 'application/vnd.github.v3+json'
  };

  try {
    const allReleases = [];

    for (const repo of targetRepos) {
      try {
        const result = await httpsGet(
          `https://api.github.com/repos/${repo.owner}/${repo.name}/releases?per_page=10`,
          headers
        );

        if (result.status === 200 && Array.isArray(result.body)) {
          for (const release of result.body) {
            const body = release.body || '';
            const tickets = parseTickets(body + ' ' + release.name);

            allReleases.push({
              repo: repo.label,
              tag: release.tag_name,
              name: release.name || release.tag_name,
              date: release.published_at?.slice(0, 10) || release.created_at?.slice(0, 10),
              body: body.slice(0, 2000),
              tickets,
              author: release.author?.login,
              authorAvatar: release.author?.avatar_url,
              htmlUrl: release.html_url,
              prerelease: release.prerelease,
              draft: release.draft,
              isMock: false
            });
          }
        } else if (result.status === 404) {
          // Try tags if no releases
          const tagResult = await httpsGet(
            `https://api.github.com/repos/${repo.owner}/${repo.name}/tags?per_page=10`,
            headers
          );
          if (tagResult.status === 200 && Array.isArray(tagResult.body)) {
            for (const tag of tagResult.body.slice(0, 5)) {
              allReleases.push({
                repo: repo.label,
                tag: tag.name,
                name: tag.name,
                date: null,
                body: '',
                tickets: parseTickets(tag.name),
                author: null,
                authorAvatar: null,
                isMock: false
              });
            }
          }
        }
      } catch (repoErr) {
        // Skip repo on error, continue with others
      }
    }

    // Sort by date descending
    allReleases.sort((a, b) => {
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(b.date) - new Date(a.date);
    });

    res.json({ releases: allReleases, total: allReleases.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Boot ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`AJ Knowledge Hub running at http://localhost:${PORT}`);
});

/* === uCMS Docs — Sync === */
(function () {
  'use strict';

  const syncBtn        = document.getElementById('syncBtn');
  const syncModal      = document.getElementById('syncModal');
  const syncModalClose = document.getElementById('syncModalClose');
  const syncModalBody  = document.getElementById('syncModalBody');
  const syncLabel      = document.getElementById('syncLabel');

  // Load last sync time
  fetch('/api/sync/status')
    .then(r => r.json())
    .then(data => {
      if (data.lastSync) {
        const date = new Date(data.lastSync);
        syncLabel.textContent = 'Synced ' + timeAgo(date);
      }
    })
    .catch(() => {});

  syncBtn.addEventListener('click', async () => {
    syncBtn.classList.add('spinning');
    syncBtn.disabled = true;

    try {
      const result = await fetch('/api/sync', { method: 'POST' }).then(r => r.json());
      renderSyncModal(result);
    } catch (err) {
      renderSyncModal({
        status: 'error',
        message: err.message,
        instructions: ['Check that the server is running and try again.']
      });
    } finally {
      syncBtn.classList.remove('spinning');
      syncBtn.disabled = false;
    }
  });

  function renderSyncModal(result) {
    let html = '';

    if (result.status === 'manual') {
      html += `
        <div class="sync-status-row">
          <span style="font-size:18px">ℹ</span>
          <div>
            <strong style="color:var(--text)">Manual sync mode</strong>
            <div style="margin-top:2px">${escHtml(result.message)}</div>
          </div>
        </div>
      `;

      if (result.repos && result.repos.length) {
        html += `<div style="margin-top:14px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-subtle);margin-bottom:8px">Repos to sync</div>`;
        html += `<div class="sync-repos-list">`;
        result.repos.forEach(repo => {
          if (repo.trim()) html += `<div class="sync-repo">${escHtml(repo.trim())}</div>`;
        });
        html += `</div>`;
      }

      if (result.instructions && result.instructions.length) {
        html += `<div style="margin-top:14px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-subtle);margin-bottom:8px">How to sync manually</div>`;
        html += `<ul class="sync-instructions">`;
        result.instructions.forEach(step => {
          html += `<li><span class="sync-step-num">${escHtml(step[0])}</span><span>${escHtml(step.slice(3))}</span></li>`;
        });
        html += `</ul>`;
      }
    } else if (result.status === 'error') {
      html += `
        <div class="sync-status-row" style="border-color:var(--danger)">
          <span style="font-size:18px">✕</span>
          <div><strong style="color:var(--danger)">Error</strong><div>${escHtml(result.message)}</div></div>
        </div>
      `;
    } else {
      html += `
        <div class="sync-status-row">
          <span style="font-size:18px">✓</span>
          <div><strong style="color:var(--success)">Synced</strong><div>${escHtml(result.message || 'Done')}</div></div>
        </div>
      `;
    }

    syncModalBody.innerHTML = html;
    syncModal.style.display = 'flex';
  }

  syncModalClose.addEventListener('click', () => {
    syncModal.style.display = 'none';
  });

  syncModal.addEventListener('click', e => {
    if (e.target === syncModal) syncModal.style.display = 'none';
  });

  function timeAgo(date) {
    const secs = Math.floor((Date.now() - date) / 1000);
    if (secs < 60) return 'just now';
    if (secs < 3600) return Math.floor(secs / 60) + 'm ago';
    if (secs < 86400) return Math.floor(secs / 3600) + 'h ago';
    return Math.floor(secs / 86400) + 'd ago';
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

})();

/* === AJ Knowledge Hub — AI Chat Panel === */

(function () {
  'use strict';

  const SUGGESTIONS = [
    '🔊 How does Listen to Article work?',
    '📝 What is the AI Proofreader?',
    '👥 Explain user roles',
    '🔗 What REST API endpoints exist?',
    '📡 How does TV Breaking News work?',
    '🗞 What are News Wires?',
    '⚡ What features does AJE have?',
    '📐 Explain the page templates',
  ];

  let isOpen = false;
  let chatMode = 'both';   // 'pm' | 'dev' | 'both'
  let currentContext = null;
  let history = [];
  let isTyping = false;
  let configured = null;   // null = unknown, true/false = known

  // ─── DOM Creation ──────────────────────────────────────────────────────────

  function createPanel() {
    const trigger = document.createElement('button');
    trigger.className = 'chat-trigger';
    trigger.id = 'chatTrigger';
    trigger.setAttribute('aria-label', 'Open AI chat');
    trigger.innerHTML = '💬';
    trigger.addEventListener('click', togglePanel);
    document.body.appendChild(trigger);

    const panel = document.createElement('div');
    panel.className = 'chat-panel hidden';
    panel.id = 'chatPanel';
    panel.innerHTML = `
      <div class="chat-header">
        <span class="chat-header-icon">🤖</span>
        <div class="chat-header-info">
          <div class="chat-header-title">AJ Knowledge Hub AI</div>
          <div class="chat-header-model" id="chatModelLabel">Ask anything about uCMS</div>
        </div>
        <div class="chat-mode-toggle">
          <button class="chat-mode-btn" data-cmode="pm" title="Non-technical answers">Non-Tech</button>
          <button class="chat-mode-btn active" data-cmode="both" title="Balanced answers">Full</button>
          <button class="chat-mode-btn" data-cmode="dev" title="Technical answers">Dev</button>
        </div>
        <button class="chat-close" id="chatClose" aria-label="Close chat">✕</button>
      </div>

      <div class="chat-context-strip hidden" id="chatContextStrip">
        <span>📌</span>
        <span class="chat-context-label">Context:</span>
        <span id="chatContextLabel"></span>
      </div>

      <div class="chat-messages" id="chatMessages">
        <div class="chat-welcome" id="chatWelcome">
          <div class="chat-welcome-icon">🧠</div>
          <div class="chat-welcome-title">Ask me about uCMS</div>
          <div class="chat-welcome-desc">I know all the features, post types, roles, REST API, and architecture. Ask in plain English or get technical details.</div>
          <div class="chat-suggestions" id="chatSuggestions"></div>
        </div>
      </div>

      <div class="chat-input-area">
        <div class="chat-input-row">
          <textarea class="chat-input" id="chatInput" placeholder="Ask about any uCMS feature…" rows="1" maxlength="1000"></textarea>
          <button class="chat-send" id="chatSend" aria-label="Send message">➤</button>
        </div>
        <div class="chat-input-hint">Powered by Claude Haiku • Context-aware</div>
      </div>
    `;
    document.body.appendChild(panel);

    // Bind events
    panel.querySelector('#chatClose').addEventListener('click', closePanel);
    panel.querySelector('#chatSend').addEventListener('click', sendMessage);
    panel.querySelector('#chatInput').addEventListener('keydown', handleInputKey);
    panel.querySelector('#chatInput').addEventListener('input', autoResize);
    panel.querySelectorAll('.chat-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => setMode(btn.dataset.cmode));
    });

    // Build suggestion chips
    const suggestionsEl = panel.querySelector('#chatSuggestions');
    SUGGESTIONS.forEach(s => {
      const chip = document.createElement('button');
      chip.className = 'chat-suggestion';
      chip.textContent = s;
      chip.addEventListener('click', () => {
        sendWith(s);
      });
      suggestionsEl.appendChild(chip);
    });
  }

  // ─── Panel Visibility ──────────────────────────────────────────────────────

  function togglePanel() {
    isOpen ? closePanel() : openPanel();
  }

  function openPanel() {
    isOpen = true;
    document.getElementById('chatPanel').classList.remove('hidden');
    document.getElementById('chatTrigger').innerHTML = '✕';
    setTimeout(() => document.getElementById('chatInput').focus(), 220);
  }

  function closePanel() {
    isOpen = false;
    document.getElementById('chatPanel').classList.add('hidden');
    document.getElementById('chatTrigger').innerHTML = '💬';
  }

  // ─── Mode ──────────────────────────────────────────────────────────────────

  function setMode(mode) {
    chatMode = mode;
    document.querySelectorAll('.chat-mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.cmode === mode);
    });
  }

  // ─── Context (set from app.js) ─────────────────────────────────────────────

  window.setChatContext = function (ctx) {
    currentContext = ctx;
    const strip = document.getElementById('chatContextStrip');
    const label = document.getElementById('chatContextLabel');
    if (ctx) {
      label.textContent = ctx.title || ctx.id || 'Current item';
      strip.classList.remove('hidden');
    } else {
      strip.classList.add('hidden');
    }
  };

  // ─── Messaging ─────────────────────────────────────────────────────────────

  function handleInputKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function autoResize() {
    const el = document.getElementById('chatInput');
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 100) + 'px';
  }

  function sendMessage() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text || isTyping) return;
    input.value = '';
    input.style.height = 'auto';
    sendWith(text);
  }

  async function sendWith(text) {
    if (isTyping) return;

    // Hide welcome screen
    const welcome = document.getElementById('chatWelcome');
    if (welcome) welcome.style.display = 'none';

    // Add user message
    appendMessage('user', text);
    history.push({ role: 'user', content: text });

    // Show thinking
    const thinkingId = appendThinking();
    isTyping = true;
    document.getElementById('chatSend').disabled = true;

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          context: currentContext,
          mode: chatMode,
          history: history.slice(-6)
        })
      });

      removeThinking(thinkingId);

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        appendMessage('assistant', `⚠️ Error: ${err.error || resp.status}`);
        return;
      }

      const data = await resp.json();

      // Update model label
      if (data.configured === true && data.model) {
        const lbl = document.getElementById('chatModelLabel');
        lbl.textContent = data.model;
        lbl.className = 'chat-header-model configured';
        configured = true;
      } else if (data.configured === false) {
        configured = false;
        document.getElementById('chatModelLabel').textContent = 'Configure API key to enable';
      }

      const reply = data.reply || 'No response received.';
      appendMessage('assistant', reply);
      history.push({ role: 'assistant', content: reply });

    } catch (err) {
      removeThinking(thinkingId);
      appendMessage('assistant', `⚠️ Network error: ${err.message}`);
    } finally {
      isTyping = false;
      document.getElementById('chatSend').disabled = false;
      document.getElementById('chatInput').focus();
    }
  }

  // ─── DOM Helpers ───────────────────────────────────────────────────────────

  function appendMessage(role, text) {
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = `chat-msg ${role}`;

    const isAssistant = role === 'assistant';
    const avatar = isAssistant ? '🤖' : '👤';

    div.innerHTML = `
      <div class="chat-msg-avatar">${avatar}</div>
      <div class="chat-msg-bubble">${formatMessage(text)}</div>
    `;
    container.appendChild(div);
    scrollToBottom();
    return div;
  }

  let thinkingCounter = 0;
  function appendThinking() {
    const id = `thinking-${++thinkingCounter}`;
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = 'chat-msg assistant thinking';
    div.id = id;
    div.innerHTML = `
      <div class="chat-msg-avatar">🤖</div>
      <div class="chat-msg-bubble">
        <span style="font-size:11px; margin-right:6px;">Thinking</span>
        <span class="chat-dots"><span></span><span></span><span></span></span>
      </div>
    `;
    container.appendChild(div);
    scrollToBottom();
    return id;
  }

  function removeThinking(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function scrollToBottom() {
    const el = document.getElementById('chatMessages');
    el.scrollTop = el.scrollHeight;
  }

  // ─── Text Formatting (lightweight markdown) ────────────────────────────────

  function formatMessage(text) {
    // Escape HTML first
    let s = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Code blocks (``` ... ```)
    s = s.replace(/```[\w]*\n?([\s\S]*?)```/g, (_, code) =>
      `<pre>${code.trim()}</pre>`
    );

    // Inline code
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Bold **text**
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Italic *text* (single star, not inside bold)
    s = s.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');

    // Headings ## and ###
    s = s.replace(/^### (.+)$/gm, '<strong style="font-size:12px;display:block;margin-top:8px;margin-bottom:3px;color:var(--accent)">$1</strong>');
    s = s.replace(/^## (.+)$/gm, '<strong style="font-size:13px;display:block;margin-top:10px;margin-bottom:4px">$1</strong>');

    // Bullet points
    s = s.replace(/^[-•] (.+)$/gm, '• $1');

    // Numbered lists
    s = s.replace(/^\d+\. (.+)$/gm, (m) => m);

    // Line breaks
    s = s.replace(/\n/g, '<br>');

    return s;
  }

  // ─── Initialise ────────────────────────────────────────────────────────────

  function init() {
    createPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

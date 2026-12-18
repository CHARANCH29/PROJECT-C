/**
 * Renders the Option A native Gemini-style chat interface.
 * Normal mode hides all JSON payloads; toggling "Compare Normal vs. Fixed"
 * reveals raw model output vs. middleware-enforced output and telemetry.
 */
export function renderChatPage(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Gemini · PROJECT-C</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #131314;
      --surface: #1e1f20;
      --surface-2: #282a2c;
      --border: #333537;
      --text: #e3e3e3;
      --muted: #9aa0a6;
      --accent: #8ab4f8;
      --accent-2: #c58af9;
      --ok: #81c995;
      --warn: #fdd663;
      --err: #f28b82;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font-family: 'Google Sans', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    header {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.75rem 1.25rem;
      background: rgba(19, 19, 20, 0.92);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 1.05rem;
      font-weight: 500;
    }
    .sparkle {
      color: var(--accent);
      font-size: 1.2rem;
    }
    .badge {
      font-size: 0.72rem;
      color: var(--muted);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 0.15rem 0.55rem;
    }
    .controls {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      flex-wrap: wrap;
    }
    .btn {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 0.42rem 0.85rem;
      font: inherit;
      font-size: 0.85rem;
      cursor: pointer;
    }
    .btn:hover { background: var(--surface-2); }
    .btn-primary {
      background: var(--accent);
      color: #0b192e;
      border-color: transparent;
      font-weight: 600;
    }
    .btn-primary:hover { filter: brightness(1.06); }
    .toggle-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 999px;
      padding: 0.35rem 0.75rem;
      font-size: 0.84rem;
      cursor: pointer;
      user-select: none;
    }
    .toggle-pill input { accent-color: var(--accent); cursor: pointer; }
    main {
      flex: 1;
      width: 100%;
      max-width: 860px;
      margin: 0 auto;
      padding: 1.5rem 1rem 7rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .empty-state {
      margin: auto 0;
      text-align: center;
      padding: 3rem 1rem;
    }
    .empty-state h1 {
      font-size: clamp(1.6rem, 4vw, 2.3rem);
      font-weight: 500;
      margin: 0 0 0.5rem;
      background: linear-gradient(90deg, var(--accent), var(--accent-2));
      -webkit-background-clip: text;
      color: transparent;
    }
    .empty-state p {
      color: var(--muted);
      margin: 0;
      font-size: 0.96rem;
    }
    .turn { display: flex; flex-direction: column; gap: 0.75rem; }
    .msg-user {
      align-self: flex-end;
      background: var(--surface-2);
      color: var(--text);
      padding: 0.75rem 1.1rem;
      border-radius: 1.25rem 1.25rem 0.35rem 1.25rem;
      max-width: 82%;
      line-height: 1.5;
      white-space: pre-wrap;
    }
    .msg-assistant {
      display: flex;
      gap: 0.85rem;
      align-items: flex-start;
    }
    .avatar {
      flex-shrink: 0;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 30% 30%, var(--accent), var(--accent-2));
      color: #0d1117;
      font-weight: 700;
      font-size: 0.85rem;
      margin-top: 0.15rem;
    }
    .assistant-body {
      flex: 1;
      min-width: 0;
      line-height: 1.65;
    }
    .assistant-body p { margin: 0 0 0.6rem; white-space: pre-wrap; }
    .assistant-body ul { margin: 0.35rem 0 0.4rem; padding-left: 1.25rem; color: var(--text); }
    .assistant-body li { margin-bottom: 0.28rem; }
    .kv-list {
      display: grid;
      gap: 0.4rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 0.75rem 1rem;
    }
    .kv-row strong { color: var(--accent); text-transform: capitalize; margin-right: 0.4rem; }
    .compare-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
      gap: 0.75rem;
      margin-top: 0.75rem;
    }
    .compare-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      padding: 0.75rem;
      min-width: 0;
    }
    .compare-card h3 {
      margin: 0 0 0.5rem;
      font-size: 0.82rem;
      color: var(--muted);
      font-weight: 600;
      letter-spacing: 0.02em;
      text-transform: uppercase;
    }
    .compare-card pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.8rem;
      color: var(--text);
      max-height: 260px;
      overflow: auto;
    }
    .telemetry-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-top: 0.55rem;
    }
    .pill {
      font-size: 0.74rem;
      padding: 0.18rem 0.55rem;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--muted);
    }
    .pill-ok { color: var(--ok); }
    .pill-warn { color: var(--warn); }
    .error-banner {
      color: var(--err);
      background: rgba(242, 139, 130, 0.1);
      border: 1px solid rgba(242, 139, 130, 0.35);
      border-radius: 0.75rem;
      padding: 0.65rem 0.9rem;
      font-size: 0.9rem;
    }
    .composer-wrap {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 0.85rem 1rem 1.1rem;
      background: linear-gradient(180deg, transparent, var(--bg) 28%);
    }
    .composer {
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      align-items: flex-end;
      gap: 0.65rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 1.5rem;
      padding: 0.55rem 0.65rem 0.55rem 1.1rem;
    }
    .composer:focus-within { border-color: var(--accent); }
    #chat-input {
      flex: 1;
      background: transparent;
      border: none;
      color: var(--text);
      font: inherit;
      font-size: 0.98rem;
      line-height: 1.45;
      outline: none;
      resize: none;
      width: 100%;
      height: auto;
      field-sizing: content;
      min-block-size: 1.5lh;
      max-block-size: 8lh;
    }
    dialog {
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 1rem;
      padding: 1.25rem;
      width: min(460px, 92vw);
    }
    dialog::backdrop { background: rgba(0, 0, 0, 0.65); }
    dialog h2 { margin: 0 0 0.75rem; font-size: 1.05rem; }
    .field { display: flex; flex-direction: column; gap: 0.3rem; margin-bottom: 0.85rem; }
    .field label { font-size: 0.82rem; color: var(--muted); }
    .field input, .field select {
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      padding: 0.5rem 0.65rem;
      font: inherit;
      font-size: 0.9rem;
    }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <span class="sparkle" aria-hidden="true">✦</span>
      <span>Gemini</span>
      <span class="badge" id="mode-badge">Middleware Active</span>
    </div>
    <div class="controls">
      <label class="toggle-pill">
        <input type="checkbox" id="compare-toggle" />
        <span>Compare Normal vs. Fixed</span>
      </label>
      <button type="button" class="btn" id="new-chat-btn">New Chat</button>
      <button type="button" class="btn" commandfor="settings-dialog" command="show-modal">Settings</button>
    </div>
  </header>

  <main id="chat-feed">
    <div class="empty-state" id="empty-state">
      <h1>Ask Gemini anything</h1>
      <p>Schema enforcement and memory sanitization run silently in the background.</p>
    </div>
  </main>

  <div class="composer-wrap">
    <form class="composer" id="chat-form">
      <label for="chat-input" class="visually-hidden">Prompt</label>
      <textarea id="chat-input" placeholder="Ask Gemini..." rows="1"></textarea>
      <button type="submit" class="btn btn-primary" id="send-btn">Send</button>
    </form>
  </div>

  <dialog id="settings-dialog">
    <h2>Middleware Settings (Optional)</h2>
    <div class="field">
      <label for="api-key-input">Client API Key (x-api-key)</label>
      <input id="api-key-input" type="password" placeholder="projc_..." autocomplete="off" />
    </div>
    <div class="field">
      <label for="schema-select">Registered Schema</label>
      <select id="schema-select">
        <option value="">Default Gemini Response Schema</option>
      </select>
    </div>
    <div class="field">
      <label for="schema-id-input">Or Custom Schema ID (UUID)</label>
      <input id="schema-id-input" type="text" placeholder="Optional UUID from POST /v1/schemas" />
    </div>
    <div class="dialog-actions">
      <button type="button" class="btn" id="load-schemas-btn">Load My Schemas</button>
      <button type="button" class="btn btn-primary" id="save-settings-btn" commandfor="settings-dialog" command="close">Done</button>
    </div>
  </dialog>

  <script type="module">
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      import('https://esm.run/invokers-polyfill');
    }
  </script>
  <script>
    const chatFeed = document.getElementById('chat-feed');
    const emptyState = document.getElementById('empty-state');
    const form = document.getElementById('chat-form');
    const textarea = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');
    const compareToggle = document.getElementById('compare-toggle');
    const newChatBtn = document.getElementById('new-chat-btn');
    const apiKeyInput = document.getElementById('api-key-input');
    const schemaSelect = document.getElementById('schema-select');
    const schemaIdInput = document.getElementById('schema-id-input');
    const loadSchemasBtn = document.getElementById('load-schemas-btn');

    let threadId = crypto.randomUUID();
    let history = [];

    apiKeyInput.value = sessionStorage.getItem('projc_api_key') || '';
    schemaIdInput.value = sessionStorage.getItem('projc_schema_id') || '';

    document.getElementById('save-settings-btn').addEventListener('click', () => {
      sessionStorage.setItem('projc_api_key', apiKeyInput.value.trim());
      const chosen = schemaIdInput.value.trim() || schemaSelect.value;
      schemaIdInput.value = chosen;
      sessionStorage.setItem('projc_schema_id', chosen);
    });

    schemaSelect.addEventListener('change', () => {
      schemaIdInput.value = schemaSelect.value;
    });

    loadSchemasBtn.addEventListener('click', async () => {
      const apiKey = apiKeyInput.value.trim();
      if (!apiKey) return;
      loadSchemasBtn.disabled = true;
      try {
        const res = await fetch('/v1/schemas', { headers: { 'x-api-key': apiKey } });
        const json = await res.json();
        if (res.ok && Array.isArray(json.schemas)) {
          schemaSelect.innerHTML = '<option value="">Default Gemini Response Schema</option>';
          for (const s of json.schemas) {
            const opt = document.createElement('option');
            opt.value = s.schema_id;
            opt.textContent = s.use_case_name + ' (v' + s.version + ')';
            schemaSelect.appendChild(opt);
          }
          if (schemaIdInput.value) schemaSelect.value = schemaIdInput.value;
        }
      } finally {
        loadSchemasBtn.disabled = false;
      }
    });

    compareToggle.addEventListener('change', () => {
      document.querySelectorAll('.compare-wrap').forEach((el) => {
        el.classList.toggle('hidden', !compareToggle.checked);
      });
    });

    newChatBtn.addEventListener('click', () => {
      threadId = crypto.randomUUID();
      history = [];
      chatFeed.innerHTML = '';
      chatFeed.appendChild(emptyState);
      emptyState.classList.remove('hidden');
      textarea.focus();
    });

    textarea.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        if (event.isComposing || event.keyCode === 229) return;
        form.requestSubmit();
      }
    });

    function renderNaturalAnswer(container, data) {
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        if (typeof data.answer === 'string') {
          const p = document.createElement('p');
          p.textContent = data.answer;
          container.appendChild(p);
          if (Array.isArray(data.key_points) && data.key_points.length > 0) {
            const ul = document.createElement('ul');
            for (const item of data.key_points) {
              const li = document.createElement('li');
              li.textContent = String(item);
              ul.appendChild(li);
            }
            container.appendChild(ul);
          }
          return;
        }
        const box = document.createElement('div');
        box.className = 'kv-list';
        for (const [key, val] of Object.entries(data)) {
          const row = document.createElement('div');
          row.className = 'kv-row';
          const label = document.createElement('strong');
          label.textContent = key.replace(/_/g, ' ') + ':';
          const value = document.createElement('span');
          value.textContent = Array.isArray(val) ? val.join(', ') : typeof val === 'object' ? JSON.stringify(val) : String(val);
          row.append(label, value);
          box.appendChild(row);
        }
        container.appendChild(box);
        return;
      }
      const p = document.createElement('p');
      p.textContent = String(data);
      container.appendChild(p);
    }

    function summarizeForHistory(data) {
      if (data && typeof data === 'object' && typeof data.answer === 'string') {
        return data.answer;
      }
      return JSON.stringify(data);
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const prompt = textarea.value.trim();
      if (!prompt) return;

      emptyState.classList.add('hidden');
      textarea.value = '';
      sendBtn.disabled = true;

      const turn = document.createElement('div');
      turn.className = 'turn';

      const userBubble = document.createElement('div');
      userBubble.className = 'msg-user';
      userBubble.textContent = prompt;
      turn.appendChild(userBubble);

      const assistantRow = document.createElement('div');
      assistantRow.className = 'msg-assistant';
      const avatar = document.createElement('div');
      avatar.className = 'avatar';
      avatar.textContent = '✦';
      const body = document.createElement('div');
      body.className = 'assistant-body';
      const loading = document.createElement('p');
      loading.style.color = 'var(--muted)';
      loading.textContent = 'Thinking...';
      body.appendChild(loading);
      assistantRow.append(avatar, body);
      turn.appendChild(assistantRow);
      chatFeed.appendChild(turn);
      turn.scrollIntoView({ behavior: 'smooth', block: 'end' });

      try {
        const headers = { 'Content-Type': 'application/json' };
        const apiKey = apiKeyInput.value.trim();
        const schemaId = schemaIdInput.value.trim();
        if (apiKey) headers['x-api-key'] = apiKey;

        const payload = {
          prompt,
          engine: 'gemini',
          threadId,
          history: history.slice(-8),
          includeComparison: compareToggle.checked,
        };
        if (schemaId) payload.schemaId = schemaId;

        const res = await fetch('/v1/orchestrate', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        body.innerHTML = '';

        if (!res.ok) {
          const errDiv = document.createElement('div');
          errDiv.className = 'error-banner';
          errDiv.textContent = (json.error || 'Request failed') + (json.detail ? ' — ' + json.detail : '');
          body.appendChild(errDiv);
          return;
        }

        renderNaturalAnswer(body, json.data);
        history.push({ role: 'user', text: prompt });
        history.push({ role: 'assistant', text: summarizeForHistory(json.data) });

        if (json.comparison) {
          const wrap = document.createElement('div');
          wrap.className = 'compare-wrap' + (compareToggle.checked ? '' : ' hidden');

          const grid = document.createElement('div');
          grid.className = 'compare-grid';

          const left = document.createElement('div');
          left.className = 'compare-card';
          const lh = document.createElement('h3');
          lh.textContent = 'Normal Gemini (No Middleware)';
          const lp = document.createElement('pre');
          lp.textContent = json.comparison.normalModelOutput;
          left.append(lh, lp);

          const right = document.createElement('div');
          right.className = 'compare-card';
          const rh = document.createElement('h3');
          rh.textContent = 'Middleware Fixed (Schema-Enforced)';
          const rp = document.createElement('pre');
          rp.textContent = JSON.stringify(json.comparison.sanitizedPayload, null, 2);
          right.append(rh, rp);

          grid.append(left, right);
          wrap.appendChild(grid);

          if (json.telemetry) {
            const bar = document.createElement('div');
            bar.className = 'telemetry-bar';
            const tItems = [
              ['Tokens: ' + json.telemetry.tokensUsed, ''],
              ['Drift: ' + (json.telemetry.driftDetected ? 'Detected & Cleaned' : 'None'), json.telemetry.driftDetected ? 'pill-warn' : 'pill-ok'],
              ['Recovery: ' + (json.telemetry.recoverySuccess ? 'Passed' : 'Failed'), json.telemetry.recoverySuccess ? 'pill-ok' : ''],
              ['Latency: ' + json.telemetry.latencyMs + 'ms', ''],
            ];
            for (const [label, cls] of tItems) {
              const span = document.createElement('span');
              span.className = 'pill ' + cls;
              span.textContent = label;
              bar.appendChild(span);
            }
            wrap.appendChild(bar);
          }

          body.appendChild(wrap);
        }
      } catch (err) {
        body.innerHTML = '';
        const errDiv = document.createElement('div');
        errDiv.className = 'error-banner';
        errDiv.textContent = 'Network error: ' + err.message;
        body.appendChild(errDiv);
      } finally {
        sendBtn.disabled = false;
        turn.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    });
  </script>
</body>
</html>`;
}

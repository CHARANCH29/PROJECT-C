(() => {
  if (document.getElementById('projc-shield-host')) return;

  const host = document.createElement('div');
  host.id = 'projc-shield-host';
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    :host {
      font-family: 'Google Sans', system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      color: #e3e3e3;
    }
    .drawer {
      width: clamp(340px, 27vw, 520px);
      height: 100dvh;
      background: #131314;
      border-left: 1px solid #333537;
      box-shadow: -12px 0 36px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;
      transition: width 180ms ease;
    }
    .drawer.wide {
      width: min(50vw, 760px);
    }
    .drawer.hidden { display: none; }
    .fab {
      position: fixed;
      right: 20px;
      bottom: 20px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #1e1f20;
      color: #e3e3e3;
      border: 1px solid #3c4043;
      border-radius: 999px;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    .fab:hover { background: #282a2c; border-color: #8ab4f8; }
    .fab.hidden { display: none; }
    .sparkle { color: #8ab4f8; font-size: 15px; }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 14px 16px;
      background: #131314;
      border-bottom: 1px solid #282a2c;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      font-weight: 500;
    }
    .header-btns {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .btn {
      background: #1e1f20;
      color: #e3e3e3;
      border: 1px solid #3c4043;
      border-radius: 999px;
      padding: 6px 12px;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .btn:hover { background: #282a2c; }
    .btn-primary {
      background: linear-gradient(135deg, #8ab4f8, #a8c7fa);
      color: #062e6f;
      border-color: transparent;
      font-weight: 600;
      padding: 8px 16px;
      font-size: 13px;
    }
    .btn-primary:hover { filter: brightness(1.06); }
    .btn-primary:disabled { opacity: 0.6; cursor: wait; }
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      padding: 12px 16px;
      background: #18191b;
      border-bottom: 1px solid #282a2c;
    }
    .toolbar-left { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .memory-pill {
      font-size: 11px;
      color: #81c995;
      background: rgba(129, 201, 149, 0.1);
      border: 1px solid rgba(129, 201, 149, 0.25);
      border-radius: 999px;
      padding: 3px 10px;
    }
    .scroll-area {
      flex: 1;
      overflow-y: auto;
      padding: 18px 18px 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .status-line {
      font-size: 12px;
      color: #9aa0a6;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .status-line.ok { color: #81c995; }
    .status-line.err { color: #f28b82; }
    .toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #c4c7c5;
      cursor: pointer;
    }
    .toggle input { accent-color: #8ab4f8; cursor: pointer; }
    .empty {
      margin: auto 0;
      text-align: center;
      padding: 28px 16px;
      color: #9aa0a6;
    }
    .empty h2 {
      margin: 0 0 8px;
      font-size: 19px;
      font-weight: 500;
      background: linear-gradient(90deg, #8ab4f8, #c58af9);
      -webkit-background-clip: text;
      color: transparent;
    }
    .empty p { margin: 0; font-size: 13px; line-height: 1.55; }
    .prompt-chip {
      align-self: flex-end;
      max-width: 90%;
      background: #282a2c;
      color: #e3e3e3;
      padding: 10px 14px;
      border-radius: 18px 18px 4px 18px;
      font-size: 13.5px;
      line-height: 1.45;
      white-space: pre-wrap;
    }
    .response-shell {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .avatar {
      flex-shrink: 0;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 30% 30%, #8ab4f8, #c58af9);
      color: #0d1117;
      font-weight: 700;
      font-size: 14px;
      margin-top: 2px;
    }
    .response-content {
      flex: 1;
      min-width: 0;
      font-size: 14.5px;
      line-height: 1.68;
      color: #e3e3e3;
    }
    .response-content h1, .response-content h2, .response-content h3 {
      margin: 12px 0 6px;
      font-weight: 600;
      color: #f1f3f4;
    }
    .response-content h1 { font-size: 17px; }
    .response-content h2 { font-size: 15.5px; }
    .response-content h3 { font-size: 14.5px; }
    .response-content p { margin: 0 0 10px; }
    .response-content ul, .response-content ol { margin: 6px 0 10px; padding-left: 20px; }
    .response-content li { margin-bottom: 5px; }
    .response-content code {
      background: #1e1f20;
      border: 1px solid #333537;
      border-radius: 5px;
      padding: 1px 5px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
    }
    .code-block {
      background: #1e1f20;
      border: 1px solid #333537;
      border-radius: 10px;
      margin: 8px 0 12px;
      overflow: hidden;
    }
    .code-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 10px;
      background: #282a2c;
      font-size: 11px;
      color: #9aa0a6;
    }
    .code-block pre {
      margin: 0;
      padding: 10px 12px;
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .takeaways {
      margin-top: 10px;
      padding: 10px 14px;
      background: #1e1f20;
      border: 1px solid #2e3134;
      border-radius: 12px;
    }
    .takeaways h4 {
      margin: 0 0 6px;
      font-size: 12px;
      color: #8ab4f8;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .kv-list {
      background: #1e1f20;
      border: 1px solid #333537;
      border-radius: 12px;
      padding: 12px 14px;
      display: grid;
      gap: 8px;
    }
    .kv-row strong { color: #8ab4f8; text-transform: capitalize; margin-right: 6px; }
    .result-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 4px;
      padding-top: 10px;
      border-top: 1px solid #282a2c;
    }
    .compare-box {
      background: #1e1f20;
      border: 1px solid #333537;
      border-radius: 12px;
      padding: 12px;
    }
    .compare-box h4 {
      margin: 0 0 6px;
      font-size: 11px;
      color: #9aa0a6;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .compare-box pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: inherit;
      font-size: 13px;
      line-height: 1.55;
      color: #c4c7c5;
      max-height: 220px;
      overflow-y: auto;
    }
    .hidden { display: none; }
  `;

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <button type="button" class="fab hidden" id="openFab">
      <span class="sparkle" aria-hidden="true">✦</span>
      <span>Gemini Shield</span>
    </button>
    <aside class="drawer" id="drawer">
      <div class="topbar">
        <div class="brand">
          <span class="sparkle" aria-hidden="true">✦</span>
          <span>Gemini · Verified</span>
        </div>
        <div class="header-btns">
          <button type="button" class="btn" id="widthBtn" title="Toggle panel width">1/2 Width</button>
          <button type="button" class="btn" id="hideBtn">Hide</button>
        </div>
      </div>
      <div class="toolbar">
        <div class="toolbar-left">
          <button type="button" class="btn btn-primary" id="fixBtn">Verify &amp; Fix Reply</button>
          <button type="button" class="btn" id="injectBtn">Inject Schema</button>
        </div>
        <span class="memory-pill" id="memoryPill">Memory: 0 turns</span>
      </div>
      <div class="scroll-area" id="scrollArea">
        <div class="status-line">
          <span id="statusEl">Chat normally in Gemini. Click Verify &amp; Fix on any inaccurate reply.</span>
          <label class="toggle">
            <input type="checkbox" id="compareChk" />
            <span>Compare</span>
          </label>
        </div>
        <div class="empty" id="emptyState">
          <h2>Ready when you need a second check</h2>
          <p>Every prompt and Gemini reply in this chat is silently synced to memory. Whenever a Gemini answer looks off, click <strong>Verify &amp; Fix Reply</strong> to get the accurate, corrected version.</p>
        </div>
        <div class="prompt-chip hidden" id="promptChip"></div>
        <div class="response-shell hidden" id="responseShell">
          <div class="avatar" aria-hidden="true">✦</div>
          <div class="response-content" id="fixedOut"></div>
        </div>
        <div class="result-actions hidden" id="resultActions">
          <button type="button" class="btn" id="copyBtn">Copy Answer</button>
          <span class="status-line" id="telemetryText"></span>
        </div>
        <div class="compare-box hidden" id="rawCard">
          <h4>Original Gemini Reply (Before Fix)</h4>
          <pre id="rawOut"></pre>
        </div>
      </div>
    </aside>
  `;

  shadow.append(style, wrapper);
  document.documentElement.appendChild(host);

  const drawer = shadow.getElementById('drawer');
  const openFab = shadow.getElementById('openFab');
  const widthBtn = shadow.getElementById('widthBtn');
  const hideBtn = shadow.getElementById('hideBtn');
  const fixBtn = shadow.getElementById('fixBtn');
  const injectBtn = shadow.getElementById('injectBtn');
  const memoryPill = shadow.getElementById('memoryPill');
  const statusEl = shadow.getElementById('statusEl');
  const compareChk = shadow.getElementById('compareChk');
  const emptyState = shadow.getElementById('emptyState');
  const promptChip = shadow.getElementById('promptChip');
  const responseShell = shadow.getElementById('responseShell');
  const fixedOut = shadow.getElementById('fixedOut');
  const resultActions = shadow.getElementById('resultActions');
  const copyBtn = shadow.getElementById('copyBtn');
  const telemetryText = shadow.getElementById('telemetryText');
  const rawCard = shadow.getElementById('rawCard');
  const rawOut = shadow.getElementById('rawOut');

  let lastSyncedSignature = '';
  let lastAutoSanitizedText = '';
  let syncTimer = null;
  let lastSanitizedResult = null;
  let autoSanitizeEnabled = false;
  let isProcessing = false;
  let fallbackThreadId = crypto.randomUUID();

  function getThreadId() {
    const match = location.pathname.match(/\/app\/([a-zA-Z0-9_-]+)/);
    return match?.[1] ? `gemini-${match[1]}` : fallbackThreadId;
  }

  function setStatus(text, tone = 'neutral') {
    requestAnimationFrame(() => {
      statusEl.textContent = text;
      statusEl.className = tone === 'ok' ? 'ok' : tone === 'err' ? 'err' : '';
    });
  }

  function queryAllDeep(root, selector) {
    const results = [];
    const visit = (node) => {
      if (!node || node === host) return;
      if (node.querySelectorAll) {
        results.push(...node.querySelectorAll(selector));
      }
      const children = node.querySelectorAll ? node.querySelectorAll('*') : [];
      for (const el of children) {
        if (el !== host && el.shadowRoot) {
          visit(el.shadowRoot);
        }
      }
    };
    visit(root);
    return results;
  }

  function findPromptInput() {
    const selectors = [
      'rich-textarea [contenteditable="true"]',
      '.ql-editor[contenteditable="true"]',
      'div[contenteditable="true"][role="textbox"]',
      'textarea',
    ];
    for (const sel of selectors) {
      const matches = queryAllDeep(document, sel);
      if (matches.length) return matches[matches.length - 1];
    }
    return null;
  }

  function isValidMessageNode(el) {
    if (!el) return false;
    if (el.closest && el.closest('#projc-shield-host, nav, aside, [role="navigation"], [role="banner"], rich-textarea')) {
      return false;
    }
    if (el.querySelector && el.querySelector('nav, aside, [role="navigation"], rich-textarea, input, textarea, [contenteditable="true"], [aria-label*="New chat"]')) {
      return false;
    }
    return true;
  }

  function extractCleanNodeText(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll?.('button, [role="button"], mat-icon, svg, message-actions, .response-footer, tts-control, model-thoughts').forEach((n) => n.remove());
    return (clone.textContent || el.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
  }

  function getUserElements() {
    return queryAllDeep(document, 'user-query, [class*="user-query"], [data-message-author-role="user"]').filter((el) => {
      if (!isValidMessageNode(el)) return false;
      if (el.querySelector && el.querySelector('model-response, message-content')) return false;
      return extractCleanNodeText(el).length > 0;
    });
  }

  function getModelElements() {
    const groups = [
      'model-response message-content .markdown, model-response .model-response-text, message-content .markdown-main-panel, message-content .markdown, .model-response-text, [class*="model-response-text"]',
      '[id^="model-response-message-content"], [data-message-author-role="model"], message-content',
      'model-response',
    ];
    for (const sel of groups) {
      const found = queryAllDeep(document, sel).filter((el) => {
        if (!isValidMessageNode(el)) return false;
        if (el.closest && el.closest('user-query')) return false;
        return extractCleanNodeText(el).length > 0;
      });
      if (found.length) return found;
    }
    return [];
  }

  function extractConversationTurns() {
    const userEls = getUserElements().map((el) => ({ role: 'user', el }));
    const modelEls = getModelElements().map((el) => ({ role: 'assistant', el }));
    const combined = [...userEls, ...modelEls].sort((a, b) => {
      if (a.el === b.el) return 0;
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    const turns = [];
    for (const item of combined) {
      const text = extractCleanNodeText(item.el);
      if (!text) continue;
      if (turns.length && turns[turns.length - 1].role === item.role && turns[turns.length - 1].text === text) {
        continue;
      }
      turns.push({ role: item.role, text });
    }
    return turns;
  }

  function getLatestUserPrompt() {
    const els = getUserElements();
    return els.length ? extractCleanNodeText(els[els.length - 1]) : '';
  }

  function getGeometryFallbackText() {
    const main = queryAllDeep(document, 'main, [role="main"], chat-window, infinite-scroller')[0] || document.body;
    const inputEl = findPromptInput();
    const inputTop = inputEl ? inputEl.getBoundingClientRect().top : window.innerHeight - 80;
    const userEls = getUserElements();
    const lastPromptEl = userEls.length ? userEls[userEls.length - 1] : null;
    const blocks = queryAllDeep(main, 'p, li, pre, h1, h2, h3, blockquote').filter((el) => {
      if (!isValidMessageNode(el)) return false;
      if (el.closest && el.closest('user-query')) return false;
      if (lastPromptEl && !(lastPromptEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height === 0) return false;
      if (rect.top < 64 || rect.bottom > inputTop) return false;
      return (el.innerText || el.textContent || '').trim().length > 0;
    });
    if (!blocks.length) return '';
    const lastBlock = blocks[blocks.length - 1];
    const turnContainer = lastBlock.closest?.('model-response, message-content, [class*="response"], [class*="turn"], article, section') || main;
    return blocks
      .filter((b) => turnContainer.contains(b))
      .map((b) => (b.innerText || b.textContent || '').trim())
      .join('\n\n')
      .trim();
  }

  function getLatestModelText(allowSelection = false) {
    if (allowSelection) {
      const selected = (window.getSelection()?.toString() || '').trim();
      if (selected) return selected;
    }
    const models = getModelElements();
    if (models.length) {
      return extractCleanNodeText(models[models.length - 1]);
    }
    return getGeometryFallbackText();
  }

  function isGeminiStreaming() {
    const stopBtns = queryAllDeep(document, 'button[aria-label*="Stop"], button[aria-label*="stop"], mat-progress-bar');
    return stopBtns.some((el) => el.offsetParent !== null);
  }

  function appendInlineFormatted(parent, text) {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    for (const part of parts) {
      if (!part) continue;
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        parent.appendChild(strong);
      } else if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        const code = document.createElement('code');
        code.textContent = part.slice(1, -1);
        parent.appendChild(code);
      } else {
        parent.appendChild(document.createTextNode(part));
      }
    }
  }

  function renderSafeMarkdown(container, markdownText) {
    const segments = markdownText.split(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g);
    for (let i = 0; i < segments.length; i += 3) {
      const prose = segments[i] || '';
      const lines = prose.split(/\r?\n/);
      let listEl = null;

      const flushList = () => {
        if (listEl) {
          container.appendChild(listEl);
          listEl = null;
        }
      };

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) {
          flushList();
          continue;
        }
        const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
        if (headingMatch) {
          flushList();
          const h = document.createElement(`h${headingMatch[1].length}`);
          appendInlineFormatted(h, headingMatch[2]);
          container.appendChild(h);
          continue;
        }
        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        const numMatch = line.match(/^\d+\.\s+(.+)$/);
        if (bulletMatch || numMatch) {
          const wantedTag = numMatch ? 'OL' : 'UL';
          if (!listEl || listEl.tagName !== wantedTag) {
            flushList();
            listEl = document.createElement(wantedTag.toLowerCase());
          }
          const li = document.createElement('li');
          appendInlineFormatted(li, (bulletMatch || numMatch)[1]);
          listEl.appendChild(li);
          continue;
        }
        flushList();
        const p = document.createElement('p');
        appendInlineFormatted(p, line);
        container.appendChild(p);
      }
      flushList();

      if (i + 2 < segments.length) {
        const lang = segments[i + 1] || 'code';
        const codeText = segments[i + 2] || '';
        const box = document.createElement('div');
        box.className = 'code-block';
        const head = document.createElement('div');
        head.className = 'code-head';
        const langSpan = document.createElement('span');
        langSpan.textContent = lang;
        const cpBtn = document.createElement('button');
        cpBtn.type = 'button';
        cpBtn.className = 'btn';
        cpBtn.textContent = 'Copy';
        cpBtn.addEventListener('click', () => navigator.clipboard.writeText(codeText));
        head.append(langSpan, cpBtn);
        const pre = document.createElement('pre');
        pre.textContent = codeText;
        box.append(head, pre);
        container.appendChild(box);
      }
    }
  }

  function renderReadableData(container, data) {
    container.innerHTML = '';
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      if (typeof data.answer === 'string') {
        renderSafeMarkdown(container, data.answer);
        if (Array.isArray(data.key_points) && data.key_points.length > 0) {
          const box = document.createElement('div');
          box.className = 'takeaways';
          const h4 = document.createElement('h4');
          h4.textContent = 'Key Takeaways';
          const ul = document.createElement('ul');
          for (const item of data.key_points) {
            const li = document.createElement('li');
            appendInlineFormatted(li, String(item));
            ul.appendChild(li);
          }
          box.append(h4, ul);
          container.appendChild(box);
        }
        return;
      }
      const box = document.createElement('div');
      box.className = 'kv-list';
      for (const [k, v] of Object.entries(data)) {
        const row = document.createElement('div');
        row.className = 'kv-row';
        const strong = document.createElement('strong');
        strong.textContent = `${k.replace(/_/g, ' ')}:`;
        const span = document.createElement('span');
        span.textContent = Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
        row.append(strong, span);
        box.appendChild(row);
      }
      container.appendChild(box);
      return;
    }
    renderSafeMarkdown(container, String(data));
  }

  function renderResult(result, promptText) {
    lastSanitizedResult = { result, promptText };
    requestAnimationFrame(() => {
      emptyState.classList.add('hidden');
      if (promptText) {
        promptChip.textContent = promptText;
        promptChip.classList.remove('hidden');
      } else {
        promptChip.classList.add('hidden');
      }

      responseShell.classList.remove('hidden');
      resultActions.classList.remove('hidden');
      renderReadableData(fixedOut, result.data);

      if (result.telemetry) {
        telemetryText.textContent = `Verified · ${result.telemetry.latencyMs}ms`;
      }

      if (compareChk.checked && result.comparison) {
        rawCard.classList.remove('hidden');
        rawOut.textContent = result.comparison.normalModelOutput || '';
      } else {
        rawCard.classList.add('hidden');
      }
    });
  }

  async function syncMemorySilently() {
    if (isGeminiStreaming()) return;
    const turns = extractConversationTurns();
    if (!turns.length) return;
    const signature = `${getThreadId()}::${turns.length}::${turns[turns.length - 1].text.slice(0, 80)}`;
    if (signature === lastSyncedSignature) return;

    const res = await chrome.runtime.sendMessage({
      type: 'SYNC_THREAD',
      threadId: getThreadId(),
      turns,
    });
    if (res?.ok) {
      lastSyncedSignature = signature;
      requestAnimationFrame(() => {
        memoryPill.textContent = `Memory: ${turns.length} turn${turns.length === 1 ? '' : 's'}`;
      });
    }
  }

  async function verifyLatestReply(force = true) {
    if (isProcessing) return;
    if (!force && isGeminiStreaming()) return;

    const rawText = getLatestModelText(force);
    if (!rawText) {
      if (force) setStatus('No Gemini reply found yet (send a prompt or highlight text)', 'err');
      return;
    }
    if (!force && rawText === lastAutoSanitizedText) return;

    isProcessing = true;
    fixBtn.disabled = true;
    lastAutoSanitizedText = rawText;
    const turns = extractConversationTurns();
    const promptText = getLatestUserPrompt();
    const priorHistory = turns.length > 1 && turns[turns.length - 1].role === 'assistant'
      ? turns.slice(0, -1)
      : turns;

    setStatus('Verifying latest reply with full conversation memory...');
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SANITIZE_RESPONSE',
        rawText,
        prompt: promptText,
        threadId: getThreadId(),
        history: priorHistory,
        includeComparison: true,
      });

      if (!res?.ok) {
        setStatus(res?.error || 'Verification failed', 'err');
        return;
      }
      renderResult(res.result, promptText);
      setStatus('Verified & corrected using full thread memory', 'ok');
    } finally {
      isProcessing = false;
      fixBtn.disabled = false;
    }
  }

  widthBtn.addEventListener('click', () => {
    const wide = drawer.classList.toggle('wide');
    widthBtn.textContent = wide ? '1/4 Width' : '1/2 Width';
  });

  hideBtn.addEventListener('click', () => {
    drawer.classList.add('hidden');
    openFab.classList.remove('hidden');
  });

  openFab.addEventListener('click', () => {
    openFab.classList.add('hidden');
    drawer.classList.remove('hidden');
  });

  compareChk.addEventListener('change', () => {
    if (lastSanitizedResult) {
      renderResult(lastSanitizedResult.result, lastSanitizedResult.promptText);
    }
  });

  copyBtn.addEventListener('click', async () => {
    const text = (fixedOut.innerText || fixedOut.textContent || '').trim();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setStatus('Copied verified answer', 'ok');
  });

  injectBtn.addEventListener('click', async () => {
    const input = findPromptInput();
    if (!input) {
      setStatus('Gemini prompt box not found', 'err');
      return;
    }
    const res = await chrome.runtime.sendMessage({ type: 'GET_RULESET' });
    if (!res?.ok) {
      setStatus(res?.error || 'Could not load schema ruleset', 'err');
      return;
    }
    const currentText = (input.value ?? input.innerText ?? '').trim();
    const block = [
      currentText,
      '',
      'Follow Phase 1 (unconstrained reasoning) and Phase 2 (strict JSON output matching this schema):',
      JSON.stringify(res.ruleset, null, 2),
    ].filter(Boolean).join('\n');

    if ('value' in input && input.tagName === 'TEXTAREA') {
      input.value = block;
    } else {
      input.innerText = block;
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    setStatus('Schema rules injected into Gemini prompt', 'ok');
  });

  fixBtn.addEventListener('click', async () => {
    await syncMemorySilently();
    await verifyLatestReply(true);
  });

  async function initObserver() {
    const cfgRes = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
    if (cfgRes?.ok) {
      compareChk.checked = Boolean(cfgRes.config.showComparison);
      autoSanitizeEnabled = Boolean(cfgRes.config.autoSanitize);
    }

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.autoSanitize) autoSanitizeEnabled = Boolean(changes.autoSanitize.newValue);
      if (changes.showComparison) {
        compareChk.checked = Boolean(changes.showComparison.newValue);
        if (lastSanitizedResult) {
          renderResult(lastSanitizedResult.result, lastSanitizedResult.promptText);
        }
      }
    });

    const observer = new MutationObserver(() => {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(async () => {
        await syncMemorySilently();
        if (autoSanitizeEnabled) {
          await verifyLatestReply(false);
        }
      }, 1500);
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    setTimeout(() => syncMemorySilently(), 1400);
  }

  initObserver();
})();

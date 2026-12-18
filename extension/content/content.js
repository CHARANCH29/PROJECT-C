(() => {
  if (document.getElementById('projc-shield-host')) return;

  const host = document.createElement('div');
  host.id = 'projc-shield-host';
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    :host { font-family: system-ui, -apple-system, sans-serif; color: #e3e3e3; }
    .panel {
      width: 380px;
      max-width: calc(100vw - 32px);
      background: #131314;
      border: 1px solid #333537;
      border-radius: 12px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);
      overflow: hidden;
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      background: #1e1f20;
      border-bottom: 1px solid #333537;
    }
    .title { font-size: 13px; font-weight: 600; color: #8ab4f8; }
    .actions { display: flex; gap: 6px; flex-wrap: wrap; padding: 10px 12px; border-bottom: 1px solid #282a2c; }
    .btn {
      background: #282a2c;
      color: #e3e3e3;
      border: 1px solid #3c4043;
      border-radius: 8px;
      padding: 5px 10px;
      font-size: 12px;
      cursor: pointer;
    }
    .btn:hover { background: #333537; }
    .btn-primary { background: #8ab4f8; color: #0b192e; border-color: transparent; font-weight: 600; }
    .body { padding: 10px 12px; max-height: 360px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .toggle { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #9aa0a6; cursor: pointer; }
    .status { font-size: 12px; color: #81c995; }
    .status.err { color: #f28b82; }
    .card {
      background: #1e1f20;
      border: 1px solid #333537;
      border-radius: 8px;
      padding: 8px 10px;
    }
    .card h4 { margin: 0 0 6px; font-size: 11px; color: #9aa0a6; text-transform: uppercase; display: flex; justify-content: space-between; align-items: center; }
    .clean-prose { font-size: 13px; line-height: 1.55; color: #e3e3e3; }
    .clean-prose p { margin: 0 0 6px; white-space: pre-wrap; }
    .clean-prose ul { margin: 4px 0 0; padding-left: 18px; }
    .clean-prose li { margin-bottom: 3px; }
    .kv-row { font-size: 12px; margin-bottom: 4px; }
    .kv-row strong { color: #8ab4f8; text-transform: capitalize; margin-right: 4px; }
    .card pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 11px;
      max-height: 150px;
      overflow-y: auto;
    }
    .pills { display: flex; gap: 6px; flex-wrap: wrap; }
    .pill { font-size: 11px; padding: 2px 7px; border-radius: 999px; background: #282a2c; color: #9aa0a6; }
    .hidden { display: none; }
  `;

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.innerHTML = `
    <div class="bar">
      <span class="title">PROJECT-C · Gemini Shield</span>
      <button type="button" class="btn" id="minimizeBtn">Hide</button>
    </div>
    <div id="contentWrap">
      <div class="actions">
        <button type="button" class="btn" id="injectBtn">Inject Schema</button>
        <button type="button" class="btn btn-primary" id="fixBtn">Fix Latest Reply</button>
      </div>
      <div class="body">
        <label class="toggle">
          <input type="checkbox" id="compareChk" />
          <span>Compare Normal vs. Fixed</span>
        </label>
        <div class="status" id="statusEl">Ready on gemini.google.com</div>
        <div class="card hidden" id="fixedCard">
          <h4><span>Final Improved Output</span><button type="button" class="btn" id="copyBtn">Copy</button></h4>
          <div id="fixedOut" class="clean-prose"></div>
        </div>
        <div class="card hidden" id="rawCard">
          <h4>Normal Gemini Output</h4>
          <pre id="rawOut"></pre>
        </div>
        <div class="card hidden" id="jsonCard">
          <h4>Middleware Verified JSON</h4>
          <pre id="jsonOut"></pre>
        </div>
        <div class="pills hidden" id="pillsEl"></div>
      </div>
    </div>
  `;

  shadow.append(style, panel);
  document.documentElement.appendChild(host);

  const contentWrap = shadow.getElementById('contentWrap');
  const minimizeBtn = shadow.getElementById('minimizeBtn');
  const injectBtn = shadow.getElementById('injectBtn');
  const fixBtn = shadow.getElementById('fixBtn');
  const compareChk = shadow.getElementById('compareChk');
  const statusEl = shadow.getElementById('statusEl');
  const fixedCard = shadow.getElementById('fixedCard');
  const fixedOut = shadow.getElementById('fixedOut');
  const copyBtn = shadow.getElementById('copyBtn');
  const rawCard = shadow.getElementById('rawCard');
  const rawOut = shadow.getElementById('rawOut');
  const jsonCard = shadow.getElementById('jsonCard');
  const jsonOut = shadow.getElementById('jsonOut');
  const pillsEl = shadow.getElementById('pillsEl');

  let lastProcessedText = '';
  let debounceTimer = null;
  let lastSanitizedResult = null;
  let autoSanitizeEnabled = true;
  let isProcessing = false;
  const threadId = crypto.randomUUID();

  function setStatus(text, isError = false) {
    requestAnimationFrame(() => {
      statusEl.textContent = text;
      statusEl.classList.toggle('err', isError);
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
    if (el.closest && el.closest('#projc-shield-host, nav, aside, [role="navigation"], [role="banner"], rich-textarea, user-query')) {
      return false;
    }
    if (el.querySelector && el.querySelector('nav, aside, [role="navigation"], rich-textarea, user-query, input, textarea, [contenteditable="true"], [aria-label*="New chat"]')) {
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

  function getLatestUserPromptEl() {
    const queries = queryAllDeep(document, 'user-query, [class*="user-query"], [class*="query-text"], [data-message-author-role="user"]').filter((el) => {
      if (!el) return false;
      if (el.closest && el.closest('#projc-shield-host, nav, aside, [role="navigation"], rich-textarea')) return false;
      if (el.querySelector && el.querySelector('nav, aside, rich-textarea, model-response')) return false;
      return ((el.innerText || el.textContent || '').trim().length > 0);
    });
    return queries.length ? queries[queries.length - 1] : null;
  }

  function getGeometryFallbackText() {
    const main = queryAllDeep(document, 'main, [role="main"], chat-window, infinite-scroller')[0] || document.body;
    const inputEl = findPromptInput();
    const inputTop = inputEl ? inputEl.getBoundingClientRect().top : window.innerHeight - 80;
    const lastPromptEl = getLatestUserPromptEl();
    const blocks = queryAllDeep(main, 'p, li, pre, h1, h2, h3, blockquote').filter((el) => {
      if (!isValidMessageNode(el)) return false;
      if (lastPromptEl && !(lastPromptEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height === 0) return false;
      if (rect.top < 64 || rect.bottom > inputTop) return false;
      const txt = (el.innerText || el.textContent || '').trim();
      return txt.length > 0;
    });

    if (!blocks.length) return '';
    // Group blocks belonging to the last response container if they share a common turn wrapper.
    const lastBlock = blocks[blocks.length - 1];
    const turnContainer = lastBlock.closest?.('model-response, message-content, [class*="response"], [class*="turn"], article, section') || main;
    const turnBlocks = blocks.filter((b) => turnContainer.contains(b));
    return turnBlocks.map((b) => (b.innerText || b.textContent || '').trim()).join('\n\n').trim();
  }

  function getLatestModelText(allowSelection = false) {
    if (allowSelection) {
      const selected = (window.getSelection()?.toString() || '').trim();
      if (selected) return selected;
    }

    const selectorGroups = [
      'model-response message-content .markdown, model-response .model-response-text, message-content .markdown-main-panel, message-content .markdown, .model-response-text, [class*="model-response-text"]',
      '[id^="model-response-message-content"], [data-message-author-role="model"], message-content, .markdown',
      'model-response, structured-content-container, response-container',
    ];

    for (const sel of selectorGroups) {
      const matches = queryAllDeep(document, sel).filter((el) => {
        if (!isValidMessageNode(el)) return false;
        return extractCleanNodeText(el).length > 0;
      });
      if (matches.length) {
        return extractCleanNodeText(matches[matches.length - 1]);
      }
    }

    return getGeometryFallbackText();
  }

  function getLatestUserPrompt() {
    const last = getLatestUserPromptEl();
    if (!last) return '';
    return (last.innerText || last.textContent || '').trim();
  }

  function isGeminiStreaming() {
    const stopBtns = queryAllDeep(document, 'button[aria-label*="Stop"], button[aria-label*="stop"], mat-progress-bar');
    return stopBtns.some((el) => el.offsetParent !== null);
  }

  function renderReadableData(container, data) {
    container.innerHTML = '';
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
      for (const [k, v] of Object.entries(data)) {
        const row = document.createElement('div');
        row.className = 'kv-row';
        const strong = document.createElement('strong');
        strong.textContent = `${k.replace(/_/g, ' ')}:`;
        const span = document.createElement('span');
        span.textContent = Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v);
        row.append(strong, span);
        container.appendChild(row);
      }
      return;
    }
    const p = document.createElement('p');
    p.textContent = String(data);
    container.appendChild(p);
  }

  function renderResult(result) {
    lastSanitizedResult = result;
    requestAnimationFrame(() => {
      fixedCard.classList.remove('hidden');
      renderReadableData(fixedOut, result.data);

      if (compareChk.checked && result.comparison) {
        rawCard.classList.remove('hidden');
        rawOut.textContent = result.comparison.normalModelOutput || '';
        jsonCard.classList.remove('hidden');
        jsonOut.textContent = JSON.stringify(result.data, null, 2);
      } else {
        rawCard.classList.add('hidden');
        jsonCard.classList.add('hidden');
      }

      if (result.telemetry) {
        pillsEl.classList.remove('hidden');
        pillsEl.innerHTML = '';
        const items = [
          `Tokens: ${result.telemetry.tokensUsed}`,
          `Status: ${result.telemetry.driftDetected ? 'Improved & Healed' : 'Verified'}`,
          `${result.telemetry.latencyMs}ms`,
        ];
        for (const item of items) {
          const span = document.createElement('span');
          span.className = 'pill';
          span.textContent = item;
          pillsEl.appendChild(span);
        }
      }
    });
  }

  async function sanitizeLatest(force = false) {
    if (isProcessing && !force) return;
    if (!force && isGeminiStreaming()) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => sanitizeLatest(false), 900);
      return;
    }

    const rawText = getLatestModelText(force);
    if (!rawText) {
      if (force) setStatus('No Gemini response found (send a prompt or highlight a reply)', true);
      return;
    }
    if (!force && rawText === lastProcessedText) return;

    isProcessing = true;
    lastProcessedText = rawText;
    setStatus('Auditing & improving Gemini output...');
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'SANITIZE_RESPONSE',
        rawText,
        prompt: getLatestUserPrompt(),
        threadId,
        includeComparison: true,
      });

      if (!res?.ok) {
        setStatus(res?.error || 'Sanitize failed', true);
        return;
      }
      renderResult(res.result);
      setStatus(res.result.telemetry?.driftDetected ? 'Auto-fixed & improved cleanly' : 'Verified & ready');
    } finally {
      isProcessing = false;
    }
  }

  minimizeBtn.addEventListener('click', () => {
    const collapsed = contentWrap.classList.toggle('hidden');
    minimizeBtn.textContent = collapsed ? 'Open' : 'Hide';
  });

  compareChk.addEventListener('change', () => {
    if (lastSanitizedResult) renderResult(lastSanitizedResult);
  });

  injectBtn.addEventListener('click', async () => {
    const input = findPromptInput();
    if (!input) {
      setStatus('Gemini prompt box not found', true);
      return;
    }
    const res = await chrome.runtime.sendMessage({ type: 'GET_RULESET' });
    if (!res?.ok) {
      setStatus(res?.error || 'Could not load schema ruleset', true);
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
    setStatus('Schema rules injected into Gemini prompt');
  });

  copyBtn.addEventListener('click', async () => {
    const text = (fixedOut.innerText || fixedOut.textContent || '').trim();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setStatus('Copied improved output');
  });

  fixBtn.addEventListener('click', async () => {
    await sanitizeLatest(true);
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
        if (lastSanitizedResult) renderResult(lastSanitizedResult);
      }
    });

    const observer = new MutationObserver(() => {
      if (!autoSanitizeEnabled) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        sanitizeLatest(false);
      }, 1500);
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    if (autoSanitizeEnabled) {
      setTimeout(() => sanitizeLatest(false), 1200);
    }
  }

  initObserver();
})();

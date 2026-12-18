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
    .card h4 { margin: 0 0 4px; font-size: 11px; color: #9aa0a6; text-transform: uppercase; }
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
          <h4>Middleware Clean Output</h4>
          <pre id="fixedOut"></pre>
        </div>
        <div class="card hidden" id="rawCard">
          <h4>Normal Gemini Output</h4>
          <pre id="rawOut"></pre>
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
  const rawCard = shadow.getElementById('rawCard');
  const rawOut = shadow.getElementById('rawOut');
  const pillsEl = shadow.getElementById('pillsEl');

  let lastProcessedText = '';
  let debounceTimer = null;
  let lastSanitizedResult = null;
  const threadId = crypto.randomUUID();

  function setStatus(text, isError = false) {
    requestAnimationFrame(() => {
      statusEl.textContent = text;
      statusEl.classList.toggle('err', isError);
    });
  }

  function findPromptInput() {
    return (
      document.querySelector('rich-textarea [contenteditable="true"]') ||
      document.querySelector('div[contenteditable="true"][role="textbox"]') ||
      document.querySelector('textarea')
    );
  }

  function getLatestModelText() {
    const candidates = document.querySelectorAll(
      'model-response .model-response-text, model-response message-content, .response-container-content .markdown, model-response'
    );
    if (!candidates.length) return '';
    return (candidates[candidates.length - 1].innerText || '').trim();
  }

  function getLatestUserPrompt() {
    const queries = document.querySelectorAll('user-query .query-text, user-query');
    if (!queries.length) return '';
    return (queries[queries.length - 1].innerText || '').trim();
  }

  function renderResult(result) {
    lastSanitizedResult = result;
    requestAnimationFrame(() => {
      fixedCard.classList.remove('hidden');
      fixedOut.textContent = JSON.stringify(result.data, null, 2);

      if (compareChk.checked && result.comparison) {
        rawCard.classList.remove('hidden');
        rawOut.textContent = result.comparison.normalModelOutput || '';
      } else {
        rawCard.classList.add('hidden');
      }

      if (result.telemetry) {
        pillsEl.classList.remove('hidden');
        pillsEl.innerHTML = '';
        const items = [
          `Tokens: ${result.telemetry.tokensUsed}`,
          `Drift: ${result.telemetry.driftDetected ? 'Fixed' : 'None'}`,
          `Retries: ${result.telemetry.retryCount}`,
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
    const rawText = getLatestModelText();
    if (!rawText) {
      if (force) setStatus('No Gemini response found on page yet', true);
      return;
    }
    if (!force && rawText === lastProcessedText) return;

    lastProcessedText = rawText;
    setStatus('Validating & self-healing via Render...');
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
    setStatus(res.result.telemetry?.driftDetected ? 'Drift detected & healed cleanly' : 'Schema verified');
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

  fixBtn.addEventListener('click', async () => {
    await sanitizeLatest(true);
  });

  async function initObserver() {
    const cfgRes = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
    if (cfgRes?.ok) {
      compareChk.checked = Boolean(cfgRes.config.showComparison);
    }

    const observer = new MutationObserver(async () => {
      const res = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
      if (!res?.ok || !res.config.autoSanitize) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        sanitizeLatest(false);
      }, 1400);
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  initObserver();
})();

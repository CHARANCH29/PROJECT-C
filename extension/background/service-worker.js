const DEFAULT_CONFIG = {
  apiUrl: 'https://project-c-s0it.onrender.com',
  apiKey: '',
  schemaId: '',
  autoSanitize: false,
  showComparison: false,
  fontStyle: 'modern',
};

async function getConfig() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_CONFIG));
  return { ...DEFAULT_CONFIG, ...stored };
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { error: text || `HTTP ${res.status}` };
  }
  if (!res.ok) {
    throw new Error(json.detail || json.error || `HTTP ${res.status}`);
  }
  return json;
}

async function getActiveRuleset(config) {
  if (config.schemaId && config.apiKey) {
    const data = await fetchJson(`${config.apiUrl}/v1/schemas`, {
      headers: { 'x-api-key': config.apiKey },
    });
    const match = (data.schemas || []).find((s) => s.schema_id === config.schemaId);
    if (match?.json_ruleset) {
      return match.json_ruleset;
    }
  }
  const fallback = await fetchJson(`${config.apiUrl}/v1/default-schema`);
  return fallback.ruleset;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      const config = await getConfig();

      if (message.type === 'GET_CONFIG') {
        sendResponse({ ok: true, config });
        return;
      }

      if (message.type === 'SAVE_CONFIG') {
        const next = {
          apiUrl: (message.config?.apiUrl || DEFAULT_CONFIG.apiUrl).replace(/\/+$/, ''),
          apiKey: (message.config?.apiKey || '').trim(),
          schemaId: (message.config?.schemaId || '').trim(),
          autoSanitize: Boolean(message.config?.autoSanitize),
          showComparison: Boolean(message.config?.showComparison),
          fontStyle: 'modern',
        };
        await chrome.storage.local.set(next);
        sendResponse({ ok: true, config: next });
        return;
      }

      if (message.type === 'SET_FONT_STYLE') {
        const fontStyle = String(message.fontStyle || 'modern');
        await chrome.storage.local.set({ fontStyle });
        sendResponse({ ok: true, fontStyle });
        return;
      }

      if (message.type === 'FETCH_SCHEMAS') {
        const apiUrl = (message.apiUrl || config.apiUrl).replace(/\/+$/, '');
        const apiKey = (message.apiKey || config.apiKey).trim();
        if (!apiKey) {
          throw new Error('Enter your Client API Key first');
        }
        const data = await fetchJson(`${apiUrl}/v1/schemas`, {
          headers: { 'x-api-key': apiKey },
        });
        sendResponse({ ok: true, schemas: data.schemas || [] });
        return;
      }

      if (message.type === 'GET_RULESET') {
        const ruleset = await getActiveRuleset(config);
        sendResponse({ ok: true, ruleset });
        return;
      }

      if (message.type === 'LOAD_THREAD') {
        const headers = {};
        if (config.apiKey) headers['x-api-key'] = config.apiKey;
        const result = await fetchJson(`${config.apiUrl}/v1/threads/${encodeURIComponent(message.threadId)}`, {
          headers,
        });
        sendResponse({ ok: true, result });
        return;
      }

      if (message.type === 'DELETE_THREAD') {
        const headers = {};
        if (config.apiKey) headers['x-api-key'] = config.apiKey;
        const threadId = String(message.threadId || '');
        const result = await fetchJson(`${config.apiUrl}/v1/threads/${encodeURIComponent(threadId)}`, {
          method: 'DELETE',
          headers,
        });
        const { chatLabels = {} } = await chrome.storage.local.get('chatLabels');
        let changed = false;
        if (chatLabels[threadId]) {
          delete chatLabels[threadId];
          changed = true;
        }
        const matchTitle = String(message.title || '').trim().toLowerCase();
        if (matchTitle) {
          for (const [k, v] of Object.entries(chatLabels)) {
            if (String(v || '').trim().toLowerCase() === matchTitle) {
              delete chatLabels[k];
              changed = true;
            }
          }
        }
        if (changed) {
          await chrome.storage.local.set({ chatLabels });
        }
        sendResponse({ ok: true, result });
        return;
      }

      if (message.type === 'GET_OR_CREATE_CHAT_LABEL') {
        const { chatLabels = {}, chatCounter } = await chrome.storage.local.get(['chatLabels', 'chatCounter']);
        if (chatCounter !== undefined) {
          await chrome.storage.local.remove('chatCounter');
        }
        const key = String(message.threadId || '');
        const existing = key ? String(chatLabels[key] || '') : '';
        if (existing && !/^Chat \d+$/i.test(existing)) {
          sendResponse({ ok: true, label: existing });
          return;
        }
        if (existing && /^Chat \d+$/i.test(existing)) {
          delete chatLabels[key];
          await chrome.storage.local.set({ chatLabels });
        }
        sendResponse({ ok: true, label: 'Chat' });
        return;
      }

      if (message.type === 'PROMOTE_CHAT_LABEL') {
        const { chatLabels = {} } = await chrome.storage.local.get('chatLabels');
        const oldKey = String(message.oldThreadId || '');
        const newKey = String(message.newThreadId || '');
        if (oldKey && newKey && chatLabels[oldKey] && !chatLabels[newKey]) {
          chatLabels[newKey] = chatLabels[oldKey];
          delete chatLabels[oldKey];
          await chrome.storage.local.set({ chatLabels });
        }
        const current = chatLabels[newKey] || 'Chat';
        sendResponse({ ok: true, label: /^Chat \d+$/i.test(current) ? 'Chat' : current });
        return;
      }

      if (message.type === 'UPDATE_CHAT_LABEL') {
        const { chatLabels = {} } = await chrome.storage.local.get('chatLabels');
        const key = String(message.threadId || '');
        const title = String(message.title || '').trim();
        if (key && title) {
          chatLabels[key] = title;
          await chrome.storage.local.set({ chatLabels });
          sendResponse({ ok: true, label: title });
        } else {
          sendResponse({ ok: false, error: 'Missing threadId or title' });
        }
        return;
      }

      if (message.type === 'RESOLVE_THREAD_BY_TITLE') {
        const { chatLabels = {} } = await chrome.storage.local.get('chatLabels');
        const target = String(message.title || '').trim().toLowerCase();
        let matchedId = '';
        if (target) {
          for (const [id, label] of Object.entries(chatLabels)) {
            if (String(label || '').trim().toLowerCase() === target) {
              matchedId = id;
              break;
            }
          }
        }
        sendResponse({ ok: true, threadId: matchedId });
        return;
      }

      if (message.type === 'SYNC_THREAD') {
        const headers = { 'Content-Type': 'application/json' };
        if (config.apiKey) headers['x-api-key'] = config.apiKey;
        const result = await fetchJson(`${config.apiUrl}/v1/threads/sync`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            threadId: message.threadId,
            turns: Array.isArray(message.turns) ? message.turns : [],
          }),
        });
        sendResponse({ ok: true, result });
        return;
      }

      if (message.type === 'SANITIZE_RESPONSE') {
        const headers = { 'Content-Type': 'application/json' };
        if (config.apiKey) headers['x-api-key'] = config.apiKey;
        const body = {
          rawText: message.rawText,
          prompt: message.prompt || '',
          threadId: message.threadId || '',
          history: Array.isArray(message.history) ? message.history : [],
          includeComparison: Boolean(message.includeComparison ?? true),
        };
        if (config.schemaId) body.schemaId = config.schemaId;

        const result = await fetchJson(`${config.apiUrl}/v1/sanitize`, {
          method: 'POST',
          headers,
          body: JSON.stringify(body),
        });
        sendResponse({ ok: true, result });
        return;
      }

      sendResponse({ ok: false, error: `Unknown message type: ${message.type}` });
    } catch (err) {
      sendResponse({ ok: false, error: err.message });
    }
  })();
  return true;
});

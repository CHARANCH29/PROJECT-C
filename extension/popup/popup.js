const apiUrlEl = document.getElementById('apiUrl');
const apiKeyEl = document.getElementById('apiKey');
const schemaSelectEl = document.getElementById('schemaId');
const autoSanitizeEl = document.getElementById('autoSanitize');
const showComparisonEl = document.getElementById('showComparison');
const loadSchemasBtn = document.getElementById('loadSchemasBtn');
const saveBtn = document.getElementById('saveBtn');
const statusEl = document.getElementById('status');

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('err', isError);
}

async function loadSchemas(apiUrl, apiKey, selectedId) {
  const res = await chrome.runtime.sendMessage({ type: 'FETCH_SCHEMAS', apiUrl, apiKey });
  if (!res?.ok) {
    setStatus(res?.error || 'Failed to load schemas', true);
    return;
  }
  schemaSelectEl.innerHTML = '<option value="">Default Gemini Response Schema</option>';
  for (const s of res.schemas) {
    const opt = document.createElement('option');
    opt.value = s.schema_id;
    opt.textContent = `${s.use_case_name} (v${s.version})`;
    schemaSelectEl.appendChild(opt);
  }
  if (selectedId) {
    schemaSelectEl.value = selectedId;
  }
  setStatus(`Loaded ${res.schemas.length} schema(s)`);
}

async function init() {
  const res = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
  if (!res?.ok) return;
  const c = res.config;
  apiUrlEl.value = c.apiUrl;
  apiKeyEl.value = c.apiKey;
  autoSanitizeEl.checked = c.autoSanitize;
  showComparisonEl.checked = c.showComparison;
  if (c.apiKey) {
    await loadSchemas(c.apiUrl, c.apiKey, c.schemaId);
  }
}

loadSchemasBtn.addEventListener('click', async () => {
  await loadSchemas(apiUrlEl.value.trim(), apiKeyEl.value.trim(), schemaSelectEl.value);
});

saveBtn.addEventListener('click', async () => {
  const res = await chrome.runtime.sendMessage({
    type: 'SAVE_CONFIG',
    config: {
      apiUrl: apiUrlEl.value.trim(),
      apiKey: apiKeyEl.value.trim(),
      schemaId: schemaSelectEl.value,
      autoSanitize: autoSanitizeEl.checked,
      showComparison: showComparisonEl.checked,
    },
  });
  if (res?.ok) {
    setStatus('Saved! Active on gemini.google.com');
  } else {
    setStatus(res?.error || 'Save failed', true);
  }
});

init();

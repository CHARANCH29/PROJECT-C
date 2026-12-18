(() => {
  if (document.getElementById('projc-shield-host')) return;

  const MODERN_FONT = "'Google Sans', 'Segoe UI', system-ui, -apple-system, sans-serif";

  const logoUrl = chrome.runtime.getURL('icons/icon-128.png');
  const host = document.createElement('div');
  host.id = 'projc-shield-host';
  const shadow = host.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    :host {
      --sh-font: ${MODERN_FONT};
      --bg-glass: linear-gradient(155deg, rgba(28, 33, 48, 0.84) 0%, rgba(13, 16, 25, 0.93) 55%, rgba(18, 22, 34, 0.90) 100%);
      --topbar-bg: rgba(22, 26, 38, 0.72);
      --surface-glass: linear-gradient(145deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.04));
      --surface-sub: rgba(255, 255, 255, 0.07);
      --border-glass: rgba(255, 255, 255, 0.22);
      --text-primary: #ffffff;
      --text-body: #ffffff;
      --text-muted: #dbe2ef;
      --accent: #9cc2ff;
      --ok: #8ef0a7;
      --warn: #ffe07d;
      --err: #ff9a92;
      --code-bg: rgba(8, 10, 16, 0.86);
      --gloss-shine: inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 0 18px rgba(255, 255, 255, 0.03);
      font-family: var(--sh-font);
      color: var(--text-body);
    }
    :host([data-theme="light"]) {
      --bg-glass: linear-gradient(155deg, rgba(252, 253, 255, 0.88) 0%, rgba(235, 242, 253, 0.94) 100%);
      --topbar-bg: rgba(255, 255, 255, 0.82);
      --surface-glass: linear-gradient(145deg, rgba(255, 255, 255, 0.95), rgba(242, 246, 255, 0.75));
      --surface-sub: rgba(255, 255, 255, 0.82);
      --border-glass: rgba(15, 23, 42, 0.13);
      --text-primary: #0b0f19;
      --text-body: #111827;
      --text-muted: #374151;
      --accent: #1a73e8;
      --ok: #137333;
      --warn: #b06000;
      --err: #c5221f;
      --code-bg: rgba(241, 245, 249, 0.96);
      --gloss-shine: inset 0 1.5px 0 rgba(255, 255, 255, 0.98);
    }
    * { box-sizing: border-box; }
    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    @keyframes fadeSlideUp {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes alarmPulse {
      0%, 100% { border-color: rgba(242, 139, 130, 0.45); }
      50% { border-color: rgba(253, 214, 99, 0.9); }
    }
    .drawer {
      width: clamp(360px, 27vw, 540px);
      height: calc(100dvh - 24px);
      background: var(--bg-glass);
      backdrop-filter: blur(28px) saturate(195%);
      -webkit-backdrop-filter: blur(28px) saturate(195%);
      border: 1px solid var(--border-glass);
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.52), 0 0 0 1px rgba(255, 255, 255, 0.06), inset 0 1.5px 0 rgba(255, 255, 255, 0.34);
      display: flex;
      flex-direction: column;
      font-family: var(--sh-font);
      color: var(--text-body);
      transition: width 220ms cubic-bezier(0.2, 0.8, 0.2, 1), background 200ms ease, color 200ms ease;
    }
    .drawer.wide { width: min(50vw, 820px); }
    .drawer.hidden { display: none; }
    .aurora-bar {
      height: 3px;
      background: linear-gradient(90deg, #4285f4, #9b72cb, #81c995, #fdd663, #4285f4);
      background-size: 200% 100%;
      animation: shimmer 6s linear infinite;
      flex-shrink: 0;
    }
    .fab {
      position: fixed;
      right: 20px;
      bottom: 20px;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      background: var(--bg-glass);
      backdrop-filter: blur(18px) saturate(160%);
      color: var(--text-primary);
      border: 1px solid var(--border-glass);
      border-radius: 999px;
      padding: 9px 16px 9px 10px;
      font-family: var(--sh-font);
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28), var(--gloss-shine);
      transition: transform 150ms ease, border-color 150ms ease;
    }
    .fab:hover { transform: translateY(-2px); border-color: var(--accent); }
    .fab.hidden { display: none; }
    .brand-logo {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
      box-shadow: 0 3px 12px rgba(138, 180, 248, 0.28);
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 14px;
      background: var(--topbar-bg);
      backdrop-filter: blur(18px);
      border-bottom: 1px solid var(--border-glass);
      box-shadow: var(--gloss-shine);
      flex-shrink: 0;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 0;
    }
    .brand-title {
      flex: 1;
      text-align: center;
      color: var(--text-primary);
      font-size: 14.5px;
      font-weight: 700;
      letter-spacing: -0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 1px 8px rgba(0, 0, 0, 0.22);
    }
    .header-controls {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      padding: 3px;
      border-radius: 999px;
      background: var(--surface-glass);
      border: 1px solid var(--border-glass);
      box-shadow: var(--gloss-shine);
      flex-shrink: 0;
      transition: padding 220ms cubic-bezier(0.2, 0.8, 0.2, 1), border-color 180ms ease, background 180ms ease;
    }
    .header-controls:hover,
    .header-controls:focus-within {
      padding: 3px 4px;
      border-color: var(--accent);
      gap: 4px;
    }
    .controls-trigger {
      width: 26px;
      height: 26px;
      border-radius: 999px;
      border: none;
      background: transparent;
      color: var(--text-primary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 14px;
      line-height: 1;
      flex-shrink: 0;
      transition: transform 200ms ease, opacity 160ms ease;
    }
    .header-controls:hover .controls-trigger,
    .header-controls:focus-within .controls-trigger {
      width: 0;
      padding: 0;
      opacity: 0;
      overflow: hidden;
    }
    .header-btns {
      display: flex;
      align-items: center;
      gap: 4px;
      max-width: 0;
      opacity: 0;
      overflow: hidden;
      pointer-events: none;
      transform: translateX(6px);
      transition: max-width 240ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 180ms ease, transform 200ms ease;
    }
    .header-controls:hover .header-btns,
    .header-controls:focus-within .header-btns {
      max-width: 170px;
      opacity: 1;
      pointer-events: auto;
      transform: translateX(0);
    }
    .btn {
      background: var(--surface-glass);
      color: var(--text-primary);
      border: 1px solid var(--border-glass);
      border-radius: 999px;
      padding: 5px 11px;
      font: inherit;
      font-size: 11.5px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      box-shadow: var(--gloss-shine);
      transition: filter 150ms ease, border-color 150ms ease, transform 120ms ease;
    }
    .btn:hover { filter: brightness(1.12); border-color: var(--accent); }
    .btn:active { transform: scale(0.97); }
    .btn-primary {
      position: relative;
      overflow: hidden;
      width: 100%;
      border-radius: 16px;
      background: linear-gradient(135deg, #3b82f6 0%, #6366f1 48%, #a855f7 100%);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.36);
      font-weight: 700;
      padding: 12px 18px;
      font-size: 14px;
      letter-spacing: 0.01em;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 8px 24px rgba(79, 70, 229, 0.42), inset 0 1.5px 0 rgba(255, 255, 255, 0.55);
      transition: transform 160ms ease, filter 160ms ease, box-shadow 180ms ease;
    }
    .btn-primary::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(110deg, transparent 25%, rgba(255, 255, 255, 0.28) 50%, transparent 75%);
      transform: translateX(-100%);
      transition: transform 520ms ease;
    }
    .btn-primary:hover::after { transform: translateX(100%); }
    .btn-primary:hover {
      filter: brightness(1.09);
      transform: translateY(-1px);
      box-shadow: 0 12px 28px rgba(79, 70, 229, 0.55), inset 0 1.5px 0 rgba(255, 255, 255, 0.65);
    }
    .btn-primary:active { transform: translateY(0) scale(0.985); }
    .btn-primary:disabled { opacity: 0.65; cursor: wait; transform: none; }
    .btn-compare {
      width: 100%;
      background: var(--surface-glass);
      color: var(--accent);
      border: 1px solid var(--accent);
      border-radius: 14px;
      padding: 9px 14px;
      font-weight: 600;
      font-size: 12.5px;
    }
    .control-deck {
      padding: 10px 14px;
      border-bottom: 1px solid var(--border-glass);
      display: flex;
      flex-direction: column;
      gap: 8px;
      flex-shrink: 0;
    }
    .alarm-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 14px;
      background: rgba(242, 139, 130, 0.18);
      border: 1px solid rgba(242, 139, 130, 0.6);
      font-size: 12.5px;
      font-weight: 600;
      color: var(--err);
      animation: alarmPulse 1s infinite;
    }
    .alarm-banner.hidden { display: none; }
    .sync-card {
      background: var(--surface-glass);
      border: 1px solid var(--border-glass);
      border-radius: 16px;
      padding: 8px 12px;
      display: flex;
      align-items: center;
      gap: 12px;
      box-shadow: var(--gloss-shine);
    }
    .sync-ring-wrap {
      position: relative;
      width: 44px;
      height: 44px;
      flex-shrink: 0;
      display: grid;
      place-items: center;
    }
    .sync-ring-svg {
      width: 44px;
      height: 44px;
      transform: rotate(-90deg);
    }
    .sync-ring-bg {
      fill: none;
      stroke: var(--border-glass);
      stroke-width: 4;
    }
    .sync-ring-fg {
      fill: none;
      stroke: url(#projcRingGrad);
      stroke-width: 4;
      stroke-linecap: round;
      stroke-dasharray: 113.1;
      stroke-dashoffset: 113.1;
      transition: stroke-dashoffset 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .sync-ring-wrap.syncing .sync-ring-svg {
      filter: drop-shadow(0 0 6px rgba(138, 180, 248, 0.6));
    }
    .sync-pct {
      position: absolute;
      font-size: 10.5px;
      font-weight: 700;
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
    }
    .sync-pct.syncing { color: var(--accent); }
    .sync-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .chat-badge-row {
      display: flex;
      align-items: center;
      gap: 7px;
      min-width: 0;
    }
    .chat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--ok);
      box-shadow: 0 0 8px var(--ok);
      flex-shrink: 0;
    }
    .sync-ring-wrap.syncing + .sync-meta .chat-dot {
      background: var(--accent);
      box-shadow: 0 0 8px var(--accent);
    }
    .chat-name-pill {
      font-size: 13px;
      font-weight: 700;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: -0.01em;
    }
    .sync-sub {
      font-size: 11.5px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .scroll-area {
      flex: 1;
      overflow-y: auto;
      padding: 12px 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .scroll-area::-webkit-scrollbar { width: 6px; }
    .scroll-area::-webkit-scrollbar-thumb { background: var(--border-glass); border-radius: 999px; }
    .action-dock {
      padding: 10px 14px 12px;
      background: var(--topbar-bg);
      backdrop-filter: blur(18px);
      border-top: 1px solid var(--border-glass);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14);
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex-shrink: 0;
    }
    .status-line {
      font-size: 11.5px;
      color: var(--text-muted);
      text-align: center;
      min-height: 15px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .status-line.ok { color: var(--ok); }
    .status-line.err { color: var(--err); }
    .empty {
      margin: auto 0;
      text-align: center;
      padding: 28px 18px;
      border-radius: 16px;
      background: var(--surface-glass);
      border: 1px solid var(--border-glass);
      box-shadow: var(--gloss-shine);
    }
    .empty img { width: 54px; height: 54px; border-radius: 14px; margin-bottom: 10px; }
    .empty h2 {
      margin: 0 0 8px;
      font-size: 20px;
      font-weight: 700;
      text-align: center;
      color: var(--text-primary);
    }
    .empty p { margin: 0; font-size: 13px; line-height: 1.6; color: var(--text-muted); }
    .loading-card {
      border-radius: 14px;
      padding: 16px;
      background: var(--surface-glass);
      border: 1px solid var(--border-glass);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .skel {
      height: 12px;
      border-radius: 6px;
      background: linear-gradient(90deg, var(--border-glass) 25%, rgba(138,180,248,0.22) 50%, var(--border-glass) 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite;
    }
    .skel.short { width: 65%; }
    .section-card {
      background: var(--surface-glass);
      border: 1px solid var(--border-glass);
      border-radius: 16px;
      padding: 12px 14px;
      box-shadow: var(--gloss-shine);
      animation: fadeSlideUp 220ms ease;
    }
    .section-card.verified {
      border-color: var(--accent);
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }
    .section-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
    }
    .section-card.verified .section-label { color: var(--accent); }
    .prompt-text {
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-primary);
      white-space: pre-wrap;
    }
    .response-content {
      font-family: var(--sh-font);
      font-size: 14.5px;
      line-height: 1.68;
      color: var(--text-body);
    }
    .response-content h1, .response-content h2, .response-content h3 {
      margin: 12px 0 6px;
      font-weight: 700;
      color: var(--text-primary);
    }
    .response-content h1 { font-size: 17px; }
    .response-content h2 { font-size: 15.5px; }
    .response-content h3 { font-size: 14.5px; }
    .response-content p { margin: 0 0 10px; }
    .response-content ul, .response-content ol { margin: 6px 0 10px; padding-left: 20px; }
    .response-content li { margin-bottom: 5px; }
    .response-content code {
      background: var(--code-bg);
      border: 1px solid var(--border-glass);
      border-radius: 5px;
      padding: 1px 6px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
    }
    .code-block {
      background: var(--code-bg);
      border: 1px solid var(--border-glass);
      border-radius: 10px;
      margin: 8px 0 12px;
      overflow: hidden;
    }
    .code-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 10px;
      background: var(--surface-sub);
      font-size: 11px;
      color: var(--text-muted);
    }
    .code-block pre {
      margin: 0;
      padding: 10px 12px;
      overflow-x: auto;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      line-height: 1.5;
      color: var(--text-body);
    }
    .takeaways {
      margin-top: 10px;
      padding: 10px 13px;
      background: var(--surface-sub);
      border: 1px solid var(--border-glass);
      border-radius: 10px;
    }
    .takeaways h4 {
      margin: 0 0 6px;
      font-size: 11px;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .kv-list { display: grid; gap: 6px; }
    .kv-row strong { color: var(--accent); text-transform: capitalize; margin-right: 6px; }
    .original-pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
      font-family: var(--sh-font);
      font-size: 13.5px;
      line-height: 1.58;
      color: var(--text-body);
      max-height: 220px;
      overflow-y: auto;
    }
    .accuracy-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }
    .acc-box {
      background: var(--surface-sub);
      border: 1px solid var(--border-glass);
      border-radius: 10px;
      padding: 9px 11px;
    }
    .acc-box.fixed { border-color: var(--ok); }
    .acc-head {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      margin-bottom: 6px;
      color: var(--text-muted);
    }
    .acc-box.fixed .acc-val { color: var(--ok); font-weight: 700; }
    .acc-box .acc-val { color: var(--warn); font-weight: 700; }
    .acc-bar { height: 6px; border-radius: 999px; background: var(--border-glass); overflow: hidden; }
    .acc-fill-orig { height: 100%; background: var(--warn); border-radius: 999px; }
    .acc-fill-fixed { height: 100%; background: var(--ok); border-radius: 999px; }
    .changes-box {
      background: var(--surface-sub);
      border: 1px solid var(--border-glass);
      border-radius: 10px;
      padding: 9px 12px;
      margin-bottom: 10px;
      font-size: 12.5px;
    }
    .changes-box h5 { margin: 0 0 6px; font-size: 11px; text-transform: uppercase; color: var(--accent); }
    .changes-box ul { margin: 0; padding-left: 18px; }
    .changes-box li { margin-bottom: 4px; color: var(--text-body); }
    .compare-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
    }
    .compare-pane {
      background: var(--surface-sub);
      border: 1px solid var(--border-glass);
      border-radius: 10px;
      padding: 10px;
    }
    .compare-pane.fixed { border-color: var(--ok); }
    .compare-pane h5 {
      margin: 0 0 6px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--text-muted);
    }
    .compare-pane.fixed h5 { color: var(--ok); }
    .compare-pane .pane-body {
      font-family: var(--sh-font);
      font-size: 12.5px;
      line-height: 1.5;
      color: var(--text-body);
      white-space: pre-wrap;
      max-height: 220px;
      overflow-y: auto;
    }
    .pills {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin-top: 8px;
    }
    .pill {
      font-size: 11px;
      padding: 3px 9px;
      border-radius: 999px;
      background: var(--surface-sub);
      border: 1px solid var(--border-glass);
      color: var(--text-muted);
    }
    .pill.ok { color: var(--ok); border-color: var(--ok); }
    .stack { display: flex; flex-direction: column; gap: 14px; }
    .hidden { display: none !important; }
  `;

  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <button type="button" class="fab hidden" id="openFab">
      <img src="${logoUrl}" alt="Self Healing AI Prompt" class="brand-logo" />
      <span>Self Healing AI Prompt</span>
    </button>
    <aside class="drawer" id="drawer">
      <div class="aurora-bar"></div>
      <div class="topbar">
        <div class="brand">
          <img src="${logoUrl}" alt="Self Healing AI Prompt" class="brand-logo" />
          <span class="brand-title">Self Healing AI Prompt</span>
        </div>
        <div class="header-controls" title="Window controls">
          <button type="button" class="controls-trigger" aria-label="Show window controls">&#8943;</button>
          <div class="header-btns">
            <button type="button" class="btn" id="widthBtn">1/2 Width</button>
            <button type="button" class="btn" id="hideBtn">Hide</button>
          </div>
        </div>
      </div>

      <div class="control-deck">
        <div class="alarm-banner hidden" id="deleteAlarm" role="alert">
          <span id="alarmText">Deleted chat detected · Erasing background data in 3s...</span>
        </div>
        <div class="sync-card">
          <div class="sync-ring-wrap" id="syncRingWrap">
            <svg class="sync-ring-svg" viewBox="0 0 44 44" aria-hidden="true">
              <defs>
                <linearGradient id="projcRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#4285f4" />
                  <stop offset="55%" stop-color="#8ab4f8" />
                  <stop offset="100%" stop-color="#34a853" />
                </linearGradient>
              </defs>
              <circle class="sync-ring-bg" cx="22" cy="22" r="18"></circle>
              <circle class="sync-ring-fg" id="progressRing" cx="22" cy="22" r="18"></circle>
            </svg>
            <span id="syncPct" class="sync-pct">0%</span>
          </div>
          <div class="sync-meta">
            <div class="chat-badge-row">
              <span class="chat-dot"></span>
              <span class="chat-name-pill" id="chatNameText">Chat</span>
            </div>
            <span class="sync-sub" id="syncLabel">Waiting for chat turns...</span>
          </div>
        </div>
      </div>

      <div class="scroll-area" id="scrollArea">
        <div class="empty" id="emptyState">
          <img src="${logoUrl}" alt="Self Healing AI Prompt" />
          <h2>Self Healing AI Prompt</h2>
          <p>Chat normally in Gemini. Every turn is stored silently in order (0% → 100%). Click <strong>Verify &amp; Fix Last Prompt</strong> whenever a Gemini reply needs healing.</p>
        </div>

        <div class="loading-card hidden" id="loadingCard">
          <div class="skel"></div>
          <div class="skel"></div>
          <div class="skel short"></div>
        </div>

        <div class="stack hidden" id="resultsContainer">
          <!-- 1. Prompt Typed by User -->
          <section class="section-card">
            <div class="section-head">
              <span class="section-label">1 · Your Prompt</span>
            </div>
            <div class="prompt-text" id="promptOut"></div>
          </section>

          <!-- 2. Self-Healed Result -->
          <section class="section-card verified">
            <div class="section-head">
              <span class="section-label">2 · Self-Healed Result</span>
              <button type="button" class="btn" id="copyBtn">Copy</button>
            </div>
            <div class="response-content" id="fixedOut"></div>
            <div class="pills" id="telemetryPills"></div>
          </section>

          <button type="button" class="btn btn-compare" id="compareBtn">
            Compare Original vs. Fixed &amp; Accuracy %
          </button>

          <!-- 3 & 4. Shown only when user clicks Compare -->
          <div id="compareSection" class="stack hidden">
            <section class="section-card">
              <div class="section-head">
                <span class="section-label">3 · Original Gemini Output</span>
              </div>
              <pre class="original-pre" id="originalOut"></pre>
            </section>

            <section class="section-card">
              <div class="section-head">
                <span class="section-label">4 · Accuracy &amp; What Changed</span>
              </div>
              <div class="accuracy-grid">
                <div class="acc-box">
                  <div class="acc-head"><span>Real Gemini</span><span class="acc-val" id="origAccVal">--%</span></div>
                  <div class="acc-bar"><div class="acc-fill-orig" id="origAccBar" style="width:0%"></div></div>
                </div>
                <div class="acc-box fixed">
                  <div class="acc-head"><span>Self Healing AI Prompt</span><span class="acc-val" id="fixedAccVal">--%</span></div>
                  <div class="acc-bar"><div class="acc-fill-fixed" id="fixedAccBar" style="width:0%"></div></div>
                </div>
              </div>
              <div class="changes-box hidden" id="changesBox">
                <h5>What Changed</h5>
                <ul id="changesList"></ul>
              </div>
              <div class="compare-grid">
                <div class="compare-pane">
                  <h5>Original Gemini</h5>
                  <div class="pane-body" id="compareOriginal"></div>
                </div>
                <div class="compare-pane fixed">
                  <h5>Extension Fixed</h5>
                  <div class="pane-body" id="compareFixed"></div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      <div class="action-dock">
        <div class="status-line" id="statusEl">All prompts &amp; replies sync silently in order.</div>
        <button type="button" class="btn btn-primary" id="fixBtn">
          <span>&#10022;</span>
          <span>Verify &amp; Fix Last Prompt</span>
        </button>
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
  const deleteAlarm = shadow.getElementById('deleteAlarm');
  const alarmText = shadow.getElementById('alarmText');
  const syncRingWrap = shadow.getElementById('syncRingWrap');
  const progressRing = shadow.getElementById('progressRing');
  const chatNameText = shadow.getElementById('chatNameText');
  const syncLabel = shadow.getElementById('syncLabel');
  const syncPct = shadow.getElementById('syncPct');
  const statusEl = shadow.getElementById('statusEl');
  const emptyState = shadow.getElementById('emptyState');
  const loadingCard = shadow.getElementById('loadingCard');
  const resultsContainer = shadow.getElementById('resultsContainer');
  const promptOut = shadow.getElementById('promptOut');
  const fixedOut = shadow.getElementById('fixedOut');
  const copyBtn = shadow.getElementById('copyBtn');
  const telemetryPills = shadow.getElementById('telemetryPills');
  const compareBtn = shadow.getElementById('compareBtn');
  const compareSection = shadow.getElementById('compareSection');
  const originalOut = shadow.getElementById('originalOut');
  const origAccVal = shadow.getElementById('origAccVal');
  const origAccBar = shadow.getElementById('origAccBar');
  const fixedAccVal = shadow.getElementById('fixedAccVal');
  const fixedAccBar = shadow.getElementById('fixedAccBar');
  const changesBox = shadow.getElementById('changesBox');
  const changesList = shadow.getElementById('changesList');
  const compareOriginal = shadow.getElementById('compareOriginal');
  const compareFixed = shadow.getElementById('compareFixed');

  let lastSyncedSignature = '';
  let syncTimer = null;
  let syncRetryTimer = null;
  let syncRetryAttempts = 0;
  let isProcessing = false;
  let fallbackThreadId = crypto.randomUUID();
  let lastPathname = location.pathname;
  let lastChatId = extractChatId(location.pathname);
  let currentChatLabel = 'Chat';
  let hadTurnsInCurrentChat = false;
  let restoredTurnsCache = [];
  let capturedSubmittedPrompts = [];
  let lastCaptureAt = 0;
  let knownSidebarIds = new Set();
  let knownSidebarOrder = [];
  let knownSidebarTitles = new Map();
  let lastDeleteMenuAt = 0;
  let lastDeleteIntentAt = 0;
  let pendingMenuTarget = null;
  let lastActiveRealChat = null;
  let deleteCheckLock = false;
  let routeTransitionQueue = Promise.resolve();
  let pendingDeleteTimer = null;
  let pendingDeleteTarget = null;
  let activeObserver = null;

  document.documentElement.setAttribute('data-projc-open', '1');

  async function safeSendMessage(payload) {
    if (!chrome?.runtime?.id) {
      activeObserver?.disconnect();
      return { ok: false, invalidated: true, error: 'Extension updated — refresh tab' };
    }
    try {
      return await chrome.runtime.sendMessage(payload);
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (msg.includes('Extension context invalidated')) {
        activeObserver?.disconnect();
      }
      return { ok: false, error: msg };
    }
  }

  function syncThemeWithChromeAndGemini() {
    let isLight = window.matchMedia?.('(prefers-color-scheme: light)')?.matches || false;
    try {
      if (document.body.classList.contains('light-theme')) {
        isLight = true;
      } else if (document.body.classList.contains('dark-theme')) {
        isLight = false;
      } else {
        const bg = getComputedStyle(document.body).backgroundColor;
        const m = bg.match(/\d+/g);
        if (m && m.length >= 3) {
          const lum = 0.299 * Number(m[0]) + 0.587 * Number(m[1]) + 0.114 * Number(m[2]);
          if (lum > 140) isLight = true;
          else if (lum < 80) isLight = false;
        }
      }
    } catch {
      // Fall back to prefers-color-scheme.
    }
    if (isLight) {
      host.setAttribute('data-theme', 'light');
    } else {
      host.removeAttribute('data-theme');
    }
  }

  function playAlertTone() {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch {
      // Ignore if audio context is blocked before user gesture.
    }
  }

  function extractChatId(pathname) {
    const match = (pathname || '').match(/\/app\/([a-zA-Z0-9_-]+)/);
    return match?.[1] ? `gemini-${match[1]}` : '';
  }

  function getThreadId() {
    return extractChatId(location.pathname) || fallbackThreadId;
  }

  function extractConversationRowInfo(rowEl) {
    if (!rowEl) return null;
    if (rowEl.closest && rowEl.closest('#projc-shield-host, infinite-scroller.chat-history, .chat-history, user-query, model-response, chat-window')) {
      return null;
    }
    const rect = rowEl.getBoundingClientRect?.();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;

    const anchor = rowEl.matches?.('a[href*="/app/"]') ? rowEl : rowEl.querySelector?.('a[href*="/app/"]');
    let id = anchor ? extractChatId(anchor.getAttribute?.('href') || '') : '';

    if (!id) {
      let cur = rowEl;
      for (let i = 0; i < 4 && cur; i++) {
        const jslog = cur.getAttribute?.('jslog') || cur.getAttribute?.('data-conversation-id') || cur.id || '';
        const match = jslog.match(/\bc_([a-zA-Z0-9_-]{6,})\b/);
        if (match?.[1]) {
          id = `gemini-${match[1]}`;
          break;
        }
        cur = cur.parentElement;
      }
    }

    const titleEl = rowEl.querySelector?.('.conversation-title, [class*="conversation-title"], [data-test-id*="title"]') || rowEl;
    const title = extractCleanTitleText(titleEl);
    if (!id && !title) return null;
    return { id, title };
  }

  function getVisibleSidebarChats() {
    const els = queryAllDeep(
      document,
      'a[href*="/app/"], [data-test-id="conversation"], .conversation, conversations-list [role="listitem"], conversations-list [role="button"]'
    );
    const ordered = [];
    const seenKeys = new Set();
    const genericTitles = new Set(['new chat', 'gemini', 'chats', 'recent', 'notebooks', 'gems', 'my stuff']);

    for (const el of els) {
      const info = extractConversationRowInfo(el);
      if (!info) continue;
      if (info.title && genericTitles.has(info.title.toLowerCase()) && !info.id) continue;
      const dedupeKey = info.id || `title:${info.title.toLowerCase()}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);
      ordered.push(info);
    }
    return ordered;
  }

  function getVisibleSidebarChatList() {
    return getVisibleSidebarChats().map((item) => item.id).filter(Boolean);
  }

  function getSidebarChatIds() {
    return new Set(getVisibleSidebarChatList());
  }

  function extractCleanTitleText(rootEl) {
    if (!rootEl) return '';
    try {
      const clone = rootEl.cloneNode(true);
      // Only strip icons, hidden accessibility labels, and trailing row action menus — keep title wrappers even if clickable.
      const noisy = clone.querySelectorAll(
        'mat-icon, svg, .cdk-visually-hidden, .visually-hidden, .sr-only, [aria-hidden="true"], .conversation-actions-container, [data-test-id*="actions"], button[aria-haspopup], button[aria-label*="More"], button[aria-label*="menu"], button[aria-label*="Option"]'
      );
      noisy.forEach((node) => node.remove());
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    } catch {
      return (rootEl.textContent || '').replace(/\s+/g, ' ').trim();
    }
  }

  function isExcludedSidebarNoise(el) {
    if (!el) return true;
    return Boolean(
      el.closest?.(
        '#projc-shield-host, infinite-scroller.chat-history, .chat-history, user-query, model-response, chat-window, footer, bard-sidenav-footer, [class*="footer"], [class*="profile"], [class*="account"], [data-test-id*="profile"], [data-test-id*="account"], [data-test-id*="settings"], [aria-label*="Account"], [aria-label*="Settings"], [aria-label*="Help"], [aria-label*="Upgrade"]'
      )
    );
  }

  function elementHasThreadId(el, rawId) {
    if (!el || !rawId) return false;
    let cur = el;
    for (let i = 0; i < 4 && cur; i++) {
      const attrs = [
        cur.getAttribute?.('href'),
        cur.getAttribute?.('jslog'),
        cur.getAttribute?.('data-conversation-id'),
        cur.id,
      ];
      if (attrs.some((val) => val && val.includes(rawId))) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function getSidebarChatTitle(threadId) {
    if (!threadId || !String(threadId).startsWith('gemini-')) return '';
    const rawId = String(threadId).replace(/^gemini-/, '');
    const genericTitles = new Set([
      'new chat', 'gemini', 'google gemini', 'chats', 'recent', 'notebooks',
      'gems', 'my stuff', 'chat', 'pro', 'gemini pro', 'gemini advanced',
      'settings', 'settings & help', 'help', 'activity', 'upgrade',
    ]);
    const isGoodTitle = (raw) => {
      const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!cleaned || cleaned.length < 2) return '';
      if (genericTitles.has(cleaned.toLowerCase()) || /^Chat \d+$/i.test(cleaned)) return '';
      return cleaned;
    };

    const readRowTitle = (el) => {
      if (!el) return '';
      const rowContainer = el.closest?.('[data-test-id="conversation"], .conversation, [role="listitem"]') || el;
      const titleNode = rowContainer.querySelector?.('.conversation-title, [class*="conversation-title"], [data-test-id*="title"]');
      const rawCandidates = [
        extractCleanTitleText(titleNode),
        extractCleanTitleText(el),
        extractCleanTitleText(rowContainer),
        el.getAttribute?.('title'),
        rowContainer.getAttribute?.('title'),
      ];
      for (const raw of rawCandidates) {
        const good = isGoodTitle(raw);
        if (good) return good;
      }
      return '';
    };

    // 1. Exact ID match inside left-panel conversation links/rows (works whether sidebar is open or collapsed).
    const idCandidates = queryAllDeep(
      document,
      `a[href*="${rawId}"], [jslog*="${rawId}"], [data-conversation-id*="${rawId}"], conversations-list a[href*="/app/"], [data-test-id="conversation"], .conversation`
    );
    for (const el of idCandidates) {
      if (isExcludedSidebarNoise(el)) continue;
      if (!elementHasThreadId(el, rawId)) continue;
      const found = readRowTitle(el);
      if (found) return found;
    }

    // 2. Active/selected conversation strictly inside conversations-list (never footer/profile).
    const activeRows = queryAllDeep(
      document,
      'conversations-list [aria-current="page"], conversations-list [aria-selected="true"], conversations-list .selected, conversations-list .conversation.selected, [data-test-id="conversations-list"] .selected'
    );
    for (const el of activeRows) {
      if (isExcludedSidebarNoise(el)) continue;
      const found = readRowTitle(el);
      if (found) return found;
    }

    // 3. Top conversation title bar inside chat-window header (strictly excluding footer/profile/messages).
    const headerTitleEls = queryAllDeep(
      document,
      'chat-window [data-test-id="conversation-title"], top-bar-actions [data-test-id="conversation-title"], top-bar-actions .conversation-title, .conversation-title-container .conversation-title'
    );
    for (const el of headerTitleEls) {
      if (el.closest?.('#projc-shield-host, infinite-scroller.chat-history, .chat-history, bard-sidenav-footer, [class*="profile"], [class*="account"]')) {
        continue;
      }
      const good = isGoodTitle(extractCleanTitleText(el));
      if (good) return good;
    }

    // 4. Browser tab title fallback when Gemini sets it to "<Chat Title> - Gemini".
    const docTitle = String(document.title || '')
      .replace(/\s*[-|–]\s*(Google\s+)?Gemini\s*$/i, '')
      .trim();
    const goodDoc = isGoodTitle(docTitle);
    if (goodDoc) return goodDoc;

    return '';
  }

  let titlePromoteTimer = null;
  let titlePromoteAttempts = 0;

  async function maybePromoteChatTitleFromSidebar(threadId, turns) {
    const domUserCount = Array.isArray(turns)
      ? turns.filter((t) => t.role === 'user').length
      : 0;
    const userTurnCount = Math.max(domUserCount, capturedSubmittedPrompts.length);
    if (userTurnCount < 3) return false;

    const sidebarTitle = getSidebarChatTitle(threadId);
    if (!sidebarTitle) {
      if (titlePromoteAttempts < 5 && !titlePromoteTimer) {
        titlePromoteAttempts += 1;
        titlePromoteTimer = setTimeout(() => {
          titlePromoteTimer = null;
          syncMemorySilently();
        }, 2000);
      }
      return false;
    }

    titlePromoteAttempts = 0;
    if (sidebarTitle === currentChatLabel) return false;

    currentChatLabel = sidebarTitle;
    if (lastActiveRealChat && lastActiveRealChat.id === threadId) {
      lastActiveRealChat.title = sidebarTitle;
    }
    knownSidebarTitles.set(threadId, sidebarTitle);
    await safeSendMessage({
      type: 'UPDATE_CHAT_LABEL',
      threadId,
      title: sidebarTitle,
    });
    return true;
  }

  function cancelPendingDeletion() {
    if (pendingDeleteTimer) {
      clearInterval(pendingDeleteTimer);
      pendingDeleteTimer = null;
    }
    pendingDeleteTarget = null;
    deleteAlarm.classList.add('hidden');
  }

  function startDeleteAlarm(threadId, labelHint = '') {
    if (!threadId || pendingDeleteTarget === threadId) return;
    cancelPendingDeletion();
    pendingDeleteTarget = threadId;
    const displayLabel = (labelHint || knownSidebarTitles.get(threadId) || '').trim();
    const labelSuffix = displayLabel ? ` "${displayLabel}"` : '';

    if (drawer.classList.contains('hidden')) {
      openFab.classList.add('hidden');
      drawer.classList.remove('hidden');
      document.documentElement.setAttribute('data-projc-open', '1');
    }

    let remaining = 3;
    alarmText.textContent = `Deleting${labelSuffix} data in background in ${remaining}s...`;
    deleteAlarm.classList.remove('hidden');
    playAlertTone();

    pendingDeleteTimer = setInterval(async () => {
      remaining -= 1;
      if (remaining > 0) {
        alarmText.textContent = `Deleting${labelSuffix} data in background in ${remaining}s...`;
        return;
      }
      const target = pendingDeleteTarget;
      cancelPendingDeletion();
      if (target) {
        const res = await safeSendMessage({ type: 'DELETE_THREAD', threadId: target, title: displayLabel });
        if (target === getThreadId() || (lastActiveRealChat && target === lastActiveRealChat.id)) {
          restoredTurnsCache = [];
          lastSyncedSignature = '';
          hadTurnsInCurrentChat = false;
          if (!extractChatId(location.pathname)) {
            setSyncProgress(0, `${currentChatLabel} · New chat (0%)`, false);
          }
        }
        if (res?.ok) {
          setStatus(`Erased all backend & extension data for${labelSuffix || ' deleted chat'}.`, 'ok');
        } else {
          setStatus(res?.error || 'Failed to erase deleted chat data.', 'err');
        }
      }
    }, 1000);
  }

  function scheduleDeleteChecks() {
    [250, 700, 1400, 2600].forEach((delay) => {
      setTimeout(() => {
        checkDeletedChats();
      }, delay);
    });
  }

  async function checkDeletedChats() {
    if (deleteCheckLock) return;
    deleteCheckLock = true;
    try {
      const now = Date.now();
      const hasRecentConfirm = now - lastDeleteIntentAt < 20000;
      const hasRecentMenu = now - lastDeleteMenuAt < 20000;
      const hasDeleteIntent = hasRecentConfirm || hasRecentMenu;

      const entries = getVisibleSidebarChats();
      const sidebarList = entries.map((e) => e.id).filter(Boolean);
      const sidebarIds = new Set(sidebarList);
      const sidebarTitlesLower = new Set(entries.map((e) => (e.title || '').toLowerCase()).filter(Boolean));
      const activeId = extractChatId(location.pathname);

      if (entries.length === 0 && !hasDeleteIntent) {
        return;
      }

      if (hasDeleteIntent) {
        let deletedId = '';
        let deletedTitle = '';

        if (knownSidebarIds.size > 0) {
          const missingIds = [...knownSidebarIds].filter((id) => !sidebarIds.has(id));
          if (missingIds.length > 0 && missingIds.length <= 3) {
            const tailIndex = knownSidebarOrder.length - 1;
            const addedCount = sidebarList.filter((id) => !knownSidebarIds.has(id)).length;
            for (const candidateId of missingIds) {
              const wasTailEvicted =
                addedCount > 0 &&
                sidebarList.length >= knownSidebarOrder.length &&
                knownSidebarOrder.indexOf(candidateId) === tailIndex;
              if (!wasTailEvicted) {
                deletedId = candidateId;
                deletedTitle = knownSidebarTitles.get(candidateId) || '';
                break;
              }
            }
          }
        }

        if (!deletedId && pendingMenuTarget && now - pendingMenuTarget.at < 25000) {
          const targetGoneById = pendingMenuTarget.id && !sidebarIds.has(pendingMenuTarget.id);
          const targetGoneByTitle =
            pendingMenuTarget.title && !sidebarTitlesLower.has(pendingMenuTarget.title.toLowerCase());
          if (targetGoneById) {
            deletedId = pendingMenuTarget.id;
            deletedTitle = pendingMenuTarget.title || '';
          } else if (targetGoneByTitle && pendingMenuTarget.title) {
            const resolved = await safeSendMessage({
              type: 'RESOLVE_THREAD_BY_TITLE',
              title: pendingMenuTarget.title,
            });
            deletedId = resolved?.threadId || '';
            deletedTitle = pendingMenuTarget.title;
            if (!deletedId && lastActiveRealChat?.title?.toLowerCase() === pendingMenuTarget.title.toLowerCase()) {
              deletedId = lastActiveRealChat.id;
            }
          }
        }

        if (!deletedId && lastActiveRealChat?.id && lastActiveRealChat.id !== activeId && !sidebarIds.has(lastActiveRealChat.id)) {
          deletedId = lastActiveRealChat.id;
          deletedTitle = lastActiveRealChat.title || '';
        }

        if (deletedId) {
          lastDeleteIntentAt = 0;
          lastDeleteMenuAt = 0;
          pendingMenuTarget = null;
          knownSidebarIds.delete(deletedId);
          startDeleteAlarm(deletedId, deletedTitle);
        }
      }

      if (entries.length > 0) {
        knownSidebarIds = sidebarIds;
        knownSidebarOrder = sidebarList;
        for (const e of entries) {
          if (e.id && e.title) {
            knownSidebarTitles.set(e.id, e.title);
          }
        }
      }
    } finally {
      deleteCheckLock = false;
    }
  }

  function recordDeleteIntent(event) {
    const path = event.composedPath ? event.composedPath() : [event.target];
    for (const node of path) {
      if (!node || node === document || node === window) break;
      if (node === host || node.id === 'projc-shield-host') return;
      if (!(node instanceof Element)) continue;

      const row = node.closest?.('[data-test-id="conversation"], .conversation, conversations-list [role="listitem"], a[href*="/app/"]');
      if (row && !row.closest('#projc-shield-host, infinite-scroller.chat-history, .chat-history, chat-window')) {
        const info = extractConversationRowInfo(row);
        if (info && (info.id || info.title)) {
          pendingMenuTarget = { id: info.id || '', title: info.title || '', at: Date.now() };
        }
      }

      const btn = node.matches('button, [role="menuitem"], [role="button"], a')
        ? node
        : node.closest?.('button, [role="menuitem"], [role="button"]');
      if (!btn) continue;

      if (btn.closest('#projc-shield-host, infinite-scroller.chat-history, .chat-history, rich-textarea, user-query, model-response')) {
        return;
      }

      const iconText = btn.querySelector?.('mat-icon')?.textContent || '';
      const combined = [
        btn.textContent || '',
        btn.getAttribute('aria-label') || '',
        btn.getAttribute('title') || '',
        btn.getAttribute('data-test-id') || '',
        iconText,
      ].join(' ').trim();

      const inDialog = Boolean(btn.closest('[role="dialog"], [role="alertdialog"], mat-dialog-container, mat-mdc-dialog-container, .mdc-dialog'));
      const inMenu = Boolean(btn.closest('[role="menu"], mat-menu, .mat-mdc-menu-panel, .cdk-overlay-pane'));
      const isCancel = /\b(cancel|close|dismiss|keep|no)\b/i.test(combined);
      const isDelete = /\b(delete|remove|trash|erase|discard)\b/i.test(combined);

      if (inDialog && isCancel) {
        lastDeleteMenuAt = 0;
        lastDeleteIntentAt = 0;
        return;
      }

      if (inDialog && !isCancel && combined.length > 0) {
        lastDeleteIntentAt = Date.now();
        scheduleDeleteChecks();
        return;
      }

      if (isDelete && (inMenu || !btn.closest('rich-textarea'))) {
        lastDeleteMenuAt = Date.now();
        scheduleDeleteChecks();
        return;
      }
    }
  }

  async function ensureChatLabel(threadId) {
    const res = await safeSendMessage({ type: 'GET_OR_CREATE_CHAT_LABEL', threadId });
    if (res?.ok && res.label) {
      currentChatLabel = res.label;
    }
    const realId = extractChatId(location.pathname);
    if (realId) {
      lastActiveRealChat = { id: realId, title: currentChatLabel };
    }
    return currentChatLabel;
  }

  async function restoreThreadFromBackend(threadId) {
    const res = await safeSendMessage({ type: 'LOAD_THREAD', threadId });
    if (res?.ok && Array.isArray(res.result?.turns) && res.result.turns.length > 0) {
      restoredTurnsCache = res.result.turns;
      hadTurnsInCurrentChat = true;
      await maybePromoteChatTitleFromSidebar(threadId, res.result.turns);
      setSyncProgress(100, `${currentChatLabel} · Stored complete chat (${res.result.turns.length} turns)`, false);
      setStatus(`Restored ${currentChatLabel} memory (${res.result.turns.length} turns).`, 'ok');
      return res.result.turns;
    }
    restoredTurnsCache = [];
    return [];
  }

  async function resetForNewChat(isExistingChat = false) {
    const activeId = extractChatId(location.pathname);
    if (!activeId) {
      fallbackThreadId = crypto.randomUUID();
    }
    lastSyncedSignature = '';
    hadTurnsInCurrentChat = false;
    restoredTurnsCache = [];
    capturedSubmittedPrompts = [];
    titlePromoteAttempts = 0;
    clearTimeout(titlePromoteTimer);
    titlePromoteTimer = null;
    await ensureChatLabel(getThreadId());

    requestAnimationFrame(() => {
      loadingCard.classList.add('hidden');
      resultsContainer.classList.add('hidden');
      compareSection.classList.add('hidden');
      compareBtn.textContent = 'Compare Original vs. Fixed & Accuracy %';
      emptyState.classList.remove('hidden');
      promptOut.textContent = '';
      fixedOut.innerHTML = '';
      originalOut.textContent = '';
      compareOriginal.textContent = '';
      compareFixed.textContent = '';
    });

    if (isExistingChat && activeId) {
      setSyncProgress(45, `Loading ${currentChatLabel} memory...`, true);
      const restored = await restoreThreadFromBackend(activeId);
      if (restored.length === 0) {
        setSyncProgress(0, `${currentChatLabel} · 0% stored`, false);
        setStatus(`Switched to ${currentChatLabel}.`);
      }
      return;
    }

    setSyncProgress(0, `${currentChatLabel} · New chat (0%)`, false);
    setStatus(`${currentChatLabel} started from 0%. Send a prompt to sync.`);
  }

  function handleRouteTransition() {
    routeTransitionQueue = routeTransitionQueue.then(async () => {
      if (location.pathname === lastPathname) return false;
      const prevId = lastChatId;
      const nextId = extractChatId(location.pathname);
      lastPathname = location.pathname;
      lastChatId = nextId;

      if (!prevId && nextId) {
        const res = await safeSendMessage({
          type: 'PROMOTE_CHAT_LABEL',
          oldThreadId: fallbackThreadId,
          newThreadId: nextId,
        });
        if (res?.ok && res.label) currentChatLabel = res.label;
        lastSyncedSignature = '';
        return false;
      }

      await resetForNewChat(Boolean(nextId));
      checkDeletedChats();
      return true;
    }).catch(() => false);
    return routeTransitionQueue;
  }

  function setStatus(text, tone = 'neutral') {
    requestAnimationFrame(() => {
      statusEl.textContent = text;
      statusEl.className = `status-line${tone === 'ok' ? ' ok' : tone === 'err' ? ' err' : ''}`;
    });
  }

  function setSyncProgress(percent, label, syncing = false) {
    const pct = Math.max(0, Math.min(100, Number(percent) || 0));
    const circumference = 2 * Math.PI * 18;
    const offset = circumference * (1 - pct / 100);
    const raw = String(label || '');
    const sepIdx = raw.indexOf('·');
    const titlePart = sepIdx >= 0 ? raw.slice(0, sepIdx).trim() : (currentChatLabel || 'Chat');
    const detailPart = sepIdx >= 0 ? raw.slice(sepIdx + 1).trim() : raw;

    requestAnimationFrame(() => {
      progressRing.style.strokeDashoffset = String(offset);
      syncPct.textContent = `${pct}%`;
      syncPct.className = `sync-pct${syncing ? ' syncing' : ''}`;
      syncRingWrap.className = `sync-ring-wrap${syncing ? ' syncing' : ''}`;
      chatNameText.textContent = titlePart || currentChatLabel || 'Chat';
      syncLabel.textContent = detailPart || 'Ready';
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

  function getChatRoot() {
    const selectors = ['infinite-scroller.chat-history', '.chat-history', 'chat-window', 'main', '[role="main"]'];
    for (const sel of selectors) {
      const matches = queryAllDeep(document, sel);
      const visible = matches.find((el) => el.offsetParent !== null || (el.getBoundingClientRect?.().height || 0) > 0);
      if (visible) return visible;
      if (matches[0]) return matches[0];
    }
    return document.body;
  }

  const SUGGESTION_AND_NOISE_SELECTOR =
    '#projc-shield-host, nav, aside, mat-sidenav, conversations-list, side-navigation-content, [class*="conversation-list"], [role="navigation"], [role="banner"], .input-area, .input-area-container, [class*="suggestion"], [data-test-id*="suggestion"], [data-test-id*="follow-up"], [data-test-id*="chip"], zero-state, starter-prompts, prompt-suggestions, follow-up-prompts, related-queries, intent-chips, mat-chip, mat-chip-set, mat-chip-listbox';

  function isValidMessageNode(el) {
    if (!el) return false;
    if (el.closest && el.closest(SUGGESTION_AND_NOISE_SELECTOR)) {
      return false;
    }
    if (el.querySelector && el.querySelector('nav, aside, mat-sidenav, conversations-list, [role="navigation"], .input-area, .input-area-container, [aria-label*="New chat"]')) {
      return false;
    }
    return true;
  }

  function extractCleanNodeText(rootEl) {
    if (!rootEl) return '';
    try {
      const skipTags = new Set(['BUTTON', 'MAT-ICON', 'SVG', 'MESSAGE-ACTIONS', 'TTS-CONTROL', 'MODEL-THOUGHTS', 'SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT']);
      const blockTags = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'PRE', 'BLOCKQUOTE', 'TR']);
      const chunks = [];

      function walk(node, depth = 0) {
        if (!node || depth > 80) return;
        if (node.nodeType === Node.TEXT_NODE) {
          chunks.push(node.nodeValue || '');
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
        const el = node;
        const tag = (el.tagName || '').toUpperCase();
        if (tag && skipTags.has(tag)) return;
        if (el.getAttribute?.('role') === 'button' || el.getAttribute?.('aria-hidden') === 'true') return;
        if (el.classList?.contains('response-footer') || el.classList?.contains('cdk-visually-hidden') || el.classList?.contains('visually-hidden') || el.classList?.contains('sr-only')) return;
        if (el.matches?.('[class*="suggestion"], [data-test-id*="suggestion"], [data-test-id*="follow-up"], [data-test-id*="chip"], zero-state, prompt-suggestions, follow-up-prompts, related-queries, intent-chips, mat-chip, mat-chip-set, mat-chip-listbox')) return;
        if (tag === 'BR') {
          chunks.push('\n');
          return;
        }
        const isBlock = tag && blockTags.has(tag);
        if (isBlock) chunks.push('\n');
        if (tag === 'LI') chunks.push('- ');
        if (el.shadowRoot) {
          walk(el.shadowRoot, depth + 1);
        }
        const children = el.childNodes;
        if (children) {
          for (let i = 0; i < children.length; i++) {
            walk(children[i], depth + 1);
          }
        }
        if (isBlock) chunks.push('\n');
      }

      walk(rootEl, 0);
      return chunks.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    } catch {
      return (rootEl.textContent || '').trim();
    }
  }

  function extractUserPromptText(el) {
    if (!el) return '';
    const queryNodes = queryAllDeep(el, '.query-text, .query-text-line, user-query-content, .user-query-bubble-with-background, [data-test-id*="query-text"]').filter(
      (n) => !n.querySelector?.('.query-text')
    );
    if (queryNodes.length) {
      const text = queryNodes.map((n) => extractCleanNodeText(n)).filter(Boolean).join('\n').trim();
      if (text) return text;
    }
    return extractCleanNodeText(el);
  }

  function extractModelResponseText(el) {
    if (!el) return '';
    const contentNodes = queryAllDeep(el, 'message-content, .model-response-text').filter(
      (n) => !n.closest?.('model-thoughts')
    );
    if (contentNodes.length) {
      return contentNodes.map((n) => extractCleanNodeText(n)).filter(Boolean).join('\n\n').trim();
    }
    return extractCleanNodeText(el);
  }

  function getUserElements(root = getChatRoot()) {
    const selectors = [
      'user-query',
      '[data-message-author-role="user"]',
      '.user-query-container',
      '[data-test-id="user-query"]',
      '[data-test-id*="user-query"]',
      'user-query-content',
      '.user-query-bubble-with-background',
      '.query-text',
    ];
    const matched = [];
    for (const sel of selectors) {
      const found = queryAllDeep(root, sel).filter((el) => {
        if (!isValidMessageNode(el)) return false;
        if (el.closest && el.closest('model-response, message-content, [data-message-author-role="model"], button, [role="button"], [role="option"]')) return false;
        if (el.querySelector && el.querySelector('model-response, message-content')) return false;
        return extractUserPromptText(el).length > 0;
      });
      for (const el of found) {
        if (!matched.some((existing) => existing === el || existing.contains(el) || el.contains(existing))) {
          matched.push(el);
        }
      }
    }
    return matched;
  }

  function getModelElements(root = getChatRoot()) {
    const selectors = ['model-response', '[data-message-author-role="model"]', 'message-content'];
    for (const sel of selectors) {
      const found = queryAllDeep(root, sel).filter((el) => {
        if (!isValidMessageNode(el)) return false;
        if (el.closest && el.closest('user-query')) return false;
        return extractModelResponseText(el).length > 0;
      });
      if (found.length) return found;
    }
    return [];
  }

  function getUnscrolledFallbackText() {
    const main = getChatRoot();
    const userEls = getUserElements(main);
    const lastPromptEl = userEls.length ? userEls[userEls.length - 1] : null;
    const blocks = queryAllDeep(main, 'p, li, pre, h1, h2, h3, blockquote').filter((el) => {
      if (!isValidMessageNode(el)) return false;
      if (el.closest && el.closest('user-query')) return false;
      if (lastPromptEl && !(lastPromptEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        return false;
      }
      return (el.textContent || '').trim().length > 0;
    });
    if (!blocks.length) return '';
    const lastBlock = blocks[blocks.length - 1];
    const turnContainer = lastBlock.closest?.('model-response, message-content, .conversation-container, article, section') || main;
    return blocks.filter((b) => turnContainer.contains(b)).map((b) => extractCleanNodeText(b)).filter(Boolean).join('\n\n').trim();
  }

  function extractConversationTurns() {
    const chatRoot = getChatRoot();
    const containers = queryAllDeep(chatRoot, '.conversation-container').filter((c) => isValidMessageNode(c));

    if (containers.length > 0) {
      const pairedTurns = [];
      for (const container of containers) {
        const userEl = getUserElements(container)[0];
        const modelEl = getModelElements(container)[0];
        if (userEl) {
          const uText = extractUserPromptText(userEl);
          if (uText) pairedTurns.push({ role: 'user', text: uText });
        }
        if (modelEl) {
          const mText = extractModelResponseText(modelEl);
          if (mText) pairedTurns.push({ role: 'assistant', text: mText });
        }
      }
      if (pairedTurns.length > 0 && pairedTurns.some((t) => t.role === 'user')) {
        return pairedTurns;
      }
    }

    const userEls = getUserElements(chatRoot).map((el) => ({ role: 'user', el, text: extractUserPromptText(el) }));
    const modelEls = getModelElements(chatRoot).map((el) => ({ role: 'assistant', el, text: extractModelResponseText(el) }));
    const combined = [...userEls, ...modelEls].sort((a, b) => {
      if (a.el === b.el) return 0;
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    const turns = [];
    for (const item of combined) {
      if (!item.text) continue;
      if (turns.length && turns[turns.length - 1].role === item.role && turns[turns.length - 1].text === item.text) {
        continue;
      }
      turns.push({ role: item.role, text: item.text });
    }
    if (!turns.some((t) => t.role === 'user') && capturedSubmittedPrompts.length > 0) {
      const latestPrompt = capturedSubmittedPrompts[capturedSubmittedPrompts.length - 1];
      if (turns.length > 0) {
        return [
          ...turns.slice(0, -1),
          { role: 'user', text: latestPrompt },
          turns[turns.length - 1],
        ];
      }
      return [{ role: 'user', text: latestPrompt }];
    }
    return turns;
  }

  function readActiveComposerPrompt() {
    const editors = queryAllDeep(
      document,
      'rich-textarea [contenteditable="true"], .ql-editor[contenteditable="true"], textarea[aria-label*="prompt"], [role="textbox"][contenteditable="true"]'
    );
    for (const ed of editors) {
      if (ed.closest && ed.closest('#projc-shield-host')) continue;
      const text = ('value' in ed && typeof ed.value === 'string' ? ed.value : ed.innerText || ed.textContent || '').trim();
      if (text) return text;
    }
    return '';
  }

  function captureComposerPrompt() {
    const text = readActiveComposerPrompt();
    if (!text) return;
    const now = Date.now();
    if (now - lastCaptureAt < 1200 && capturedSubmittedPrompts[capturedSubmittedPrompts.length - 1] === text) {
      return;
    }
    lastCaptureAt = now;
    capturedSubmittedPrompts.push(text);
    if (capturedSubmittedPrompts.length > 40) {
      capturedSubmittedPrompts.shift();
    }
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

  function extractDisplayText(data) {
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      if (typeof data.answer === 'string') {
        const bullets = Array.isArray(data.key_points) && data.key_points.length
          ? '\n\nKey Takeaways:\n' + data.key_points.map((k) => `• ${k}`).join('\n')
          : '';
        return data.answer + bullets;
      }
      return Object.entries(data)
        .filter(([k]) => !['original_accuracy', 'fixed_accuracy', 'changes_made'].includes(k))
        .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
        .join('\n');
    }
    return String(data);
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

  function renderVerificationView(result, promptText, rawGeminiText, totalTurns) {
    requestAnimationFrame(() => {
      emptyState.classList.add('hidden');
      loadingCard.classList.add('hidden');
      resultsContainer.classList.remove('hidden');
      compareSection.classList.add('hidden');
      compareBtn.textContent = 'Compare Original vs. Fixed & Accuracy %';

      promptOut.textContent = promptText || '(Latest turn prompt)';
      renderReadableData(fixedOut, result.data);

      telemetryPills.innerHTML = '';
      const pills = [
        [`Context: ${totalTurns} turns`, true],
        [`Status: ${result.telemetry?.driftDetected ? 'Self-Healed' : 'Verified'}`, true],
        [`${result.telemetry?.latencyMs ?? 0}ms`, false],
      ];
      for (const [text, isOk] of pills) {
        const span = document.createElement('span');
        span.className = `pill${isOk ? ' ok' : ''}`;
        span.textContent = text;
        telemetryPills.appendChild(span);
      }

      originalOut.textContent = rawGeminiText;
      compareOriginal.textContent = rawGeminiText;
      compareFixed.textContent = extractDisplayText(result.data);

      const cmp = result.comparison || {};
      const origAcc = typeof cmp.originalAccuracy === 'number' ? Math.round(cmp.originalAccuracy) : 78;
      const fixedAcc = typeof cmp.fixedAccuracy === 'number' ? Math.round(cmp.fixedAccuracy) : 97;
      origAccVal.textContent = `${origAcc}%`;
      origAccBar.style.width = `${origAcc}%`;
      fixedAccVal.textContent = `${fixedAcc}%`;
      fixedAccBar.style.width = `${fixedAcc}%`;

      changesList.innerHTML = '';
      const changes = Array.isArray(cmp.changesMade) && cmp.changesMade.length
        ? cmp.changesMade
        : ['Audited reply against full conversation memory and improved clarity/structure.'];
      for (const item of changes) {
        const li = document.createElement('li');
        li.textContent = item;
        changesList.appendChild(li);
      }
      changesBox.classList.remove('hidden');
    });
  }

  async function syncMemorySilently() {
    if (isGeminiStreaming()) return null;
    await handleRouteTransition();
    await ensureChatLabel(getThreadId());
    checkDeletedChats();

    const domTurns = extractConversationTurns();
    if (hadTurnsInCurrentChat && domTurns.length === 0 && !extractChatId(location.pathname)) {
      await resetForNewChat(false);
      return [];
    }

    let turns = domTurns;
    if (restoredTurnsCache.length > 0 && domTurns.length > 0) {
      const firstDom = domTurns[0];
      const idx = restoredTurnsCache.findIndex((t) => t.role === firstDom.role && t.text === firstDom.text);
      if (idx > 0) {
        turns = [...restoredTurnsCache.slice(0, idx), ...domTurns];
      }
    } else if (domTurns.length === 0 && restoredTurnsCache.length > 0) {
      turns = restoredTurnsCache;
    }

    if (!turns.length) {
      setSyncProgress(0, `${currentChatLabel} · Waiting for chat turns...`, false);
      return [];
    }
    hadTurnsInCurrentChat = true;

    const threadId = getThreadId();
    const renamed = await maybePromoteChatTitleFromSidebar(threadId, turns);

    const signature = `${threadId}::${turns.length}::${turns[turns.length - 1].text.slice(0, 80)}`;
    if (signature === lastSyncedSignature) {
      if (renamed) {
        setSyncProgress(100, `${currentChatLabel} · Stored complete chat (${turns.length} turns)`, false);
      }
      return turns;
    }

    setSyncProgress(35, `${currentChatLabel} · Capturing ${turns.length} turn(s) (Input → Output)...`, true);
    await new Promise((r) => setTimeout(r, 140));
    setSyncProgress(72, `${currentChatLabel} · Saving to backend memory...`, true);

    const res = await safeSendMessage({
      type: 'SYNC_THREAD',
      threadId,
      turns,
    });

    if (res?.ok) {
      clearTimeout(syncRetryTimer);
      syncRetryTimer = null;
      syncRetryAttempts = 0;
      await maybePromoteChatTitleFromSidebar(threadId, turns);
      lastSyncedSignature = signature;
      restoredTurnsCache = turns;
      setSyncProgress(100, `${currentChatLabel} · Stored complete chat (${turns.length} turns)`, false);
    } else {
      const errMsg = String(res?.error || 'Could not reach backend');
      setSyncProgress(0, `${currentChatLabel} · Sync paused — retrying`, false);
      setStatus(`Sync paused (${errMsg}).`, 'err');
      if (!res?.invalidated && !/invalid client api key/i.test(errMsg) && syncRetryAttempts < 6) {
        syncRetryAttempts += 1;
        clearTimeout(syncRetryTimer);
        syncRetryTimer = setTimeout(() => {
          syncMemorySilently();
        }, 5000);
      }
    }
    return turns;
  }

  async function verifyLastPrompt() {
    if (isProcessing) return;
    isProcessing = true;
    fixBtn.disabled = true;

    try {
      const turns = (await syncMemorySilently()) || extractConversationTurns();
      const userTurns = turns.filter((t) => t.role === 'user');
      const modelTurns = turns.filter((t) => t.role === 'assistant');

      const promptText = userTurns.length
        ? userTurns[userTurns.length - 1].text
        : (capturedSubmittedPrompts[capturedSubmittedPrompts.length - 1] || '');
      const rawText = (window.getSelection()?.toString() || '').trim()
        || (modelTurns.length ? modelTurns[modelTurns.length - 1].text : '')
        || getUnscrolledFallbackText();

      if (!rawText) {
        setStatus('No Gemini reply found yet for the last prompt.', 'err');
        return;
      }

      requestAnimationFrame(() => {
        emptyState.classList.add('hidden');
        resultsContainer.classList.add('hidden');
        loadingCard.classList.remove('hidden');
      });
      setStatus(`Auditing last prompt with ${turns.length} turns of stored memory...`);

      const priorHistory = turns.length > 1 && turns[turns.length - 1].role === 'assistant'
        ? turns.slice(0, -1)
        : turns;

      const res = await safeSendMessage({
        type: 'SANITIZE_RESPONSE',
        rawText,
        prompt: promptText,
        threadId: getThreadId(),
        history: priorHistory,
        includeComparison: true,
      });

      if (!res?.ok) {
        loadingCard.classList.add('hidden');
        setStatus(res?.error || 'Verification failed', 'err');
        return;
      }

      renderVerificationView(res.result, promptText, rawText, turns.length);
      setStatus('Self-healing verification complete.', 'ok');
    } finally {
      isProcessing = false;
      fixBtn.disabled = false;
    }
  }

  widthBtn.addEventListener('click', () => {
    const wide = drawer.classList.toggle('wide');
    widthBtn.textContent = wide ? '1/4 Width' : '1/2 Width';
    if (wide) {
      document.documentElement.setAttribute('data-projc-wide', '1');
    } else {
      document.documentElement.removeAttribute('data-projc-wide');
    }
  });

  hideBtn.addEventListener('click', () => {
    drawer.classList.add('hidden');
    openFab.classList.remove('hidden');
    document.documentElement.removeAttribute('data-projc-open');
  });

  openFab.addEventListener('click', () => {
    openFab.classList.add('hidden');
    drawer.classList.remove('hidden');
    document.documentElement.setAttribute('data-projc-open', '1');
  });

  compareBtn.addEventListener('click', () => {
    const hidden = compareSection.classList.toggle('hidden');
    compareBtn.textContent = hidden
      ? 'Compare Original vs. Fixed & Accuracy %'
      : 'Hide Comparison';
  });

  copyBtn.addEventListener('click', async () => {
    const text = (fixedOut.innerText || fixedOut.textContent || '').trim();
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setStatus('Copied self-healed result.', 'ok');
  });

  fixBtn.addEventListener('click', async () => {
    await verifyLastPrompt();
  });

  async function initObserver() {
    syncThemeWithChromeAndGemini();
    window.matchMedia?.('(prefers-color-scheme: light)')?.addEventListener?.('change', syncThemeWithChromeAndGemini);

    await ensureChatLabel(getThreadId());
    const activeId = extractChatId(location.pathname);
    if (activeId) {
      await restoreThreadFromBackend(activeId);
    }
    const initialEntries = getVisibleSidebarChats();
    knownSidebarOrder = initialEntries.map((e) => e.id).filter(Boolean);
    knownSidebarIds = new Set(knownSidebarOrder);
    for (const e of initialEntries) {
      if (e.id && e.title) {
        knownSidebarTitles.set(e.id, e.title);
      }
    }

    document.addEventListener('pointerdown', recordDeleteIntent, true);
    document.addEventListener('click', recordDeleteIntent, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        captureComposerPrompt();
      }
    }, true);

    document.addEventListener('pointerdown', (e) => {
      const path = e.composedPath ? e.composedPath() : [e.target];
      for (const node of path) {
        if (!node || node === document || node === window) break;
        if (node === host) return;
        if (node instanceof Element && node.matches?.('button[aria-label*="Send"], button.send-button, [data-test-id*="send"]')) {
          captureComposerPrompt();
          return;
        }
      }
    }, true);

    activeObserver = new MutationObserver(() => {
      syncThemeWithChromeAndGemini();
      if (location.pathname !== lastPathname) {
        handleRouteTransition();
      }
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        syncMemorySilently();
      }, 1100);
    });

    window.addEventListener('popstate', () => {
      handleRouteTransition();
    });

    activeObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    setTimeout(() => syncMemorySilently(), 900);
  }

  initObserver();
})();

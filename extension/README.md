# PROJECT-C · Gemini Schema Shield (Chrome Extension)

Runs directly inside `https://gemini.google.com` and connects to your live Render middleware (`https://project-c-s0it.onrender.com`) using Manifest V3.

## Install in Chrome (Unpacked)

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this `extension/` folder.
4. Click the extension icon in Chrome's toolbar to optionally paste your `x-api-key` and select a registered `schema_id` (click **Load** → **Save Settings**).
5. Open `https://gemini.google.com` — use **Inject Schema** before sending a prompt or **Fix Latest Reply** (or leave auto-fix enabled) to validate and self-heal Gemini's output in real time.

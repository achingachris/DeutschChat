# DeutschChat — AI German Tutor

A WhatsApp-style German language learning app with AI tutor Klaus,
audio pronunciation, speaking practice, and a step-by-step grammar mode.

No accounts, no payment — open it and start learning. Your name/level/goal
are saved locally in the browser only (used to personalise lessons).

---

## Quick Start

### 1. Connect an AI (see options below)
By default the app calls the Anthropic API. Open `src/app.js` and set the
provider config near the top. **Do not ship a real API key in client-side
code** — see "Connecting an AI" for free, key-safe options.

### 2. Run locally
```bash
# Python
python -m http.server 8080

# Node.js
npx serve .
```
Then open http://localhost:8080

---

## Features
- 9 lesson topics: Greetings, Numbers, Food, Travel, Grammar, Culture, B1, B2, Free chat
- Audio: native speed, slow speed, repeat-after-me with voice scoring
- Step-by-step grammar teaching
- Mic input for speaking practice
- Light & dark mode
- Online / offline (cached canned replies while a tab is open)

## File Structure
```
deutschchat/
├── index.html          Main app
├── manifest.json       PWA manifest
└── src/
    ├── style.css       All styles (light + dark mode)
    ├── topics.js       Topic definitions, AI prompts, offline replies
    └── app.js          App logic, chat, audio
```

---

## Connecting an AI

This is a purely static, client-side app. The catch: **any key you put in
`app.js` is visible to everyone who opens the page.** Pick one of these
approaches instead of pasting a paid key into the source.

### A. No key at all — runs in the browser
- **Puter.js** (free, no API key). Add `<script src="https://js.puter.com/v2/"></script>`
  and call `puter.ai.chat(prompt)`. Puter brokers the model call; users cover
  their own usage. Best "just works with zero backend" option.
- **In-browser model via WebLLM** (`@mlc-ai/web-llm`). Downloads a small open
  model (e.g. Llama 3.2 / Phi) and runs it on-device with WebGPU. Free, fully
  offline after first load, no key — pairs well with this app's offline goal.
  Trade-off: a few-hundred-MB first download and a capable GPU.
- **Chrome built-in Prompt API** (`window.ai`, Gemini Nano, on-device). Free
  and private, but Chrome-only and still rolling out.

### B. Free API tier behind a tiny proxy
Hosted models with generous free tiers — keep the key on a serverless proxy
(e.g. a Cloudflare Worker / Vercel function) and have the app call the proxy:
- **Google Gemini API** — free tier (`gemini-1.5-flash` etc.).
- **Groq** — free tier, very fast (Llama 3.x, Mixtral).
- **OpenRouter** — exposes several `:free` models behind one endpoint.
- **Hugging Face Inference API** — free tier for many open models.

The proxy is ~20 lines: it receives the chat messages, adds the secret key,
forwards to the provider, and returns the reply. The key never reaches the
browser.

> The current `fetch` in `go()` targets Anthropic's `/v1/messages`. To switch
> providers, change `API_URL`/headers/body shape there (or point it at your
> proxy), and adjust how the reply text is read from the response.

---

## Publish to GitHub Pages
```bash
git add .
git commit -m "DeutschChat"
git remote add origin https://github.com/YOUR_USERNAME/deutschchat.git
git push -u origin main
# Enable Pages in repo Settings → Pages → main branch → Save
```

---
MIT License — free to use and modify.

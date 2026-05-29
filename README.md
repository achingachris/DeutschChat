# DeutschChat v4 — AI German Tutor

A WhatsApp-style German language learning app with AI tutor Klaus,
audio pronunciation, B1/B2 premium lessons, phone auth, and offline mode.

---

## Quick Start

### 1. Add your API key
Open `src/app.js` and replace line 10:
```js
const API_KEY = 'YOUR_ANTHROPIC_API_KEY';
```
Get a free key at https://console.anthropic.com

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
- Phone number registration + OTP verification
- 9 lesson topics (Greetings, Numbers, Food, Travel, Grammar, Culture, Free chat)
- B1 & B2 premium lessons (unlocked with $1 payment)
- Audio: native speed, slow speed, repeat-after-me with voice scoring
- Step-by-step grammar teaching
- Mic input for speaking practice
- Light & dark mode
- Online / offline mode with cached lessons
- PWA — installable on Android & iOS

## File Structure
```
deutschchat-v4/
├── index.html          Main app
├── manifest.json       PWA manifest
├── icons/              App icons (add icon-192.png, icon-512.png)
└── src/
    ├── style.css       All styles (light + dark mode)
    ├── topics.js       Topic definitions, AI prompts, offline replies
    └── app.js          App logic, auth, chat, audio, payment
```

## Publish to GitHub Pages
```bash
git init
git add .
git commit -m "DeutschChat v4"
git remote add origin https://github.com/YOUR_USERNAME/deutschchat.git
git push -u origin main
# Enable Pages in repo Settings → Pages → main branch → Save
```

## Convert to Android APK
Easiest: https://pwabuilder.com — paste your hosted URL, download APK.

## Premium Payment
The $1 payment form is a demo UI. To charge real money, integrate:
- Stripe.js: https://stripe.com/docs/js
- PayPal: https://developer.paypal.com/sdk/js/
Replace the `procPay()` function in app.js with real payment processing.

---
MIT License — free to use and modify.

// ============================================================
// DeutschChat v4 — Main Application Logic
// ============================================================
// SETUP: Replace the API key below with your Anthropic key.
// Get one free at: https://console.anthropic.com
// ============================================================

const API_KEY = 'YOUR_ANTHROPIC_API_KEY';
const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL   = 'claude-sonnet-4-20250514';

// ── State ────────────────────────────────────────────────────
const USERS  = {};
let SESSION  = null;
let otpCode  = '';
let regData  = {};
let curTopic = 'greetings';
let hist     = [];
let isOnline = navigator.onLine;
let isPremium = false;
let recognition = null;

// ── Helpers ──────────────────────────────────────────────────
const $  = id => document.getElementById(id);
const ts = () => { const d = new Date(); return d.getHours().toString().padStart(2,'0') + ':' + d.getMinutes().toString().padStart(2,'0'); };
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const genOTP = () => String(Math.floor(100000 + Math.random() * 900000));

function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(id).classList.add('active');
}

// ── Theme ────────────────────────────────────────────────────
function toggleTheme() {
  const app = document.getElementById('app');
  const t = app.dataset.theme === 'dark' ? 'light' : 'dark';
  app.dataset.theme = t;
  try { localStorage.setItem('dc-theme', t); } catch(e) {}
}
try { const t = localStorage.getItem('dc-theme'); if (t) document.getElementById('app').dataset.theme = t; } catch(e) {}

// ── Network ──────────────────────────────────────────────────
function updateNet() {
  isOnline = navigator.onLine;
  const b = $('offbanner'), d = $('sdot'), txt = $('stxt');
  if (b) b.classList.toggle('show', !isOnline);
  if (d) d.className = isOnline ? 'odot' : 'xdot';
  if (txt) txt.textContent = isOnline ? 'Klaus · Online' : 'Klaus · Offline';
}
window.addEventListener('online',  updateNet);
window.addEventListener('offline', updateNet);

// ── OTP Boxes ────────────────────────────────────────────────
function buildOtpBoxes(containerId, prefix) {
  const c = $(containerId); c.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const b = document.createElement('input');
    b.className = 'ob'; b.maxLength = 1; b.type = 'tel'; b.id = prefix + i;
    b.addEventListener('input', e => {
      e.target.value = e.target.value.replace(/\D/, '').slice(-1);
      if (e.target.value && i < 5) $(prefix + (i+1)).focus();
    });
    b.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !e.target.value && i > 0) $(prefix + (i-1)).focus();
    });
    b.addEventListener('paste', e => {
      e.preventDefault();
      const paste = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g,'').slice(0,6);
      paste.split('').forEach((ch, idx) => { if ($(prefix+idx)) $(prefix+idx).value = ch; });
      $(prefix + Math.min(paste.length, 5))?.focus();
    });
    c.appendChild(b);
  }
}

function getOtp(prefix) {
  return Array.from({length:6}, (_, i) => $(prefix+i)?.value || '').join('');
}
function clearOtp(prefix) {
  for (let i = 0; i < 6; i++) { const b = $(prefix+i); if (b) b.value = ''; }
}

// ── Auth: Register ───────────────────────────────────────────
function doReg() {
  const nm = $('rn').value.trim();
  const cc = $('rc').value.trim();
  const ph = $('rp').value.trim().replace(/\s/g,'');
  if (!nm)        { $('re').textContent = 'Please enter your name.'; return; }
  if (ph.length < 6) { $('re').textContent = 'Please enter a valid phone number.'; return; }
  $('re').textContent = '';
  regData = { name: nm, phone: cc + ph };
  otpCode = genOTP();
  $('on').textContent  = regData.phone;
  $('dh').textContent  = 'Demo code: ' + otpCode;
  clearOtp('or'); show('s-otp'); $('or0').focus();
}

function verOtp() {
  if (getOtp('or') !== otpCode) { $('oe').textContent = 'Incorrect code. Try again.'; return; }
  $('oe').textContent = '';
  show('s-profile');
}

function compProf() {
  regData.level  = $('rl').value;
  regData.goal   = $('rg').value;
  regData.joined = new Date().toLocaleDateString();
  USERS[regData.phone] = regData;
  SESSION = regData;
  enterChat();
}

// ── Auth: Login ──────────────────────────────────────────────
function doLogin() {
  const cc = $('lc').value.trim();
  const ph = $('lp').value.trim().replace(/\s/g,'');
  if (ph.length < 6) { $('le').textContent = 'Please enter a valid phone number.'; return; }
  $('le').textContent = '';
  otpCode = genOTP();
  regData = { phone: cc + ph };
  $('ln').textContent  = regData.phone;
  $('lh').textContent  = 'Demo code: ' + otpCode;
  clearOtp('ol'); show('s-login-otp'); $('ol0').focus();
}

function verLoginOtp() {
  if (getOtp('ol') !== otpCode) { $('loe').textContent = 'Incorrect code.'; return; }
  SESSION = USERS[regData.phone] || {
    name: 'Learner', phone: regData.phone,
    level: 'beginner', goal: 'fun', joined: new Date().toLocaleDateString()
  };
  USERS[regData.phone] = SESSION;
  enterChat();
}

function signOut() {
  SESSION = null; hist = []; curTopic = 'greetings'; isPremium = false;
  show('s-welcome');
}

// ── Premium ──────────────────────────────────────────────────
function showPM() {
  const el = $('pmov');
  el.style.display = 'flex';
  el.style.position = 'absolute';
  el.style.inset = '0';
  el.style.background = 'rgba(0,0,0,0.55)';
  el.style.zIndex = '99';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'center';
  el.style.borderRadius = '16px';
}
function hidePM() { $('pmov').style.display = 'none'; }

function procPay() {
  const nm   = $('cn').value.trim();
  const num  = $('cnum').value.replace(/\s/g,'');
  const exp  = $('cexp').value.trim();
  const cvv  = $('ccvv').value.trim();
  if (!nm)              { $('pe').textContent = 'Enter name on card.'; return; }
  if (num.length < 12)  { $('pe').textContent = 'Enter a valid card number.'; return; }
  if (!exp.match(/^\d{2}\/\d{2}$/)) { $('pe').textContent = 'Enter expiry as MM/YY.'; return; }
  if (cvv.length < 3)   { $('pe').textContent = 'Enter your 3-digit CVV.'; return; }
  $('pe').textContent = '';
  const btn = $('pbtn'); btn.textContent = 'Processing…'; btn.disabled = true;
  setTimeout(() => {
    $('payform').style.display = 'none';
    $('paysuc').style.display  = 'block';
  }, 1800);
}

function activatePrem() {
  isPremium = true;
  if (SESSION) SESSION.premium = true;
  hidePM();
  $('prb').style.display = 'inline';
  $('payform').style.display = 'block';
  $('paysuc').style.display  = 'none';
  $('pbtn').textContent = '🔒 Pay $1.00 & Unlock Premium';
  $('pbtn').disabled = false;
  ['cn','cnum','cexp','ccvv'].forEach(id => { const e = $(id); if (e) e.value = ''; });
  addIn('🎉 Payment confirmed! Welcome to DeutschChat Premium!\n\nB1 and B2 lessons are now unlocked. Tap B1 or B2 above to begin your advanced journey.\nTIP: Start with B1 Konjunktiv II — it completely changes how naturally you can express yourself!');
}

// Card input formatting
document.addEventListener('DOMContentLoaded', () => {
  const cn = $('cnum');
  if (cn) cn.addEventListener('input', () => {
    let v = cn.value.replace(/\D/g,'').slice(0,16);
    cn.value = v.replace(/(.{4})/g,'$1 ').trim();
  });
  const ce = $('cexp');
  if (ce) ce.addEventListener('input', () => {
    let v = ce.value.replace(/\D/g,'').slice(0,4);
    if (v.length > 2) v = v.slice(0,2) + '/' + v.slice(2);
    ce.value = v;
  });

  buildOtpBoxes('orb', 'or');
  buildOtpBoxes('olb', 'ol');
  setupTopicButtons();
  setupInputBar();
  setupMic();
  updateNet();
});

// ── Enter Chat ───────────────────────────────────────────────
function enterChat() {
  if (SESSION.premium) { isPremium = true; $('prb').style.display = 'inline'; }
  show('s-chat');
  updateNet();
  hist = [];
  $('chat').innerHTML = '';
  addStamp('Today — ' + new Date().toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long' }));
  const fn = SESSION.name.split(' ')[0];
  addIn(`Hallo ${fn}! Welcome to DeutschChat 🇩🇪\n\nI'm Klaus — your AI German tutor, tailored for your ${cap(SESSION.level)} level.\n\n🎙 Tap the mic to speak · 🔊 Tap any phrase card to hear it · Pick a topic above!\nTIP: Use "Repeat after me" on every audio phrase — it's the fastest way to build natural German pronunciation!`);
  renderQR(TOPICS[curTopic].qr);
}

// ── Topics ───────────────────────────────────────────────────
function setupTopicButtons() {
  document.querySelectorAll('.tc').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.pr && !isPremium) { showPM(); return; }
      document.querySelectorAll('.tc').forEach(b => b.classList.remove('on'));
      btn.classList.add('on');
      curTopic = btn.dataset.t;
      hist = [];
      $('chat').innerHTML = '';
      addStamp('Today');
      const fn  = SESSION?.name.split(' ')[0] || '';
      const msg = (TOPIC_INTROS[curTopic] || 'Hallo! Let\'s learn German.').replace('{N}', fn);
      addIn(msg);
      renderQR(TOPICS[curTopic].qr);
    });
  });
}

// ── Reply Parser ─────────────────────────────────────────────
function parseReply(raw) {
  let text = raw, audioHtml = '', grammarHtml = '', tipHtml = '';

  // Extract AUDIO JSON
  const am = raw.match(/AUDIO:\s*(\[[\s\S]*?\])/);
  if (am) {
    try {
      const phrases = JSON.parse(am[1]);
      audioHtml = phrases.map(p => `
        <div class="acard">
          <div class="aword">${p.de}</div>
          <div class="atrans">${p.en}</div>
          <div class="abtns">
            <button class="abtn" onclick="speakPhrase('${p.de.replace(/'/g,"\\'")}',1,this)">&#9654; Native</button>
            <button class="abtn" onclick="speakPhrase('${p.de.replace(/'/g,"\\'")}',0.55,this)">&#10073;&#10073; Slow</button>
            <button class="abtn" onclick="startRAM('${p.de.replace(/'/g,"\\'")}','${p.en.replace(/'/g,"\\'")}')">&#127908; Repeat after me</button>
          </div>
        </div>`).join('');
      text = text.replace(/AUDIO:\s*\[[\s\S]*?\]/, '').trim();
    } catch(e) {}
  }

  // Extract GRAMMAR steps
  const gm = text.match(/GRAMMAR\s*:?\s*([\s\S]+?)(?=TIP:|$)/i);
  if (gm) {
    const sm = [...gm[1].matchAll(/\d+\.\s*(.+?)(?=\d+\.|$)/gs)];
    if (sm.length >= 2) {
      const steps = sm.map(m => {
        const pts = m[1].trim().split(/e\.g\.|Example:/i);
        return { text: pts[0].trim(), ex: (pts[1] || '').trim() };
      });
      const dots = steps.map((_, i) => `<div class="gpd ${i===0?'cur':''}"></div>`).join('');
      const rows = steps.map((s, i) => `
        <div class="gs" id="gs${i}" style="${i>0?'display:none':''}">
          <div class="gn">${i+1}</div>
          <div class="gt">${s.text}${s.ex ? `<br><span class="ge">e.g. ${s.ex}</span>` : ''}
            ${i < steps.length-1
              ? `<br><button class="abtn" style="margin-top:5px;font-size:10px" onclick="nextGS(${i},${steps.length})">Next step &#8594;</button>`
              : `<br><span style="font-size:10.5px;color:var(--g);font-weight:500">&#10003; Lesson complete!</span>`}
          </div>
        </div>`).join('');
      grammarHtml = `<div class="gcard"><div class="gpd-wrap" id="gpd">${dots}</div>${rows}</div>`;
      text = text.replace(/GRAMMAR\s*:?[\s\S]+/i, '').trim();
    }
  }

  // Extract TIP
  const tp = text.match(/TIP:([\s\S]*)/i);
  if (tp) {
    tipHtml = `<div class="tipline"><b>Tip:</b> ${tp[1].trim().replace(/\n/g,'<br>')}</div>`;
    text    = text.replace(/TIP:[\s\S]*/i, '').trim();
  }

  return { text, tipHtml, audioHtml, grammarHtml };
}

// ── Grammar stepper ──────────────────────────────────────────
function nextGS(cur, tot) {
  const c = document.getElementById('gs' + cur);
  const n = document.getElementById('gs' + (cur+1));
  if (c) c.style.display = 'none';
  if (n) n.style.display = 'flex';
  document.querySelectorAll('.gpd').forEach((d, i) => {
    d.className = 'gpd' + (i <= cur+1 ? ' done' : '') + (i === cur+1 && cur+1 < tot-1 ? ' cur' : '');
  });
}

// ── Audio / TTS ──────────────────────────────────────────────
function speakPhrase(text, rate, btn) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  document.querySelectorAll('.abtn.playing').forEach(b => b.classList.remove('playing'));
  if (btn) btn.classList.add('playing');
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'de-DE'; u.rate = rate;
  const voices = window.speechSynthesis.getVoices().filter(v => v.lang.startsWith('de'));
  if (voices.length) u.voice = voices[0];
  u.onend = () => { if (btn) btn.classList.remove('playing'); };
  window.speechSynthesis.speak(u);
}

// ── Repeat-after-me ──────────────────────────────────────────
function startRAM(phrase, translation) {
  if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
    insertRAMCard(phrase, translation, null, 'Speech recognition not supported. Please use Chrome or Edge.');
    return;
  }
  speakPhrase(phrase, 0.8, null);
  setTimeout(() => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new R();
    r.lang = 'de-DE'; r.interimResults = false;
    r.onresult = e => {
      const said = e.results[0][0].transcript.trim().toLowerCase();
      const exp  = phrase.toLowerCase().replace(/[^a-zäöüß\s]/g, '');
      const ok   = similarity(said.replace(/[^a-zäöüß\s]/g,''), exp) > 0.55;
      insertRAMCard(phrase, translation, ok,
        ok ? `✅ Ausgezeichnet! You said: "${said}"`
           : `🔄 Good try! You said: "${said}" — correct phrase: "${phrase}"`);
    };
    r.onerror = () => insertRAMCard(phrase, translation, null, 'Could not hear clearly. Try again in a quiet place.');
    r.start();
    insertRAMCard(phrase, translation, null, '🎙 Listening… Speak now!');
  }, 1800);
}

function insertRAMCard(phrase, translation, ok, msg) {
  document.querySelectorAll('.rcard').forEach(c => c.remove());
  const div = document.createElement('div'); div.className = 'rcard';
  div.innerHTML = `<div style="font-size:11.5px;color:var(--g);font-weight:500;margin-bottom:4px">🎙 Repeat after me</div>
    <div style="font-size:14px;font-weight:600;color:var(--t1);margin-bottom:2px">${phrase}</div>
    <div style="font-size:11px;color:var(--t2);margin-bottom:5px">${translation}</div>
    <div class="rres ${ok===true?'rok':ok===false?'rerr':''}">${msg}</div>`;
  $('chat').appendChild(div); $('chat').scrollTop = 99999;
}

function similarity(a, b) {
  if (!a || !b) return 0;
  const la = a.split(' '), lb = b.split(' ');
  return la.filter(w => lb.some(bw => bw.includes(w) || w.includes(bw))).length / Math.max(la.length, lb.length);
}

// ── Chat rendering ───────────────────────────────────────────
function addStamp(t) {
  const d = document.createElement('div'); d.className = 'stamp'; d.textContent = t;
  $('chat').appendChild(d);
}

function addIn(raw) {
  const { text, tipHtml, audioHtml, grammarHtml } = parseReply(raw);
  const row = document.createElement('div'); row.className = 'row in';
  const b   = document.createElement('div'); b.className   = 'bbl';
  b.innerHTML = text.replace(/\n/g, '<br>') + tipHtml + audioHtml + grammarHtml;
  const t = document.createElement('div'); t.className = 'ts'; t.textContent = ts();
  b.appendChild(t); row.appendChild(b); $('chat').appendChild(row);
  $('chat').scrollTop = 99999;
}

function addOut(text) {
  const row = document.createElement('div'); row.className = 'row out';
  const b   = document.createElement('div'); b.className   = 'bbl';
  b.textContent = text;
  const t = document.createElement('div'); t.className = 'ts';
  t.innerHTML = ts() + '&nbsp;<span class="ck">✓✓</span>';
  b.appendChild(t); row.appendChild(b); $('chat').appendChild(row);
  $('chat').scrollTop = 99999;
}

function showDots() {
  const row = document.createElement('div'); row.className = 'row in'; row.id = 'dots';
  row.innerHTML = '<div class="dotbbl"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>';
  $('chat').appendChild(row); $('chat').scrollTop = 99999;
}
function hideDots() { const d = $('dots'); if (d) d.remove(); }

function renderQR(arr) {
  $('qr').innerHTML = arr.map(q => `<button class="qc">${q}</button>`).join('');
  $('qr').querySelectorAll('.qc').forEach((b, i) => b.addEventListener('click', () => quickSend(arr[i])));
}

// ── Sending ──────────────────────────────────────────────────
function quickSend(txt) { $('inp').value = txt; go(); }

function setupInputBar() {
  $('snd').addEventListener('click', go);
  $('inp').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
  $('inp').addEventListener('input', () => {
    const el = $('inp'); el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 88) + 'px';
  });
}

async function go() {
  const el  = $('inp');
  const txt = el.value.trim(); if (!txt) return;
  $('snd').disabled = true; el.value = ''; el.style.height = 'auto';
  addOut(txt);
  hist.push({ role: 'user', content: txt });
  $('sl').innerHTML = '<span class="odot"></span>Klaus is typing…';
  showDots();

  if (!isOnline) {
    await new Promise(r => setTimeout(r, 500));
    hideDots();
    addIn(OFFLINE_REPLIES[curTopic] || OFFLINE_REPLIES.default);
    $('sl').innerHTML = '<span class="xdot"></span>Klaus · Offline';
    $('snd').disabled = false;
    return;
  }

  const sys = TOPICS[curTopic].sys
    .replace(/{L}/g, SESSION?.level || 'beginner')
    .replace(/{G}/g, SESSION?.goal  || 'fun');

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({ model: MODEL, max_tokens: 1200, system: sys, messages: hist })
    });

    const data  = await response.json();
    const reply = data.content?.[0]?.text || 'Entschuldigung! Something went wrong. Please try again.';
    hist.push({ role: 'assistant', content: reply });
    hideDots(); addIn(reply);
    $('sl').innerHTML = '<span class="odot"></span>Klaus · Online';
  } catch(e) {
    hideDots();
    addIn('Entschuldigung! (Sorry!) Connection issue — please check your API key and try again.');
    $('sl').innerHTML = '<span class="xdot"></span>Klaus · Offline';
    console.error('API error:', e);
  }

  $('snd').disabled = false;
  $('inp').focus();
}

// ── Microphone input ─────────────────────────────────────────
function setupMic() {
  const btn = $('mic');
  if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
    btn.title = 'Speech not supported — try Chrome or Edge';
    return;
  }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  btn.addEventListener('click', () => {
    if (recognition) { recognition.stop(); recognition = null; btn.classList.remove('on'); return; }
    recognition = new R(); recognition.lang = 'de-DE'; recognition.interimResults = false;
    recognition.onstart  = () => btn.classList.add('on');
    recognition.onresult = e  => { $('inp').value = e.results[0][0].transcript; go(); };
    recognition.onend    = () => { btn.classList.remove('on'); recognition = null; };
    recognition.onerror  = () => { btn.classList.remove('on'); recognition = null; };
    recognition.start();
  });
}

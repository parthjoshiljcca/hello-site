// Shared code for the student app, the panel screen and the TV display.
const CONFIG = {
  college: 'L. J. College of Computer Applications, Vastrapur',
  exam: 'Gujarat University · BCA Sem 7 · Project Presentation',
  subject: 'DSC-M-BCA-471P – Full Stack Web Development Project Using ASP.NET Core',
  waitingRoom: 'Room 17',
  panels: {
    1: { lab: 'Lab 18', floor: 'First Floor', floorHi: 'पहली मंज़िल' },
    2: { lab: 'Lab 18', floor: 'First Floor', floorHi: 'पहली मंज़िल' },
    3: { lab: 'Lab 19', floor: 'First Floor', floorHi: 'पहली मंज़िल' },
    4: { lab: 'Lab 19', floor: 'First Floor', floorHi: 'पहली मंज़िल' },
    5: { lab: 'Lab 8', floor: 'Ground Floor', floorHi: 'ग्राउंड फ्लोर' },
  },
  dates: ['09-12-2026', '10-12-2026'],
  slots: { AM: 'Morning · 10:00 AM – 1:00 PM', PM: 'Afternoon · 2:00 PM – 5:00 PM' },
};
const PANEL_IDS = [1, 2, 3, 4, 5];

// ---------- students ----------
let _students = null;
async function loadStudents() {
  if (_students) return _students;
  const r = await fetch('data/students.json', { cache: 'no-cache' });
  _students = await r.json();
  return _students;
}
function studentsFor(all, session, panel) {
  return all.filter((s) => s.date === session.date && s.slot === session.slot && s.panel === Number(panel))
    .sort((a, b) => a.sr - b.sr);
}
function normSeat(v) {
  const d = String(v || '').replace(/\D/g, '');
  return d ? d.slice(-4).padStart(4, '0') : '';
}

// ---------- session (date + slot) ----------
function todayStr() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}
function autoSession() {
  const now = new Date();
  const t = todayStr();
  const date = CONFIG.dates.includes(t) ? t : CONFIG.dates[0];
  const mins = now.getHours() * 60 + now.getMinutes();
  return { date, slot: mins < 13 * 60 + 30 ? 'AM' : 'PM' };
}
function getSession(storeKey) {
  const p = new URLSearchParams(location.search);
  if (p.get('date') && p.get('slot')) return { date: p.get('date'), slot: p.get('slot').toUpperCase() };
  try {
    const s = JSON.parse(localStorage.getItem(storeKey));
    // a saved manual choice only counts for the same calendar day
    if (s && s.savedOn === todayStr()) return { date: s.date, slot: s.slot };
  } catch {}
  return autoSession();
}
function saveSession(storeKey, session) {
  localStorage.setItem(storeKey, JSON.stringify({ ...session, savedOn: todayStr() }));
}
const sessionKey = (s) => `${s.date}|${s.slot}`;
function sessionLabel(s) { return `${s.date} · ${s.slot === 'AM' ? 'Morning' : 'Afternoon'}`; }
function fillSessionSelect(sel, session) {
  sel.innerHTML = '';
  for (const d of CONFIG.dates) for (const sl of ['AM', 'PM']) {
    const o = document.createElement('option');
    o.value = `${d}|${sl}`; o.textContent = sessionLabel({ date: d, slot: sl });
    if (d === session.date && sl === session.slot) o.selected = true;
    sel.appendChild(o);
  }
}

// ---------- server config ----------
let _cfg = null;
async function serverConfig() {
  if (_cfg) return _cfg;
  try {
    const r = await fetch('api/config', { cache: 'no-store' });
    _cfg = r.ok ? await r.json() : { ably: false };
  } catch { _cfg = { ably: false }; }
  return _cfg;
}

// ---------- realtime bus ----------
// Uses Ably when ABLY_API_KEY is configured; otherwise falls back to BroadcastChannel,
// which only links tabs of the same browser (good for a quick demo/test on one computer).
function loadScript(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail;
    document.head.appendChild(s);
  });
}

async function createBus({ role, panel, pin }) {
  const cfg = await serverConfig();
  const statusCbs = [];
  const setStatus = (st) => statusCbs.forEach((cb) => cb(st));

  if (cfg.ably) {
    await loadScript('https://cdn.ably.com/lib/ably.min-2.js');
    const params = { role, panel: panel || '', pin: pin || '' };
    const used = new Set();
    const client = new Ably.Realtime({ authUrl: 'api/ably-token', authParams: params, authMethod: 'GET' });
    client.connection.on((ch) => setStatus(ch.current));
    return {
      mode: 'ably',
      sleep() { client.connection.close(); },
      wake() {
        if (client.connection.state === 'connected') return;
        client.connection.connect();
        client.connection.once('connected', () => used.forEach((c) => client.channels.get(c).attach().catch(() => {})));
      },
      onStatus(cb) { statusCbs.push(cb); cb(client.connection.state); },
      subscribe(channel, name, cb, rewind) {
        const ch = client.channels.get(channel, rewind ? { params: { rewind: '1' } } : {});
        used.add(channel);
        ch.subscribe(name, (m) => cb(m.data));
      },
      publish(channel, name, data) {
        return client.channels.get(channel).publish(name, data).catch((e) => console.warn('publish failed', e));
      },
    };
  }

  // ---- local fallback ----
  const chans = {};
  const get = (c) => (chans[c] ||= new BroadcastChannel('eq:' + c));
  return {
    mode: 'local',
    sleep() {}, wake() {},
    onStatus(cb) { statusCbs.push(cb); cb('connected'); },
    subscribe(channel, name, cb, rewind) {
      get(channel).addEventListener('message', (e) => { if (e.data.name === name) cb(e.data.data); });
      if (rewind) {
        const last = localStorage.getItem(`eq:last:${channel}:${name}`);
        if (last) setTimeout(() => cb(JSON.parse(last)), 0);
      }
    },
    publish(channel, name, data) {
      localStorage.setItem(`eq:last:${channel}:${name}`, JSON.stringify(data));
      get(channel).postMessage({ name, data });
      return Promise.resolve();
    },
  };
}

// ---------- sound / speech ----------
let _ac = null;
function unlockAudio() {
  try {
    _ac ||= new (window.AudioContext || window.webkitAudioContext)();
    if (_ac.state === 'suspended') _ac.resume();
  } catch {}
}
function beep(pattern = [[880, 0.18], [0, 0.08], [1175, 0.18], [0, 0.08], [1568, 0.35]], vol = 0.5) {
  if (!_ac) return;
  let t = _ac.currentTime + 0.02;
  for (const [f, d] of pattern) {
    if (f) {
      const o = _ac.createOscillator(), g = _ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(_ac.destination); o.start(t); o.stop(t + d + 0.02);
    }
    t += d;
  }
}
const chime = () => beep([[659, 0.3], [0, 0.05], [523, 0.3], [0, 0.05], [784, 0.6]], 0.6);

function seatWords(seat) { return String(seat).replace(/^0+/, '').split('').join(' '); }
function speak(text, lang = 'en-IN') {
  return new Promise((done) => {
    if (!('speechSynthesis' in window)) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.9;
    const v = speechSynthesis.getVoices().find((x) => x.lang === lang) ||
      speechSynthesis.getVoices().find((x) => x.lang.startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    u.onend = done; u.onerror = done;
    speechSynthesis.speak(u);
    setTimeout(done, 15000);
  });
}

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function titleCase(n) { return String(n).toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()); }

async function keepAwake() {
  try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch {}
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible') { try { await navigator.wakeLock.request('screen'); } catch {} }
  });
}

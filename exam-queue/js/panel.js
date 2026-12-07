// Panel screen: examiner calls students one by one. This device is the source of truth for its queue.
(() => {
  const $ = (id) => document.getElementById(id);
  const LOGIN_KEY = 'eq:login';
  let login = null;          // { panel, pin }
  let session = null;        // { date, slot }
  let students = [];         // students of this panel + session
  let state = null;          // { list: [{seat, st, t}], current, calledAt }
  let subs = {};             // seat -> push subscription
  let seen = {};             // seat -> last time the student's app checked in
  let warned = {};           // seat -> true once "you are next" was pushed
  let bus = null;
  let busy = false;

  const P = () => CONFIG.panels[login.panel];
  const k = (what) => `eq:${what}:${sessionKey(session)}:${login.panel}`;
  const byName = (seat) => students.find((s) => s.seat === seat);

  // ---------- login ----------
  function showLogin() {
    $('mainView').classList.add('hidden');
    $('loginView').classList.remove('hidden');
    $('loginPanel').innerHTML = PANEL_IDS.map((p) =>
      `<option value="${p}">Panel ${p} – ${CONFIG.panels[p].lab} (${CONFIG.panels[p].floor})</option>`).join('');
    const q = new URLSearchParams(location.search).get('panel');
    if (q) $('loginPanel').value = q;
  }
  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const panel = Number($('loginPanel').value), pin = $('loginPin').value.trim();
    $('loginErr').textContent = '';
    try {
      const r = await fetch('api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ panel, pin }) });
      if (!r.ok) { $('loginErr').textContent = r.status === 401 ? 'Galat PIN' : 'Server error'; return; }
    } catch { $('loginErr').textContent = 'Server se connect nahi ho paya'; return; }
    login = { panel, pin };
    localStorage.setItem(LOGIN_KEY, JSON.stringify(login));
    start();
  });
  $('logoutBtn').onclick = () => {
    if (!confirm('Logout karein? (Queue is device par save rahegi)')) return;
    localStorage.removeItem(LOGIN_KEY); location.reload();
  };

  // ---------- storage ----------
  function loadState() {
    students = studentsFor(window._all, session, login.panel);
    try { state = JSON.parse(localStorage.getItem(k('state'))); } catch { state = null; }
    if (!state || !Array.isArray(state.list)) state = { list: [], current: null, calledAt: null };
    // make sure every student of this slot is in the list (keeps saved progress)
    const have = new Set(state.list.map((x) => x.seat));
    for (const s of students) if (!have.has(s.seat)) state.list.push({ seat: s.seat, st: 'wait', t: null });
    const order = Object.fromEntries(students.map((s) => [s.seat, s.sr]));
    state.list = state.list.filter((x) => order[x.seat]).sort((a, b) => order[a.seat] - order[b.seat]);
    try { subs = JSON.parse(localStorage.getItem(k('subs'))) || {}; } catch { subs = {}; }
    try { warned = JSON.parse(localStorage.getItem(k('warned'))) || {}; } catch { warned = {}; }
    seen = {};
  }
  function save() {
    localStorage.setItem(k('state'), JSON.stringify(state));
    localStorage.setItem(k('subs'), JSON.stringify(subs));
    localStorage.setItem(k('warned'), JSON.stringify(warned));
  }

  // ---------- realtime ----------
  function snapshot() {
    return {
      panel: login.panel, session, ts: Date.now(),
      current: state.current, calledAt: state.calledAt,
      list: state.list.map((x) => [x.seat, x.st]),
      push: Object.keys(subs),
    };
  }
  function publishState() { if (bus) bus.publish(`panel:${login.panel}`, 'state', snapshot()); }
  let pubTimer = null;
  const publishSoon = () => { clearTimeout(pubTimer); pubTimer = setTimeout(publishState, 800); };

  function onReg(m) {
    if (!m || !m.seat || !m.session || sessionKey(m.session) !== sessionKey(session)) return;
    if (!state.list.some((x) => x.seat === m.seat)) return;
    seen[m.seat] = Date.now();
    if (m.sub && m.sub.endpoint) {
      const changed = JSON.stringify(subs[m.seat]) !== JSON.stringify(m.sub);
      subs[m.seat] = m.sub;
      if (changed) save();
    }
    render(); publishSoon();
  }

  async function push(seat, payload) {
    const sub = subs[seat];
    if (!sub) return;
    try {
      const r = await fetch('api/push', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ panel: login.panel, pin: login.pin, sub, payload }),
      });
      if (r.status === 410) { delete subs[seat]; save(); render(); publishSoon(); }
    } catch (e) { console.warn('push failed', e); }
  }

  // ---------- actions ----------
  const item = (seat) => state.list.find((x) => x.seat === seat);
  const nextWaiting = (exclude) => state.list.find((x) => x.st === 'wait' && x.seat !== exclude);

  function callSeat(seat, { recall = false, prevStatus = 'done' } = {}) {
    if (!recall && state.current && state.current !== seat) {
      const prev = item(state.current);
      if (prev && prev.st === 'called') prev.st = prevStatus;
    }
    const it = item(seat);
    it.st = 'called'; it.t = it.t || Date.now();
    state.current = seat; state.calledAt = Date.now();
    save(); render(); publishState();

    const s = byName(seat), p = P();
    bus.publish(`panel:${login.panel}`, 'call', {
      panel: login.panel, session, seat, name: s.name, lab: p.lab, floor: p.floor, recall, ts: Date.now(), calledAt: state.calledAt,
    });
    push(seat, {
      kind: 'call', title: `🔔 Aapki baari! Panel ${login.panel}`,
      body: `Seat ${seat} – turant ${p.lab} (${p.floor}) pahunchiye.`, tag: `call-${seat}`,
    });
    if (!recall) {
      const nx = nextWaiting(seat);
      if (nx && !warned[nx.seat] && subs[nx.seat]) {
        warned[nx.seat] = true; save();
        push(nx.seat, {
          kind: 'soon', title: `⏳ Aap next ho – Panel ${login.panel}`,
          body: `Seat ${nx.seat}: tayyar rahiye, agla number aapka hai (${p.lab}, ${p.floor}).`, tag: `soon-${nx.seat}`,
        });
      }
    }
  }

  function guard(fn) {
    return (...a) => {
      if (busy) return;
      busy = true; setButtons(); fn(...a);
      setTimeout(() => { busy = false; setButtons(); }, 2000);
    };
  }
  const callNext = guard((prevStatus = 'done') => {
    const nx = nextWaiting();
    if (!nx) {
      if (state.current) { const c = item(state.current); if (c.st === 'called') c.st = prevStatus; state.current = null; save(); render(); publishState(); }
      alert('Koi waiting student nahi bacha. Absent students ko row se dobara call kar sakte hain.');
      return;
    }
    callSeat(nx.seat, { prevStatus });
  });
  $('nextBtn').onclick = () => callNext('done');
  $('absentNextBtn').onclick = () => { if (state.current) callNext('absent'); };
  $('recallBtn').onclick = guard(() => { if (state.current) callSeat(state.current, { recall: true }); });

  $('tbody').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const seat = b.dataset.seat, act = b.dataset.act, it = item(seat);
    if (act === 'call') {
      if (busy) return;
      if (it.st === 'done' && !confirm(`Seat ${seat} pehle hi Done hai. Phir se call karein?`)) return;
      guard(() => callSeat(seat))();
      return;
    }
    if (act === 'done') it.st = 'done';
    if (act === 'absent') it.st = 'absent';
    if (act === 'reset') it.st = 'wait';
    if (state.current === seat && act !== 'call') state.current = null;
    save(); render(); publishState();
  });

  $('csvBtn').onclick = () => {
    const label = { wait: 'Not called', called: 'Present (in progress)', done: 'Present', absent: 'Absent' };
    const rows = [['Sr', 'Seat No', 'Name', 'Status', 'First called at']];
    for (const x of state.list) {
      const s = byName(x.seat);
      rows.push([s.sr, x.seat, s.name, label[x.st], x.t ? new Date(x.t).toLocaleTimeString() : '']);
    }
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `Panel${login.panel}_${session.date}_${session.slot}_attendance.csv`;
    a.click();
  };

  $('sessionSel').onchange = () => {
    const [date, slot] = $('sessionSel').value.split('|');
    session = { date, slot };
    saveSession('eq:panel-session', session);
    loadState(); render(); publishState();
  };

  // ---------- render ----------
  function setButtons() {
    const hasWait = !!nextWaiting();
    $('nextBtn').disabled = busy || (!hasWait && !state.current);
    $('recallBtn').disabled = busy || !state.current;
    $('absentNextBtn').disabled = busy || !state.current;
  }
  function render() {
    const p = P();
    document.title = `Panel ${login.panel} – Exam Calling`;
    $('hdrTitle').textContent = `Panel ${login.panel}`;
    $('hdrLab').textContent = `${p.lab} · ${p.floor}`;
    const cur = state.current && byName(state.current);
    $('curSeat').textContent = cur ? cur.seat : '—';
    $('curName').textContent = cur ? cur.name : 'Koi call nahi hua';
    $('curMeta').textContent = cur && state.calledAt ? `Called at ${new Date(state.calledAt).toLocaleTimeString()}` : '';

    const c = { wait: 0, called: 0, done: 0, absent: 0 };
    state.list.forEach((x) => c[x.st]++);
    $('stats').innerHTML = `<span class="chip">Total ${state.list.length}</span><span class="chip wait">Waiting ${c.wait}</span>
      <span class="chip done">Done ${c.done}</span><span class="chip absent">Absent ${c.absent}</span>
      <span class="chip" title="Students jinke phone par alert on hai">📱 ${Object.keys(subs).length}</span>`;

    const now = Date.now();
    $('tbody').innerHTML = state.list.map((x) => {
      const s = byName(x.seat);
      const phone = subs[x.seat] ? '🔔' : (seen[x.seat] && now - seen[x.seat] < 5 * 60e3 ? '👀' : '');
      const btns = [];
      if (x.st !== 'called') btns.push(`<button class="primary" data-act="call" data-seat="${x.seat}">Call</button>`);
      if (x.st === 'called') btns.push(`<button class="ok" data-act="done" data-seat="${x.seat}">Done</button>`);
      if (x.st === 'wait' || x.st === 'called') btns.push(`<button class="ghost" data-act="absent" data-seat="${x.seat}">Absent</button>`);
      if (x.st === 'done' || x.st === 'absent') btns.push(`<button class="ghost" data-act="reset" data-seat="${x.seat}" title="Wapas waiting">↩</button>`);
      const lbl = { wait: 'Waiting', called: 'Called', done: 'Done', absent: 'Absent' }[x.st];
      return `<tr class="is-${x.st}"><td>${s.sr}</td><td><b>${x.seat}</b></td><td>${esc(s.name)}</td>
        <td><span class="chip ${x.st}">${lbl}</span></td><td class="hide-sm">${phone}</td><td class="acts">${btns.join('')}</td></tr>`;
    }).join('') || `<tr><td colspan="6" class="muted">Is date/slot me Panel ${login.panel} ke koi students nahi mile.</td></tr>`;
    setButtons();
  }

  // ---------- start ----------
  async function start() {
    $('loginView').classList.add('hidden');
    $('mainView').classList.remove('hidden');
    window._all = await loadStudents();
    session = getSession('eq:panel-session');
    fillSessionSelect($('sessionSel'), session);
    loadState(); render();

    const cfg = await serverConfig();
    const warn = [];
    if (!cfg.ably) warn.push('Live server (Ably) set nahi hai – abhi sirf isi browser ke tabs me demo chalega.');
    if (!cfg.vapidPublicKey) warn.push('VAPID keys set nahi hain – phone notification nahi jayenge.');
    if (cfg.defaultPins) warn.push('Default PIN chal rahe hain – Vercel me PANEL_PINS set kijiye.');
    if (warn.length) { $('warnBanner').innerHTML = warn.map(esc).join('<br>'); $('warnBanner').classList.remove('hidden'); }

    try {
      bus = await createBus({ role: 'panel', panel: login.panel, pin: login.pin });
    } catch (e) {
      $('connTxt').textContent = 'offline'; $('connDot').className = 'dot off';
      alert('Live connection start nahi hua. Page refresh kijiye.'); return;
    }
    bus.onStatus((st) => {
      const on = st === 'connected';
      $('connDot').className = 'dot ' + (on ? 'on' : 'off');
      $('connTxt').textContent = on ? 'Live' : st;
      if (on) publishState();
      if (st === 'failed' && !login._failed) { login._failed = true; alert('Live login fail hua (PIN check kijiye). Logout karke dobara login kijiye.'); }
    });
    bus.subscribe(`reg:${login.panel}`, 'reg', onReg);
    publishState();
    setInterval(publishState, 45000);   // heartbeat so newly opened screens get the state
    setInterval(render, 60000);
    keepAwake();
  }

  try { login = JSON.parse(localStorage.getItem(LOGIN_KEY)); } catch {}
  if (login && login.panel) start(); else showLogin();
})();

// TV display for the waiting room: shows all 5 panels and announces each call.
(() => {
  const $ = (id) => document.getElementById(id);
  let all = [], session = null;
  const states = {};          // panel -> last state message
  const queue = [];           // pending announcements
  let speaking = false;
  let started = false;

  const studentUrl = new URL('./', location.href).href;
  $('url').textContent = studentUrl;
  $('room').textContent = CONFIG.waitingRoom;
  try {
    const qr = qrcode(0, 'M'); qr.addData(studentUrl); qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { $('qr').classList.add('hidden'); }

  $('langSel').value = localStorage.getItem('eq:tv-lang') || 'both';
  $('langSel').onchange = () => localStorage.setItem('eq:tv-lang', $('langSel').value);

  setInterval(() => { $('clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, 1000);

  const byPanel = (p) => studentsFor(all, session, p);
  const nameOf = (seat) => (all.find((s) => s.seat === seat) || {}).name || '';

  function render() {
    $('sub').textContent = `${CONFIG.college} · ${sessionLabel(session)}`;
    $('grid').innerHTML = PANEL_IDS.map((p) => {
      const c = CONFIG.panels[p];
      const st = states[p] && sessionKey(states[p].session) === sessionKey(session) ? states[p] : null;
      const total = byPanel(p).length;
      let seat = '—', name = '', next = '', done = 0, warn = '';
      if (st) {
        if (st.current) { seat = st.current; name = nameOf(st.current); }
        next = st.list.filter(([, s]) => s === 'wait').slice(0, 3).map(([s]) => `<b>${s}</b>`).join('');
        done = st.list.filter(([, s]) => s === 'done' || s === 'absent').length;
        if (Date.now() - st.ts > 150000) warn = '⚠ Panel connection check karein';
      } else {
        name = '<span style="color:var(--muted)">Abhi shuru nahi hua</span>';
      }
      return `<section class="p ${warn ? 'stale' : ''}" id="p${p}">
        <div class="hd"><span class="pn">Panel ${p}</span><span class="lab">${c.lab} · ${c.floor}</span></div>
        <div class="lbl">NOW CALLING</div>
        <div class="seat">${seat}</div>
        <div class="name">${name.startsWith('<') ? name : esc(titleCase(name))}</div>
        <div class="next">${next ? 'Next: ' + next : ''}</div>
        <div class="bar"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div>
        <div class="prog">${done}/${total} complete ${warn ? `<span class="warn">${warn}</span>` : ''}</div>
      </section>`;
    }).join('');
  }

  function onState(m) {
    if (!m || !m.panel) return;
    const prev = states[m.panel];
    if (prev && prev.ts > m.ts) return;
    states[m.panel] = m;
    render();
  }

  function onCall(m) {
    if (!m || sessionKey(m.session) !== sessionKey(session)) return;
    if (Date.now() - m.ts > 60000) return;   // ignore very old events
    queue.push(m);
    runQueue();
  }

  async function announce(m) {
    const c = CONFIG.panels[m.panel];
    $('aSeat').textContent = m.seat;
    $('aName').textContent = titleCase(m.name);
    $('aWhere').textContent = `➜ Panel ${m.panel} · ${c.lab} · ${c.floor}`;
    $('announce').classList.remove('hidden');
    const card = $('p' + m.panel);
    if (card) card.classList.add('flash');

    chime();
    await new Promise((r) => setTimeout(r, 1700));
    const lang = $('langSel').value;
    const en = `Seat number ${seatWords(m.seat)}, ${titleCase(m.name)}. Please go to ${c.lab}, ${c.floor}, Panel ${m.panel}.`;
    const hi = `सीट नंबर ${seatWords(m.seat)}, कृपया ${c.lab.replace('Lab', 'लैब')}, ${c.floorHi}, पैनल ${m.panel} पर पहुँचिए।`;
    if (lang === 'en' || lang === 'both') await speak(en, 'en-IN');
    if (lang === 'hi' || lang === 'both') await speak(hi, 'hi-IN');
    if (lang === 'off') await new Promise((r) => setTimeout(r, 4000));
    await new Promise((r) => setTimeout(r, 1500));

    $('announce').classList.add('hidden');
    setTimeout(() => { const el = $('p' + m.panel); if (el) el.classList.remove('flash'); }, 5000);
  }

  async function runQueue() {
    if (speaking || !started) return;
    speaking = true;
    while (queue.length) await announce(queue.shift());
    speaking = false;
  }

  $('startBtn').onclick = () => {
    unlockAudio();
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
    $('start').classList.add('hidden');
    started = true;
    try { document.documentElement.requestFullscreen(); } catch {}
    keepAwake();
    runQueue();
  };
  $('fsBtn').onclick = () => { try { document.documentElement.requestFullscreen(); } catch {} };
  $('testBtn').onclick = () => {
    unlockAudio();
    const s = byPanel(3)[0] || all[0];
    queue.push({ panel: s.panel, seat: s.seat, name: s.name, session, ts: Date.now() });
    runQueue();
  };
  $('sessionSel').onchange = () => {
    const [date, slot] = $('sessionSel').value.split('|');
    session = { date, slot }; saveSession('eq:tv-session', session); render();
  };

  (async () => {
    all = await loadStudents();
    session = getSession('eq:tv-session');
    fillSessionSelect($('sessionSel'), session);
    render();
    // follow the clock: switch to the afternoon slot automatically unless chosen manually
    setInterval(() => {
      try { if (JSON.parse(localStorage.getItem('eq:tv-session')).savedOn === todayStr()) return; } catch {}
      const a = autoSession();
      if (sessionKey(a) !== sessionKey(session)) { session = a; fillSessionSelect($('sessionSel'), session); render(); }
    }, 60000);
    setInterval(render, 30000);

    const bus = await createBus({ role: 'viewer' });
    bus.onStatus((st) => { $('conn').textContent = st === 'connected' ? '● Live' : '○ ' + st; $('conn').style.color = st === 'connected' ? '#4ade80' : '#f87171'; });
    for (const p of PANEL_IDS) {
      bus.subscribe(`panel:${p}`, 'state', onState, true);
      bus.subscribe(`panel:${p}`, 'call', onCall);
    }
  })();
})();

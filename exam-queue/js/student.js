// Student PWA: shows the student's place in the queue and rings when they are called.
(() => {
  const $ = (id) => document.getElementById(id);
  const SEAT_KEY = 'eq:my-seat';
  let all = [], me = null, bus = null, panelState = null, sub = null;
  let alarmTimer = null;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const mySession = () => ({ date: me.date, slot: me.slot });
  const P = () => CONFIG.panels[me.panel];

  // ---------- service worker ----------
  let swReg = null;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then((r) => { swReg = r; refreshAlertUi(); }).catch(() => {});
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'push' && e.data.data && e.data.data.kind === 'call') showAlarm();
    });
  }

  // ---------- seat selection ----------
  $('seatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const seat = normSeat($('seatIn').value);
    const s = all.find((x) => x.seat === seat);
    if (!s) { $('seatErr').textContent = `Seat No. ${seat || ''} list me nahi mila. Dobara check kijiye.`; return; }
    localStorage.setItem(SEAT_KEY, seat);
    unlockAudio();
    location.reload();
  });
  $('changeBtn').onclick = () => {
    if (!confirm('Seat No. badalna hai?')) return;
    localStorage.removeItem(SEAT_KEY); location.reload();
  };

  // ---------- status ----------
  function render() {
    const p = P();
    $('info').innerHTML = `
      <span class="muted">Naam</span><b>${esc(me.name)}</b>
      <span class="muted">Seat No.</span><b>${me.seat}</b>
      <span class="muted">Date</span><b>${me.date}</b>
      <span class="muted">Slot</span><b>${CONFIG.slots[me.slot]}</b>
      <span class="muted">Panel</span><b>Panel ${me.panel} · ${p.lab} · ${p.floor}</b>
      <span class="muted">Wait kahan</span><b>${CONFIG.waitingRoom}</b>`;

    const card = $('statusCard');
    const set = (cls, title, big, subHtml) => {
      card.className = 'card hero ' + cls;
      $('stTitle').textContent = title; $('stBig').textContent = big; $('stSub').innerHTML = subHtml;
    };

    if (me.date !== todayStr() && CONFIG.dates.includes(todayStr())) {
      return set('status-wait', 'Aapka exam aaj nahi hai', me.date, `${CONFIG.slots[me.slot]}<br>Panel ${me.panel} · ${p.lab}`);
    }
    const st = panelState && sessionKey(panelState.session) === sessionKey(mySession()) ? panelState : null;
    if (!st) {
      return set('status-wait', 'Panel abhi shuru nahi hua', '⏳',
        `${esc(CONFIG.waitingRoom)} me wait kijiye.<br><span class="small muted">Calling shuru hote hi yahan update aayega.</span>`);
    }
    const idx = st.list.findIndex(([s]) => s === me.seat);
    const mine = idx >= 0 ? st.list[idx][1] : 'wait';
    const nowTxt = st.current ? `Abhi chal raha: <b>Seat ${st.current}</b>` : '';

    if (mine === 'called') {
      set('status-soon', 'AAPKO BULAYA GAYA HAI', `➜ ${p.lab}`, `<b>${p.floor} · Panel ${me.panel}</b><br>Turant pahunchiye!`);
      if (st.current === me.seat && st.calledAt && String(st.calledAt) !== localStorage.getItem('eq:acked')) showAlarm(st.calledAt);
      return;
    }
    if (mine === 'done') return set('status-done', 'Presentation complete', '✅', 'All the best! 🎉');
    if (mine === 'absent') {
      return set('status-absent', 'Aapko ABSENT mark kiya gaya', '❗',
        `Turant <b>Panel ${me.panel} (${p.lab}, ${p.floor})</b> par jaakar examiner se miliye.`);
    }
    const ahead = st.list.slice(0, Math.max(idx, 0)).filter(([, s]) => s === 'wait').length;
    if (ahead === 0) return set('status-soon', 'Aap NEXT ho!', 'Tayyar rahiye', `${nowTxt}<br>${p.lab} · ${p.floor} ke paas pahunch jaiye.`);
    set('status-wait', 'Aapse pehle', String(ahead), `student${ahead > 1 ? 's' : ''} waiting<br>${nowTxt}`);
  }

  // ---------- alarm ----------
  function showAlarm(calledAt) {
    const p = P();
    $('alarmSeat').textContent = `Seat ${me.seat} · ${me.name}`;
    $('alarmWhere').textContent = `${p.lab} · ${p.floor} · Panel ${me.panel}`;
    $('alarm').dataset.calledAt = calledAt || (panelState && panelState.calledAt) || '';
    if (!$('alarm').classList.contains('hidden')) return;
    $('alarm').classList.remove('hidden');
    const ring = () => { beep(undefined, 0.8); if (navigator.vibrate) navigator.vibrate([600, 250, 600, 250, 900]); };
    ring(); alarmTimer = setInterval(ring, 2500);
    setTimeout(() => { if (alarmTimer) ack(); }, 90000);
  }
  function stopAlarm() {
    clearInterval(alarmTimer); alarmTimer = null;
    if (navigator.vibrate) navigator.vibrate(0);
    $('alarm').classList.add('hidden');
  }
  function ack() {
    if ($('alarm').dataset.calledAt) localStorage.setItem('eq:acked', $('alarm').dataset.calledAt);
    stopAlarm();
  }
  $('ackBtn').onclick = ack;

  // ---------- push alerts ----------
  function b64ToBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
  async function currentSub() {
    if (!swReg || !('PushManager' in window)) return null;
    try { return await swReg.pushManager.getSubscription(); } catch { return null; }
  }
  async function refreshAlertUi() {
    sub = await currentSub();
    const cfg = await serverConfig();
    const confirmed = sub && panelState && (panelState.push || []).includes(me && me.seat);
    if (sub) {
      $('alertBtn').classList.add('hidden');
      $('alertTxt').innerHTML = confirmed ? '✅ Alert ON – panel se connected.' : '✅ Alert ON. Panel start hote hi connect ho jayega.';
    } else if (!cfg.vapidPublicKey || !('PushManager' in window)) {
      $('alertTxt').textContent = 'Is phone par background notification available nahi hai – ye page khula rakhiye, baari aane par yahi bajega.';
      $('alertBtn').textContent = '🔊 Sound test';
    }
    $('iosHint').classList.toggle('hidden', !(isIOS && !standalone && !sub));
  }
  $('alertBtn').onclick = async () => {
    unlockAudio(); beep();
    if (navigator.vibrate) navigator.vibrate(200);
    const cfg = await serverConfig();
    if (!cfg.vapidPublicKey || !swReg || !('PushManager' in window)) return refreshAlertUi();
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { alert('Notification allow nahi kiya. Browser settings me allow kijiye, ya page khula rakhiye.'); return; }
      sub = await swReg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(cfg.vapidPublicKey) });
      register();
    } catch (e) { alert('Alert chalu nahi ho paya: ' + e.message); }
    refreshAlertUi();
  };

  function register() {
    if (!bus || !me) return;
    bus.publish(`reg:${me.panel}`, 'reg', { seat: me.seat, session: mySession(), sub: sub ? sub.toJSON() : null, ts: Date.now() });
  }

  // ---------- start ----------
  (async () => {
    all = await loadStudents();
    const seat = localStorage.getItem(SEAT_KEY) || normSeat(new URLSearchParams(location.search).get('seat'));
    me = seat && all.find((x) => x.seat === seat);
    if (!me) { $('seatForm').classList.remove('hidden'); $('seatIn').focus(); return; }
    localStorage.setItem(SEAT_KEY, me.seat);
    $('mainView').classList.remove('hidden');
    document.addEventListener('pointerdown', unlockAudio, { once: true });
    render(); refreshAlertUi();

    bus = await createBus({ role: 'student' });
    bus.onStatus((st) => {
      const on = st === 'connected';
      $('connDot').className = 'dot ' + (on ? 'on' : 'off');
      $('connTxt').textContent = on ? 'Live' : (st === 'closed' ? '' : st);
      if (on) register();
    });
    bus.subscribe(`panel:${me.panel}`, 'state', (m) => {
      if (panelState && m.ts < panelState.ts) return;
      const wasConfirmed = panelState && (panelState.push || []).includes(me.seat);
      panelState = m; render();
      if (!wasConfirmed) refreshAlertUi();
    }, true);
    bus.subscribe(`panel:${me.panel}`, 'call', (m) => {
      if (m.seat === me.seat && sessionKey(m.session) === sessionKey(mySession()) && Date.now() - m.ts < 120000 &&
        String(m.calledAt) !== localStorage.getItem('eq:acked')) showAlarm(m.calledAt);
    });
    setInterval(register, 60000);

    // save connections while the phone is locked; push notification covers that time
    let sleepTimer = null;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') sleepTimer = setTimeout(() => bus.sleep(), 60000);
      else { clearTimeout(sleepTimer); bus.wake(); }
    });
  })();
})();

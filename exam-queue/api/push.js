// Sends a Web Push notification to one student's phone. Only a logged-in panel (PIN) can call it.
const webpush = require('web-push');
const { checkPin, readBody, send } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  const { panel, pin, sub, payload } = await readBody(req);
  if (!checkPin(panel, pin)) return send(res, 401, { ok: false, error: 'Galat PIN' });

  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return send(res, 503, { ok: false, error: 'VAPID keys not set' });
  if (!sub || !sub.endpoint) return send(res, 400, { ok: false, error: 'No subscription' });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', pub, priv);
  try {
    await webpush.sendNotification(sub, JSON.stringify(payload || {}), { TTL: 600, urgency: 'high' });
    send(res, 200, { ok: true });
  } catch (e) {
    const gone = e.statusCode === 404 || e.statusCode === 410;
    send(res, gone ? 410 : 502, { ok: false, gone, error: String(e.body || e.message || e) });
  }
};

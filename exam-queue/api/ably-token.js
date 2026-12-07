// Issues short-lived Ably token requests so the API key never reaches the browser.
// Panel devices (valid PIN) may publish on their own panel channel.
// Everyone else (students, TV) may only listen, and students may register on reg:<n>.
const Ably = require('ably');
const { checkPin, send } = require('./_lib');

module.exports = async (req, res) => {
  const key = process.env.ABLY_API_KEY;
  if (!key) return send(res, 503, { error: 'ABLY_API_KEY not set' });

  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams);
  const role = q.role || 'viewer';
  const panel = String(q.panel || '');
  let capability;

  if (role === 'panel') {
    if (!checkPin(panel, q.pin)) return send(res, 401, { error: 'Galat PIN' });
    capability = {
      [`panel:${panel}`]: ['publish', 'subscribe', 'history'],
      [`reg:${panel}`]: ['subscribe'],
      'panel:*': ['subscribe'],
    };
  } else if (role === 'student') {
    capability = { 'panel:*': ['subscribe', 'history'], 'reg:*': ['publish'] };
  } else {
    capability = { 'panel:*': ['subscribe', 'history'] };
  }

  try {
    const rest = new Ably.Rest({ key });
    const tokenRequest = await rest.auth.createTokenRequest({
      clientId: `${role}-${panel || 'x'}-${Math.random().toString(36).slice(2, 8)}`,
      capability: JSON.stringify(capability),
      ttl: 6 * 60 * 60 * 1000,
    });
    send(res, 200, tokenRequest);
  } catch (e) {
    send(res, 500, { error: String(e.message || e) });
  }
};

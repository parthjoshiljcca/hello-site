// Shared helpers for the Vercel functions (files starting with "_" are not routes).
const DEFAULT_PINS = { 1: '1111', 2: '2222', 3: '3333', 4: '4444', 5: '5555' };

// PANEL_PINS env format: "1:4821,2:9134,3:5521,4:7710,5:3368"
function getPins() {
  const raw = process.env.PANEL_PINS;
  if (!raw) return { pins: DEFAULT_PINS, isDefault: true };
  const pins = {};
  raw.split(',').forEach((pair) => {
    const [p, pin] = pair.split(':').map((s) => (s || '').trim());
    if (p && pin) pins[p] = pin;
  });
  return { pins, isDefault: false };
}

function checkPin(panel, pin) {
  const { pins } = getPins();
  return !!panel && !!pin && pins[String(panel)] === String(pin);
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

module.exports = { getPins, checkPin, readBody, send };

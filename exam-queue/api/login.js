const { checkPin, readBody, send } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  const { panel, pin } = await readBody(req);
  if (!checkPin(panel, pin)) return send(res, 401, { ok: false, error: 'Galat PIN' });
  send(res, 200, { ok: true });
};

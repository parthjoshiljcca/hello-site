const { getPins, send } = require('./_lib');

module.exports = (req, res) => {
  send(res, 200, {
    ably: !!process.env.ABLY_API_KEY,
    vapidPublicKey: process.env.VAPID_PUBLIC_KEY || null,
    defaultPins: getPins().isDefault,
  });
};

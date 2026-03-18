const { json } = require("../lib/http");
const config = require("../lib/config");
const { loadState } = require("../lib/blob-state");

module.exports = async function handler(_req, res) {
  const state = await loadState();
  json(res, 200, {
    ok: true,
    apnsConfigured: config.hasApnsConfig(),
    updatedAt: state.meta.updatedAt,
    users: Object.keys(state.users).length,
    devices: Object.keys(state.devices).length
  });
};

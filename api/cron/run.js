const { json, requireAuth } = require("../../lib/http");
const { runScheduler } = require("../../lib/job-runner");

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  const isCron = req.headers["x-vercel-cron"] === "1";
  if (!isCron && !requireAuth(req, res)) {
    return;
  }

  const state = await runScheduler();
  json(res, 200, {
    ok: true,
    updatedAt: state.meta.updatedAt,
    users: Object.keys(state.users).length,
    devices: Object.keys(state.devices).length
  });
};

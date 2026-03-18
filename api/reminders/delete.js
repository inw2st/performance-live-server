const { json, readJson, requireAuth } = require("../../lib/http");
const { mutateState } = require("../../lib/blob-state");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }
  if (!requireAuth(req, res)) {
    return;
  }

  const body = await readJson(req);
  if (!body.userId || !body.reminderId) {
    return json(res, 400, { error: "userId and reminderId are required" });
  }

  await mutateState((state) => {
    delete state.users[body.userId]?.reminders?.[body.reminderId];
    return state;
  });

  json(res, 200, { ok: true });
};

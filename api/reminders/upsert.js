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
  const { userId, reminder } = body;
  if (!userId || !reminder?.id || !reminder?.dateYmd || !reminder?.period || !reminder?.comment) {
    return json(res, 400, { error: "userId and complete reminder are required" });
  }

  await mutateState((state) => {
    state.users[userId] = state.users[userId] || { reminders: {} };
    state.users[userId].reminders[reminder.id] = {
      ...state.users[userId].reminders[reminder.id],
      ...reminder,
      userId,
      period: Number.parseInt(reminder.period, 10),
      enabled: reminder.enabled !== false,
      updatedAt: new Date().toISOString()
    };
    return state;
  });

  json(res, 200, { ok: true });
};

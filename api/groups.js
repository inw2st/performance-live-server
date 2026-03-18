const { json, requireAuth } = require("../lib/http");
const { loadState } = require("../lib/blob-state");
const { buildGroups } = require("../lib/grouping");
const config = require("../lib/config");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return json(res, 405, { error: "Method not allowed" });
  }
  if (!requireAuth(req, res)) {
    return;
  }

  const userId = req.query.userId;
  if (!userId) {
    return json(res, 400, { error: "userId query is required" });
  }

  const state = await loadState();
  const user = state.users[userId];
  if (!user) {
    return json(res, 404, { error: "User not found" });
  }

  const device = Object.values(state.devices).find((item) => item.userId === userId);
  const groups = buildGroups(
    Object.values(user.reminders || {}),
    Number.isFinite(device?.timezoneOffsetMinutes) ? device.timezoneOffsetMinutes : config.defaultTimezoneOffsetMinutes
  );

  json(res, 200, {
    groups: groups.map((group) => ({
      id: group.id,
      startTime: group.startTime.toISOString(),
      endTime: group.endTime.toISOString(),
      items: group.items.map((item) => ({
        id: item.id,
        subject: item.subject,
        comment: item.comment,
        dateText: item.dateText,
        periodText: item.periodText,
        timeText: item.timeText,
        eligibleAt: item.eligibleAt.toISOString(),
        startDate: item.startDate.toISOString(),
        endDate: item.endDate.toISOString()
      }))
    }))
  });
};

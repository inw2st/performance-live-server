const { json, readJson, requireAuth } = require("../../lib/http");
const { mutateState } = require("../../lib/blob-state");
const config = require("../../lib/config");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }
  if (!requireAuth(req, res)) {
    return;
  }

  const body = await readJson(req);
  const { deviceId, userId, timezoneOffsetMinutes, pushToStartToken, liveActivityToken, deviceName } = body;
  if (!deviceId || !userId) {
    return json(res, 400, { error: "deviceId and userId are required" });
  }

  await mutateState((state) => {
    state.users[userId] = state.users[userId] || { reminders: {} };
    state.devices[deviceId] = {
      ...(state.devices[deviceId] || {}),
      deviceId,
      userId,
      timezoneOffsetMinutes: Number.isFinite(timezoneOffsetMinutes)
        ? timezoneOffsetMinutes
        : config.defaultTimezoneOffsetMinutes,
      pushToStartToken: pushToStartToken || state.devices[deviceId]?.pushToStartToken || "",
      liveActivityToken: liveActivityToken || state.devices[deviceId]?.liveActivityToken || "",
      deviceName: deviceName || state.devices[deviceId]?.deviceName || "",
      activeGroupId: state.devices[deviceId]?.activeGroupId || null,
      updatedAt: new Date().toISOString()
    };
    return state;
  });

  json(res, 200, { ok: true });
};

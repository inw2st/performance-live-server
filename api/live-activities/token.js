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
  if (!body.deviceId || !body.liveActivityToken) {
    return json(res, 400, { error: "deviceId and liveActivityToken are required" });
  }

  await mutateState((state) => {
    state.devices[body.deviceId] = state.devices[body.deviceId] || {
      deviceId: body.deviceId,
      userId: "",
      timezoneOffsetMinutes: 540
    };
    state.devices[body.deviceId].liveActivityToken = body.liveActivityToken;
    state.devices[body.deviceId].updatedAt = new Date().toISOString();
    return state;
  });

  json(res, 200, { ok: true });
};

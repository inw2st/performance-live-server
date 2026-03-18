const config = require("./config");
const { loadState, saveState } = require("./blob-state");
const { buildGroups, currentGroup } = require("./grouping");
const { sendStart, sendUpdate, sendEnd } = require("./apns");

async function runScheduler() {
  const state = await loadState();
  const now = new Date();

  for (const [deviceId, device] of Object.entries(state.devices)) {
    const user = state.users[device.userId];
    if (!user) {
      continue;
    }

    const reminders = Object.values(user.reminders || {}).filter((reminder) => reminder.enabled !== false);
    const groups = buildGroups(
      reminders,
      Number.isFinite(device.timezoneOffsetMinutes) ? device.timezoneOffsetMinutes : config.defaultTimezoneOffsetMinutes,
      now
    );

    const active = currentGroup(groups, now);

    if (!active) {
      if (device.activeGroupId && device.liveActivityToken && config.hasApnsConfig()) {
        await safeSend(() => sendEnd(device, now), `end:${deviceId}`);
      }
      state.devices[deviceId].activeGroupId = null;
      state.devices[deviceId].lastEvaluatedAt = now.toISOString();
      continue;
    }

    const sameGroup = device.activeGroupId === active.id;

    if (!sameGroup && device.pushToStartToken && config.hasApnsConfig()) {
      await safeSend(() => sendStart(device, active, now), `start:${deviceId}`);
    } else if (sameGroup && device.liveActivityToken && config.hasApnsConfig()) {
      await safeSend(() => sendUpdate(device, active, now), `update:${deviceId}`);
    }

    state.devices[deviceId].activeGroupId = active.id;
    state.devices[deviceId].lastEvaluatedAt = now.toISOString();
  }

  await saveState(state);
  return state;
}

async function safeSend(action, label) {
  try {
    await action();
  } catch (error) {
    console.error(`[cron] ${label}`, error.message);
  }
}

module.exports = {
  runScheduler
};

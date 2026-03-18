function boolEnv(name, fallback) {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }
  return value === "1" || value.toLowerCase() === "true";
}

function intEnv(name, fallback) {
  const value = process.env[name];
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

module.exports = {
  apiSecret: process.env.API_SECRET || "",
  appleTeamId: process.env.APPLE_TEAM_ID || "",
  appleKeyId: process.env.APPLE_KEY_ID || "",
  appleBundleId: process.env.APPLE_BUNDLE_ID || "",
  appleApnsKeyP8: process.env.APPLE_APNS_KEY_P8 || "",
  apnsUseSandbox: boolEnv("APNS_USE_SANDBOX", true),
  defaultTimezoneOffsetMinutes: intEnv("DEFAULT_TIMEZONE_OFFSET_MINUTES", 540),
  stateBlobPath: "state/latest.json",
  hasApnsConfig() {
    return Boolean(this.appleTeamId && this.appleKeyId && this.appleBundleId && this.appleApnsKeyP8);
  }
};

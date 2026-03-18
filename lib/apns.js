const crypto = require("crypto");
const http2 = require("http2");
const config = require("./config");

function host() {
  return config.apnsUseSandbox
    ? "https://api.sandbox.push.apple.com"
    : "https://api.push.apple.com";
}

function b64url(value) {
  const source = typeof value === "string" ? value : JSON.stringify(value);
  return Buffer.from(source)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function sign(header, payload) {
  const signer = crypto.createSign("SHA256");
  signer.update(`${b64url(header)}.${b64url(payload)}`);
  signer.end();
  return signer
    .sign(config.appleApnsKeyP8.replace(/\\n/g, "\n"))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function jwt() {
  const header = { alg: "ES256", kid: config.appleKeyId };
  const payload = {
    iss: config.appleTeamId,
    iat: Math.floor(Date.now() / 1000)
  };
  return `${b64url(header)}.${b64url(payload)}.${sign(header, payload)}`;
}

function requestApns(deviceToken, payload) {
  return new Promise((resolve, reject) => {
    const client = http2.connect(host());
    client.on("error", reject);

    const req = client.request({
      ":method": "POST",
      ":path": `/3/device/${deviceToken}`,
      authorization: `bearer ${jwt()}`,
      "apns-push-type": "liveactivity",
      "apns-topic": `${config.appleBundleId}.push-type.liveactivity`,
      "content-type": "application/json"
    });

    let responseBody = "";
    req.setEncoding("utf8");
    req.on("response", (headers) => {
      req.on("data", (chunk) => {
        responseBody += chunk;
      });
      req.on("end", () => {
        client.close();
        const status = headers[":status"];
        if (status >= 200 && status < 300) {
          resolve({ ok: true, status });
          return;
        }
        reject(new Error(`APNs ${status}: ${responseBody || "Unknown error"}`));
      });
    });

    req.on("error", (error) => {
      client.close();
      reject(error);
    });

    req.write(JSON.stringify(payload));
    req.end();
  });
}

function contentState(group, now) {
  const activeItems = group.items
    .filter((item) => item.endDate > now)
    .slice(0, 4)
    .map((item) => ({
      id: item.id,
      subject: item.subject,
      comment: item.comment,
      dateText: item.dateText,
      periodText: item.periodText,
      timeText: item.timeText,
      startDate: item.startDate.toISOString(),
      endDate: item.endDate.toISOString()
    }));

  return {
    generatedAt: now.toISOString(),
    items: activeItems,
    totalCount: group.items.filter((item) => item.endDate > now).length
  };
}

async function sendStart(device, group, now) {
  return requestApns(device.pushToStartToken, {
    aps: {
      timestamp: Math.floor(now.getTime() / 1000),
      event: "start",
      "attributes-type": "PerformanceReminderAttributes",
      attributes: {
        title: "다가오는 수행평가",
        bundleStart: group.startTime.toISOString(),
        bundleEnd: group.endTime.toISOString()
      },
      "content-state": contentState(group, now),
      "stale-date": Math.floor(group.endTime.getTime() / 1000)
    }
  });
}

async function sendUpdate(device, group, now) {
  return requestApns(device.liveActivityToken, {
    aps: {
      timestamp: Math.floor(now.getTime() / 1000),
      event: "update",
      "content-state": contentState(group, now),
      "stale-date": Math.floor(group.endTime.getTime() / 1000)
    }
  });
}

async function sendEnd(device, now) {
  return requestApns(device.liveActivityToken, {
    aps: {
      timestamp: Math.floor(now.getTime() / 1000),
      event: "end",
      dismissal_date: Math.floor(now.getTime() / 1000)
    }
  });
}

module.exports = {
  sendStart,
  sendUpdate,
  sendEnd
};

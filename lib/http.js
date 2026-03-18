const config = require("./config");

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body, null, 2));
}

async function readJson(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function requireAuth(req, res) {
  if (!config.apiSecret) {
    return true;
  }
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (token !== config.apiSecret) {
    json(res, 401, { error: "Unauthorized" });
    return false;
  }
  return true;
}

module.exports = {
  json,
  readJson,
  requireAuth
};

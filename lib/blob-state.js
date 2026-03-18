const { get, put } = require("@vercel/blob");
const config = require("./config");

function emptyState() {
  return {
    users: {},
    devices: {},
    meta: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  };
}

function normalizeState(input) {
  const base = emptyState();
  return {
    users: input.users || base.users,
    devices: input.devices || base.devices,
    meta: {
      createdAt: input.meta?.createdAt || base.meta.createdAt,
      updatedAt: input.meta?.updatedAt || new Date().toISOString()
    }
  };
}

async function loadState() {
  try {
    const result = await get(config.stateBlobPath, { access: "private" });
    if (!result || result.statusCode !== 200) {
      return emptyState();
    }
    const raw = await new Response(result.stream).text();
    if (!raw) {
      return emptyState();
    }
    return normalizeState(JSON.parse(raw));
  } catch (_error) {
    return emptyState();
  }
}

async function saveState(state) {
  const nextState = normalizeState(state);
  nextState.meta.updatedAt = new Date().toISOString();
  await put(config.stateBlobPath, JSON.stringify(nextState, null, 2), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60
  });
  return nextState;
}

async function mutateState(mutator) {
  const current = await loadState();
  const next = (await mutator(structuredClone(current))) || current;
  return saveState(next);
}

module.exports = {
  loadState,
  saveState,
  mutateState,
  emptyState
};

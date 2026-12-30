"use strict";
const STALE_MS = 20 * 60 * 1000;
const {
  SOURCES,
  organizationSlug,
  perplexityAccount,
} = require("./providers.cjs");
const DEFAULT_PREFERENCES = {
  menuBar: Object.keys(SOURCES),
  compact: true,
  launchAtLogin: false,
  flyOrganization: "",
  perplexityAccount: "personal",
  autoUpdateChecks: true,
  checkIntervalMinutes: 10,
};
function staleMs(preferences) {
  return normalizePreferences(preferences).checkIntervalMinutes * 2 * 60 * 1000;
}
function reading(item, now = Date.now(), maxAge = STALE_MS) {
  const time = Date.parse(item?.observedAt);
  return (
    !!item &&
    item.status === "ok" &&
    typeof item.value === "number" &&
    Number.isFinite(item.value) &&
    item.value >= 0 &&
    Number.isFinite(time) &&
    time <= now + 120000 &&
    now - time < maxAge
  );
}
// The last verified balance stays usable for a week when a check fails or is
// overdue. It is always marked as saved, never presented as fresh.
const CACHE_MS = 7 * 24 * 60 * 60 * 1000;
function cached(item, now = Date.now()) {
  return (
    item?.status !== "imported" &&
    item?.method !== "Imported local observation" &&
    reading({ ...item, status: "ok" }, now, CACHE_MS)
  );
}
// A positive balance falling to exactly zero needs a second check to agree.
function zeroNeedsConfirmation(previous, value) {
  return value === 0 && previous?.value > 0 && previous.zeroPending !== true;
}
// Before 2.1.9 a Fly.io $0.00 placeholder could be saved as a real balance.
// Fall back to the latest positive reading for the same organization.
function repairUnverifiedZero(state) {
  const item = state.providers?.fly;
  if (!item || item.value !== 0 || item.zeroVerified === true) return false;
  const good = (state.history || []).findLast(
    (row) =>
      row.provider === "fly" &&
      row.status === "ok" &&
      row.value > 0 &&
      row.account === item.account,
  );
  if (!good) return false;
  const { provider: _provider, ...rest } = good;
  state.providers.fly = {
    ...rest,
    status: "error",
    error: "An earlier $0.00 reading was not verified. Check again.",
  };
  return true;
}
function compact(value) {
  if (value < 1000) return String(value);
  const scale = value < 1e6 ? 1000 : 1e6;
  return (
    (Math.trunc((value / scale) * 10) / 10).toFixed(1) +
    (scale === 1000 ? "K" : "M")
  );
}
function display(id, item, short = false, now = Date.now(), maxAge = STALE_MS) {
  const fresh = reading(item, now, maxAge);
  if (!fresh && !cached(item, now)) return "∞";
  const text =
    id !== "perplexity"
      ? `$${item.value.toFixed(2)}`
      : short
        ? compact(item.value)
        : new Intl.NumberFormat("en-US").format(item.value);
  return fresh ? text : `~${text}`;
}
function menuTitle(state, now = Date.now()) {
  const prefs = normalizePreferences(state.preferences);
  const ids = prefs.menuBar;
  return ids
    .map(
      (id) =>
        `${ids.length > 1 ? SOURCES[id].short + " " : ""}${display(id, state.providers[id], prefs.compact, now, staleMs(prefs))}`,
    )
    .join(" · ");
}
function normalizePreferences(input) {
  const ids = Object.keys(SOURCES);
  const selected = Array.isArray(input?.menuBar)
    ? ids.filter((id) => input.menuBar.includes(id))
    : input?.menuBar === "icon"
      ? []
      : ids.includes(input?.menuBar)
        ? [input.menuBar]
        : ids;
  return {
    menuBar: selected,
    compact: input?.compact !== false,
    launchAtLogin: input?.launchAtLogin === true,
    flyOrganization: organizationSlug(input?.flyOrganization),
    perplexityAccount: perplexityAccount(input),
    autoUpdateChecks: input?.autoUpdateChecks !== false,
    checkIntervalMinutes: [10, 30, 60].includes(input?.checkIntervalMinutes)
      ? input.checkIntervalMinutes
      : 10,
  };
}
function importObservations(old) {
  if (old?.schema !== 1 || !old.providers || !Array.isArray(old.history))
    throw new Error("Unsupported history format");
  function clean(row, id, imported = false) {
    if (
      !Object.hasOwn(SOURCES, id) ||
      typeof row?.value !== "number" ||
      !Number.isFinite(row.value) ||
      row.value < 0 ||
      !Number.isFinite(Date.parse(row.observedAt)) ||
      (id === "perplexity" && !Number.isSafeInteger(row.value))
    )
      return null;
    return {
      value: row.value,
      unit: SOURCES[id].unit,
      // The pre-2.0 POC only read Perplexity organization pools.
      scope: id === "perplexity" ? "organization" : SOURCES[id].scope,
      observedAt: row.observedAt,
      checkedAt: row.checkedAt || row.observedAt,
      status: imported ? "imported" : row.status === "ok" ? "ok" : "error",
      error: null,
      method: "Imported local observation",
    };
  }
  const providers = {};
  for (const id of Object.keys(SOURCES)) {
    const row = clean(old.providers[id], id, true);
    if (row) providers[id] = row;
  }
  const history = old.history.slice(-2000).flatMap((row) => {
    const cleanRow = clean(row, row.provider);
    return cleanRow ? [{ ...cleanRow, provider: row.provider }] : [];
  });
  return { providers, history };
}
module.exports = {
  STALE_MS,
  CACHE_MS,
  cached,
  zeroNeedsConfirmation,
  repairUnverifiedZero,
  staleMs,
  DEFAULT_PREFERENCES,
  reading,
  compact,
  display,
  menuTitle,
  normalizePreferences,
  importObservations,
};

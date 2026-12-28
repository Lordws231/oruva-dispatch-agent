'use strict';

// Oruva Dispatch Agent — Hack-mas demo.
// Reads a ride request (English / Nigerian Pidgin / Yoruba), quotes a fixed
// no-surge fare, matches a sample driver, and prepares a dispatch summary
// to post through a Sprite connector. No secrets in code: connector config
// comes from ORUVA_CONNECTOR_GATEWAY_URL / ORUVA_CONNECTOR_PATH env vars.

const ZONES = ['Ikeja', 'Yaba', 'Lekki', 'Victoria Island', 'Surulere', 'Ajah', 'Ikorodu', 'Festac', 'Apapa', 'Maryland'];
// Sample road distances (km) for the demo — replace with live routing in production.
const DISTANCES = { 'ikeja|yaba': 12, 'ikeja|maryland': 6, 'ikeja|surulere': 16, 'ikeja|lekki': 28,
  'yaba|surulere': 6, 'yaba|victoria island': 9, 'yaba|lekki': 18, 'lekki|victoria island': 12,
  'lekki|ajah': 14, 'surulere|apapa': 10, 'maryland|yaba': 7, 'ikorodu|maryland': 20, 'festac|apapa': 12 };
const BASE_FARE_NGN = 800;
const PER_KM_NGN = 220;

const SAMPLE_DRIVERS = [
  { id: 'driver-ada', name: 'Ada', zone: 'Ikeja', available: true, rating: 4.9, trips: 1240 },
  { id: 'driver-bola', name: 'Bola', zone: 'Yaba', available: true, rating: 4.7, trips: 860 },
  { id: 'driver-chidi', name: 'Chidi', zone: 'Ikeja', available: false, rating: 4.8, trips: 1020 }
];

function findZones(text) {
  const lower = ' ' + String(text || '').toLowerCase() + ' ';
  return ZONES.filter((z) => lower.includes(z.toLowerCase()))
    .sort((a, b) => lower.indexOf(a.toLowerCase()) - lower.indexOf(b.toLowerCase()));
}

function detectLanguage(text) {
  const t = String(text || '').toLowerCase();
  if (/\b(mo fe|mo fẹ|jowo|jọwọ|lati|nibo)\b/.test(t)) return 'yoruba';
  if (/\b(abeg|wan go|dey|na|make i|comot)\b/.test(t)) return 'pidgin';
  return 'english';
}

function parseRequest(text) {
  const zones = findZones(text);
  const t = String(text || '').toLowerCase();
  let from = null; let to = null;
  // "from X to Y" / "lati X lo Y"
  for (const z of zones) {
    const before = t.slice(0, t.indexOf(z.toLowerCase()));
    if (/from\s*$|lati\s*$|comot\s*$/.test(before.trimEnd() + ' ') || /\b(from|lati)\b[^.]*$/.test(before)) from = from || z;
  }
  to = zones.find((z) => z !== from) || null;
  if (!from && zones.length >= 2) { from = zones[0]; to = zones[1]; }
  if (from && !to) to = zones.find((z) => z !== from) || null;
  return { language: detectLanguage(text), from, to, raw: text };
}

function distanceKm(from, to) {
  if (!from || !to) return null;
  if (from === to) return 3;
  const key = [from.toLowerCase(), to.toLowerCase()].sort().join('|');
  const sorted = {};
  for (const k of Object.keys(DISTANCES)) sorted[k.split('|').sort().join('|')] = DISTANCES[k];
  return sorted[key] || 15; // demo default for unlisted pairs
}

function quoteFare(from, to) {
  const km = distanceKm(from, to);
  if (km == null) return null;
  const fare = Math.round((BASE_FARE_NGN + km * PER_KM_NGN) / 50) * 50;
  return { currency: 'NGN', distanceKm: km, baseFare: BASE_FARE_NGN, perKm: PER_KM_NGN,
    surgeMultiplier: 1, fare, note: 'Fixed quote — no surge, ever.' };
}

function matchDriver(from, drivers = SAMPLE_DRIVERS) {
  const pool = drivers.filter((d) => d.available !== false);
  if (!pool.length) return null;
  return pool.slice().sort((a, b) =>
    ((b.zone === from) - (a.zone === from)) || (b.rating - a.rating))[0];
}

function dispatchSummary(request, quote, driver) {
  return 'Oruva dispatch: ' + request.from + ' -> ' + request.to +
    ' | fare NGN ' + quote.fare + ' (no surge, ' + quote.distanceKm + ' km)' +
    ' | driver ' + (driver ? driver.name + ' (' + driver.rating + '*)' : 'searching') +
    ' | request language: ' + request.language;
}

async function postViaConnector(summary, env = process.env, fetchFn = globalThis.fetch) {
  const base = env.ORUVA_CONNECTOR_GATEWAY_URL;
  if (!base) return { mode: 'simulated', posted: false, summary,
    note: 'Set ORUVA_CONNECTOR_GATEWAY_URL (Sprite connector) to post for real.' };
  const url = base.replace(/\/$/, '') + (env.ORUVA_CONNECTOR_PATH || '/v1/apps');
  const res = await fetchFn(url, { method: 'GET', headers: { Accept: 'application/json' } });
  return { mode: 'connector', verified: res.ok, status: res.status, summary,
    note: 'Read-only Fly.io Machines connector verified through the Sprite gateway; no credential in the Sprite.' };
}

async function handleRequest(input, opts = {}) {
  const request = typeof input === 'string' ? parseRequest(input)
    : { language: detectLanguage(input.text), from: input.from, to: input.to, raw: input.text };
  if (!request.from || !request.to) {
    return { ok: false, error: 'Could not find pickup and destination zones. Try: "Abeg, I wan go Yaba from Ikeja."', request };
  }
  const quote = quoteFare(request.from, request.to);
  const driver = matchDriver(request.from, opts.drivers);
  const summary = dispatchSummary(request, quote, driver);
  const connector = await postViaConnector(summary, opts.env, opts.fetchFn);
  return { ok: true, request, quote, driver, summary, connector };
}

module.exports = { parseRequest, quoteFare, matchDriver, handleRequest, postViaConnector, SAMPLE_DRIVERS, ZONES };

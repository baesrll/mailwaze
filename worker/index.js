// The one piece of server code: asks where a package is, with this site's own keys. Everything else is plain files.
// USPS packages: USPS's own API, with the Cloudflare secrets USPS_CLIENT_ID and USPS_CLIENT_SECRET.
// UPS, FedEx and Amazon packages: 17TRACK's API, with the secret TRACK17_KEY. Amazon has no public one, and one key covers all three. Without a carrier's key its scans are pasted in as before.
import { check } from '../js/track.js';
const USPS = 'https://apis.usps.com', T17 = 'https://api.17track.net/track/v2.4/', CODES = { UPS: 100002, FedEx: 100003, Amazon: 100308 }, KEEP = 600; // seconds an answer is reused, so refreshing doesn't use up the USPS allowance
const send = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const no = (why, note) => Object.assign(new Error(note || why), { why }), STATUS = { none: 404, soon: 202, busy: 429 };
let pass = null; // the USPS token, good for hours
async function token(env, again) {
  if (!again && pass && pass.until > Date.now()) return pass.token;
  const r = await fetch(USPS + '/oauth2/v3/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_id: env.USPS_CLIENT_ID, client_secret: env.USPS_CLIENT_SECRET, grant_type: 'client_credentials', scope: 'tracking' }), signal: AbortSignal.timeout(9000) });
  if (!r.ok) { pass = null; throw no(r.status === 429 ? 'busy' : r.status < 500 ? 'key' : 'down', 'token ' + r.status); }
  const d = await r.json(); pass = { token: d.access_token, until: Date.now() + Math.max(60, (+d.expires_in || 3600) - 120) * 1000 }; return pass.token;
}
const clean = s => String(s ?? '').replace(/<sup>.*?<\/sup>|<[^>]+>|&(reg|trade|#174|#153|#8482);/gi, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 160);
const spot = (city, state, zip, land) => ({ city: clean(city), state: clean(state), zip: clean(zip).slice(0, 5), land: clean(land) });
export const tidy = d => ({ // only what the page draws; names of people who signed are left out
  service: clean(d.mailClass), status: clean(d.status), from: spot(d.originCity, d.originState, d.originZIP), to: spot(d.destinationCity, d.destinationState, d.destinationZIP),
  scans: (Array.isArray(d.trackingEvents) ? d.trackingEvents : []).slice(0, 80).map(e => ({ what: clean(e.eventType), at: String(e.eventTimestamp || '').slice(0, 19), place: spot(e.eventCity, e.eventState, e.eventZIP, e.eventCountry) })).filter(e => e.what && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.at)), // USPS writes the local time of the scan, though it ends in Z
});
const ask = (n, t) => fetch(`${USPS}/tracking/v3/tracking/${n}?expand=DETAIL`, { headers: { authorization: 'Bearer ' + t, accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
async function usps(n, env) {
  let r = await ask(n, await token(env)); if (r.status === 401) { await r.body?.cancel(); r = await ask(n, await token(env, true)); }
  if (!r.ok) { await r.body?.cancel(); throw no(r.status === 404 || r.status === 400 ? 'none' : r.status === 429 ? 'busy' : r.status === 401 || r.status === 403 ? 'key' : 'down', 'USPS ' + r.status); } return tidy(await r.json());
}
export const tidy17 = d => { const i = d?.track_info || {}, a = i.shipping_info || {}, at = x => spot(x?.city, x?.state, x?.postal_code, x?.country); return {
  service: '', status: clean(i.latest_event?.description), from: at(a.shipper_address), to: at(a.recipient_address),
  scans: (i.tracking?.providers || []).flatMap(p => p.events || []).slice(0, 80).map(e => { const day = e.time_raw?.date || String(e.time_iso || '').slice(0, 10), t = e.time_raw?.time || ''; return { what: clean(e.description), at: `${day}T${t || '12:00:00'}`, timed: !!t, place: e.address?.city ? at(e.address) : spot(e.location, '', '', '') }; }).filter(e => e.what && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.at)),
}; };
async function call17(what, body, env) {
  const r = await fetch(T17 + what, { method: 'POST', headers: { 'content-type': 'application/json', '17token': env.TRACK17_KEY }, body: JSON.stringify([body]), signal: AbortSignal.timeout(15000) });
  if (!r.ok) { await r.body?.cancel(); throw no(r.status === 401 || r.status === 403 ? 'key' : r.status === 429 ? 'busy' : 'down', '17TRACK ' + r.status); }
  const d = await r.json(), bad = d.data?.errors?.[0]?.code || (d.code || 0); if (bad) throw no([-18010001, -18010002, -18010004, -18010005].includes(bad) ? 'key' : 'down', '17TRACK ' + bad);
  return { got: d.data?.accepted?.[0], code: d.data?.rejected?.[0]?.error?.code || 0 };
}
const by17 = by => ({ on: env => !!env.TRACK17_KEY, get: (n, env, ip) => follow(n, CODES[by], env, ip) });
async function follow(n, carrier, env, ip) { // a number is signed up once, which uses one credit, and 17TRACK then follows it to the door
  const { got, code } = await call17('gettrackinfo', { number: n, carrier }, env); if (got) { const out = tidy17(got); if (!out.scans.length) throw no('none'); return out; }
  if (code === -18019909) throw no('none'); if (code !== -18019902) throw no('down', '17TRACK ' + code);
  if (env.LIMIT_NEW && !(await env.LIMIT_NEW.limit({ key: ip })).success) throw no('busy');
  const made = await call17('register', { number: n, carrier }, env); if (made.got || made.code === -18019901) throw no('soon'); throw no(made.code === -18019908 || made.code === -18019907 ? 'used' : [-18019903, -18019910, -18019911, -18010012].includes(made.code) ? 'none' : 'down', '17TRACK ' + made.code);
}
const FEEDS = { USPS: { on: env => !!(env.USPS_CLIENT_ID && env.USPS_CLIENT_SECRET), get: usps }, UPS: by17('UPS'), FedEx: by17('FedEx'), Amazon: by17('Amazon') };
async function track(req, env, ctx) {
  if (req.method !== 'POST' || req.headers.get('origin') !== new URL(req.url).origin) return send({ why: 'no' }, 403); // for this site's own pages
  const raw = await req.text(); if (raw.length > 200) return send({ why: 'number' }, 400); let n; try { n = check(JSON.parse(raw).n); } catch { n = { bad: 1 }; }
  const feed = FEEDS[n.by], ip = req.headers.get('cf-connecting-ip') || 'x'; if (n.bad || !feed || n.typo) return send({ why: 'number' }, 400); if (!feed.on(env)) return send({ why: 'off' }, 503);
  if (env.LIMIT && !(await env.LIMIT.limit({ key: ip })).success) return send({ why: 'busy' }, 429);
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(n.n)))].map(b => b.toString(16).padStart(2, '0')).join(''), key = new Request(new URL('/api/kept/' + sum, req.url)), hit = await caches.default.match(key); if (hit) return send(await hit.json());
  try {
    const out = { ...await feed.get(n.n, env, ip), asked: Date.now() }; ctx.waitUntil(caches.default.put(key, Response.json(out, { headers: { 'cache-control': 'max-age=' + KEEP } }))); return send(out);
  } catch (e) { const why = e.why || 'down'; if (!STATUS[why]) console.warn('Lookup failed:', n.by, e.message); return send({ why }, STATUS[why] || 502); }
}
export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    if (path === '/api/live') return send({ live: Object.keys(FEEDS).filter(k => FEEDS[k].on(env)) }); if (path === '/api/track') return track(req, env, ctx); if (path.startsWith('/api/')) return send({ why: 'no' }, 404);
    return env.ASSETS.fetch(req);
  },
};

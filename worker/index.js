// The one piece of server code: asks USPS where a package is, with this site's own USPS key. Everything else is plain files.
// The key is two Cloudflare secrets, USPS_CLIENT_ID and USPS_CLIENT_SECRET. Without them the page works as before, with pasted scans.
import { check } from '../js/track.js';
const USPS = 'https://apis.usps.com', KEEP = 600; // seconds an answer is reused, so refreshing doesn't use up the USPS allowance
const send = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const ready = env => !!(env.USPS_CLIENT_ID && env.USPS_CLIENT_SECRET);
let pass = null; // the USPS token, good for hours
async function token(env, again) {
  if (!again && pass && pass.until > Date.now()) return pass.token;
  const r = await fetch(USPS + '/oauth2/v3/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_id: env.USPS_CLIENT_ID, client_secret: env.USPS_CLIENT_SECRET, grant_type: 'client_credentials', scope: 'tracking' }), signal: AbortSignal.timeout(9000) });
  if (!r.ok) { pass = null; throw Object.assign(new Error('token ' + r.status), { why: r.status === 429 ? 'busy' : r.status < 500 ? 'key' : 'down' }); }
  const d = await r.json(); pass = { token: d.access_token, until: Date.now() + Math.max(60, (+d.expires_in || 3600) - 120) * 1000 }; return pass.token;
}
const clean = s => String(s ?? '').replace(/<sup>.*?<\/sup>|<[^>]+>|&(reg|trade|#174|#153|#8482);/gi, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 160);
const spot = (city, state, zip, land) => ({ city: clean(city), state: clean(state), zip: clean(zip).slice(0, 5), land: clean(land) });
export const tidy = d => ({ // only what the page draws; names of people who signed are left out
  service: clean(d.mailClass), status: clean(d.status), from: spot(d.originCity, d.originState, d.originZIP), to: spot(d.destinationCity, d.destinationState, d.destinationZIP),
  scans: (Array.isArray(d.trackingEvents) ? d.trackingEvents : []).slice(0, 80).map(e => ({ what: clean(e.eventType), at: String(e.eventTimestamp || '').slice(0, 19), place: spot(e.eventCity, e.eventState, e.eventZIP, e.eventCountry) })).filter(e => e.what && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(e.at)), // USPS writes the local time of the scan, though it ends in Z
});
const ask = (n, t) => fetch(`${USPS}/tracking/v3/tracking/${n}?expand=DETAIL`, { headers: { authorization: 'Bearer ' + t, accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
async function track(req, env, ctx) {
  if (req.method !== 'POST' || req.headers.get('origin') !== new URL(req.url).origin) return send({ why: 'no' }, 403); // for this site's own pages
  if (!ready(env)) return send({ why: 'off' }, 503);
  const raw = await req.text(); if (raw.length > 200) return send({ why: 'number' }, 400); let n; try { n = check(JSON.parse(raw).n); } catch { n = { bad: 1 }; }
  if (n.bad || n.by !== 'USPS' || n.typo) return send({ why: 'number' }, 400);
  if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'x' })).success) return send({ why: 'busy' }, 429);
  const sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(n.n)))].map(b => b.toString(16).padStart(2, '0')).join(''), key = new Request(new URL('/api/kept/' + sum, req.url)), hit = await caches.default.match(key); if (hit) return send(await hit.json());
  try {
    let r = await ask(n.n, await token(env)); if (r.status === 401) { await r.body?.cancel(); r = await ask(n.n, await token(env, true)); }
    if (!r.ok) { await r.body?.cancel(); const why = r.status === 404 || r.status === 400 ? 'none' : r.status === 429 ? 'busy' : r.status === 401 || r.status === 403 ? 'key' : 'down'; console.warn('USPS tracking answered', r.status); return send({ why }, why === 'none' ? 404 : why === 'busy' ? 429 : 502); }
    const out = { ...tidy(await r.json()), asked: Date.now() }; ctx.waitUntil(caches.default.put(key, Response.json(out, { headers: { 'cache-control': 'max-age=' + KEEP } }))); return send(out);
  } catch (e) { console.warn('USPS lookup failed:', e.message); return send({ why: e.why || 'down' }, 502); }
}
export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    if (path === '/api/live') return send({ live: ready(env) ? ['USPS'] : [] }); if (path === '/api/track') return track(req, env, ctx); if (path.startsWith('/api/')) return send({ why: 'no' }, 404);
    return env.ASSETS.fetch(req);
  },
};

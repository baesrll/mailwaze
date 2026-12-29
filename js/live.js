// Live package scans, where this site has a carrier's key (see worker/). Anywhere else on() is false and people paste their scans.
import { nice, place, ST } from './track.js';
const has = new Set(); export const on = by => has.has(by);
export const ready = fetch('api/live').then(r => r.ok ? r.json() : null).then(d => { for (const by of d?.live || []) has.add(by); }).catch(() => {});
const SAID = { none: 'USPS has nothing on this number yet. New labels can take a day to show.', busy: 'Too many lookups just now. It will try again in a while.', key: 'USPS turned down this site’s key.', off: 'Live tracking is off on this site.', number: 'USPS doesn’t know that number. Check it for a typo.', down: 'USPS didn’t answer. It will try again in a while.' };
const spot = p => { if (!p?.city && !p?.zip) return null; if (p.state && ST.includes(p.state)) return { city: p.city, state: p.state, zip: p.zip, text: [nice(p.city), [p.state, p.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ') }; return place(p.city) || place(p.zip) || { city: '', state: '', zip: '', text: [p.city, p.land].filter(Boolean).join(', ') }; };
export async function look(n) { // the scans newest first, as read() in track.js gives them, or { said } in plain words
  let d = null; try { const r = await fetch('api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ n }) }); d = await r.json(); } catch { /* offline */ }
  if (!d?.scans) return { said: SAID[d?.why] || SAID.down }; const scans = d.scans.map((e, i) => [{ what: e.what, place: spot(e.place), t: +new Date(e.at), timed: true }, i]).sort((a, b) => b[0].t - a[0].t || a[1] - b[1]).map(x => x[0]);
  return scans.length ? { scans, from: spot(d.from)?.text || '', to: spot(d.to)?.text || '', asked: d.asked } : { said: SAID.none };
}

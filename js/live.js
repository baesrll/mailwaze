// Live package scans, where this site has a carrier's key (see worker/). Anywhere else on() is false and people paste their scans.
import { nice, place, ST } from './track.js';
const has = new Set(); export const on = by => has.has(by);
export const ready = fetch('api/live').then(r => r.ok ? r.json() : null).then(d => { for (const by of d?.live || []) has.add(by); }).catch(() => {});
export const VIA = { USPS: 'USPS', Amazon: '17TRACK' }; // who answers: Amazon has no public service of its own
const said = (by, why) => ({ none: by === 'USPS' ? 'USPS has nothing on this number yet. New labels can take a day to show.' : 'Nothing on this number yet. Many Amazon orders show only in your Amazon account, so check there too.', soon: 'Looking it up. The first scans can take a few minutes.', busy: 'Too many lookups just now. It will try again in a while.', key: `${VIA[by]} turned down this site’s key.`, used: 'This site has used up its Amazon lookups. Paste the scans instead.', off: 'Live tracking is off on this site.', number: 'That number doesn’t look right. Check it for a typo.' })[why] || `${VIA[by]} didn’t answer. It will try again in a while.`;
const spot = p => { if (!p?.city && !p?.zip) return null; if (p.state && ST.includes(p.state)) return { city: p.city, state: p.state, zip: p.zip, text: [nice(p.city), [p.state, p.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ') }; return place(p.city) || place(p.zip) || { city: '', state: '', zip: '', text: [p.city, p.land].filter(Boolean).join(', ') }; };
export async function look(n, by) { // the scans newest first, as read() in track.js gives them, or { said } in plain words
  let d = null; try { const r = await fetch('api/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ n }) }); d = await r.json(); } catch { /* offline */ }
  if (!d?.scans) return { said: said(by, d?.why), soon: d?.why === 'soon' }; const scans = d.scans.map((e, i) => [{ what: e.what, place: spot(e.place), t: +new Date(e.at), timed: e.timed !== false }, i]).sort((a, b) => b[0].t - a[0].t || a[1] - b[1]).map(x => x[0]);
  return scans.length ? { scans, from: spot(d.from)?.text || '', to: spot(d.to)?.text || '', asked: d.asked } : { said: said(by, 'none') };
}

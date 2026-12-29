// The stream view: the map full screen with one card and Penny, made to be broadcast. It goes from truck to truck by itself.
// On a tall screen everything stays above the bottom quarter, which is left clear for a chat. A viewer's own packages and location never show here.
import { createPenny } from './penny.js';
import { LINES } from './lines.js';
import { CARRIERS, byName } from './carriers.js';
import { KINDS } from './trucks.js';
import { createNews, mood, weather } from './news.js';

const ABOVE = 7, PARKED = 13, STRIP = 8, TRUCK = 46, OFFICE = 14, WIDE = 15, CHAT = 8; // seconds: over a truck before riding along, beside one that has stopped, on one line of the strip, on a truck, at a post office, on the whole map, and of quiet before Penny speaks again
const TOUR = ['USPS', 'Amazon', 'office', 'UPS', 'wide', 'USPS', 'FedEx', 'pack', 'USPS', 'UPS', 'office', 'Amazon'], H = 3600; // after each round it moves to the other place
const SAMPLES = ['sample', 'sample-ups', 'sample-fedex', 'sample-amazon'], slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const icon = d => `<svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export function createStream(app) { // see main.js for what it is given
  const { esc, places } = app, el = document.createElement('div'); el.id = 'air'; el.hidden = true;
  el.innerHTML = `<div class="veil"></div><div class="air-top"><b>${app.logo}mailwaze</b><span class="air-tag">Simulation</span><time></time><span class="air-wx" hidden></span></div><section class="air-card"></section><div class="air-host" hidden><canvas></canvas><p class="words" hidden></p></div><div class="air-news"><b></b><span></span></div><p class="air-tap" hidden>Tap anywhere to turn the sound on</p>
    <div class="air-keys" role="group" aria-label="Stream controls"><button data-air="next">${icon('<path d="M4 4l8 6-8 6zM16 4v12"/>')}Next</button><button data-air="auto"></button><button data-air="sound"></button><button data-air="penny"></button><button data-air="place"></button><button data-air="carrier"></button><button data-air="office">Post office</button><button data-air="pack">Package trip</button><button data-air="wide">Whole map</button><button data-air="fact">Fun fact</button><button data-air="info"></button><button data-air="hat">Penny’s hat</button><button data-air="exit">${icon('<path d="M5 5l10 10M15 5L5 15"/>')}Exit</button></div>`;
  document.body.append(el);
  const $ = s => el.querySelector(s), card = $('.air-card'), penny = createPenny($('.air-host')), key = k => el.querySelector(`[data-air=${k}]`), pick = l => l[Math.floor(Math.random() * l.length)];
  let on = false, auto = true, host = true, sound = true, only = 'all', who = 'ALL', step = 0, scene = null, token = 0, seen = [], told = [], idle = 0, lock = null, before = null, html = '', visits = 0, pk = 0, noted = 0, info = true, turned = 0; const news = createNews(app);

  const fresh = l => { l = l.filter(k => LINES[k]); const n = l.filter(k => !told.includes(k)), k = pick(n.length ? n : l); if (k) { told.push(k); if (told.length > 45) told.shift(); } return k; }, some = p => Object.keys(LINES).filter(k => new RegExp(`^${p}-\\d+$`).test(k));
  const tens = () => 'out-' + Math.min(190, Math.max(10, Math.round(app.out() / 10) * 10));
  async function cut(f) { // fade out, move the camera, fade in: no flying through buildings
    const me = ++token; el.classList.add('cut'); await new Promise(r => setTimeout(r, 330)); if (me !== token || !on) return false; let ok = true; try { ok = await f(); } catch (e) { console.warn(e.message); ok = false; } if (me !== token || !on) return false; app.settle(); layout(); await new Promise(r => setTimeout(r, 120)); if (me !== token || !on) return false; el.classList.remove('cut'); return ok !== false;
  }
  const waiting = r => { const m = r.legs[r.p.leg].b - r.p.d; return r.p.moving ? (m > 90 && m < 600 ? 0 : 500) : r.p.left < 9 ? 300 : 4000; }; // how dull it would be to look at: best is one with a little drive ahead
  function choose(by) { // a truck that is out and about, with its next stops close together
    const l = app.trucks().filter(r => r.by === by && r.p && !r.p.home && r.legs.length - r.p.leg > 4 && !seen.includes(app.here() + r.i)); const near = r => r.legs.slice(r.p.leg, r.p.leg + 5).reduce((s, x) => s + x.b - x.a, 0) + (r.k === 'BOX' ? 900 : 0) + (r.k === 'VAN' ? 120 : 0) + waiting(r);
    if (!l.length) { seen = []; return app.trucks().find(r => r.by === by && r.p) || app.trucks().find(r => r.p); } const r = pick(l.sort((a, b) => near(a) - near(b)).slice(0, 9)); seen.push(app.here() + r.i); if (seen.length > 40) seen.shift(); return r;
  }
  const HEAD = 9.2 * H; function hours() { if (app.tod() > 17.3 * H || app.tod() < 8.9 * H) { app.tod(HEAD + 900 * Math.random()); return ['day']; } return []; } // when the trucks are in for the night, the next day begins

  /* what can be on screen */
  const SCENES = {
    async truck(by, i) {
      const lead = hours(); let r; const ok = await cut(() => { r = i == null ? choose(by) : app.trucks()[i]; if (!r) return false; app.truck(r.i, false); }); if (!ok) return; scene = { kind: 'truck', i: r.i, by: r.by, k: r.k, leg: r.p?.leg, from: now(), long: TRUCK, said: 0 };
      const o = app.offices()[r.po]; if (visits++ === 0) { const h = app.hour(); lead.push('hi-' + (h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening')); } else if (!lead.length) lead.push(visits % 9 === 0 ? fresh(some('join')) : fresh(some('next'))); penny.sound.chime(); penny.say(lead, 'is-' + r.k, 'from-' + slug(o.name)); if (visits === 1 || visits - noted > 12) { noted = visits; scene.note = true; }
    },
    async office(i) {
      const l = app.offices().map((o, i) => [o, i]).filter(([o]) => o.t && !o.by && !seen.includes('o' + app.here() + o.name)), [o, k] = i != null ? [app.offices()[i], i] : pick(l.length ? l : app.offices().map((o, i) => [o, i]).filter(([o]) => o.t && !o.by)); seen.push('o' + app.here() + o.name);
      const lead = hours(); if (!await cut(() => app.office(k))) return; scene = { kind: 'office', i: k, from: now(), long: OFFICE }; penny.sound.chime(); penny.say(lead, 'at-' + slug(o.name), fresh([...some('fact'), ...some(app.here())]));
    },
    async wide() { const lead = hours(); if (!await cut(() => app.whole())) return; scene = { kind: 'wide', from: now(), long: WIDE }; const h = app.holiday(); penny.say(lead, 'wide-' + app.here(), tens(), LINES[mood(weather(app.here()))] ? mood(weather(app.here())) : [], h.days > 0 && h.days < 60 && !told.includes('holiday-' + slug(h.name)) ? (told.push('holiday-' + slug(h.name)), 'holiday-' + slug(h.name)) : []); },
    async pack() {
      const id = SAMPLES[pk++ % SAMPLES.length]; if (!await cut(() => app.pack(id))) return; scene = { kind: 'pack', id, from: now(), long: 24 }; penny.sound.chime(); penny.say('pack', 'pack-' + id, 'pack-note', 'pack-end');
    },
  };
  const now = () => performance.now() / 1000;
  async function next() {
    if (!on) return; scene = null; penny.skip(); if (step >= TOUR.length || only !== 'all' && app.here() !== only) { step = 0; const to = only !== 'all' ? only : places().find(k => k !== app.here()); if (to !== app.here()) { penny.say(to); if (!await cut(() => app.go(to))) return next2(); } }
    let k = TOUR[step++]; if (who !== 'ALL') { if (byName.includes(k)) k = who; else if (k === 'office' && who !== 'USPS') k = who; } if (byName.includes(k)) await SCENES.truck(k); else await SCENES[k](); if (on && !scene) next2();
  }
  const next2 = () => { const t = token; setTimeout(() => { if (on && !scene && t === token) next(); }, 1500); }; // whatever went wrong, the show goes on

  /* once a second: the card, and what Penny says about what is on screen */
  function chat(s, t) {
    if (s.kind !== 'truck') return; const r = app.trucks()[s.i], p = r.p; if (!p) return; const age = t - s.from;
    if (!s.ride && age > ABOVE && penny.quiet() > .8) { s.ride = true; app.truck(s.i, true); if (penny.on) penny.say(fresh(some('ride')), s.note ? fresh(some('note')) : []); return; }
    if (p.leg !== s.leg || p.moving !== s.moving) { const came = s.moving === true && !p.moving; s.leg = p.leg; s.moving = p.moving; if (came) { penny.sound.bell(); if (p.home) penny.say('home'); else if (penny.quiet() > 3 && s.said % 2 === 0) { s.said++; penny.say(p.leg === r.legs.length - 2 ? 'last' : fresh(some('stop'))); } } }
    s.still = p.moving ? 0 : s.still || t; if (auto && s.still && t - s.still > PARKED && age > ABOVE + 12 && !penny.busy()) s.long = 0; if (penny.quiet() < CHAT || s.still && t - s.still > 6) return; s.said++; const left = r.legs.length - 1 - p.leg - (p.moving ? 0 : 1), of = 'left-' + left; penny.say(!s.left && LINES[of] ? (s.left = of) : s.said % 5 === 4 ? fresh(some('joke')) : s.said % 7 === 5 ? fresh(some('tip')) : fresh([...some(s.k), ...some(s.by), ...some(s.by)]));
  }
  const far = m => (m < 305 ? `${Math.max(10, Math.round(m * 3.281 / 10) * 10)} ft` : `${(m / 1609.3).toFixed(1)} mi`), rows = l => l.map(([a, b, c, x]) => `<p class="air-row${x ? ' ' + x : ''}">${c ? `<s style="background:${c}"></s>` : ''}<span>${esc(a)}</span><b>${esc(b)}</b></p>`).join('');
  function paint() {
    const s = scene; let h = ''; if (s?.kind === 'truck') { const r = app.trucks()[s.i], p = r.p, o = app.offices()[r.po], c = CARRIERS[r.by], n = r.legs.length - 1; if (p) { const l = r.legs[p.leg], done = Math.min(n, p.leg + (p.moving ? 0 : 1)), due = r.legs.slice(p.leg + 1, p.leg + 3).map((x, i) => [(i ? 'After that, ' : 'Then ') + app.stop(r, x).replace(/^Back/, 'back'), app.clock(r.start + p.lap * r.lap + x.t1), '', i ? 'more' : '']); h = `<div class="air-truck" style="background:${c.color};color:${c.ink}"><p>${esc(app.label(r))}</p><small>${p.home ? 'Loading at' : p.moving ? 'Next stop' : 'Stopped at'}</small><b class="${app.stop(r, l).length > 19 ? 'long' : ''}">${esc(p.home ? o.name : app.stop(r, l))}</b><em>${p.moving ? far(l.b - p.d) : p.home ? 'Back out soon' : 'Delivering'}</em><div class="air-bar"><i style="width:${(done / n * 100).toFixed(1)}%"></i></div></div><div class="air-body">${rows([[`${KINDS[r.k].name}`, `${done} of ${n} stops`], ...due, ['Out since', app.clock(r.start), '', 'more'], ['Driven so far', far(p.lap * r.len + p.d), '', 'more']])}<p>From ${esc(o.name)}, ${esc(o.addr)}</p></div>`; } }
    else if (s?.kind === 'office') { const o = app.offices()[s.i], l = app.trucks().filter(r => r.po === s.i); h = `<div class="air-truck" style="background:#12356f;color:#fff"><p>Post office</p><b class="${o.name.length > 15 ? 'long' : ''}">${esc(o.name)}</b><em>${esc(o.addr)}, ${esc(o.zip)}</em></div><div class="air-body">${rows([['Trucks out', `${l.filter(r => r.p).length} of ${l.length}`], ['Stops made today', app.done(s.i).stops.toLocaleString('en-US')]])}${rows(l.slice(0, 4).map(r => ['Route ' + r.no, r.p ? r.p.home ? 'Loading' : app.stop(r, r.legs[r.p.leg]) : 'In for the night']))}</div>`; }
    else if (s?.kind === 'wide') h = `<div class="air-truck" style="background:#12356f;color:#fff"><p>${esc(app.name())}</p><b>${app.out()} trucks out</b></div><div class="air-body">${rows([['Stops made today', app.done().stops.toLocaleString('en-US')], ['Miles driven today', app.done().miles.toLocaleString('en-US')]])}${rows(byName.map(c => [c, app.trucks().filter(r => r.by === c && r.p).length, c === 'USPS' ? '#d3242f' : CARRIERS[c].color]))}</div>`;
    else if (s?.kind === 'pack') { const p = app.sample(s.id); h = `<div class="air-truck" style="background:${CARRIERS[p.by].color};color:${CARRIERS[p.by].ink}"><p>A sample package, by ${p.by}</p><b class="long">${esc(p.name.replace('Sample: ', '').replace(/^./, c => c.toUpperCase()))}</b><em>${esc(p.from.replace(/ \d{5}$/, ''))} to New York</em></div><div class="air-body">${rows(p.scans.slice(0, 3).map(x => [x.at, /depart|left/i.test(x.what) ? 'Left' : /arriv/i.test(x.what) ? 'Arrived' : /out for/i.test(x.what) ? 'Out for delivery' : /deliver/i.test(x.what) ? 'Delivered' : 'Picked up']).concat([['On the way', p.took], ['Service', p.service]]))}</div>`; }
    if (h !== html) card.innerHTML = html = h; card.hidden = !h; $('time').hidden = s?.kind === 'pack'; $('time').innerHTML = `${app.clock()}<span> ${esc(app.place())}</span>`; const w = s?.kind !== 'pack' && weather(app.here()); $('.air-wx').hidden = !w; if (w) $('.air-wx').innerHTML = `${w.temp}°<span> ${esc(w.words)}</span>`; $('.air-tag').textContent = s?.kind === 'pack' ? 'Sample' : app.live() ? 'Live simulation' : 'Simulation';
  }
  const COMING = { office: 'A stop at a post office.', wide: 'The whole map.', pack: 'A package’s trip across the country.' }, coming = () => { if (!auto) return ''; const k = TOUR[step]; return step >= TOUR.length ? (only === 'all' ? `Off to ${app.name(places().find(p => p !== app.here()))}.` : '') : who !== 'ALL' && (byName.includes(k) || k === 'office' && who !== 'USPS') ? `Another ${who} truck.` : COMING[k] || `${k === 'Amazon' ? 'An' : 'A'} ${k} truck.`; };
  function strip(n) { if (!info || n - turned < STRIP) return; turned = n; const [a, b] = news.next(scene, coming()), box = $('.air-news'); box.classList.add('turn'); setTimeout(() => { box.firstChild.textContent = a; box.lastChild.textContent = b; box.classList.remove('turn'); }, 260); }
  let beat = 0; function frame(t, dt) { if (!on) return; penny.draw(t, dt); const n = now(); if (n - beat < .25) return; beat = n; const s = scene; paint(); if (s) strip(n); $('.air-tap').hidden = !sound || penny.sound.live(); if (s) { chat(s, n); const p = s.kind === 'truck' && app.trucks()[s.i].p, moving = p && p.moving && s.ride; penny.sound.drive(moving && sound ? .7 : 0); if (auto && n - s.from > s.long && (!penny.busy() || n - s.from > s.long + 14)) next(); } }

  /* controls */
  const labels = () => { key('auto').textContent = auto ? 'Auto: on' : 'Auto: off'; key('sound').textContent = sound ? 'Sound: on' : 'Sound: off'; key('penny').textContent = host ? 'Penny: on' : 'Penny: off'; key('place').textContent = only === 'all' ? 'Both places' : app.name(only); key('carrier').textContent = who === 'ALL' ? 'All carriers' : who + ' only'; key('info').textContent = info ? 'Info: on' : 'Info: off'; key('hat').hidden = !host; el.classList.toggle('bare', !info); };
  const layout = () => { const tall = innerHeight > innerWidth, w = innerWidth, h = innerHeight; for (const c of app.cams()) on ? c.setViewOffset(w, h, tall ? w * .09 : -w * .02, tall ? h * .012 : 0, w, h) : c.clearViewOffset(); };
  const ACT = {
    next() { next(); }, auto() { auto = !auto; if (auto && scene) scene.from = Math.max(scene.from, now() - scene.long + 6); }, sound() { sound = !sound; sound ? penny.sound.open() : penny.sound.close(); }, penny() { host = !host; host ? (penny.start(), penny.say(fresh(some('join')))) : penny.stop(); }, place() { const l = ['all', ...places()]; only = l[(l.indexOf(only) + 1) % l.length]; if (only !== 'all' && only !== app.here()) next(); },
    carrier() { const l = ['ALL', ...byName]; who = l[(l.indexOf(who) + 1) % l.length]; if (who !== 'ALL' && scene?.by !== who) { scene = null; penny.skip(); SCENES.truck(who); } }, office: () => run('office'), pack: () => run('pack'), wide: () => run('wide'), fact() { penny.skip(); penny.say(fresh([...some('fact'), ...some(app.here())])); penny.cheer(); }, info() { info = !info; turned = 0; }, hat: () => penny.dress(), exit: () => stop(), theme: () => app.theme(),
  };
  const run = k => { scene = null; penny.skip(); SCENES[k]().then(() => { if (on && !scene) next2(); }); }, KEYS = { n: 'next', a: 'auto', s: 'sound', b: 'penny', m: 'place', c: 'carrier', v: 'office', j: 'pack', w: 'wide', f: 'fact', i: 'info', o: 'hat', t: 'theme', escape: 'exit' };
  el.addEventListener('click', e => { const k = e.target.closest('[data-air]')?.dataset.air; if (k) { ACT[k](); labels(); } });
  const wake = () => { el.classList.add('show'); document.body.classList.remove('quiet'); clearTimeout(idle); idle = setTimeout(() => { el.classList.remove('show'); document.body.classList.add('quiet'); }, 3200); };
  for (const n of ['pointermove', 'pointerdown', 'keydown']) addEventListener(n, () => { if (!on) return; wake(); if (n !== 'pointermove' && sound && !penny.sound.live()) penny.sound.open(); }, { passive: true });
  addEventListener('keydown', e => { const k = KEYS[e.key.toLowerCase()]; if (!on || !k || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); ACT[k](); labels(); });
  const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }; document.addEventListener('visibilitychange', () => { if (on && !document.hidden) awake(); }); addEventListener('resize', () => on && layout()); document.addEventListener('fullscreenchange', () => on && layout());

  function start(o = '') { // o: words from the address, like "monmouth,ups"
    if (on) return; on = true; const w = o.toLowerCase().split(/[^a-z]+/); only = w.includes('monmouth') ? 'monmouth' : w.some(x => x === 'ny' || x === 'newyork') ? 'ny' : 'all'; who = byName.find(b => w.includes(b.toLowerCase())) || 'ALL'; before = app.begin(); step = 0; visits = 0; noted = 0; told = []; seen = []; scene = null; auto = true;
    document.body.classList.add('stream'); el.hidden = false; el.classList.add('cut'); if (host) penny.start(); if (sound) penny.sound.open(); labels(); layout(); wake(); awake(); try { document.documentElement.requestFullscreen?.()?.catch(() => {}); } catch {} next();
  }
  function stop() { if (!on) return; on = false; token++; scene = null; penny.stop(); penny.sound.close(); el.hidden = true; el.classList.remove('cut', 'show'); document.body.classList.remove('stream', 'quiet'); clearTimeout(idle); lock?.release?.().catch(() => {}); lock = null; layout(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); app.end(before); }
  return { start, stop, frame, get on() { return on; }, get scene() { return scene; } };
}

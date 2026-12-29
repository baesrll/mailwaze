// Penny, the robot mailbox who hosts the stream: a small 3D figure, her recorded voice, and the captions
import * as THREE from '../vendor/three.module.min.js';
import { LINES } from './lines.js';
import { still } from './view.js';

const OUTFITS = ['cap', 'santa', 'party', 'straw'], season = () => { const d = new Date(), m = d.getMonth() + 1, n = d.getDate(); return m === 12 && n < 26 ? 'santa' : m === 12 || (m === 1 && n < 2) ? 'party' : m > 5 && m < 9 ? 'straw' : 'cap'; };

function figure(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(25, 1, .1, 50); cam.position.set(0, .35, 9.4); cam.lookAt(0, -.02, 0);
  scene.add(new THREE.HemisphereLight('#ffffff', '#56617a', 2.2)); const sun = new THREE.DirectionalLight('#fff4e0', 2.5); sun.position.set(-3, 5, 6); scene.add(sun); const rim = new THREE.DirectionalLight('#9cc4ff', 1.5); rim.position.set(5, 2, -3); scene.add(rim);
  const M = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .42, metalness: .05, ...o }), blue = M('#2360bd'), deep = M('#17458f'), navy = M('#14244c', { roughness: .75 }), dark = M('#0b0e16', { roughness: .3 }), white = M('#fbfaf5', { roughness: .7 }), red = M('#d3242f'), gold = M('#ffb020', { roughness: .35 }), straw = M('#e9c77b', { roughness: .95 });
  const put = (p, g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; }, group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }, all = group(scene), body = group(all);
  const slab = (w, h, d, r, round) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); if (round) { s.lineTo(x, y - x); s.absarc(0, y - x, x, 0, Math.PI); } else { s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); } s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); const b = Math.min(.06, d / 4), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 30 }); g.translate(0, 0, -d / 2 + b); return g; };
  // the box, with a round top, and the little collar it stands on
  put(body, slab(1.56, 2.5, 1.16, .16, true), blue, 0, .02); put(body, slab(1.66, .16, 1.26, .07), deep, 0, -1.16);
  for (const x of [-.38, .38]) { put(all, new THREE.CylinderGeometry(.13, .13, .5, 20), navy, x, -1.42); const s = put(all, new THREE.SphereGeometry(.25, 26, 18), dark, x, -1.7, .1); s.scale.set(.95, .58, 1.35); }
  // eyes on a dark window
  put(body, slab(1.24, .68, .1, .2), dark, 0, .62, .6); const fc = document.createElement('canvas'); fc.width = 300; fc.height = 160; const g = fc.getContext('2d'), tex = new THREE.CanvasTexture(fc); tex.colorSpace = THREE.SRGBColorSpace; put(body, new THREE.PlaneGeometry(1.16, .62), new THREE.MeshBasicMaterial({ map: tex, transparent: true }), 0, .62, .665);
  // the mail slot is her mouth: the door swings down as she talks, and there is a letter inside
  put(body, slab(1.18, .46, .08, .08), deep, 0, .02, .6); put(body, slab(1.02, .32, .05, .05), dark, 0, .03, .635); const letter = put(body, slab(.74, .2, .02, .02), white, 0, .05, .665), lid = group(body, 0, -.13, .68); put(lid, slab(1.02, .31, .05, .05), blue, 0, .16); put(lid, slab(.42, .05, .07, .02), gold, 0, .25, .05);
  // an envelope on the front, and the red flag at her side
  put(body, slab(.62, .42, .03, .04), white, 0, -.6, .615); for (const x of [-1, 1]) { const l = put(body, new THREE.BoxGeometry(.36, .028, .02), red, x * .145, -.53, .64); l.rotation.z = x * .62; } const flag = group(body, .86, -.1, .12); put(flag, slab(.07, .82, .05, .02), red, 0, .36); put(flag, slab(.06, .26, .34, .02), red, 0, .64, .16); put(flag, new THREE.CylinderGeometry(.08, .08, .08, 20), gold).rotation.z = Math.PI / 2;
  const arm = x => { const a = group(all, x * .9, -.2, .12); put(a, new THREE.SphereGeometry(.15, 20, 16), deep); put(a, new THREE.CapsuleGeometry(.105, .46, 8, 18), deep, 0, -.32); put(a, new THREE.CylinderGeometry(.13, .13, .07, 24), gold, 0, -.57); put(a, new THREE.SphereGeometry(.17, 24, 18), white, 0, -.72); return a; }, L = arm(-1), R = arm(1), note = group(L, 0, -.86, .1); note.rotation.x = 1.2; put(note, slab(.56, .36, .03, .03), white); put(note, slab(.12, .13, .04, .01), red, .18, .08);
  const hats = {}, head = group(body, 0, 1.24, .02); { const c = hats.cap = group(head); c.rotation.x = -.06; put(c, new THREE.CylinderGeometry(.66, .6, .24, 44), navy, 0, .04); put(c, new THREE.CylinderGeometry(.78, .67, .2, 44), navy, 0, .25); put(c, new THREE.CylinderGeometry(.62, .62, .06, 44), gold, 0, -.03); const p = put(c, new THREE.CylinderGeometry(.74, .8, .05, 40, 1, false, -1.25, 2.5), dark, 0, -.1, .26); p.rotation.x = .24; put(c, slab(.26, .18, .04, .02), white, 0, .2, .72); }
  { const s = hats.santa = group(head), fur = M('#ffffff', { roughness: 1 }); put(s, new THREE.TorusGeometry(.56, .14, 14, 40), fur, 0, -.02).rotation.x = Math.PI / 2; const c = put(s, new THREE.ConeGeometry(.56, .95, 36), red, .08, .42); c.rotation.z = -.22; put(s, new THREE.SphereGeometry(.15, 20, 16), fur, .24, .9); }
  { const p = hats.party = group(head); p.rotation.z = -.14; for (let i = 0; i < 5; i++) put(p, new THREE.CylinderGeometry(.42 * (1 - (i + 1) / 5) + .002, .42 * (1 - i / 5), .2, 36), i % 2 ? white : i % 4 ? gold : red, 0, .06 + i * .2); put(p, new THREE.SphereGeometry(.12, 20, 16), gold, 0, 1.06); }
  { const s = hats.straw = group(head); put(s, new THREE.CylinderGeometry(1.02, 1.06, .05, 48), straw, 0, -.04); put(s, new THREE.CylinderGeometry(.5, .58, .34, 40), straw, 0, .15); put(s, new THREE.CylinderGeometry(.585, .6, .1, 40), red, 0, .04); }
  let mouth = 0, talk = 0, blink = 2, wave = 0, joy = 0, up = 0;
  function face(t) {
    g.clearRect(0, 0, 300, 160); g.fillStyle = g.strokeStyle = '#8fdcff'; g.lineWidth = 15; g.lineCap = 'round'; const look = Math.sin(t * .7) * 7, shut = blink < .13;
    for (const x of [88, 212]) { if (joy > 0 || wave > .4) { g.beginPath(); g.arc(x, 92, 25, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else { const h = shut ? 8 : 62; g.beginPath(); g.roundRect(x - 20 + look, 80 - h / 2, 40, h, Math.min(18, h / 2)); g.fill(); if (!shut) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 7 + look, 66, 7, 0, 7); g.fill(); g.fillStyle = '#8fdcff'; } } g.save(); g.globalAlpha = .55; g.fillStyle = '#ff8fa3'; g.beginPath(); g.ellipse(x + (x < 150 ? -46 : 46), 124, 17, 10, 0, 0, 7); g.fill(); g.restore(); }
    tex.needsUpdate = true;
  }
  return {
    size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
    wear(o) { for (const k in hats) hats[k].visible = k === o; }, greet() { wave = 2.6; }, cheer() { joy = 2.2; },
    draw(t, dt, speaking, level) {
      const m = still.matches ? 0 : 1, near = (a, b, k) => a + (b - a) * Math.min(1, dt * k); mouth = near(mouth, speaking ? Math.min(1, level) : 0, 24); talk = near(talk, speaking ? 1 : 0, 5); wave = Math.max(0, wave - dt); joy = Math.max(0, joy - dt); up = near(up, wave > 0 || joy > 0 ? 1 : 0, 8); blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3.4;
      all.position.y = (Math.sin(t * 1.7) * .03 + (joy > 0 ? Math.abs(Math.sin(t * 7)) * .16 : 0)) * m; all.rotation.y = -.2 + Math.sin(t * .55) * .09 * m; body.rotation.z = (Math.sin(t * 1.1) * .018 + Math.sin(t * 4.6) * .022 * talk) * m; body.scale.y = 1 + (Math.sin(t * 5.1) * .008 * talk + mouth * .012) * m;
      lid.rotation.x = .06 + mouth * 1.05; letter.position.z = .665 + mouth * .05; flag.rotation.x = 1.45 - up * 1.45; R.rotation.set(-.1, 0, .2 + up * 2.3 + Math.sin(t * 11) * .26 * up * m); L.rotation.set(-.55 - talk * (.5 + Math.sin(t * 3.4) * .2 * m), 0, -.18 - talk * .14); face(t * m + .4); gl.render(scene, cam);
    },
  };
}

/* sound: her lines, a chime, a doorbell and the quiet hum of a truck. Everything but the voice is made here as it plays. */
function audio() {
  let ctx = null, out, eye, hum, level = new Uint8Array(256), node = null; const files = {}, clips = {};
  const file = p => files[p] ||= fetch(`voice/${p}.mp3`).then(r => { if (!r.ok) throw Error(p); return r.arrayBuffer(); }).catch(e => { delete files[p]; throw e; });
  const tone = (f, at, len, v, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; const t = ctx.currentTime + at; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); };
  const a = {
    on: false, live: () => a.on && ctx?.state === 'running',
    async open() { // browsers only let sound start after a tap; streaming programs let it start at once
      a.on = true; if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ctx = new C(); out = ctx.createDynamicsCompressor(); out.connect(ctx.destination); eye = ctx.createAnalyser(); eye.fftSize = 512; eye.connect(out);
        const o = ctx.createOscillator(), p = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'triangle'; p.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 240; g.gain.value = 0; o.connect(f); p.connect(f); f.connect(g).connect(out); o.start(); p.start(); hum = { o, p, g }; }
      await Promise.race([ctx.resume().catch(() => {}), new Promise(f => setTimeout(f, 400))]); return ctx.state === 'running';
    },
    close() { a.on = false; a.stop(); a.drive(0); }, stop() { try { node?.stop(); } catch {} node = null; },
    async clip(k) { const [, , p, from, len] = LINES[k]; return clips[k] ||= await ctx.decodeAudioData((await file(p)).slice(from, from + len)); },
    async play(k, still_) { const b = await a.clip(k); if (!still_() || !a.live()) return 0; a.stop(); node = ctx.createBufferSource(); node.buffer = b; node.connect(eye); node.start(); return b.duration; },
    loud() { if (!eye) return 0; eye.getByteTimeDomainData(level); let s = 0; for (const v of level) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / level.length) / 22); },
    chime() { if (a.live()) { tone(784, 0, .5, .1); tone(1175, .13, .8, .09); } }, bell() { if (a.live()) { tone(659, 0, .9, .09); tone(523, .34, 1.2, .09); } },
    drive(v) { if (!hum) return; const t = ctx.currentTime; hum.g.gain.setTargetAtTime(v ? .05 + v * .035 : 0, t, .35); hum.o.frequency.setTargetAtTime(62 + v * 70, t, .4); hum.p.frequency.setTargetAtTime(93 + v * 104, t, .4); },
  }; return a;
}

export function createPenny(el) { // el holds .who (her canvas) and .words (the caption)
  const canvas = el.querySelector('canvas'), words = el.querySelector('.words'), sound = audio(); let fig = null, on = false, queue = [], now = null, run = 0, outfit = season(), quietAt = 0, W = 0;
  const show = t => { words.textContent = t; words.hidden = !t; };
  async function next() {
    const me = ++run, k = queue.shift(); if (!k) { now = null; quietAt = performance.now(); setTimeout(() => { if (run === me && !now) show(''); }, 1300); return; }
    const [text, secs] = LINES[k]; now = { k, from: performance.now() }; show(text); let len = secs + .55; const fresh = () => run === me && on;
    if (sound.live()) try { len = (await Promise.race([sound.play(k, fresh), new Promise((_, f) => setTimeout(f, 5000))]) || secs) + .3; } catch { /* the caption still shows */ } if (!fresh()) return; setTimeout(() => { if (fresh()) next(); }, len * 1000);
  }
  const penny = {
    sound, get on() { return on; }, busy: () => !!now || queue.length > 0, quiet: () => (now || queue.length ? 0 : (performance.now() - quietAt) / 1000),
    start() { if (on) return; on = true; el.hidden = false; try { fig ||= figure(canvas); } catch (e) { console.warn(e.message); canvas.hidden = true; } W = 0; fig?.wear(outfit); fig?.greet(); },
    stop() { on = false; penny.skip(); el.hidden = true; },
    say(...keys) { if (!on) return; const l = keys.flat().filter(k => LINES[k]); if (!l.length) return; queue.push(...l); if (!now) next(); }, skip() { run++; queue = []; now = null; sound.stop(); show(''); quietAt = performance.now(); },
    dress() { outfit = OUTFITS[(OUTFITS.indexOf(outfit) + 1) % OUTFITS.length]; fig?.wear(outfit); fig?.greet(); }, greet: () => fig?.greet(), cheer: () => fig?.cheer(),
    draw(t, dt) { if (!on || !fig) return; const w = canvas.clientWidth * 1e4 + canvas.clientHeight; if (w !== W) { W = w; fig.size(); } const age = now ? (performance.now() - now.from) / 1000 : 0; fig.draw(t, dt, !!now, sound.live() ? sound.loud() : .35 + .4 * Math.abs(Math.sin(age * 9) * Math.sin(age * 3.7 + 1))); },
  }; return penny;
}

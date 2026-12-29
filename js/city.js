// A place up close, New York or Monmouth County: ground, streets and buildings from the map of the city, the post offices, and the trucks on their routes
import * as THREE from '../vendor/three.module.min.js';
import { createView, ribbon } from './view.js';
import { CARRIERS } from './carriers.js';
import { createFleet, KINDS, shapeOf, truckMaterial } from './trucks.js';

export const PAL = {
  light: { sky: '#dfe9f0', land: '#ece4d3', water: '#86b9dc', park: '#b9d3a0', road: '#b7bfcc', main: '#a6b0c0', walk: '#ddd5c3', bld: '#fffdf6', shade: '#a1a4ad', pane: '#7f97aa', lit: .42, sun: 2.5, amb: 1.7 },
  dark: { sky: '#101d3d', land: '#152244', water: '#0a1430', park: '#173940', road: '#34436f', main: '#41527f', walk: '#1b2a50', bld: '#2f4072', shade: '#101b3a', pane: '#ffcf87', lit: 1, sun: 1.5, amb: 1.25 },
};
export const C = h => new THREE.Color(h).convertLinearToSRGB(); // the ground's shaders write screen colours directly
const undelta = a => { const p = []; let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; p.push(new THREE.Vector2(x, y)); } return p; };
const FOG = `uniform vec3 uSky; uniform vec2 uFog; varying float vD; vec3 fog(vec3 c){ return mix(c,uSky,smoothstep(uFog.x,uFog.y,vD)); }`;
const rest = () => new Promise(f => setTimeout(f, 0));

/* the day: trucks go out in the morning, stop after stop, lap after lap, and are back by evening */
const ease = t => t * t * (3 - 2 * t), rnd = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function plan(r, i, scale = 10, pace = 1) {
  const pts = [], cum = [0]; let x = 0, y = 0; for (let k = 0; k < r.p.length; k += 2) { x += r.p[k]; y += r.p[k + 1]; pts.push([x / scale, -y / scale]); } for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const m = cum.at(-1), box = r.k === 'BOX', speed = pace * (box ? 7.2 : /^(UPSV|FDXV|AMZV)$/.test(r.k) ? 7.4 : 6.2), legs = []; let t = 0, at = 0; const f = m / r.m;
  r.s.forEach(([d, n, no], k) => { const go = Math.max(4, (d * f - at) / speed + 4), wait = box ? 540 : 45 + 80 * rnd(i, k); legs.push({ t0: t, t1: t + go, t2: t + go + wait, a: at, b: d * f, n, no }); t += go + wait; at = d * f; });
  const back = Math.max(4, (m - at) / speed + 4); legs.push({ t0: t, t1: t + back, t2: t + back + (box ? 1500 : 900), a: at, b: m, home: 1 }); t = legs.at(-1).t2; const start = box ? 5.5 * 3600 + rnd(i, 7) * 2400 : 8.6 * 3600 + rnd(i, 3) * 3900, laps = Math.max(1, Math.round(((box ? 19.5 : 17.3) * 3600 - start) / t));
  return { ...r, i, pts, cum, len: m, legs, lap: t, start, laps, end: start + laps * t, side: box ? 1.6 : 2.2 };
}
export function whereIs(r, tod) { // a truck at a time of day, or null when it is in for the night
  const t = tod - r.start; if (t < 0 || tod >= r.end) return null; const lap = Math.floor(t / r.lap), u = t - lap * r.lap; let lo = 0, hi = r.legs.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; r.legs[m].t0 <= u ? lo = m : hi = m - 1; }
  const l = r.legs[lo], moving = u < l.t1, f = moving ? ease((u - l.t0) / (l.t1 - l.t0)) : 1; return { d: l.a + (l.b - l.a) * f, leg: lo, lap, moving, home: l.home && !moving, left: moving ? l.t1 - u : l.t2 - u };
}
export function pointAt(r, d) { d = Math.min(r.len, Math.max(0, d)); let lo = 0, hi = r.cum.length - 2; while (lo < hi) { const m = lo + hi + 1 >> 1; r.cum[m] <= d ? lo = m : hi = m - 1; } const f = (d - r.cum[lo]) / (r.cum[lo + 1] - r.cum[lo] || 1), a = r.pts[lo], b = r.pts[lo + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }

export function createCity(data, get, area) { // area: one of the two in places.js
  const scene = new THREE.Scene(), over = new THREE.Scene(), view = createView(area.view), load = n => get(area.files(n)), hush = [];
  const U = { uSky: { value: C('#fff') }, uFog: { value: new THREE.Vector2(1, 2) }, uPx: { value: .001 }, uCut: { value: 0 }, uLit: { value: 1 } }, tint = {}, color = k => tint[k] ||= { value: C(pal[k]) }; let pal = PAL.light;
  const sun = new THREE.DirectionalLight('#fff4e0', 2.4), amb = new THREE.HemisphereLight('#eaf2ff', '#b9a98a', 1.7); sun.position.set(-.55, 1, .75); over.add(sun, amb); // over: what moves, drawn on top of the buildings from far away
  const flat = (key, geo, order) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, uC: color(key) }, depthTest: false, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying float vD; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vD=-p.z; gl_Position=projectionMatrix*p; }`, fragmentShader: `uniform vec3 uC; ${FOG} void main(){ gl_FragColor=vec4(fog(uC),1.); }` })); m.renderOrder = order; m.frustumCulled = false; scene.add(m); };
  const plane = new THREE.PlaneGeometry(900000, 900000, 40, 40); plane.rotateX(-Math.PI / 2); flat('land', plane, 0);
  const polys = list => { const v = [], ix = []; for (const rings of list) { const [o, ...h] = rings.map(undelta), n = v.length / 3; for (const p of [o, ...h].flat()) v.push(p.x, 0, -p.y); for (const f of THREE.ShapeUtils.triangulateShape(o, h)) ix.push(n + f[0], n + f[1], n + f[2]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; };
  const lines = l => l.map(a => undelta(a).map(p => [p.x, -p.y])), road = (l, w, k, o) => { const m = ribbon(l, w, U, color(k), o); scene.add(m); return m; };
  /* buildings: x*2, height*2, z*2 and brightness, eight bytes a corner */
  const bm = new THREE.ShaderMaterial({ uniforms: { ...U, uC: color('bld'), uS: color('shade'), uL: color('pane') }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP; attribute float aU; varying float vD,vS,vU; varying vec3 vP; void main(){ vP=aP.xyz*.5; vU=aU*.5; vec4 p=modelViewMatrix*vec4(vP,1.); vD=-p.z; vS=aP.w*.001; gl_Position=projectionMatrix*p; }`,
    fragmentShader: `uniform vec3 uC,uS,uL; uniform float uLit,uCut; varying float vS,vU; varying vec3 vP; ${FOG} float rnd(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ if(vD<uCut) discard; float s=vS>.99?1.:vS*(.72+.28*smoothstep(0.,45.,vP.y)); vec3 c=mix(uS,uC,s); vec2 g=vec2(vU/4.6,vP.y/4.2); float w=max(fwidth(g.x),fwidth(g.y));
        if(vS<.99){ vec2 q=fract(g); float on=step(.42,rnd(mod(floor(g),289.)+floor(vP.y/40.)))*step(.24,q.x)*step(q.x,.76)*step(.25,q.y)*step(q.y,.78); c=mix(c,uL,mix(on*.95,.14,smoothstep(.3,.9,w))*smoothstep(1.,4.5,vP.y)*uLit); }
        gl_FragColor=vec4(fog(c),1.); }` });
  function addBuildings(B) { // in one piece, or in the file's tiles, so that a big map only draws the ones in view
    let fx = 0, fy = 0, d = 0, b = 0; for (const many of B.tiles || [B.n.length]) { const vert = [], idx = [], along = [], ox = B.tiles ? fx + B.first[b * 2] : 0, oy = B.tiles ? fy + B.first[b * 2 + 1] : 0;
    for (const end = b + many; b < end; b++) {
      fx += B.first[b * 2]; fy += B.first[b * 2 + 1]; const p = [new THREE.Vector2(fx - ox, fy - oy)]; for (let i = 1; i < B.n[b]; i++) { const q = p[i - 1]; p.push(new THREE.Vector2(q.x + B.d[d++], q.y + B.d[d++])); }
      const h = B.h[b] * 2, top = vert.length / 4; for (const q of p) { vert.push(q.x, h, -q.y, 1000); along.push(0); } for (const f of THREE.ShapeUtils.triangulateShape(p, [])) idx.push(top + f[0], top + f[1], top + f[2]);
      for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length], L = Math.hypot(c.x - a.x, c.y - a.y) || 1, s = Math.round(1000 * (.5 + .28 * ((c.y - a.y) / L * -.75 + (c.x - a.x) / L * .66))), j = vert.length / 4, u = ((b * 13 + i * 7) % 400) * 12, v = Math.min(65535, u + Math.round(L)); vert.push(a.x, 0, -a.y, s, c.x, 0, -c.y, s, c.x, h, -c.y, s, a.x, h, -a.y, s); along.push(u, v, v, u); idx.push(j, j + 1, j + 2, j, j + 2, j + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('aP', new THREE.BufferAttribute(new Int16Array(vert), 4)); g.setAttribute('aU', new THREE.BufferAttribute(new Uint16Array(along), 1)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); const m = new THREE.Mesh(g, bm); m.position.set(ox / 2, 0, -oy / 2); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 7600); m.renderOrder = 10; m.frustumCulled = !!B.tiles; scene.add(m); }
  }
  const routes = data.routes.map((r, i) => plan(r, i, data.scale, area.pace)), offices = data.offices, fleet = createFleet(over, 128); routes.forEach(r => { r.by = KINDS[r.k].by; });
  /* a blue mailbox stands at every post office */
  const boxes = new THREE.InstancedMesh(shapeOf('MAILBOX'), truckMaterial(), offices.length); boxes.frustumCulled = false; boxes.renderOrder = 11; over.add(boxes); const flags = new THREE.InstancedMesh(shapeOf('FLAG'), truckMaterial(), offices.length); flags.frustumCulled = false; over.add(flags);
  /* a letter carrier walks from each stopped truck to the door and back */
  const WEAR = { USPS: [], UPS: ['#6b4122', '#3f2412', '#c99455'], FedEx: ['#5a2a99', '#2a2238', '#c99455'], Amazon: ['#2f86b8', '#26303a', '#c99455'] }, crews = Object.fromEntries(Object.entries(WEAR).map(([by, w]) => [by, ['CARRIER', 'LEG', 'LEG'].map(k => { const m = new THREE.InstancedMesh(k === 'LEG' ? shapeOf(k, ...w.slice(1, 2)) : shapeOf(k, ...w), truckMaterial(), 128); m.frustumCulled = false; m.count = 0; over.add(m); return m; })])),
    depots = offices.filter(o => o.by).map(o => { const c = CARRIERS[o.by], m = new THREE.Mesh(shapeOf('DEPOT', c.color, c.ink), truckMaterial()); m.position.set(o.x, 0, -o.y); m.rotation.y = area.yaw; m.renderOrder = 11; m.frustumCulled = false; over.add(m); return m; }), T = new THREE.Matrix4(), R = new THREE.Matrix4();
  /* the picked route, drawn on the street, and its next stop */
  let mark = null, picked = null; const red = { value: C('#e0303a') }, white = { value: C('#ffffff') }, ringMat = new THREE.MeshBasicMaterial({ color: '#e0303a', transparent: true, depthTest: false }), ring = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40).rotateX(-Math.PI / 2), ringMat); ring.renderOrder = 7; ring.visible = false; over.add(ring);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), spots = [];
  function walk(i, r, p, dist, crew, tod) { // out to the door, a moment there, and back
    const l = r.legs[p.leg], wait = l.t2 - l.t1, u = 1 - p.left / wait, reach = 6.2, go = u < .06 || u > .94 ? 0 : u < .4 ? (u - .06) / .34 : u > .6 ? (.94 - u) / .34 : 1, back = u > .6, on = go > 0 && go < 1, s = Math.max(1.05, Math.min(5, dist / 110)), out = 1.3 + go * reach, x = p.x - p.hz * out - p.hx * .6, z = p.z + p.hx * out - p.hz * .6, yaw = Math.atan2(-p.hx, -p.hz) + (back ? Math.PI : 0), step = on ? Math.sin(tod * 5.5 + i) * .55 : 0; if (!go) return; const n = crew[0].count++; crew[1].count = crew[2].count = n + 1;
    M.compose(V.set(x, .05, z), Q.setFromAxisAngle(UP, yaw), S.setScalar(s)); crew[0].setMatrixAt(n, M); [-1, 1].forEach((k, j) => { T.makeTranslation(0, .82, k * .1); R.makeRotationZ(step * k); crew[j + 1].setMatrixAt(n, T.multiply(R).premultiply(M)); });
  }
  const city = {
    scene, over, view, routes, offices, names: data.names, area, U, out: 0, clear: () => view.now.dist > 330, ready: false,
    async build() {
      const [ground, streets, blds] = await Promise.all(['ground', 'streets', 'buildings'].map(load)); flat('water', polys(ground.water), 1); flat('park', polys(ground.park), 2); const mi = lines(streets.minor), ma = lines(streets.major); hush.push(road([...mi, ...ma], 17, 'walk', { order: 3, min: 0 }), road(mi, 9.5, 'road', { order: 4, dash: 1 })); road(ma, 12, 'main', { order: 5, min: 1.6, dash: 1 }); await rest(); addBuildings(blds); city.ready = true; if (!area.more) return;
      const [g2, s2] = await Promise.all(['region-ground', 'region-streets'].map(load)); await rest(); const sea = [[[23000, -36000, 7000, -80000, -7000, -130000, -40000, -170000, -75000, -7e5, 7e5, -7e5, 7e5, 70000, 173000, 62000, 173000, -36000]].map(p => p.map((v, i) => i < 2 ? v : v - p[i - 2]))]; // open sea past the edge of the mapped area, roughly
      flat('water', polys([...g2.water, ...sea]), 1); flat('park', polys(g2.park), 2); await rest(); road(lines(s2.minor), 9, 'road', { order: 4, min: 1 }); road(lines(s2.major), 13, 'main', { order: 4, min: 1.4 });
    },
    look(p, dark) { pal = p; U.uSky.value.copy(C(p.sky)); scene.background = new THREE.Color(p.sky); for (const k in tint) tint[k].value.copy(C(p[k])); U.uLit.value = p.lit; sun.intensity = p.sun; amb.intensity = p.amb; amb.groundColor.set(dark ? '#25345c' : '#b9a98a'); amb.color.set(dark ? '#b9cbff' : '#eaf2ff'); },
    pick(i) { picked = i; if (mark) { for (const m of mark) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } mark = null; } if (i != null) { mark = [ribbon([routes[i].pts], .9, U, white, { order: 6, min: 7 }), ribbon([routes[i].pts], .5, U, red, { order: 7, min: 4 })]; scene.add(...mark); } },
    place(i, tod) { // where a truck is drawn and which way it points; near a stop it pulls to the curb
      const r = routes[i], w = whereIs(r, tod); if (!w) return null; const a = pointAt(r, w.d), b = pointAt(r, w.d + 5), c = pointAt(r, w.d - 5); let dx = b[0] - c[0], dz = b[1] - c[1]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const l = r.legs[w.leg], near = 1 - Math.min(1, Math.min(Math.abs(w.d - l.a), Math.abs(l.b - w.d)) / 22), s = r.side + 1.6 * ease(near); return { ...w, x: a[0] - dz * s, z: a[1] + dx * s, yaw: Math.atan2(-dz, dx), hx: dx, hz: dz };
    },
    zoomOf: dist => Math.min(40 * area.big, Math.max(1, dist / 125)), // trucks are drawn bigger the further away you are
    boxOf: dist => Math.min(150 * area.big, Math.max(3.2, dist / 62)),
    frame(tod, w, h, t) {
      const v = view.now, z = city.zoomOf(v.dist); U.uFog.value.set(v.dist * 1.7 + 2600, v.dist * 5 + 9000); U.uPx.value = 2 * Math.tan(view.cam.fov * Math.PI / 360) / h; U.uCut.value = v.dist < 60 ? v.dist * .82 : v.dist < 420 ? v.dist * .62 : 0; fleet.begin(); for (const m of hush) m.visible = v.dist < 15000; spots.length = 0; let out = 0; for (const c in crews) for (const m of crews[c]) m.count = 0;
      routes.forEach((r, i) => { const p = city.place(i, tod); if (!p) return; out++; if (v.dist < 900 && !p.moving && !p.home && r.k !== 'BOX') walk(i, r, p, v.dist, crews[r.by], tod); if (city.only && !city.only.has(r.k) && i !== picked) return; const s = i === picked ? z * (v.dist > 60 ? 1.4 : 1) : r.k === 'BOX' ? z * .82 : z; fleet.set(r.k, p.x, .05, p.z, p.yaw, s); spots.push([i, p.x, KINDS[r.k].size[2] * s * .6, p.z]); }); city.out = out; fleet.flush(); for (const c in crews) for (const m of crews[c]) m.instanceMatrix.needsUpdate = true; for (const m of depots) m.scale.setScalar(Math.min(30 * area.big, Math.max(1, v.dist / 230)));
      const bs = city.boxOf(v.dist); offices.forEach((o, i) => boxes.setMatrixAt(i, M.compose(V.set(o.x, 0, -o.y), Q.setFromAxisAngle(UP, v.yaw + Math.PI * .86), S.setScalar(o.by ? 0 : bs * (o.t || o.plant ? 1 : .6))))); boxes.instanceMatrix.needsUpdate = true; offices.forEach((o, i) => { const s = Math.min(26 * area.big, Math.max(1.15, v.dist / 420)) * (!o.by && (o.t || o.plant) ? 1 : 0), a = v.yaw - Math.PI / 2, off = bs * .75; flags.setMatrixAt(i, M.compose(V.set(o.x + Math.cos(a) * off, 0, -o.y - Math.sin(a) * off), Q.setFromAxisAngle(UP, a), S.setScalar(s))); }); flags.instanceMatrix.needsUpdate = true;
      ring.visible = false; if (picked != null) { const p = city.place(picked, tod); if (p) { const l = routes[picked].legs[p.leg], q = pointAt(routes[picked], l.b); ring.visible = true; ring.position.set(q[0], .4, q[1]); ring.scale.setScalar(Math.max(1.2, v.dist / 55) * (1 + .12 * Math.sin(t * 4))); } }
    },
    spots,
  }; return city;
}

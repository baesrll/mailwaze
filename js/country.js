// The whole country: states, simplified highway lines between cities, the long-haul trucks, and one package's journey
import * as THREE from '../vendor/three.module.min.js';
import { createView, ribbon } from './view.js';
import { createFleet, shapeOf, truckMaterial } from './trucks.js';
import { C } from './city.js';
import { CARRIERS, byName } from './carriers.js';

const KM = 4.72, TOP = 7; // kilometres in one unit of this map, and how thick the land is drawn
const PAL = {
  light: { sky: '#8fc0e2', land: ['#f6ead0', '#efdfc0', '#f9f1de'], edge: '#cdb68d', way: '#9aa6ba', walk: '#fffaf0', air: '#ffffff', sun: 2.2, amb: 1.9 },
  dark: { sky: '#0a1430', land: ['#26386b', '#21315f', '#2c4078'], edge: '#4d64a3', way: '#6f84bd', walk: '#182548', air: '#7f95d6', sun: 1.5, amb: 1.5 },
};
const rnd = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const measure = pts => { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return c; };
const along = (pts, cum, d) => { d = Math.min(cum.at(-1), Math.max(0, d)); let i = 0; while (i < cum.length - 2 && cum[i + 1] <= d) i++; const f = (d - cum[i]) / (cum[i + 1] - cum[i] || 1), a = pts[i], b = pts[i + 1] || a, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return { x: a[0] + dx * f, z: a[1] + dz * f, hx: dx / L, hz: dz / L, yaw: Math.atan2(-dz, dx) }; };

export function createCountry(usa) {
  const scene = new THREE.Scene(), view = createView({ x: 487, z: 325, dist: 860, yaw: Math.PI / 2, pitch: .82, near: 45, far: 1500, edge: [-20, 1000, -20, 640] });
  const U = { uSky: { value: C('#fff') }, uFog: { value: new THREE.Vector2(1, 2) }, uPx: { value: .001 } }, way = { value: C('#fff') }, walk = { value: C('#fff') }, air = { value: C('#fff') }, sun = new THREE.DirectionalLight('#fff4e0', 2), amb = new THREE.HemisphereLight('#f2f7ff', '#c9b893', 1.8); sun.position.set(-.6, 1, .8); scene.add(sun, amb);
  const mats = [0, 1, 2].map(() => new THREE.MeshLambertMaterial()), edge = new THREE.LineBasicMaterial(), v = [];
  usa.states.forEach((s, i) => s.g.forEach(a => { const p = []; for (let k = 0; k < a.length; k += 2) p.push(new THREE.Vector2(a[k] / 10, -a[k + 1] / 10)); const g = new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: TOP, bevelEnabled: false }); g.rotateX(-Math.PI / 2); scene.add(new THREE.Mesh(g, mats[(i * 7) % 3])); p.forEach((q, k) => { const r = p[(k + 1) % p.length]; v.push(q.x, TOP + .15, -q.y, r.x, TOP + .15, -r.y); }); }));
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); scene.add(new THREE.LineSegments(eg, edge));
  const hubs = usa.hubs.map(([name, st, x, z], i) => ({ i, name, st, x, z, to: [] }));
  const links = usa.links.map(([a, b, road], i) => { const A = hubs[a], B = hubs[b], dx = B.x - A.x, dz = B.z - A.z, k = (rnd(i, 5) - .5) * .16, pts = Array.from({ length: 13 }, (_, j) => { const t = j / 12, o = 4 * t * (1 - t) * k; return [A.x + dx * t - dz * o, A.z + dz * t + dx * o]; }), cum = measure(pts), l = { i, a, b, road, pts, cum, len: cum.at(-1), air: road === 'air' }; A.to.push([b, l]); B.to.push([a, l]); return l; });
  const drive = links.filter(l => !l.air); scene.add(ribbon(drive.map(l => l.pts), 3.4, U, walk, { y: TOP + .2, min: 4, order: 3, depth: true }), ribbon(drive.map(l => l.pts), 1.5, U, way, { y: TOP + .3, min: 1.8, order: 4, depth: true }), ribbon(links.filter(l => l.air).map(l => l.pts), 1, U, air, { y: TOP + .4, min: 2, dash: 2, order: 4 }));
  const plants = new THREE.InstancedMesh(shapeOf('PLANT'), truckMaterial(), hubs.length); plants.frustumCulled = false; plants.renderOrder = 11; scene.add(plants);
  const fleet = createFleet(scene, 200), haul = drive.flatMap(l => [0, 1].flatMap(way => Array.from({ length: l.len > 50 && way ^ l.i & 1 ? 1 : 0 }, (_, k) => ({ l, way, by: byName[(l.i + k) % 4], at: rnd(l.i * 9 + k, way + 1) }))));
  const parcel = new THREE.Mesh(shapeOf('PARCEL'), truckMaterial()); parcel.renderOrder = 20; parcel.visible = false; scene.add(parcel);
  const pinGeo = new THREE.CylinderGeometry(1, 1, 1, 24), pins = [], red = { value: C('#dd2f3a') }, white = { value: C('#ffffff') }, later = { value: C('#8b6f3d') }; let drawn = [], trip = null;
  // the shortest way over the highway lines between two places on the map
  function route(a, b) {
    const far = Math.hypot(a.x - b.x, a.z - b.z); if (far < 38) return [[a.x, a.z], [b.x, b.z]]; const close = p => hubs.map(h => [Math.hypot(h.x - p.x, h.z - p.z), h.i]).sort((x, y) => x[0] - y[0]).slice(0, 3), S = close(a), E = new Map(close(b).map(([d, i]) => [i, d])), D = new Map(S.map(([d, i]) => [i, d * 1.25])), prev = new Map(), done = new Set(); let best = far * 1.6, end = -1;
    for (;;) { let u = -1, d = 1e9; for (const [i, x] of D) if (!done.has(i) && x < d) { d = x; u = i; } if (u < 0 || d >= best) break; done.add(u); if (E.has(u) && d + E.get(u) * 1.25 < best) { best = d + E.get(u) * 1.25; end = u; } for (const [w, l] of hubs[u].to) if (d + l.len < (D.get(w) ?? 1e9)) { D.set(w, d + l.len); prev.set(w, [u, l]); } }
    const mid = []; while (end >= 0) { const p = prev.get(end); if (!p) { mid.unshift([hubs[end].x, hubs[end].z]); break; } mid.unshift(...(p[1].b === end ? p[1].pts : p[1].pts.slice().reverse()).slice(1)); end = p[0]; } return [[a.x, a.z], ...mid, [b.x, b.z]].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > .3);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), spots = [];
  const country = {
    scene, view, hubs, U, spots, links, trip: () => trip,
    look(p, dark) { const k = PAL[dark ? 'dark' : 'light']; U.uSky.value.copy(C(k.sky)); scene.background = new THREE.Color(k.sky); k.land.forEach((c, i) => mats[i].color.set(c)); edge.color.set(k.edge); way.value.copy(C(k.way)); walk.value.copy(C(k.walk)); air.value.copy(C(k.air)); later.value.copy(C(dark ? '#c9a566' : '#8b6f3d')); sun.intensity = k.sun; amb.intensity = k.amb; amb.groundColor.set(dark ? '#25345c' : '#c9b893'); },
    // stops: places scanned so far, in order; dest: where it is going; ahead: hours of driving since the last scan, when it was on its way
    show(stops, dest, ahead, done, by = 'USPS') {
      for (const m of drawn) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } drawn = []; for (const p of pins.splice(0)) { scene.remove(p); p.material.dispose(); } trip = null; parcel.visible = false; const all = [...stops]; if (dest && !(stops.length && Math.hypot(stops.at(-1).x - dest.x, stops.at(-1).z - dest.z) < 6)) all.push(dest); if (!all.length) return null;
      let pts = [[all[0].x, all[0].z]]; const at = [0]; for (let i = 1; i < all.length; i++) { const r = route(all[i - 1], all[i]); pts.push(...r.slice(1)); at.push(measure(pts).at(-1)); } if (pts.length < 2) pts = [pts[0], [pts[0][0] + .01, pts[0][1]]]; const cum = measure(pts), last = at[Math.max(0, stops.length - 1)], room = cum.at(-1) - last, now = done || !stops.length ? last : last + Math.min(room * .82, ahead * 88 / KM);
      const cut = d => { const p = along(pts, cum, d), i = cum.findIndex(c => c > d); return i < 0 ? [pts, []] : [[...pts.slice(0, i), [p.x, p.z]], [[p.x, p.z], ...pts.slice(i)]]; }, [past, next] = cut(now), add = (l, w, c, o) => { if (l.length > 1) { const m = ribbon([l], w, U, c, { y: TOP + .9, ...o }); drawn.push(m); scene.add(m); } };
      add(next, 2, later, { order: 6, min: 4, dash: 2 }); add(past, 4, white, { order: 7, min: 8 }); add(past, 2.4, red, { order: 8, min: 5 });
      all.forEach((p, i) => { const m = new THREE.Mesh(pinGeo, new THREE.MeshLambertMaterial({ color: i < stops.length ? '#dd2f3a' : '#ffffff', depthTest: false })); m.renderOrder = 9; m.position.set(p.x, TOP + 1.4, p.z); pins.push(m); scene.add(m); });
      trip = { pts, cum, at, now, stops: stops.length, len: cum.at(-1), pos: now, play: 0, all, by }; return trip;
    },
    replay() { if (trip && trip.now > 12) { trip.play = Math.min(13, 4 + trip.now / 55); trip.t = 0; trip.pos = 0; return trip.play; } return 0; },
    end() { if (trip) { trip.play = 0; trip.pos = trip.now; } },
    fit(speed) { if (!trip) return view.go({ ...view.home }, speed); const x = trip.pts.map(p => p[0]), z = trip.pts.map(p => p[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...z), d = Math.max(...z), wide = Math.max((b - a) / Math.max(.7, view.cam.aspect), (d - c) * .95); view.go({ x: (a + b) / 2, z: (c + d) / 2 + wide * .04, dist: Math.min(1250, Math.max(130, wide * 1.62 + 70)), yaw: Math.PI / 2, pitch: .86 }, speed); },
    where: () => trip && along(trip.pts, trip.cum, trip.pos),
    frame(sim, w, h, t, dt) {
      const V = view.now, s = Math.max(.12, V.dist / 760); U.uFog.value.set(V.dist * 2.2 + 900, V.dist * 6 + 4000); U.uPx.value = 2 * Math.tan(view.cam.fov * Math.PI / 360) / h; { const k = Math.max(.1, s * .62); hubs.forEach((q, i) => plants.setMatrixAt(i, M.makeScale(k, k, k).setPosition(q.x, TOP + .1, q.z - 5 * k))); plants.instanceMatrix.needsUpdate = true; } fleet.begin(); spots.length = 0;
      haul.forEach((k, i) => { const T = k.l.len * KM / 100 * 3600, u = (sim / T + k.at) % 1, p = along(k.l.pts, k.l.cum, (k.way ? 1 - u : u) * k.l.len), f = k.way ? -1 : 1, hx = p.hx * f, hz = p.hz * f, z = s * (trip ? 1 : 1.3); fleet.set(CARRIERS[k.by].semi, p.x - hz * 2.6 * z, TOP + .5, p.z + hx * 2.6 * z, Math.atan2(-hz, hx), z, 2.1); spots.push([i, p.x, TOP + 2 * z, p.z, k]); });
      if (trip) {
        if (trip.play) { trip.t += dt; const u = Math.min(1, trip.t / trip.play), e = u * u * (3 - 2 * u); trip.pos = trip.now * e; if (u >= 1) { trip.play = 0; trip.ended?.(); } }
        const p = along(trip.pts, trip.cum, trip.pos), end = trip.pos > trip.len - 1 || trip.local && !trip.play, kind = CARRIERS[trip.by][end ? 'van' : 'semi'], z = s * (end ? 8 : 2.3); fleet.set(kind, p.x, TOP + .9, p.z, p.yaw, z, end ? 1 : 2.1); const size = s * 15; parcel.visible = true; parcel.position.set(p.x, TOP + z * (end ? 2.4 : 9) + size * (.35 + .1 * Math.sin(t * 2.6)), p.z); parcel.scale.setScalar(size); trip.top = parcel.position.y + size * .8; trip.x = p.x; trip.z = p.z; parcel.rotation.y = t * .7; for (const m of pins) m.scale.set(s * 4.2, .8, s * 4.2);
      } fleet.flush();
    },
  }; return country;
}

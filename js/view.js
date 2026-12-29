// The camera over a map: drag to move, wheel or pinch to zoom, right-drag or two fingers to turn. Each map keeps its own view.
import * as THREE from '../vendor/three.module.min.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const still = matchMedia('(prefers-reduced-motion: reduce)');
export function createView(o) { // o: x, z, dist, yaw, pitch, near, far (dist limits), edge [x0, x1, z0, z1]
  const cam = new THREE.PerspectiveCamera(38, 1, 1, 1e6), now = { x: o.x, y: 0, z: o.z, dist: o.dist, yaw: o.yaw, pitch: o.pitch }, goal = { ...now }, home = { ...now }; let quick = 6;
  const view = {
    cam, now, goal, home, follow: null, moved: () => {},
    go(p, speed = 3.2) { quick = speed; Object.assign(goal, p); let d = (goal.yaw - now.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; goal.yaw = now.yaw + d; if (still.matches) Object.assign(now, goal); },
    frame(dt, w, h) {
      if (view.follow) { const f = view.follow(); if (f) { let d = (f.yaw - goal.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; Object.assign(goal, f, { yaw: goal.yaw + d }); quick = Math.max(quick, 5); } }
      const k = 1 - Math.exp(-dt * quick), ky = 1 - Math.exp(-dt * (view.follow ? 2.2 : quick)); for (const a of ['x', 'y', 'z', 'pitch']) now[a] += (goal[a] - now[a]) * k; now.yaw += (goal.yaw - now.yaw) * ky; now.dist *= Math.exp((Math.log(goal.dist) - Math.log(now.dist)) * k);
      const { x, y, z, dist, yaw, pitch } = now, c = Math.cos(pitch) * dist; cam.position.set(x - Math.cos(yaw) * c, y + Math.sin(pitch) * dist, z + Math.sin(yaw) * c); cam.up.set(0, 1, 0); cam.lookAt(x, y, z); cam.aspect = w / h; cam.near = Math.max(.5, dist * .04); cam.far = dist * 60 + 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    },
    pan(dx, dy, h) { view.loose(); quick = 14; const s = 2 * Math.tan(cam.fov * Math.PI / 360) * now.dist / h, f = dy * s / Math.max(.35, Math.sin(now.pitch)), r = dx * s, cy = Math.cos(now.yaw), sy = Math.sin(now.yaw); goal.x = clamp(goal.x + cy * f - sy * r, o.edge[0], o.edge[1]); goal.z = clamp(goal.z - sy * f - cy * r, o.edge[2], o.edge[3]); },
    zoom(f) { quick = Math.max(quick, 8); if (view.follow) view.reach = clamp((view.reach || 1) * f, .5, 14); else goal.dist = clamp(goal.dist * f, o.near, o.far); },
    turn(dx, dy) { if (view.follow) return; quick = 14; goal.yaw += dx * .006; goal.pitch = clamp(goal.pitch + dy * .005, .16, 1.5); },
    loose() { if (view.follow) { view.follow = null; view.reach = 1; goal.y = 0; goal.pitch = clamp(goal.pitch, .5, 1.3); goal.dist = Math.max(goal.dist, o.near); view.moved(); } },
    reach: 1, snap() { const f = view.follow?.(); if (f) Object.assign(goal, f); Object.assign(now, goal); }, // be there at once
  }; return view;
}
export function listen(canvas, view, tap) { // view: a function, as the map on show can change
  const at = new Map(); let far = 0, pinch = null; const size = () => canvas.getBoundingClientRect();
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 1) far = 0; pinch = null; canvas.classList.add('drag'); });
  canvas.addEventListener('pointermove', e => {
    const p = at.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; far += Math.hypot(dx, dy); at.set(e.pointerId, [e.clientX, e.clientY]); if (far < 5) return;
    if (at.size === 1) { if (e.buttons === 2 || e.ctrlKey || e.shiftKey) view().turn(dx, dy); else view().pan(-dx, dy, size().height); }
    else if (at.size === 2) { const [a, b] = [...at.values()], n = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), y: (a[1] + b[1]) / 2 }; if (pinch) { view().zoom(pinch.d / Math.max(20, n.d)); let t = n.a - pinch.a; if (Math.abs(t) > 3) t = 0; view().turn(t * 166, (n.y - pinch.y) * .8); } pinch = n; }
  });
  const up = e => { if (!at.delete(e.pointerId)) return; pinch = null; if (!at.size) { canvas.classList.remove('drag'); if (far < 6 && e.type === 'pointerup') { const r = size(); tap(e.clientX - r.left, e.clientY - r.top); } } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => { e.preventDefault(); view().zoom(Math.exp(clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .008 : .0022))); }, { passive: false });
  canvas.addEventListener('keydown', e => { const m = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key], h = size().height; if (m) { e.preventDefault(); view().pan(...m, h); } else if (e.key === '+' || e.key === '=') view().zoom(.75); else if (e.key === '-') view().zoom(1.33); else if (e.key === 'q') view().turn(-40, 0); else if (e.key === 'e') view().turn(40, 0); });
}
// ribbons: streets and highways as wide as life, never thinner than a couple of pixels
export function ribbon(lines, wide, U, color, { min = 1.2, dash = 0, order = 3, y = 0, depth = false } = {}) {
  const P = [], D = [], C = [], A = [], I = []; for (const l of lines) { let s = 0; for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .01) continue; const n = P.length / 3, y0 = a[2] || y, y1 = b[2] || y; for (const [e, t] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { P.push(e < 0 ? a[0] : b[0], e < 0 ? y0 : y1, e < 0 ? a[1] : b[1]); D.push(dx / L, dz / L); C.push(e, t); A.push(e < 0 ? s : s + L); } I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); s += L; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uC: color, uWide: { value: wide }, uMin: { value: min }, uDash: { value: dash } }, side: THREE.DoubleSide, depthTest: depth, depthWrite: false,
    vertexShader: `attribute vec2 aD,aC; attribute float aA; uniform float uWide,uMin,uPx; varying float vD,vS,vA,vW; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); float h=max(uWide*.5,-q.z*uPx*uMin*.5); vec3 p=position; p.xz+=aD*aC.x*h*.55+vec2(-aD.y,aD.x)*aC.y*h; q=modelViewMatrix*vec4(p,1.); vD=-q.z; vS=aC.y*h; vA=aA+aC.x*h*.55; vW=h; gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform vec3 uC,uSky; uniform vec2 uFog; uniform float uDash,uPx; varying float vD,vS,vA,vW; void main(){ vec3 c=uC; if(uDash==1.){ float w=fwidth(vS); c=mix(c,vec3(1.),.75*(1.-smoothstep(.12,.12+w,abs(vS)))*step(.62,fract(vA/11.))*(1.-smoothstep(.25,.8,w))); } if(uDash==2. && fract(vA/9.)>.55) discard; gl_FragColor=vec4(mix(c,uSky,smoothstep(uFog.x,uFog.y,vD)),1.); }` })); m.renderOrder = order; m.frustumCulled = false; return m;
}

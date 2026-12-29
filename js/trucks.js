// The mail trucks, the blue mailbox and the parcel, all built in metres: x forward, y up, z to the driver's right.
// This is an unofficial map: the lettering is plain type, except Amazon's smile, which is drawn on its vans as on the real ones.
import * as THREE from '../vendor/three.module.min.js';

export const KINDS = {
  LLV: { by: 'USPS', name: 'Grumman LLV', short: 'Classic', size: [4.46, 1.91, 2.16], cab: 1, about: 'The boxy classic, built from 1987 to 1994 with the steering wheel on the right so the carrier can reach the mailbox.' },
  NGDV: { by: 'USPS', name: 'Next Generation Delivery Vehicle', short: 'New', size: [5.99, 2.15, 2.82], cab: 1, about: 'The new truck by Oshkosh, with a low hood, a huge windshield and room to stand up in the back. Many are electric.' },
  VAN: { by: 'USPS', name: 'Delivery van', short: 'Van', size: [5.97, 2.05, 2.52], about: 'An off-the-lot cargo van, for routes heavy with parcels.' },
  BOX: { by: 'USPS', name: 'Box truck', short: 'Box truck', size: [9.4, 2.5, 3.6], about: 'Carries the mail between the big processing center and the neighborhood post offices.' },
  SEMI: { by: 'USPS', name: 'Tractor-trailer', short: 'Long haul', size: [20.6, 2.6, 4.1], about: 'Runs the mail from city to city, mostly overnight.' },
  UPSV: { by: 'UPS', name: 'Package car', short: 'Package car', size: [7.0, 2.3, 3.07], about: 'What UPS calls its brown step van. The driver’s door slides, and a pale roof lights the shelves inside.' },
  FDXV: { by: 'FedEx', name: 'Step van', short: 'Step van', size: [7.1, 2.24, 3.05], about: 'A tall walk-in van, so the courier can stand up and pick the next package off the shelf.' },
  AMZV: { by: 'Amazon', name: 'Electric delivery van', short: 'Electric van', size: [7.05, 2.2, 2.92], about: 'Built by Rivian for Amazon, with a ring of red light on the back. The bigger one goes about 160 miles on a charge.' },
  AMZP: { by: 'Amazon', name: 'Cargo van', short: 'Cargo van', size: [6.1, 2.1, 2.62], about: 'A tall gas van in Amazon’s slate blue. Small local companies called delivery service partners run most of them.' },
  AMZW: { by: 'Amazon', name: 'Step van', short: 'Step van', size: [7.6, 2.3, 3.12], about: 'A walk-in truck with shelves down both sides, for the longest lists of stops.' },
  AMZX: { by: 'Amazon', name: 'Box truck', short: 'Box truck', size: [9.4, 2.5, 3.6], about: 'For the big things: furniture, TVs and treadmills. It has a lift at the back and usually two people aboard.' },
  AMZF: { by: 'Amazon', name: 'Amazon Flex car', short: 'Flex car', size: [4.6, 1.85, 1.68], about: 'Somebody’s own car. Amazon Flex drivers pick a block of hours in an app and deliver from their trunk.' },
  AMZQ: { by: 'Amazon', name: 'Electric cargo bike', short: 'Cargo bike', size: [3.3, 1.25, 2.1], about: 'Pedal-powered with an electric push. It skips the hunt for a parking spot in the busiest streets.' },
  UPSS: { by: 'UPS', name: 'Tractor-trailer', short: 'Long haul', size: [20.6, 2.6, 4.1], about: '' }, FDXS: { by: 'FedEx', name: 'Tractor-trailer', short: 'Long haul', size: [20.6, 2.6, 4.1], about: '' }, AMZS: { by: 'Amazon', name: 'Tractor-trailer', short: 'Long haul', size: [20.6, 2.6, 4.1], about: '' },
};
const WHITE = '#fbfbf8', BLUE = '#1d4c9c', RED = '#d3242f', DARK = '#23262c', GLASS = '#1c2b3a', GREY = '#8d949e', RIM = '#c9ced5', SEAM = '#c9ccd0', BROWN = '#5c3820', GOLD = '#ffb71b', PURPLE = '#4d148c', ORANGE = '#ff6200', SLATE = '#4c5d6b', SKY = '#1a9bf0', PIANO = '#0b0f13';

/* one drawing for all the lettering; everything else samples its white corner */
const WORDS = { mail: [0, 64, 1024, 210], post: [0, 290, 1024, 90], prime: [10, 424, 330, 140], plate: [360, 424, 330, 140], smile: [710, 420, 204, 150], tape: [0, 600, 512, 300], ups: [520, 590, 240, 150], fdx: [770, 590, 250, 150] };
function drawing() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  const write = (k, t, size, color, bg, style = 'italic ') => { const [x, y, w, h] = WORDS[k]; g.fillStyle = bg; g.fillRect(x, y, w, h); g.fillStyle = color; g.font = `${style}700 ${size}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + size * .05, w - 24); };
  write('mail', 'U.S. MAIL', 210, BLUE, WHITE); write('post', 'UNITED STATES POSTAL SERVICE', 88, BLUE, WHITE);
  write('ups', 'UPS', 150, GOLD, BROWN, ''); g.fillStyle = SLATE; g.fillRect(0, 414, 1024, 162); write('prime', 'prime', 122, '#ffffff', SLATE, ''); write('plate', 'amazon', 112, '#ffffff', PIANO, '');
  { const [x, y] = WORDS.smile, p = d => new Path2D(d); g.save(); g.translate(x + 2, y + 2); g.fillStyle = SKY; g.fill(p('M8 30C28 108 58 141 94 141C132 141 162 106 171 62C150 88 122 98 91 96C55 94 28 65 8 30Z')); g.fill(p('M150 27C163 10 192 6 195 15C198 46 191 96 177 122C172 126 168 119 171 111C178 86 180 56 175 38C168 32 160 33 150 27Z')); g.restore(); }
  { const [x, y, w, h] = WORDS.fdx; g.fillStyle = WHITE; g.fillRect(x, y, w, h); g.font = '700 124px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; g.textAlign = 'left'; const a = g.measureText('Fed').width, all = a + g.measureText('Ex').width, k = Math.min(1, (w - 16) / all); g.save(); g.translate(x + (w - all * k) / 2, y + h / 2 + 6); g.scale(k, 1); g.fillStyle = PURPLE; g.fillText('Fed', 0, 0); g.fillStyle = ORANGE; g.fillText('Ex', a, 0); g.restore(); }
  { const [x, y, w, h] = WORDS.tape; g.fillStyle = '#c99455'; g.fillRect(x, y, w, h); g.fillStyle = '#e7c48f'; g.fillRect(x, y + h * .4, w, h * .2); g.fillStyle = '#fff'; g.fillRect(x + 60, y + 24, 170, 84); g.fillStyle = '#222'; for (let i = 0; i < 22; i++) g.fillRect(x + 76 + i * 6, y + 58, (i * 7) % 3 + 1.4, 38); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function builder() {
  const P = [], N = [], U = [], K = [], G = [], col = new THREE.Color();
  const add = (geo, color, glow = 0, uv) => { const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal; col.set(color); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); if (uv) U.push(...uv(g.attributes.uv, i)); else U.push(.985, .985); K.push(col.r, col.g, col.b); G.push(glow); } };
  const b = {
    // a side view given a width, with rounded edges
    side(pts, half, color, bevel = .05, round = 2) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: (half - bevel) * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: round, curveSegments: 6 }); g.translate(0, 0, -(half - bevel)); add(g, color); },
    box(x0, x1, y0, y1, z0, z1, color, glow) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); add(g, color, glow); },
    both(x0, x1, y0, y1, z0, z1, color, glow) { b.box(x0, x1, y0, y1, z0, z1, color, glow); b.box(x0, x1, y0, y1, -z1, -z0, color, glow); },
    // a flat panel on both sides, a hair outside the body
    panel(pts, z, color, sides = [1, -1]) { for (const s of sides) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: .02, bevelEnabled: false }); g.translate(0, 0, s > 0 ? z : -z - .02); add(g, color); } },
    // glass between two heights at the front or back: [x, y] low and high, half widths
    pane([x0, y0], [x1, y1], w0, w1, color = GLASS) { const f = x0 >= 0 ? 1 : -1, g = new THREE.BufferGeometry(), v = [[x0, y0, -w0], [x0, y0, w0], [x1, y1, w1], [x1, y1, -w1]], o = f > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap(i => v[i]), 3)); g.computeVertexNormals(); add(g, color); },
    word(k, x0, x1, y0, y1, z) { const [ux, uy, uw, uh] = WORDS[k]; for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); if (s < 0) g.rotateY(Math.PI); g.translate((x0 + x1) / 2, (y0 + y1) / 2, s * z); add(g, '#fff', 0, (a, i) => [(ux + 3 + a.getX(i) * (uw - 6)) / 1024, 1 - (uy + 3 + (1 - a.getY(i)) * (uh - 6)) / 1024]); } },
    // lettering on the nose, facing forward
    nose(k, x, y0, y1, half) { const [ux, uy, uw, uh] = WORDS[k], g = new THREE.PlaneGeometry(half * 2, y1 - y0); g.rotateY(Math.PI / 2); g.translate(x, (y0 + y1) / 2, 0); add(g, '#fff', 0, (a, i) => [(ux + 3 + a.getX(i) * (uw - 6)) / 1024, 1 - (uy + 3 + (1 - a.getY(i)) * (uh - 6)) / 1024]); },
    wheel(x, r, z, w = .22, rim = RIM) { for (const s of [1, -1]) { const t = new THREE.CylinderGeometry(r, r, w, 20); t.rotateX(Math.PI / 2); t.translate(x, r, s * (z - w / 2)); add(t, '#17191d'); const h = new THREE.CylinderGeometry(r * .56, r * .56, w + .03, 14); h.rotateX(Math.PI / 2); h.translate(x, r, s * (z - w / 2)); add(h, rim); } },
    arch(x, r, z) { for (const s of [1, -1]) { const g = new THREE.CircleGeometry(r, 20, 0, Math.PI); if (s < 0) g.rotateY(Math.PI); g.translate(x, r * .82, s * z); add(g, '#15171a'); } },
    raw: add,
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(G, 1)); return g; },
  }; return b;
}
const stripe = (b, x0, x1, y, z, lean = .16) => { b.panel([[x0, y], [x1, y], [x1 + lean, y + .13], [x0, y + .13]], z, BLUE); b.panel([[x0, y - .11], [x1 - .14, y - .11], [x1 - .04, y - .03], [x0, y - .03]], z, RED); };

function tractor(o) { // a sleeper-less tractor with its trailer, in anyone's colors
  const b = builder(), z = 1.18;
  b.side([[4.6, .75], [4.6, 3.7], [4.8, 3.85], [6.6, 3.3], [7.0, 3.1], [7.42, 2.12], [9.7, 1.9], [10.05, 1.62], [10.1, .7]], z, o.cab, .1); b.box(3.2, 9.9, .7, 1.0, -.6, .6, DARK);
  b.box(-10.2, 4.05, 1.2, 4.08, -1.3, 1.3, o.box); b.box(-10.23, 4.08, 1.14, 1.26, -1.315, 1.315, GREY); b.box(-10.23, 4.08, 4.0, 4.1, -1.315, 1.315, GREY); b.panel([[-10.1, 1.4], [3.95, 1.4], [3.95, 2.05], [-10.1, 2.05]], 1.305, o.one); b.panel([[-10.1, 2.12], [3.95, 2.12], [3.95, 2.3], [-10.1, 2.3]], 1.305, o.two); o.words(b);
  b.box(-10.26, -10.18, 1.3, 3.95, -1.2, 1.2, o.door || '#e7e8ea'); b.box(-10.28, -10.2, 1.3, 3.95, -.02, .02, GREY); b.pane([7.5, 2.16], [7.1, 3.02], 1.05, .98); b.panel([[6.1, 2.05], [6.1, 2.95], [6.86, 2.95], [7.2, 2.05]], z, GLASS); b.panel([[7.5, 1.35], [10, 1.35], [10, 1.5], [7.5, 1.5]], z, o.one); b.panel([[4.7, 1.35], [7.4, 1.35], [7.4, 1.5], [4.7, 1.5]], z, o.one);
  for (const x of [-9, -7.7, 3.6, 4.9]) b.wheel(x, .52, 1.26, .56); b.arch(8.75, .66, z + .02); b.wheel(8.75, .52, 1.22, .32); b.box(9.95, 10.3, .5, .95, -1.2, 1.2, RIM); b.box(10.02, 10.13, 1.0, 1.75, -.55, .55, '#33383f'); b.both(9.95, 10.12, 1.1, 1.4, .72, 1.05, '#fff6d8', 1); b.both(-10.3, -10.2, 1.0, 1.16, .8, 1.2, '#c81e1e', 1);
  b.both(5.0, 5.18, 1.2, 4.2, 1.22, 1.38, RIM); b.both(7.0, 7.12, 2.1, 2.95, 1.3, 1.52, DARK); for (const v of [-.9, -.45, 0, .45, .9]) b.box(6.5, 6.62, 3.36, 3.44, v - .07, v + .07, '#ff9a2e', 1); b.both(1.2, 3, .4, 1.15, .5, .62, DARK); return b.done();
}
const MAKE = {
  LLV() {
    const b = builder(), z = .955;
    b.side([[-2.2, .42], [-2.2, 2.08], [-2.12, 2.16], [.78, 2.16], [.96, 2.08], [1.42, 1.24], [2.08, 1.08], [2.2, .96], [2.22, .42]], z, WHITE, .06);
    b.box(-2.1, 2.1, .28, .46, -.8, .8, DARK); b.pane([1.485, 1.27], [1.03, 2.03], .84, .78); b.box(1.36, 1.5, 1.2, 1.26, -.84, .84, DARK);
    b.panel([[.16, 1.2], [.16, 1.95], [.84, 1.95], [1.22, 1.24], [1.22, 1.2]], z, GLASS); for (const x of [.06, .1]) b.panel([[x, .5], [x, 2.02], [x + .018, 2.02], [x + .018, .5]], z, SEAM); b.panel([[1.27, .62], [1.27, 1.2], [1.29, 1.2], [1.29, .62]], z, SEAM);
    stripe(b, -2.12, 1.1, 1.0, z + .004); b.word('mail', -1.86, -.18, 1.5, 1.86, z + .012); b.word('post', -1.98, -.06, 1.27, 1.42, z + .012);
    for (const x of [-1.27, 1.32]) { b.arch(x, .43, z + .012); b.wheel(x, .33, z + .02); }
    b.box(2.18, 2.31, .4, .6, -.93, .93, DARK); b.box(-2.31, -2.18, .4, .58, -.93, .93, DARK); b.box(2.2, 2.235, .68, .92, -.52, .52, '#3a3f47');
    b.both(2.19, 2.245, .7, .9, .58, .8, '#fff6d8', 1); b.both(2.19, 2.24, .72, .88, .82, .91, '#ff9a2e', .5); b.both(-2.235, -2.19, .82, 1.12, .76, .9, '#c81e1e', 1);
    b.box(-2.225, -2.19, .62, 1.98, -.7, .7, '#eceded'); b.box(-2.235, -2.2, 1.45, 1.8, -.42, .42, GLASS); for (const y of [.9, 1.17]) b.box(-2.235, -2.2, y, y + .02, -.7, .7, SEAM);
    b.both(1.3, 1.36, 1.38, 1.72, 1.03, 1.2, DARK); b.both(1.32, 1.35, 1.5, 1.54, .9, 1.05, DARK); b.box(-1.9, -1.3, 2.16, 2.24, -.3, .3, '#dfe1e3'); return b.done();
  },
  NGDV() {
    const b = builder(), z = 1.075;
    b.side([[-2.95, .52], [-2.97, 2.66], [-2.86, 2.8], [-.2, 2.82], [.95, 2.74], [1.25, 2.6], [1.98, 1.2], [2.68, 1.04], [2.92, .86], [2.95, .5]], z, WHITE, .09);
    b.box(-2.85, 2.85, .32, .6, -.95, .95, DARK); b.pane([2.06, 1.22], [1.36, 2.56], .97, .86); b.box(1.9, 2.1, 1.12, 1.21, -.97, .97, DARK);
    b.panel([[.35, 1.24], [.35, 2.5], [1.08, 2.5], [1.76, 1.24]], z, GLASS); b.panel([[.24, .62], [.24, 2.62], [.262, 2.62], [.262, .62]], z, SEAM); b.panel([[1.82, .7], [1.82, 1.2], [1.84, 1.2], [1.84, .7]], z, SEAM);
    b.panel([[-2.86, .56], [2.8, .56], [2.8, .74], [-2.86, .74]], z, DARK); b.panel([[-2.86, .8], [.1, .8], [-.55, 1.12], [-2.86, 1.42]], z + .003, BLUE); b.panel([[-2.86, 1.47], [-.6, 1.17], [-.7, 1.25], [-2.86, 1.6]], z + .003, RED); b.word('mail', -2.5, -.35, 1.98, 2.44, z + .012); b.word('post', -2.6, -.2, 1.7, 1.89, z + .012);
    for (const x of [-1.68, 1.72]) { b.arch(x, .52, z + .014); b.wheel(x, .39, z + .02, .25); }
    b.box(2.86, 3.02, .42, .72, -1.02, 1.02, DARK); b.box(-3.04, -2.9, .42, .66, -1.02, 1.02, DARK); b.both(2.78, 2.93, .84, .97, .62, .98, '#eef6ff', 1); b.box(2.9, 2.945, .76, .84, -.6, .6, '#3a3f47'); b.both(-2.985, -2.93, 1.0, 1.75, .9, 1.02, '#c81e1e', 1);
    b.box(-2.985, -2.94, .7, 2.5, -.82, .82, '#eceded'); b.box(-2.995, -2.95, 1.7, 2.25, -.5, .5, GLASS); b.both(1.62, 1.72, 1.45, 1.95, 1.14, 1.34, DARK); b.both(1.65, 1.7, 1.62, 1.68, 1.0, 1.16, DARK); b.box(-1.9, -.7, 2.8, 2.9, -.45, .45, '#e2e4e6'); return b.done();
  },
  VAN() {
    const b = builder(), z = 1.02;
    b.side([[-2.93, .46], [-2.95, 2.4], [-2.84, 2.5], [1.0, 2.52], [1.32, 2.4], [2.02, 1.5], [2.72, 1.2], [2.94, .92], [2.96, .44]], z, WHITE, .08);
    b.box(-2.8, 2.8, .3, .5, -.9, .9, DARK); b.pane([2.1, 1.5], [1.42, 2.36], .92, .82); b.panel([[.72, 1.4], [.72, 2.1], [1.3, 2.1], [1.86, 1.4]], z, GLASS); for (const x of [.6, -.75]) b.panel([[x, .56], [x, 2.3], [x + .02, 2.3], [x + .02, .56]], z, SEAM);
    stripe(b, -2.84, .5, 1.12, z + .004, .2); b.word('mail', -2.45, -.95, 1.72, 2.1, z + .012); b.word('post', -2.62, -.86, 1.48, 1.62, z + .012);
    for (const x of [-1.62, 1.95]) { b.arch(x, .47, z + .012); b.wheel(x, .36, z + .02, .24); }
    b.box(2.88, 3.02, .4, .66, -.98, .98, DARK); b.box(-3.02, -2.9, .4, .62, -.98, .98, DARK); b.box(2.86, 2.975, .74, .98, -.5, .5, '#33383f'); b.both(2.66, 2.93, .92, 1.16, .66, .93, '#eef6ff', 1); b.both(-2.97, -2.92, .9, 1.55, .86, .98, '#c81e1e', 1);
    b.box(-2.965, -2.93, .62, 2.34, -.01, .01, SEAM); b.box(-2.972, -2.93, 1.55, 2.12, -.72, .72, GLASS); b.both(1.72, 1.82, 1.42, 1.86, 1.06, 1.28, DARK); return b.done();
  },
  BOX() {
    const b = builder(), z = 1.12;
    b.side([[2.35, .62], [2.35, 2.66], [2.5, 2.74], [3.3, 2.72], [3.52, 2.58], [3.86, 1.72], [4.5, 1.56], [4.62, 1.36], [4.64, .6]], z, WHITE, .08); b.box(-4.6, 4.5, .62, .86, -.55, .55, DARK);
    b.box(-4.68, 2.2, 1.02, 3.6, -1.25, 1.25, WHITE); b.box(-4.7, 2.22, 1.0, 1.1, -1.262, 1.262, GREY); b.box(-4.7, 2.22, 3.52, 3.61, -1.262, 1.262, GREY); b.box(-4.72, -4.66, 1.1, 3.5, -1.1, 1.1, '#e7e8ea'); for (const y of [1.7, 2.3, 2.9]) b.box(-4.73, -4.67, y, y + .03, -1.1, 1.1, SEAM);
    b.panel([[-4.6, 1.32], [2.0, 1.32], [2.12, 1.58], [-4.6, 1.58]], 1.255, BLUE); b.panel([[-4.6, 1.16], [1.88, 1.16], [1.96, 1.27], [-4.6, 1.27]], 1.255, RED); b.word('mail', -3.6, 1.1, 2.26, 3.32, 1.268); b.word('post', -4.1, 1.6, 1.74, 2.14, 1.268);
    b.pane([3.93, 1.76], [3.62, 2.56], 1.0, .94); b.panel([[2.66, 1.66], [2.66, 2.5], [3.36, 2.5], [3.68, 1.66]], z, GLASS); for (const x of [-2.9, 3.62]) { b.arch(x, .6, z + .02); b.wheel(x, .48, z + .04, x < 0 ? .5 : .28); }
    b.box(4.55, 4.76, .5, .82, -1.12, 1.12, GREY); b.box(4.6, 4.665, .9, 1.4, -.62, .62, '#33383f'); b.both(4.58, 4.68, 1.0, 1.24, .74, 1.02, '#fff6d8', 1); b.both(-4.75, -4.68, 1.0, 1.14, .85, 1.15, '#c81e1e', 1); b.both(3.55, 3.65, 1.7, 2.35, 1.2, 1.42, DARK); for (const v of [-.8, 0, .8]) b.box(3.05, 3.15, 2.74, 2.8, v - .08, v + .08, '#ff9a2e', 1); return b.done();
  },
  SEMI: () => tractor({ cab: WHITE, box: WHITE, one: BLUE, two: RED, words: b => { b.word('mail', -5.9, -.3, 2.86, 3.9, 1.33); b.word('post', -6.2, 0, 2.38, 2.82, 1.33); } }),
  UPSS: () => tractor({ cab: BROWN, box: BROWN, door: '#5a381f', one: GOLD, two: BROWN, words: b => b.word('ups', -4.6, -1.5, 2.45, 3.92, 1.33) }),
  FDXS: () => tractor({ cab: WHITE, box: WHITE, one: PURPLE, two: ORANGE, words: b => b.word('fdx', -5.2, -.9, 2.4, 3.95, 1.33) }),
  AMZS: () => tractor({ cab: '#e9edf0', box: SLATE, door: '#41586b', one: SKY, two: SLATE, words: b => { b.word('smile', -7.2, -5.2, 2.42, 3.92, 1.33); b.word('prime', -4.6, -.9, 2.4, 3.95, 1.33); } }),
  UPSV() { // the brown step van, with a rounded hood and a pale roof that lets daylight in
    const b = builder(), z = 1.13;
    b.side([[-3.45, .62], [-3.45, 2.94], [-3.36, 3.02], [1.72, 3.02], [1.98, 2.92], [2.3, 1.98], [2.95, 1.84], [3.3, 1.58], [3.44, 1.2], [3.44, .6]], z, BROWN, .09); b.box(-3.36, 1.62, 3.0, 3.07, -1.02, 1.02, '#eee6d6'); b.box(-3.3, 3.2, .42, .68, -.85, .85, DARK);
    b.pane([2.36, 2.02], [2.04, 2.84], 1.0, .96); b.box(2.27, 2.4, 1.93, 2.01, -1, 1, DARK); b.panel([[.98, .95], [.98, 2.72], [1.78, 2.72], [1.78, .95]], z, '#17100a'); b.panel([[1.86, 1.95], [1.86, 2.6], [1.98, 2.6], [2.18, 1.95]], z, GLASS);
    b.word('ups', -2.2, -.45, 1.5, 2.55, z + .025); b.panel([[-3.36, 1.02], [.9, 1.02], [.9, 1.1], [-3.36, 1.1]], z, GOLD); for (const x of [-2.05, 2.55]) { b.arch(x, .56, z + .012); b.wheel(x, .43, z + .02, x < 0 ? .42 : .26); }
    b.box(3.36, 3.56, .46, .74, -1.1, 1.1, DARK); b.box(-3.6, -3.42, .44, .68, -1.12, 1.12, DARK); b.box(3.36, 3.47, .92, 1.4, -.55, .55, '#22160c'); b.both(3.34, 3.475, 1.0, 1.28, .68, .95, '#fff6d8', 1); b.both(-3.49, -3.44, 2.55, 2.75, .86, 1.02, '#c81e1e', 1); b.both(-3.49, -3.44, .95, 1.15, .86, 1.02, '#c81e1e', 1);
    b.box(-3.48, -3.44, .75, 2.75, -.78, .78, '#5a381f'); for (const y of [1.25, 1.75, 2.25]) b.box(-3.49, -3.45, y, y + .025, -.78, .78, '#2c1a0d'); b.both(2.06, 2.16, 1.9, 2.4, 1.2, 1.4, DARK); for (const v of [-.7, 0, .7]) b.box(1.7, 1.8, 3.02, 3.08, v - .07, v + .07, '#ff9a2e', 1); return b.done();
  },
  FDXV() { // a tall white step van with a flat, square nose
    const b = builder(), z = 1.1;
    b.side([[-3.55, .62], [-3.55, 2.98], [-3.48, 3.05], [2.24, 3.05], [2.42, 2.98], [2.86, 1.86], [3.34, 1.72], [3.5, 1.52], [3.52, .6]], z, WHITE, .07); b.box(-3.4, 3.3, .42, .68, -.85, .85, DARK);
    b.pane([2.9, 1.9], [2.48, 2.9], .98, .94); b.box(2.78, 2.95, 1.8, 1.88, -.98, .98, DARK); b.panel([[1.3, 1.72], [1.3, 2.74], [2.18, 2.74], [2.56, 1.72]], z, GLASS); for (const x of [1.16, 2.62]) b.panel([[x, .8], [x, x < 2 ? 2.86 : 1.7], [x + .022, x < 2 ? 2.86 : 1.7], [x + .022, .8]], z, SEAM);
    b.word('fdx', -2.95, .55, 1.36, 2.72, z + .025); b.panel([[-3.48, .84], [3.3, .84], [3.3, .96], [-3.48, .96]], z, PURPLE); b.panel([[-3.48, 1.0], [1.1, 1.0], [1.1, 1.05], [-3.48, 1.05]], z, ORANGE); for (const x of [-2.1, 2.66]) { b.arch(x, .55, z + .025); b.wheel(x, .42, z + .03, x < 0 ? .42 : .26); }
    b.box(3.44, 3.64, .46, .76, -1.08, 1.08, DARK); b.box(-3.7, -3.52, .44, .68, -1.08, 1.08, DARK); b.box(3.46, 3.55, .95, 1.42, -.5, .5, '#33383f'); b.both(3.44, 3.555, 1.02, 1.3, .62, .92, '#fff6d8', 1); b.both(-3.59, -3.54, .95, 1.45, .86, .98, '#c81e1e', 1);
    b.box(-3.585, -3.54, .78, 2.8, -.78, .78, '#e7e8ea'); for (const y of [1.3, 1.8, 2.3]) b.box(-3.595, -3.55, y, y + .025, -.78, .78, SEAM); b.both(2.5, 2.6, 1.8, 2.35, 1.16, 1.36, DARK); return b.done();
  },
  AMZV() { // the electric van Rivian builds for Amazon: a slate body with soft corners, a deep windshield under a rounded brow, ring lamps in a black band, and the smile on the side
    const b = builder(), z = 1.1, CLAD = '#2a3037', IN = '#0d1216';
    b.side([[-3.5, .62], [-3.5, 2.95], [1.72, 2.95], [2.06, 2.88], [2.24, 2.6], [2.98, 1.6], [3.36, 1.42], [3.5, 1.2], [3.5, .62]], z, SLATE, .27, 5); b.box(-3.2, 3.1, .28, .6, -.92, .92, DARK);
    b.side([[-3.5, .44], [-3.52, .86], [1.0, .86], [1.0, .44]], z + .012, CLAD, .03); b.side([[1.72, .44], [1.72, .8], [3.52, .92], [3.6, .8], [3.6, .44]], z + .012, CLAD, .06); b.box(1.0, 1.72, .44, .56, -z, z, CLAD); b.panel([[.98, .56], [1.74, .56], [1.74, .6], [.98, .6]], z + .012, SKY);
    b.pane([3.03, 1.6], [2.29, 2.62], 1.0, .93, PIANO); b.pane([2.985, 1.69], [2.35, 2.56], .9, .84, '#4a5f6d'); b.box(2.9, 2.93, 1.7, 1.73, -.75, .1, PIANO);
    b.panel([[1.0, .6], [1.0, 2.58], [1.72, 2.58], [1.72, .6]], z, IN, [1]); b.panel([[1.42, 1.0], [1.42, 2.0], [1.68, 2.0], [1.68, 1.0]], z + .012, '#222b32', [1]); b.panel([[1.34, 1.15], [1.34, 1.75], [1.38, 1.75], [1.38, 1.15]], z + .014, SKY, [1]); b.panel([[1.36, 2.12], [1.36, 2.4], [1.46, 2.4], [1.46, 2.12]], z + .014, '#c9242b', [1]);
    b.panel([[1.02, 1.6], [1.02, 2.5], [1.72, 2.5], [1.72, 1.6]], z, GLASS, [-1]); b.panel([[1.8, 1.62], [1.8, 2.56], [2.12, 2.56], [2.72, 1.62]], z, PIANO); for (const x of [-2.5, -1.62, -.74, .14]) b.panel([[x, .88], [x, 2.74], [x + .02, 2.74], [x + .02, .88]], z, '#36434e'); b.panel([[-3.3, 2.5], [.98, 2.5], [.98, 2.52], [-3.3, 2.52]], z, '#36434e');
    b.word('smile', -2.75, -.55, 1.12, 2.3, z + .024); b.word('prime', -.42, .82, 1.88, 2.4, z + .024);
    for (const x of [-2.2, 2.42]) { b.arch(x, .53, z + .028); b.wheel(x, .41, z + .035, .28, '#1d2126'); }
    b.box(3.4, 3.525, .98, 1.38, -.94, .94, PIANO); b.nose('plate', 3.53, 1.06, 1.3, .3); b.box(3.56, 3.615, .78, .87, -.62, .62, '#0f1317'); b.box(3.58, 3.62, .5, .68, -.2, .2, '#14181c');
    for (const s of [1, -1]) { const at = (g, c, glow) => { g.translate(3.53, 1.18, s * .78); b.raw(g, c, glow); }, ring = new THREE.TorusGeometry(.17, .032, 8, 28); ring.rotateY(Math.PI / 2); at(ring, '#ffffff', 1); const lens = new THREE.CylinderGeometry(.15, .15, .03, 20); lens.rotateZ(Math.PI / 2); at(lens, '#aab6bf', .35); }
    for (const v of [-.8, -.18, 0, .18, .8]) b.box(2.0, 2.12, 2.76, 2.8, v - .035, v + .035, '#ff9a2e', 1); b.both(3.0, 3.16, .66, .73, z + .01, z + .03, '#ff8a1e', .7); b.both(.62, .76, .72, .78, z + .01, z + .03, '#ff8a1e', .7);
    b.box(-3.64, -3.46, .44, .74, -1.04, 1.04, CLAD); b.both(-3.53, -3.48, 1.0, 2.5, .8, .87, '#e02626', 1); b.box(-3.53, -3.48, 2.5, 2.57, -.87, .87, '#e02626', 1); b.box(-3.525, -3.48, .9, 2.44, -.74, .74, '#40505d'); b.box(-3.535, -3.49, 1.62, 2.28, -.6, .6, GLASS);
    b.both(1.98, 2.16, 1.5, 1.98, 1.2, 1.42, PIANO); b.both(2.05, 2.12, 1.5, 1.56, 1.02, 1.22, PIANO); return b.done();
  },
  AMZP() { // a high-roofed cargo van with a snub nose, in the same slate as the electric one
    const b = builder(), z = 1.04, CLAD = '#262c33';
    b.side([[-3.02, .5], [-3.04, 2.5], [-2.94, 2.6], [1.1, 2.62], [1.42, 2.5], [2.12, 1.52], [2.72, 1.3], [2.98, 1.02], [3.02, .48]], z, SLATE, .1, 3); b.box(-2.9, 2.85, .3, .54, -.92, .92, DARK); b.pane([2.2, 1.52], [1.52, 2.46], .94, .84); b.panel([[-3.0, .56], [2.94, .56], [2.94, .74], [-3.0, .74]], z + .004, CLAD);
    b.panel([[.78, 1.42], [.78, 2.2], [1.4, 2.2], [1.94, 1.42]], z, GLASS); for (const x of [.66, -.8]) b.panel([[x, .62], [x, 2.4], [x + .022, 2.4], [x + .022, .62]], z, '#36434e'); b.panel([[-2.9, 1.98], [-.8, 1.98], [-.8, 2.0], [-2.9, 2.0]], z, '#36434e');
    b.word('smile', -2.62, -1.02, 1.02, 1.92, z + .024); b.word('prime', -.68, .5, 1.12, 1.62, z + .024); for (const x of [-1.72, 2.02]) { b.arch(x, .48, z + .012); b.wheel(x, .37, z + .02, .25); }
    b.box(2.92, 3.08, .42, .72, -1, 1, CLAD); b.box(-3.12, -2.98, .42, .64, -1, 1, CLAD); b.box(2.88, 3.02, .8, 1.06, -.56, .56, '#14181c'); b.both(2.72, 2.985, 1.0, 1.24, .68, .95, '#eef6ff', 1); b.both(-3.06, -3.0, 1.0, 1.7, .88, 1.0, '#c81e1e', 1);
    b.box(-3.055, -3.02, .66, 2.44, -.012, .012, '#36434e'); b.box(-3.06, -3.02, 1.62, 2.2, -.74, .74, GLASS); b.both(1.8, 1.9, 1.46, 1.95, 1.08, 1.32, DARK); return b.done();
  },
  AMZW() { // a long walk-in truck with a flat nose
    const b = builder(), z = 1.14;
    b.side([[-3.8, .64], [-3.8, 3.04], [-3.72, 3.12], [2.5, 3.12], [2.7, 3.04], [3.06, 1.94], [3.54, 1.78], [3.74, 1.54], [3.76, .62]], z, SLATE, .08); b.box(-3.65, 3.55, .42, .7, -.88, .88, DARK); b.box(-3.6, 2.3, 3.1, 3.16, -1, 1, '#dfe5e9');
    b.pane([3.1, 1.96], [2.74, 2.96], 1.02, .98); b.box(2.98, 3.15, 1.86, 1.94, -1.02, 1.02, DARK); b.panel([[1.5, .95], [1.5, 2.82], [2.4, 2.82], [2.4, .95]], z, '#0d1216'); b.panel([[2.46, 1.9], [2.46, 2.7], [2.62, 2.7], [2.88, 1.9]], z, GLASS); b.panel([[-3.7, .86], [1.4, .86], [1.4, .96], [-3.7, .96]], z, SKY);
    b.word('smile', -3.3, -1.0, 1.24, 2.62, z + .025); b.word('prime', -.8, 1.1, 1.6, 2.36, z + .025); for (const x of [-2.3, 2.86]) { b.arch(x, .56, z + .025); b.wheel(x, .43, z + .03, x < 0 ? .42 : .27); }
    b.box(3.68, 3.88, .46, .78, -1.12, 1.12, DARK); b.box(-3.95, -3.77, .44, .7, -1.12, 1.12, DARK); b.box(3.7, 3.79, .96, 1.46, -.52, .52, PIANO); b.nose('plate', 3.80, 1.08, 1.34, .34); b.both(3.68, 3.795, 1.04, 1.32, .64, .95, '#fff6d8', 1); b.both(-3.84, -3.79, .98, 1.5, .9, 1.02, '#c81e1e', 1);
    b.box(-3.835, -3.79, .8, 2.88, -.82, .82, '#40505d'); for (const y of [1.3, 1.8, 2.3]) b.box(-3.845, -3.8, y, y + .025, -.82, .82, '#2c3944'); b.both(2.72, 2.82, 1.84, 2.42, 1.2, 1.4, DARK); for (const v of [-.7, 0, .7]) b.box(2.5, 2.6, 3.1, 3.17, v - .07, v + .07, '#ff9a2e', 1); return b.done();
  },
  AMZX() { // the box truck for heavy and bulky things, with its lift folded at the back
    const b = builder(), z = 1.12, CAB = '#eef1f3';
    b.side([[2.35, .62], [2.35, 2.66], [2.5, 2.74], [3.3, 2.72], [3.52, 2.58], [3.86, 1.72], [4.5, 1.56], [4.62, 1.36], [4.64, .6]], z, CAB, .08); b.box(-4.6, 4.5, .62, .86, -.55, .55, DARK); b.box(-4.68, 2.2, 1.02, 3.6, -1.25, 1.25, SLATE); b.box(-4.7, 2.22, 1.0, 1.1, -1.262, 1.262, GREY); b.box(-4.7, 2.22, 3.52, 3.61, -1.262, 1.262, GREY);
    b.box(-4.72, -4.66, 1.1, 3.5, -1.1, 1.1, '#40505d'); for (const y of [1.7, 2.3, 2.9]) b.box(-4.73, -4.67, y, y + .03, -1.1, 1.1, '#2c3944'); b.box(-4.9, -4.74, .55, 1.95, -1.05, 1.05, GREY); b.word('smile', -4.2, -1.8, 1.35, 3.2, 1.268); b.word('prime', -1.4, 1.5, 1.7, 2.95, 1.268);
    b.pane([3.93, 1.76], [3.62, 2.56], 1.0, .94); b.panel([[2.66, 1.66], [2.66, 2.5], [3.36, 2.5], [3.68, 1.66]], z, GLASS); for (const x of [-2.9, 3.62]) { b.arch(x, .6, z + .02); b.wheel(x, .48, z + .04, x < 0 ? .5 : .28); }
    b.box(4.55, 4.76, .5, .82, -1.12, 1.12, GREY); b.box(4.6, 4.665, .9, 1.4, -.62, .62, '#33383f'); b.both(4.58, 4.68, 1.0, 1.24, .74, 1.02, '#fff6d8', 1); b.both(-4.75, -4.68, 2.9, 3.1, .85, 1.15, '#c81e1e', 1); b.both(3.55, 3.65, 1.7, 2.35, 1.2, 1.42, DARK); return b.done();
  },
  AMZF() { // a plain hatchback, with parcels showing in the back window
    const b = builder(), z = .92, PAINT = '#b9483f';
    b.side([[-2.26, .4], [-2.3, .98], [-2.12, 1.16], [2.0, .98], [2.24, .8], [2.28, .4]], z, PAINT, .12, 4); b.side([[-2.16, 1.0], [-1.9, 1.58], [-1.7, 1.66], [.28, 1.66], [.52, 1.6], [1.22, .98]], z - .12, PAINT, .12, 4); b.box(-2.1, 2.1, .24, .44, -.8, .8, DARK);
    b.pane([1.27, 1.02], [.58, 1.58], .74, .64); b.pane([-2.2, 1.06], [-1.95, 1.56], .7, .62); b.panel([[-1.66, 1.1], [-1.52, 1.54], [-.62, 1.54], [-.62, 1.1]], z - .115, GLASS); b.panel([[-.54, 1.1], [-.54, 1.54], [.38, 1.54], [.94, 1.1]], z - .115, GLASS); b.panel([[-.6, .5], [-.6, 1.06], [-.58, 1.06], [-.58, .5]], z, '#8a332c');
    b.box(-1.95, -1.4, 1.02, 1.42, -.5, .02, '#c99455'); b.box(-1.95, -1.45, 1.02, 1.3, .1, .52, '#c99455'); for (const x of [-1.4, 1.42]) { b.arch(x, .42, z + .012); b.wheel(x, .33, z + .02, .22); }
    b.box(2.2, 2.32, .4, .62, -.84, .84, DARK); b.box(-2.34, -2.22, .4, .6, -.84, .84, DARK); b.both(2.1, 2.27, .72, .88, .5, .82, '#eef6ff', 1); b.both(-2.32, -2.2, .82, 1.0, .55, .84, '#c81e1e', 1); b.both(.7, .82, 1.06, 1.22, .92, 1.1, PAINT); return b.done();
  },
  AMZQ() { // a small four-wheeled bike with a roof, a rider and a box
    const b = builder(), hw = .58; b.box(-1.6, .35, .5, 2.0, -hw, hw, SLATE); b.box(-1.62, .37, 1.98, 2.06, -hw - .02, hw + .02, '#36434e'); b.word('smile', -1.45, -.5, .85, 1.65, hw + .012); b.word('prime', -.42, .28, 1.12, 1.44, hw + .012); b.box(-1.63, -1.6, .6, 1.9, -.5, .5, '#40505d');
    b.box(-1.5, 1.5, .34, .48, -.3, .3, DARK); b.side([[1.0, .42], [1.0, .82], [1.42, .82], [1.62, .6], [1.64, .4]], .42, SLATE, .06); b.pane([1.4, .84], [1.12, 2.0], .44, .42, '#6f8797'); b.box(.35, 1.2, 2.0, 2.07, -.48, .48, SLATE); b.both(1.08, 1.13, .8, 2.0, .42, .46, DARK);
    b.box(.5, .78, .48, .86, -.14, .14, DARK); b.box(.52, .76, .88, 1.42, -.2, .2, '#2f86b8'); const h = new THREE.SphereGeometry(.13, 12, 10); h.translate(.68, 1.58, 0); b.raw(h, '#a9714b'); b.box(.53, .82, 1.62, 1.74, -.15, .15, '#e9edf0'); b.both(.72, 1.1, 1.16, 1.24, .16, .24, '#2f86b8'); b.box(1.06, 1.12, 1.1, 1.18, -.28, .28, DARK); b.both(.62, 1.0, .62, .76, .06, .16, '#26303a');
    for (const x of [-1.15, 1.2]) b.wheel(x, .3, hw + .02, .1, '#4b545c'); b.both(1.58, 1.66, .52, .64, .16, .32, '#eef6ff', 1); b.both(-1.645, -1.6, .58, .7, .38, .52, '#e02626', 1); return b.done();
  },
  DEPOT(color, ink) { // where the other carriers load up
    const b = builder(); b.box(-6, 6, 0, 3.6, -4, 4, '#eeece6'); b.box(-6.15, 6.15, 3.6, 4.3, -4.15, 4.15, color); b.box(-6.06, 6.06, 2.7, 3.0, -4.06, 4.06, color); for (let i = -4; i <= 4; i += 2) { b.both(i - .7, i + .7, 0, 2.1, 4, 4.08, '#8b95a5'); b.both(i - .7, i + .7, 2.1, 2.3, 4, 4.12, ink); } for (const x of [-3.5, 0, 3.5]) b.box(x - .8, x + .8, 4.3, 5, -1.1, 1.1, '#c9ced5'); return b.done();
  },
  MAILBOX() { // the blue street-corner collection box, about 1.3 metres tall
    const b = builder(), t = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [-.3 * Math.cos(a), .98 + .3 * Math.sin(a)]; }); b.side([[-.3, .24], ...t, [.3, .24]].reverse(), .29, '#1f57b8', .03); for (const x of [-.24, .24]) b.both(x - .035, x + .035, 0, .28, .17, .24, '#173f86'); b.box(.27, .325, .9, 1.02, -.21, .21, '#12336d'); b.box(.29, .315, .5, .78, -.16, .16, WHITE); b.panel([[-.29, .4], [.29, .4], [.29, .46], [-.29, .46]], .292, WHITE); b.panel([[-.29, .33], [.29, .33], [.29, .37], [-.29, .37]], .292, RED); return b.done();
  },
  FLAG() { // on a pole beside each post office
    const b = builder(); b.box(-.035, .035, 0, 7, -.035, .035, '#c9ced5'); b.box(-.08, .08, 7, 7.16, -.08, .08, '#e3b23c'); for (let i = 0; i < 13; i++) b.box(.05, 3, 6.9 - (i + 1) * .125, 6.9 - i * .125, -.02, .02, i % 2 ? '#ffffff' : '#c8202c', .15); b.box(.05, 1.25, 6.9 - 7 * .125, 6.9, -.03, .03, '#23407f', .15); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) b.box(.2 + c * .21, .27 + c * .21, 6.72 - r * .19, 6.79 - r * .19, -.04, .04, '#ffffff', .15); return b.done();
  },
  PLANT() { // a mail processing center, for the country map
    const b = builder(); b.box(-6, 6, 0, 3.2, -4, 4, '#fbf8f0'); b.box(-6.2, 6.2, 3.2, 3.6, -4.2, 4.2, '#1d4c9c'); b.box(-6.06, 6.06, 2.3, 2.75, -4.06, 4.06, BLUE); b.box(-6.06, 6.06, 1.98, 2.18, -4.06, 4.06, RED); for (let i = -4; i <= 4; i += 2) b.both(i - .6, i + .6, 0, 1.6, 4, 4.08, '#8b95a5'); for (const x of [-3, 1, 4]) b.box(x - .7, x + .7, 3.6, 4.2, -1, 1, '#c9ced5'); return b.done();
  },
  CARRIER(shirt = '#7fa3d6', navy = '#22345f', bag = '#2b4d8f') { // a letter carrier in postal blue, with a satchel, or a driver in another company's colors; the legs are their own shape so they can walk
    const b = builder(), skin = '#a9714b'; b.box(-.13, .13, .82, 1.42, -.22, .22, shirt); b.box(-.135, .135, .82, .92, -.225, .225, navy); b.both(-.07, .07, .86, 1.38, .22, .32, shirt); b.both(-.06, .06, .78, .88, .225, .315, skin); const h = new THREE.SphereGeometry(.13, 12, 10); h.translate(.01, 1.58, 0); b.raw(h, skin); b.box(-.14, .13, 1.62, 1.74, -.14, .14, navy); b.box(.1, .27, 1.62, 1.65, -.12, .12, navy); b.box(-.17, .17, .7, 1.05, .3, .5, bag); b.box(-.14, .14, 1.02, 1.12, .33, .47, WHITE); b.box(-.15, -.12, 1, 1.42, -.2, .34, '#1c2a4c'); return b.done();
  },
  LEG(navy = '#22345f') { const b = builder(); b.box(-.08, .08, -.72, 0, -.075, .075, navy); b.box(-.09, .15, -.8, -.7, -.08, .08, '#16181d'); return b.done(); },
  PARCEL() {
    const b = builder(), [ux, uy, uw, uh] = WORDS.tape, g = new THREE.BoxGeometry(1, .8, 1); g.translate(0, .4, 0); b.raw(g, '#fff', .12, (a, i) => [(ux + 4 + a.getX(i) * (uw - 8)) / 1024, 1 - (uy + 4 + (1 - a.getY(i)) * (uh - 8)) / 1024]); return b.done();
  },
};
const cache = {}; export const shapeOf = (k, ...a) => cache[k + a] ||= MAKE[k](...a);
let mat = null; export const night = { value: 0 };
export function truckMaterial() {
  if (mat) return mat; const map = drawing(); mat = new THREE.MeshPhongMaterial({ map, vertexColors: true, shininess: 55, specular: '#3a3f46', side: THREE.DoubleSide });
  mat.onBeforeCompile = s => { s.uniforms.uNight = night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*vGlow*mix(.25,1.,uNight);'); };
  document.fonts?.load('italic 700 40px "Barlow Condensed"').then(() => { const m = drawing(); mat.map.image = m.image; mat.map.needsUpdate = true; }).catch(() => {}); return mat;
}
const soft = draw => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
// many trucks of every kind in one place: set() each frame, then flush()
export function createFleet(scene, most) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), m = {}; const material = truckMaterial();
  for (const k in KINDS) { const i = m[k] = new THREE.InstancedMesh(shapeOf(k), material, most); i.frustumCulled = false; i.renderOrder = 12; i.count = 0; scene.add(i); }
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shade = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: soft(g => { g.filter = 'blur(6px)'; g.fillStyle = '#0a1330'; g.globalAlpha = .55; g.beginPath(); g.roundRect(13, 13, 102, 38, 8); g.fill(); }) }), most * 2);
  const beam = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: soft(g => { const f = g.createRadialGradient(0, 32, 0, 0, 32, 120); f.addColorStop(0, '#ffe9b0'); f.addColorStop(1, '#ffe9b000'); g.fillStyle = f; g.beginPath(); g.moveTo(0, 22); g.lineTo(128, 0); g.lineTo(128, 64); g.lineTo(0, 42); g.fill(); }) }), most * 2);
  for (const i of [shade, beam]) { i.frustumCulled = false; i.count = 0; scene.add(i); } shade.renderOrder = 8; beam.renderOrder = 9; let n = 0;
  return {
    begin() { n = 0; for (const k in m) m[k].count = 0; },
    set(k, x, y, z, yaw, s, fat = 1) { // fat: wider and taller than life, so long trucks still read as trucks from far away
      const [L, W] = KINDS[k].size, i = m[k]; if (i.count >= most) return; Q.setFromAxisAngle(UP, yaw); i.setMatrixAt(i.count++, M.compose(V.set(x, y, z), Q, S.set(s, s * fat, s * fat))); shade.setMatrixAt(n, M.compose(V.set(x, y + .12 * s, z), Q, S.set(L * 1.24 * s, 1, W * 1.66 * s * fat))); const r = (L / 2 + 5.5) * s; beam.setMatrixAt(n++, M.compose(V.set(x + Math.cos(yaw) * r, y + .16 * s, z - Math.sin(yaw) * r), Q, S.set(11 * s, 1, 6 * s))); },
    flush() { for (const k in m) { m[k].instanceMatrix.needsUpdate = true; m[k].visible = m[k].count > 0; } shade.count = n; beam.count = n; beam.visible = night.value > .5; shade.instanceMatrix.needsUpdate = beam.instanceMatrix.needsUpdate = true; },
  };
}

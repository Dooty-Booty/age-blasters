// Everything you can see: cartoon models built from simple shapes, with ink outlines.
// Models face +z. A "part" is {g: geometry, c: colour, ...}; merge() bakes parts into one mesh.
const T = THREE, INK = 0x1d1a22;
const PI = Math.PI, rand = (a, b) => a + Math.random() * (b - a);

const ramp = new T.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;

// Loose brick marks, like the hand-drawn stones in the reference picture.
function brickTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let row = 0; row < 12; row++) for (let col = 0; col < 7; col++) {
    if (r() > .5) continue;
    const w = 42 + r() * 22, h = 26, px = 14 + col * 71 + (row % 2) * 22, py = 8 + row * 42;
    if (px + w > 505) continue;
    x.fillStyle = r() > .5 ? '#d6d2cc' : '#efebe6'; x.strokeStyle = '#6b625c'; x.lineWidth = 3.5;
    x.beginPath(); x.roundRect(px, py, w, h, 7); x.fill(); x.stroke();
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
const stoneMat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, map: brickTexture() });
const inkMat = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
const flashMat = new T.MeshBasicMaterial({ color: 0xffffff });

const box = (w, h, d) => new T.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
const ball = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
const dome = r => new T.SphereGeometry(r, 14, 7, 0, PI * 2, 0, PI / 2);
const P = (g, c, p = [0, 0, 0], r = [0, 0, 0], o = {}) => ({ g, c, p, r, ...o });

function merge(parts, ink = .025) {
  const pos = [], nor = [], col = [], uv = [], out = [];
  const m = new T.Matrix4(), C = new T.Color(), v = new T.Vector3();
  for (const q of parts) {
    m.compose(new T.Vector3(...q.p), new T.Quaternion().setFromEuler(new T.Euler(...q.r)), new T.Vector3(...(q.s || [1, 1, 1])));
    let g = q.g.index ? q.g.toNonIndexed() : q.g.clone();
    if (q.flat) g.computeVertexNormals();
    g.applyMatrix4(m); C.set(q.c);
    const a = g.attributes.position, n = g.attributes.normal, sum = {};
    const key = i => a.getX(i).toFixed(3) + ',' + a.getY(i).toFixed(3) + ',' + a.getZ(i).toFixed(3);
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(C.r, C.g, C.b);
      if (q.stone) {
        const f = i - i % 3, nx = Math.abs(n.getX(f)), ny = Math.abs(n.getY(f)), nz = Math.abs(n.getZ(f)), k = 1 / 7;
        if (ny > nx && ny > nz) uv.push(.001, .001);
        else uv.push((nx > nz ? a.getZ(i) : a.getX(i)) * k, a.getY(i) * k);
      } else uv.push(.001, .001);
      const s = sum[key(i)] ||= new T.Vector3(); s.add(v.set(n.getX(i), n.getY(i), n.getZ(i)));
    }
    if (q.ink !== 0) for (let i = 0; i < a.count; i++) {
      v.copy(sum[key(i)]).normalize().multiplyScalar(ink * 1.25);
      out.push(a.getX(i) + v.x, a.getY(i) + v.y, a.getZ(i) + v.z);
    }
  }
  const F = (a, n) => new T.Float32BufferAttribute(a, n), g = new T.BufferGeometry(), o = new T.BufferGeometry();
  g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('color', F(col, 3)); g.setAttribute('uv', F(uv, 2));
  o.setAttribute('position', F(out, 3));
  return { g, o };
}
function meshOf(m, material = mat) {
  const a = new T.Mesh(m.g, material); a.castShadow = a.receiveShadow = true;
  a.add(new T.Mesh(m.o, inkMat)); return a;
}
const cache = {};
const cached = (k, f, ink) => cache[k] ||= merge(f(), ink);
const group = (x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); return g; };

// ---------- people ----------
const TEAM = {
  us: { main: 0xcf2f24, dark: 0x8d1c16, trim: 0xf4f1e6, metal: 0xb9bcc4, gem: 0xffc93c },
  them: { main: 0x2f62b4, dark: 0x1c3f7c, trim: 0xf4f1e6, metal: 0x5a5f6e, gem: 0xffc93c },
};
const SKIN = 0xf2b98c;
const diamond = (c, x, y, z, w, h, ry = 0) => P(new T.OctahedronGeometry(1), c, [x, y, z], [0, ry, 0], { s: [w, h, .035], ink: 0, flat: 1 });

function bodyParts(t, hero, type) {
  const k = TEAM[t], foe = t === 'them', helm = hero ? 0xffc93c : k.metal, hair = type === 'king' ? 0xf1ede4 : foe ? 0x2a1d18 : 0x8a4b22;
  const a = [
    P(cyl(.3, .38, .62, 10), k.main, [0, .93, 0], [0, 0, 0], { s: [1.12, 1, .82] }),       // tabard
    P(cyl(.4, .47, .24, 10), k.dark, [0, .6, 0], [0, 0, 0], { s: [1, 1, .84] }),           // skirt
    P(cyl(.385, .395, .1, 10), 0x6b3f20, [0, .73, 0], [0, 0, 0], { s: [1.1, 1, .86] }),    // belt
    P(box(.15, .13, .07), 0xffc93c, [0, .73, .34]),
    diamond(k.trim, 0, 1, .3, .13, .17), diamond(k.gem, 0, 1, .32, .07, .1), diamond(k.trim, 0, 1, -.3, .15, .19),
    P(ball(.2), k.metal, [.4, 1.18, 0]), P(ball(.2), k.metal, [-.4, 1.18, 0]),              // shoulders
    P(ball(.37, 18, 12), SKIN, [0, 1.58, 0], [0, 0, 0], { s: [1, .98, .95] }),             // head
    P(ball(.09), 0xe89a72, [0, 1.53, .37]),
  ];
  for (const s of [-1, 1]) a.push(
    P(ball(.085), 0xffffff, [s * .13, 1.63, .3], [0, 0, 0], { s: [1, 1.25, .6] }),
    P(ball(.042), INK, [s * .115, 1.63, .352], [0, 0, 0], { s: [1, 1.3, .5], ink: 0 }),
    P(box(.17, .05, .05), hair, [s * .14, 1.765, .33], [0, 0, s * (foe && type !== 'king' ? .45 : -.12)], { ink: 0 }));
  if (foe || type === 'king') a.push(P(ball(.25), hair, [0, 1.4, .17], [0, 0, 0], { s: [1.15, .85, .85] }), P(box(.17, .035, .04), 0x7a1f1a, [0, 1.44, .385], [0, 0, 0], { ink: 0 }));
  else a.push(P(ball(.1), hair, [.1, 1.46, .34], [0, 0, -.3], { s: [1.3, .55, .5] }), P(ball(.1), hair, [-.1, 1.46, .34], [0, 0, .3], { s: [1.3, .55, .5] }));
  if (type === 'king') {
    a.push(P(cyl(.4, .62, 1.05, 12), k.main, [0, .55, -.02]), P(cyl(.64, .64, .13, 12), 0xf4f1e6, [0, .08, -.02]), P(cyl(.42, .36, .2, 12), 0xf4f1e6, [0, 1.24, 0]),
      P(cyl(.4, .37, .2, 12), 0xffc93c, [0, 1.93, 0]));
    for (let i = 0; i < 6; i++) { const t = i * PI / 3; a.push(P(new T.ConeGeometry(.12, .3, 4), 0xffc93c, [Math.sin(t) * .34, 2.13, Math.cos(t) * .34]), P(ball(.05), 0xe2503d, [Math.sin(t) * .39, 1.94, Math.cos(t) * .39], [0, 0, 0], { ink: 0 })); }
  } else if (type === 'archer') a.push(
    P(new T.ConeGeometry(.42, .6, 12), k.main, [0, 1.98, -.07], [-.25, 0, 0]), P(cyl(.44, .44, .09, 14), k.dark, [0, 1.74, -.02], [-.12, 0, 0]),
    P(new T.ConeGeometry(.07, .5, 5), 0xf4f1e6, [.3, 2, -.1], [-.3, 0, -.4]),
    P(cyl(.12, .1, .6, 8), 0x8a5630, [.05, 1.1, -.4], [0, 0, .35]), P(cyl(.02, .02, .3, 4), 0xf4f1e6, [-.09, 1.48, -.4], [0, 0, .35]), P(cyl(.02, .02, .3, 4), k.main, [-.02, 1.5, -.42], [0, 0, .25]));
  else {
    a.push(P(dome(.41), helm, [0, 1.68, -.01]), P(cyl(.43, .43, .08, 16), hero ? 0xd89a1c : 0x3f3f4a, [0, 1.7, -.01]), P(box(.08, .25, .06), helm, [0, 1.62, .4]));
    if (foe) for (const s of [-1, 1]) a.push(P(new T.ConeGeometry(.09, .42, 7), 0xf0e3c0, [s * .45, 1.98, 0], [0, 0, -s * .55]));
    else a.push(P(ball(.13), k.main, [0, 2.16, -.05], [.2, 0, 0], { s: [.65, 1.4, 1.6] }), P(ball(.13), hero ? 0xe2503d : k.main, [0, 2.1, -.28], [-.7, 0, 0], { s: [.6, 1.1, 1.9] }));
  }
  return a;
}
// The modern army: helmet, armour vest and pouches in team colours.
const ARMY = { us: { cloth: 0x7d7650, dark: 0x4f4b34, vest: 0xa32a22, helm: 0x6a6444 }, them: { cloth: 0x56657a, dark: 0x333e4e, vest: 0x2a4f94, helm: 0x3f4b5c } };
function modernParts(t, elite, type) {
  const k = ARMY[t], a = bodyParts(t, false, 'archer').slice(10, 19), helm = elite ? 0xffc93c : k.helm; // keeps the face
  a.push(P(ball(.37, 18, 12), SKIN, [0, 1.58, 0], [0, 0, 0], { s: [1, .98, .95] }), P(cyl(.31, .36, .66, 10), k.cloth, [0, .92, 0], [0, 0, 0], { s: [1.12, 1, .82] }), P(cyl(.36, .4, .2, 10), k.dark, [0, .62, 0], [0, 0, 0], { s: [1, 1, .84] }),
    P(box(.68, .5, .6), k.vest, [0, .98, 0]), P(box(.72, .1, .64), k.dark, [0, .78, 0]), P(box(.16, .1, .5), k.dark, [-.24, 1.25, 0]), P(box(.16, .1, .5), k.dark, [.24, 1.25, 0]), P(box(.46, .46, .2), k.dark, [0, 1, -.36]));
  for (const x of [-.2, 0, .2]) a.push(P(box(.16, .2, .1), k.dark, [x, .86, .33])); if (elite) a.push(diamond(0xffc93c, 0, 1.1, .32, .1, .12));
  if (type === 'archer') { a.push(P(cyl(.52, .56, .06, 14), k.dark, [0, 1.76, 0]), P(dome(.4), k.cloth, [0, 1.76, 0])); for (let i = 0; i < 9; i++) a.push(P(new T.ConeGeometry(.07, .3, 4), i % 2 ? 0x5f7a3a : 0x86924a, [Math.sin(i * .7) * .4, 1.88, Math.cos(i * .7) * .4], [.5 * Math.cos(i * .7), 0, -.5 * Math.sin(i * .7)])); }
  else a.push(P(dome(.43), helm, [0, 1.66, -.02], [0, 0, 0], { s: [1, 1, 1.06] }), P(cyl(.445, .46, .12, 16), helm, [0, 1.65, -.02]), P(cyl(.45, .45, .05, 16), k.vest, [0, 1.76, -.02]), P(box(.42, .13, .1), 0x22242a, [0, 1.84, .36], [-.35, 0, 0]));
  return a;
}
const GUN = 0x2b2d33, GUN2 = 0x43464f;
const m16Parts = () => [P(box(.075, .13, .42), GUN, [0, 0, 0]), P(box(.09, .11, .42), GUN2, [0, .01, .4]), P(cyl(.018, .018, .4, 6), GUN, [0, .02, .78], [PI / 2, 0, 0]), P(cyl(.028, .028, .09, 6), GUN, [0, .02, .98], [PI / 2, 0, 0]), P(box(.06, .15, .32), GUN, [0, -.035, -.36]),
  P(box(.05, .24, .1), GUN2, [0, -.17, .07], [.22, 0, 0]), P(box(.05, .15, .07), GUN, [0, -.12, -.13], [-.3, 0, 0]), P(box(.03, .025, .24), GUN, [0, .13, 0]), P(box(.03, .07, .03), GUN, [0, .095, -.1]), P(box(.03, .07, .03), GUN, [0, .095, .1]), P(box(.02, .1, .03), GUN, [0, .1, .6])];
const sniperParts = () => [P(box(.08, .12, .62), 0x5c6a3c, [0, -.01, 0]), P(cyl(.024, .024, .95, 7), GUN, [0, .03, .75], [PI / 2, 0, 0]), P(cyl(.036, .036, .14, 7), GUN, [0, .03, 1.24], [PI / 2, 0, 0]), P(box(.07, .17, .42), 0x5c6a3c, [0, -.05, -.46]), P(cyl(.045, .045, .36, 10), GUN, [0, .13, .02], [PI / 2, 0, 0]), P(cyl(.062, .048, .09, 10), GUN, [0, .13, .23], [PI / 2, 0, 0]), P(box(.03, .06, .03), GUN, [0, .075, .1]), P(box(.03, .06, .03), GUN, [0, .075, -.08]), P(box(.05, .14, .1), GUN2, [0, -.13, .06]), P(box(.05, .15, .07), 0x5c6a3c, [0, -.12, -.18], [-.3, 0, 0])];
const tankParts = t => { const k = ARMY[t], a = [P(box(2.1, .62, 3.6), k.cloth, [0, .95, 0]), P(box(2, .5, .7), k.cloth, [0, .88, 1.95], [-.55, 0, 0]), P(box(2.72, .12, 3.7), k.dark, [0, 1.24, 0]), P(box(2.12, .16, .5), k.vest, [0, 1.33, 1.2]), P(cyl(.12, .12, .5, 8), GUN, [.7, 1.3, -1.8], [PI / 2, 0, 0])];
  for (const d of [-1, 1]) { a.push(P(box(.62, .72, 3.5), 0x33343a, [d * 1.12, .56, 0]), P(cyl(.36, .36, .62, 12), 0x33343a, [d * 1.12, .56, 1.75], [0, 0, PI / 2]), P(cyl(.36, .36, .62, 12), 0x33343a, [d * 1.12, .56, -1.75], [0, 0, PI / 2])); for (let i = 0; i < 5; i++) a.push(P(cyl(.27, .27, .1, 12), k.dark, [d * 1.45, .5, -1.5 + i * .75], [0, 0, PI / 2])); } return a; };
const turretParts = t => { const k = ARMY[t]; return [P(cyl(.82, 1.02, .62, 8), k.cloth, [0, .3, -.1], [0, PI / 8, 0], { flat: 1 }), P(box(.7, .45, .5), k.dark, [0, .3, .85]), P(cyl(.3, .34, .16, 12), k.dark, [-.3, .68, -.3]), P(box(1.2, .3, .5), k.dark, [0, .32, -1.05]), P(cyl(.02, .02, 1.3, 4), GUN, [.6, 1.1, -.6]), P(box(.5, .12, .02), k.vest, [.6, 1.65, -.86]), P(cyl(.45, .45, .02, 5), 0xf4f1e6, [0, .3, .02], [0, 0, 0], { s: [2.3, 1, .1], ink: 0 })]; };
const gunBarrelParts = () => [P(cyl(.1, .13, 2.5, 10), GUN2, [0, 0, 1.3], [PI / 2, 0, 0]), P(cyl(.16, .16, .32, 10), GUN, [0, 0, 2.5], [PI / 2, 0, 0])];
const jeepParts = t => { const k = ARMY[t]; return [P(box(1.5, .45, 3), k.cloth, [0, .75, 0]), P(box(1.44, .32, .95), k.cloth, [0, 1.08, 1]), P(box(1.5, .3, .1), k.dark, [0, .8, 1.53]), P(box(1.6, .1, 3.1), k.dark, [0, .55, 0]), P(box(1.4, .5, .06), 0xbfe3ea, [0, 1.45, .5], [-.2, 0, 0]), P(box(1.5, .06, .08), k.dark, [0, 1.7, .45]), P(box(.5, .5, .14), 0x3a2c22, [0, 1.15, -.55]), P(box(1.4, .12, .4), k.vest, [0, 1.27, 1.1]), P(ball(.12), 0xffe9a0, [.5, .95, 1.55]), P(ball(.12), 0xffe9a0, [-.5, .95, 1.55]), P(cyl(.05, .05, .9, 6), GUN, [0, 1.6, -.95]), P(box(.12, .16, .6), GUN, [.0, 2.05, -.8]), P(cyl(.035, .035, .7, 6), GUN, [0, 2.08, -.25], [PI / 2, 0, 0])]; };
// the motorcycle: low and thin, with two guns at the front. The front points to +z like the jeep.
const bikeParts = t => { const k = ARMY[t]; return [P(ball(.3, 12, 8), k.cloth, [0, .98, .28], [0, 0, 0], { s: [.72, .72, 1.3] }), P(box(.3, .14, .85), 0x3a2c22, [0, .93, -.42], [.08, 0, 0]), P(box(.3, .34, .5), 0x4a4d5a, [0, .58, .08]), P(cyl(.1, .1, .42, 8), 0x9a9a92, [0, .62, .1], [0, 0, PI / 2]), P(box(.16, .12, 1.3), k.dark, [0, .66, -.1], [.12, 0, 0]),
  ...[-1, 1].flatMap(s => [P(cyl(.035, .035, .95, 6), 0x9a9a92, [s * .15, .78, .86], [-.38, 0, 0]), P(cyl(.06, .07, 1, 7), 0x9a9a92, [s * .22, .44, -.55], [PI / 2 - .08, 0, 0]), P(cyl(.04, .04, .22, 6), 0x2a2a2e, [s * .42, 1.27, .5], [0, 0, PI / 2]), P(cyl(.04, .04, .75, 6), GUN, [s * .24, .98, .95], [PI / 2, 0, 0])]),
  P(cyl(.03, .03, .8, 6), 0x9a9a92, [0, 1.25, .54], [0, 0, PI / 2]), P(ball(.15), k.dark, [0, 1.1, .78]), P(ball(.11), 0xffe9a0, [0, 1.1, .87], [0, 0, 0], { ink: 0 }), P(box(.3, .06, .62), k.cloth, [0, .88, 1.02], [.1, 0, 0]), P(box(.3, .06, .6), k.cloth, [0, .9, -.95], [-.15, 0, 0]), P(box(.18, .1, .06), 0xe2503d, [0, .82, -1.24], [0, 0, 0], { ink: 0 })]; };
const bikeTyreParts = () => [P(cyl(.42, .42, .2, 16), 0x2a2a2e, [0, 0, 0], [0, 0, PI / 2]), P(cyl(.22, .22, .23, 8), 0x9a9a92, [0, 0, 0], [0, 0, PI / 2])];
const tyreParts = () => [P(cyl(.4, .4, .28, 14), 0x2a2a2e, [0, 0, 0], [0, 0, PI / 2]), P(cyl(.18, .18, .32, 8), 0x9a9a92, [0, 0, 0], [0, 0, PI / 2])];
const armParts = t => [P(cyl(.11, .1, .38, 8), TEAM[t].dark, [0, -.18, 0]), P(cyl(.125, .11, .15, 8), 0x6b3f20, [0, -.37, 0]), P(ball(.13), SKIN, [0, -.5, 0])];
const legParts = t => [P(cyl(.14, .12, .38, 8), 0x4a4350, [0, -.18, 0]), P(cyl(.145, .15, .2, 8), 0x6b3f20, [0, -.42, 0]), P(ball(.15), 0x6b3f20, [0, -.49, .08], [0, 0, 0], { s: [.95, .68, 1.45] })];
const swordParts = () => [
  P(box(.055, .14, .98), 0xe6edf4, [0, 0, .68]), P(new T.ConeGeometry(.1, .24, 4), 0xe6edf4, [0, 0, 1.28], [PI / 2, 0, 0], { s: [.4, 1, 1] }),
  P(box(.07, .4, .09), 0xffc93c, [0, 0, .17]), P(cyl(.045, .045, .3, 7), 0x6b3f20, [0, 0, 0], [PI / 2, 0, 0]), P(ball(.075), 0xffc93c, [0, 0, -.17])];
const shieldParts = t => [
  P(cyl(.4, .4, .09, 16), TEAM[t].trim, [0, 0, 0], [PI / 2, 0, 0]), P(cyl(.34, .34, .12, 16), TEAM[t].main, [0, 0, 0], [PI / 2, 0, 0]),
  P(ball(.1), 0xffc93c, [0, 0, .07]), diamond(TEAM[t].trim, 0, .21, .07, .06, .09), diamond(TEAM[t].trim, 0, -.21, .07, .06, .09)];
const bowParts = () => [
  P(new T.TorusGeometry(.55, .04, 6, 14, PI), 0x8a5630, [0, 0, -.1], [PI / 2, 0, PI / 2, 'ZYX']), P(cyl(.01, .01, 1.1, 4), 0xffffff, [0, 0, -.1], [0, 0, 0], { ink: 0 })];

function horseParts(t) {
  const k = TEAM[t], c = t === 'them' ? 0x3d302e : 0xa8683a, m = t === 'them' ? 0x17120f : 0xf0dcae;
  return [
    P(ball(.5, 16, 12), c, [0, 1.15, 0], [0, 0, 0], { s: [.88, .92, 1.75] }),
    P(cyl(.52, .6, .62, 14), k.main, [0, 1.12, -.08], [0, 0, 0], { s: [.88, 1, 1.4] }), P(cyl(.61, .61, .09, 14), k.trim, [0, .84, -.08], [0, 0, 0], { s: [.88, 1, 1.4] }),
    diamond(k.trim, .53, 1.12, .1, .14, .2, PI / 2), diamond(k.trim, -.53, 1.12, .1, .14, .2, PI / 2),
    P(cyl(.2, .33, .85, 10), c, [0, 1.66, .84], [.55, 0, 0]), P(ball(.24), c, [0, 2.05, 1.14], [.55, 0, 0], { s: [.88, .95, 1.5] }),
    P(ball(.17), t === 'them' ? 0x5a4744 : 0xe8c39a, [0, 1.92, 1.42]), P(ball(.05), INK, [.19, 2.14, 1.2], [0, 0, 0], { ink: 0 }), P(ball(.05), INK, [-.19, 2.14, 1.2], [0, 0, 0], { ink: 0 }),
    P(new T.ConeGeometry(.07, .24, 5), c, [.12, 2.34, 1]), P(new T.ConeGeometry(.07, .24, 5), c, [-.12, 2.34, 1]),
    ...[0, 1, 2, 3].map(i => P(ball(.16), m, [0, 2.24 - i * .19, .9 - i * .13], [0, 0, 0], { s: [.6, 1, 1] })),
    P(ball(.15), m, [0, 1.12, -1], [.45, 0, 0], { s: [.8, 2.4, .8] }), P(box(.5, .14, .6), 0x6b3f20, [0, 1.6, -.05])];
}
const hoofParts = t => { const c = t === 'them' ? 0x3d302e : 0xa8683a; return [P(cyl(.13, .09, .62, 8), c, [0, -.3, 0]), P(cyl(.1, .13, .18, 8), INK, [0, -.68, 0])]; };
const barrelParts = t => [P(cyl(.24, .32, 1.5, 14), 0x4a4d5a, [0, 0, .4], [PI / 2, 0, 0]), P(cyl(.31, .31, .16, 14), TEAM[t].main, [0, 0, 1.1], [PI / 2, 0, 0]),
  P(cyl(.17, .17, .02, 12), 0x0c0c10, [0, 0, 1.19], [PI / 2, 0, 0], { ink: 0 }), P(cyl(.35, .35, .14, 14), 0xffc93c, [0, 0, .1], [PI / 2, 0, 0]), P(ball(.33), 0x4a4d5a, [0, 0, -.35]), P(ball(.1), 0x4a4d5a, [0, 0, -.7])];
const wheelParts = () => [P(new T.TorusGeometry(.42, .08, 6, 18), 0x6b3f20, [0, 0, 0], [0, PI / 2, 0]), P(cyl(.1, .1, .2, 8), 0x4a4d5a, [0, 0, 0], [0, 0, PI / 2]),
  ...[0, 1, 2, 3].map(i => P(box(.07, .8, .08), 0x9a6638, [0, 0, 0], [i * PI / 4, 0, 0]))];

const potionParts = () => [P(ball(.22), 0xe2352b, [0, .24, 0]), P(cyl(.08, .1, .2, 10), 0xffc9c0, [0, .5, 0]), P(cyl(.07, .07, .1, 8), 0x8a5630, [0, .64, 0]), P(box(.2, .06, .03), 0xffffff, [0, .25, .215], [0, 0, 0], { ink: 0 }), P(box(.06, .2, .03), 0xffffff, [0, .25, .216], [0, 0, 0], { ink: 0 })];

// Puts together one fighter; returns the moving pieces so the game can pose them.
function makeFighter(team, type, hero, era) {
  const bike = type === 'bike'; if (bike) type = 'horse'; // a motorcycle is a rider like the jeep, with its own model
  const m = {}, root = group(), rider = group(), king = type === 'king', S = (king ? KINGS : SKINS)[era] || {}, mod = !king && AGES[era]?.base === 'mod'; root.add(rider);
  const add = (parent, key, f, x = 0, y = 0, z = 0) => { const a = meshOf(cached(key, f)); a.position.set(x, y, z); parent.add(a); return a; };
  const skin = (parent, name, key, f, x, y, z) => S[name] ? add(parent, (king ? 'king' : '') + era + name + team, () => S[name](team), x, y, z) : add(parent, key, f, x, y, z); // this evolution's own piece, or the usual one
  m.body = group(); rider.add(m.body);
  if (S.body) add(m.body, `${era}body${team}${!!hero}${king ? 'king' : type === 'archer'}`, () => S.body(team, hero, type)); else if (mod) add(m.body, `mod${team}${!!hero}${type === 'archer'}`, () => modernParts(team, hero, type)); else add(m.body, `body${team}${!!hero}${type === 'archer' || type === 'king' ? type : ''}`, () => bodyParts(team, hero, type));
  const arm = mod ? () => armParts(team).map((q, i) => ({ ...q, c: i === 0 ? ARMY[team].cloth : i === 1 ? ARMY[team].dark : q.c })) : () => armParts(team), leg = mod ? () => legParts(team).map((q, i) => ({ ...q, c: i ? 0x3a3028 : ARMY[team].dark })) : () => legParts(team), mk = (mod ? 'M' : '') + team;
  m.armR = skin(m.body, 'arm', 'arm' + mk, arm, -.47, 1.16, 0); m.armL = skin(m.body, S.armL ? 'armL' : 'arm', 'arm' + mk, arm, .47, 1.16, 0);
  m.armR.rotation.order = m.armL.rotation.order = 'YXZ';
  m.legR = skin(rider, S.legR ? 'legR' : 'leg', 'leg' + mk, leg, -.18, .58, 0); m.legL = skin(rider, 'leg', 'leg' + mk, leg, .18, .58, 0);
  if (mod) {
    if (type === 'soldier') m.sword = skin(m.body, 'm16', 'm16', m16Parts, -.16, 1.13, .52); if (type === 'archer') m.sword = skin(m.body, 'sniper', 'sniper', sniperParts, -.16, 1.2, .5); if (m.sword) m.sword.scale.setScalar(1.15);
    if (type === 'horse' && !bike) { m.jeep = skin(root, 'jeep', 'jeep' + team, () => jeepParts(team)); m.tyres = [[-.75, 1.05], [.75, 1.05], [-.75, -1.05], [.75, -1.05]].map(p => skin(m.jeep, 'tyre', 'tyre', tyreParts, p[0], .42, p[1])); if (S.still) m.tyres = null; rider.position.set(0, .62, -.35); }
    if (type === 'cannon') { m.tank = skin(root, 'tank', 'tank' + team, () => tankParts(team)); m.turret = skin(root, 'turret', 'turret' + team, () => turretParts(team), 0, 1.3, 0); m.barrel = skin(m.turret, 'gunBarrel', 'tankgun', gunBarrelParts, 0, .32, .9); m.turret.add(rider); rider.position.set(-.3, -.55, -.3); }
  } else if (type === 'archer') { m.bow = skin(m.armL, 'bow', 'bow', bowParts, 0, -.52, .05); m.bow.rotation.x = PI / 2; }
  else if (type !== 'cannon' && type !== 'king') {
    m.sword = skin(m.armR, 'sword', 'sword', swordParts, 0, -.5, 0);
    m.shield = skin(m.armL, 'shield', 'shield' + team, () => shieldParts(team), .1, -.4, .14);
  }
  if (bike) { m.bike = true; m.jeep = skin(root, 'bike', 'bike' + team, () => bikeParts(team)); m.tyres = [1, -1].map(z => skin(m.jeep, 'bikeTyre', 'bikeTyre', bikeTyreParts, 0, .42, z * 1.02)); rider.position.set(0, .4, -.42); }
  if (type === 'horse' && !mod && !bike) {
    m.horse = group(); root.add(m.horse); skin(m.horse, 'horse', 'horse' + team, () => horseParts(team)); rider.position.y = 1.05;
    m.hoofs = (S.feet || [[-.27, .62], [.27, .62], [-.27, -.6], [.27, -.6]]).map(p => skin(m.horse, 'hoof', 'hoof' + team, () => hoofParts(team), p[0], .78, p[1]));
  }
  if (type === 'cannon' && !mod) {
    const c = m.cannon = group(0, 0, 1.25); root.add(c);
    skin(c, 'carriage', 'carriage', () => [P(box(.5, .2, 1.3), 0x8a5630, [0, .5, -.3], [.18, 0, 0]), P(cyl(.07, .07, 1, 6), 0x4a4d5a, [0, .45, 0], [0, 0, PI / 2])]);
    m.wheels = [-.5, .5].map(x => skin(c, 'wheel', 'wheel', wheelParts, x, .5, 0)); m.barrel = skin(c, 'barrel', 'barrel' + team, () => barrelParts(team), 0, .85, 0);
  }
  m.solid = []; root.traverse(o => { if (o.isMesh && o.material === mat) m.solid.push(o); });
  return { root, rider, m };
}

// ---------- castles ----------
const banner = (c1, c2, x, y, z, h, ry = 0) => {
  const a = Math.sin(ry), b = Math.cos(ry), at = (dx, dy, dz) => [x + dx * b + dz * a, y + dy, z + dz * b - dx * a];
  return [P(box(1.5, h, .12), c1, at(0, 0, 0), [0, ry, 0]), P(new T.ConeGeometry(1.06, .9, 4), c1, at(0, -h / 2 - .4, 0), [PI, ry, 0], { s: [1, 1, .08], ink: 0 }),
    diamond(0xf4f1e6, ...at(0, h * .26, .08), .3, .42, ry), diamond(c2, ...at(0, -h * .18, .08), .42, .62, ry)];
};
function castle(team) {
  const red = team === 'us', wall = red ? 0x8b8a92 : 0xe6d29a, dark = red ? 0x5c5b66 : 0xb9a67c, roof = red ? 0x7a4a2c : 0x3a5a86, k = TEAM[team];
  const root = group(), pieces = [], flags = [], ink = .09;
  const add = parts => { const m = meshOf(merge(parts, ink), stoneMat); root.add(m); pieces.push(m); return m; };
  const S = (g, c, p, r) => P(g, c, p, r, { stone: 1, flat: 1 });
  const win = (x, y, z, ry) => { const a = Math.sin(ry), b = Math.cos(ry);
    return [P(box(1.15, 1.7, .2), dark, [x, y, z], [0, ry, 0]), P(cyl(.57, .57, .2, 12), dark, [x, y + .85, z], [PI / 2, ry, 0, 'YXZ']), P(box(.7, 1.6, .3), INK, [x + a * .02, y, z + b * .02], [0, ry, 0], { ink: 0 })]; };
  const tower = (x, z, r, h, o = {}) => {
    const a = [S(cyl(r * .94, r, h, 8), wall, [x, h / 2, z], [0, PI / 8, 0]), S(cyl(r * 1.06, r * 1.18, 1.6, 8), dark, [x, .8, z], [0, PI / 8, 0]),
      S(cyl(r * 1.22, r * .96, 1.3, 8), dark, [x, h - .2, z], [0, PI / 8, 0]), S(cyl(r * 1.22, r * 1.22, .9, 8), wall, [x, h + .85, z], [0, PI / 8, 0])];
    for (let i = 0; i < 8; i++) {
      const t = i * PI / 4, s = Math.sin(t), c = Math.cos(t);
      if (!o.roof) a.push(P(box(r * .52, o.low ? .75 : 1.25, .8), red ? dark : 0xcfc6b4, [x + s * r * 1.06, h + (o.low ? 1.5 : 1.75), z + c * r * 1.06], [0, t, 0]));
      if (red) a.push(P(cyl(.24, .24, 1.7, 8), 0xc98a4c, [x + s * r * 1.25, h + .15, z + c * r * 1.25], [PI / 2, t, 0, 'YXZ']));
    }
    if (o.low) a.push(P(cyl(r * .84, r * .84, .5, 12), 0x8a5630, [x, h + 1.6, z]));
    if (o.roof) {
      a.push(P(new T.ConeGeometry(r * 1.42, o.roof, 8), roof, [x, h + 1.2 + o.roof / 2, z], [0, PI / 8, 0], { flat: 1 }), P(cyl(r * 1.45, r * 1.45, .35, 8), red ? 0xb87440 : 0x26406a, [x, h + 1.3, z], [0, PI / 8, 0], { flat: 1 }), P(cyl(.1, .1, 3.4, 6), 0x5a4434, [x, h + o.roof + 2.4, z]));
      const f = meshOf(merge([P(box(2.4, 1.3, .08), red ? 0xf4f1e6 : k.main, [1.25, 0, 0]), P(box(2.44, .42, .1), red ? k.main : k.gem, [1.25, 0, 0], [0, 0, 0], { ink: 0 })], .05)); f.position.set(x, h + o.roof + 3.3, z); flags.push(f);
    }
    const n = r * .97;
    a.push(...win(x, h * .6, z + n * .93, 0), ...win(x + n * .93, h * .72, z, PI / 2), ...win(x - n * .93, h * .72, z, -PI / 2));
    if (o.ban) a.push(...banner(red ? 0xf4f1e6 : k.main, red ? k.main : k.gem, x, h * (o.by || .36), z + n + .12, 2.6));
    const m = add(a); if (o.roof) { m.add(flags.at(-1)); }
    m.userData.c = [x, h / 2, z]; return m;
  };
  // Front wall with a real opening, then a courtyard you can fight in. Inside is -z.
  const props = [[0, -61, 1.5]], c1 = red ? 0xf4f1e6 : k.main, c2 = red ? k.main : k.gem, lite = red ? dark : 0xcfc6b4;
  const w = [S(box(12, 8.6, 3.4), wall, [-8.6, 4.3, -1.7]), S(box(12, 8.6, 3.4), wall, [8.6, 4.3, -1.7]), S(box(5.3, 2.8, 3.4), wall, [0, 7.2, -1.7]), S(box(29.6, .9, 3.9), dark, [0, 8.8, -1.7])];
  for (let i = -5; i <= 5; i++) w.push(P(box(1.5, 1.3, .9), lite, [i * 2.5, 9.8, -.3]));
  for (const x of [-1, 1]) for (const z of [.12, -3.52]) w.push(P(box(.8, 6.4, .5), dark, [x * 3, 3.2, z]), P(box(1.5, 1.5, .5), dark, [x * 2.6, 6, z], [0, 0, PI / 4]));
  for (const z of [.12, -3.52]) w.push(P(box(6.8, .8, .5), dark, [0, 6.4, z]));
  w.push(...banner(c1, c2, -5.6, 5.6, .1, 2.4), ...banner(c1, c2, 5.6, 5.6, .1, 2.4));
  add(w).userData.c = [0, 4, -1.7];
  const doors = [-1, 1].map(d => { // two leaves that swing inwards
    const a = []; for (let i = 0; i < 4; i++) a.push(P(box(.6, 6, .3), i % 2 ? 0x7a4a2a : 0x6b3f20, [-d * (.36 + i * .63), 3, 0]));
    for (const y of [1.2, 4.6]) { a.push(P(box(2.5, .4, .42), 0x3d3d48, [-d * 1.3, y, 0])); for (let i = 0; i < 3; i++) a.push(P(ball(.13), 0x8b8a92, [-d * (.5 + i * .8), y, .22], [0, 0, 0], { ink: 0 })); }
    const m = meshOf(merge(a, .05)); m.position.set(d * 2.6, 0, -1.2); root.add(m); return m; });
  tower(-12, -1.2, 3.6, 11, { low: 1, ban: 1 }); tower(12, -1.2, 3.6, 11, { low: 1, ban: 1 });
  tower(-18.5, -10, 4, 14, { low: 1, ban: 1, by: .45 }); tower(18.5, -10, 4, 14, { low: 1, ban: 1, by: .45 });
  tower(-16, -37, 3.7, 23, { roof: 7 }); tower(16, -37, 3.7, 21, { roof: 7 }); tower(0, -68.5, 5.4, 30, { roof: 11 });
  for (const d of [-1, 1]) { const a = [S(box(3, 9, 26), wall, [d * 15.5, 4.5, -16]), S(box(3.4, .8, 26), dark, [d * 15.5, 9.1, -16])]; for (let i = 0; i < 9; i++) a.push(P(box(.9, 1.2, 1.5), lite, [d * 14.4, 10, -5 - i * 2.7]));
    a.push(...banner(c1, c2, d * 13.9, 5.6, -11, 2.4, -d * PI / 2), ...banner(c1, c2, d * 13.9, 5.6, -21, 2.4, -d * PI / 2)); add(a).userData.c = [d * 15, 4, -16]; }
  // The hall: a door at the back of the yard, wide stairs up, then a second door into the throne room (floor is 5 m up).
  const pil = red ? 0xa09aa0 : 0xd8c08a, hf = red ? 0x77727a : 0xa8906a;
  const bk = [S(box(11, 14, 2), wall, [-7.7, 7, -28]), S(box(11, 14, 2), wall, [7.7, 7, -28]), S(box(4.5, 8.5, 2), wall, [0, 9.75, -28]), S(box(27, 1, 2.6), dark, [0, 14.2, -28])];
  for (const z of [-26.9, -29.1]) bk.push(P(box(.7, 5.6, .4), dark, [-2.5, 2.8, z]), P(box(.7, 5.6, .4), dark, [2.5, 2.8, z]), P(box(5.8, .8, .4), dark, [0, 5.8, z]));
  bk.push(...banner(c1, c2, -6, 8.4, -26.9, 4), ...banner(c1, c2, 6, 8.4, -26.9, 4)); add(bk).userData.c = [0, 6, -28];
  for (const d of [-1, 1]) { const a = [S(box(2.4, 15, 36), wall, [d * 11.2, 7.5, -46])]; for (const z of [-34, -42, -54, -59]) a.push(P(box(.2, 3.2, 1.3), 0xffe3a0, [d * 9.98, 10, z], [0, 0, 0], { ink: 0 }), P(box(.3, 3.8, .3), dark, [d * 9.95, 10, z - .8]), P(box(.3, 3.8, .3), dark, [d * 9.95, 10, z + .8]), P(box(.2, 3.2, 1.3), 0x3a3440, [d * 12.42, 10, z], [0, 0, 0], { ink: 0 })); a.push(...banner(c1, c2, d * 9.9, 9.6, -38, 3, -d * PI / 2), ...banner(c1, c2, d * 9.9, 9.6, -56.4, 3, -d * PI / 2)); add(a).userData.c = [d * 11, 6, -46]; }
  const tri = new T.Shape(); tri.moveTo(-13.6, 0); tri.lineTo(13.6, 0); tri.lineTo(0, 9); tri.lineTo(-13.6, 0);
  add([P(new T.ExtrudeGeometry(tri, { depth: 37, bevelEnabled: false }), roof, [0, 14.7, -64.5], [0, 0, 0], { flat: 1 }), P(box(22, .3, 35), 0x5a3f2a, [0, 14.4, -46]), ...[-32, -39, -46, -53, -60].map(z => P(box(20, .5, .6), 0x7a5230, [0, 14, z]))]).userData.c = [0, 14, -46];
  const hl = [S(box(24, 15, 2), wall, [0, 7.5, -63.2]), P(box(20, .1, 8.4), hf, [0, 0, -33], [0, 0, 0], { ink: 0 }), P(box(6.5, 5, 25.4), hf, [-6.75, 2.48, -49.7]), P(box(6.5, 5, 25.4), hf, [6.75, 2.48, -49.7]), P(box(7, 5, 17.4), hf, [0, 2.48, -53.7]),
    P(box(3.2, .06, 8.2), k.main, [0, .07, -33], [0, 0, 0], { ink: 0 }), P(box(3.2, .06, 13), k.main, [0, 5.01, -51.4], [0, 0, 0], { ink: 0 }),
    S(box(8.3, 9.4, 1.5), wall, [-6, 9.6, -49.75]), S(box(8.3, 9.4, 1.5), wall, [6, 9.6, -49.75]), S(box(3.9, 4.8, 1.5), wall, [0, 11.9, -49.75]), P(box(.5, 4.6, 1.8), dark, [-2.1, 7.2, -49.75]), P(box(.5, 4.6, 1.8), dark, [2.1, 7.2, -49.75]), P(box(4.7, .6, 1.8), dark, [0, 9.6, -49.75])];
  for (let i = 0; i < 16; i++) { const y = (i + 1) * 5 / 16; hl.push(P(box(7, y, .5), i % 2 ? pil : hf, [0, y / 2 - .06, -37.25 - i * .5]), P(box(3.2, .05, .52), k.main, [0, y - .03, -37.25 - i * .5], [0, 0, 0], { ink: 0 })); }
  for (const d of [-1, 1]) { for (let i = 0; i < 9; i++) hl.push(P(cyl(.09, .13, .9, 6), pil, [d * 3.65, 5.45, -37.2 - i])); hl.push(P(box(.28, .16, 8.6), dark, [d * 3.65, 5.95, -41.2])); for (let i = 0; i < 6; i++) hl.push(P(cyl(.09, .13, .9, 6), pil, [d * (4.6 + i), 5.45, -37.15])); hl.push(P(box(6, .16, .28), dark, [d * 6.9, 5.95, -37.15]));
    for (const [x, z, y, h] of [[7, -32, 0, 14], [6.8, -53, 5, 9], [6.8, -58.5, 5, 9]]) { hl.push(P(cyl(.55, .6, h, 10), pil, [d * x, y + h / 2, z]), P(cyl(.75, .85, .5, 10), dark, [d * x, y + .25, z]), P(cyl(.9, .6, .6, 10), dark, [d * x, y + h - .3, z])); props.push([d * x, z, .8]); }
    hl.push(P(cyl(.09, .13, 2, 6), 0x3d3d48, [d * 3.4, 6, -57.5]), P(cyl(.3, .16, .3, 8), 0x3d3d48, [d * 3.4, 7.1, -57.5]), P(new T.ConeGeometry(.22, .7, 7), 0xffa02c, [d * 3.4, 7.5, -57.5])); }
  hl.push(P(box(7, .3, 4.4), dark, [0, 5.12, -59.9]), P(box(2, .6, 1.5), 0xd89a1c, [0, 5.5, -60.6]), P(box(2.2, 4.2, .4), 0xffc93c, [0, 7.3, -61.3]), P(box(1.6, 3.2, .42), k.main, [0, 7.2, -61.27]), P(box(.3, .9, 1.3), 0xffc93c, [-1, 6.2, -60.6]), P(box(.3, .9, 1.3), 0xffc93c, [1, 6.2, -60.6]), P(ball(.28), 0xe2503d, [0, 9.5, -61.3]));
  add(hl).userData.c = [0, 5, -50];
  // a cage beside the throne for a captured king
  const cg = [P(box(3, .16, 3), 0x5a4434, [0, .08, 0]), P(box(3, .18, 3), 0x3d3d48, [0, 3, 0])]; for (let i = 0; i < 7; i++) for (const [x, z] of [[-1.4 + i * .467, 1.4], [-1.4 + i * .467, -1.4], [1.4, -1.4 + i * .467], [-1.4, -1.4 + i * .467]]) cg.push(P(cyl(.045, .045, 2.9, 5), 0x4a4d5a, [x, 1.5, z]));
  const cage = meshOf(merge(cg, .03)); cage.position.set(-6.4, 5, -55.8); root.add(cage);
  // ladders up to the front towers
  const ld = []; for (const d of [-1, 1]) { for (const x of [-.35, .35]) ld.push(P(box(.1, 9.6, .12), 0x8a5630, [d * 9 + x, 4.7, -3.75], [.03, 0, 0])); for (let i = 0; i < 14; i++) ld.push(P(box(.7, .09, .1), 0xa8743c, [d * 9, .5 + i * .67, -3.75])); } add(ld).userData.c = [0, 3, -4];
  const lamp = new T.PointLight(0xffc27a, 60, 34, 1.6); lamp.position.set(0, 11, -55); root.add(lamp); const lamp2 = new T.PointLight(0xffc27a, 50, 30, 1.6); lamp2.position.set(0, 9, -34); root.add(lamp2);
  // courtyard: carpet, throne, stores and torches. props are round things you bump into: [x, z, radius]
  const f = [P(box(28, .1, 24), red ? 0x8f8a8d : 0xbda478, [0, 0, -15.4], [0, 0, 0], { ink: 0 }), P(box(4.4, .1, 23), k.trim, [0, .02, -15.4], [0, 0, 0], { ink: 0 }), P(box(3.8, .1, 23), k.main, [0, .04, -15.4], [0, 0, 0], { ink: 0 })];
  for (let i = 0; i < 40; i++) f.push(P(box(rand(1.2, 2.2), .02, rand(.9, 1.6)), red ? 0x7f7a80 : 0xad946a, [(i % 2 ? 1 : -1) * rand(3.4, 12.5), .055, rand(-26, -4.6)], [0, rand(-.1, .1), 0], { ink: 0 }));
  for (const d of [-1, 1]) {
    for (const [x, z] of [[11.8, -6.4], [12.7, -8], [12.6, -5.2]]) { f.push(P(cyl(.6, .6, 1.4, 12), 0x8a5630, [d * x, .7, z]), P(cyl(.68, .68, .12, 12), 0x3d3d48, [d * x, .4, z]), P(cyl(.68, .68, .12, 12), 0x3d3d48, [d * x, 1, z])); props.push([d * x, z, .75]); }
    f.push(P(box(1.7, 1.5, 1.7), 0xa8743c, [d * 12.4, .75, -15]), P(box(1.2, 1.1, 1.2), 0x8a5630, [d * 12.5, 2.05, -15.1], [0, .4, 0])); props.push([d * 12.4, -15, 1.15]);
    f.push(P(box(2, .2, 4), 0x9a6638, [d * 9.6, 1.1, -20.5]), P(box(.3, 1.1, .3), 0x6b3f20, [d * 9.6, .5, -19]), P(box(.3, 1.1, .3), 0x6b3f20, [d * 9.6, .5, -22]), P(ball(.35), 0xc4682c, [d * 9.6, 1.45, -20]), P(ball(.18), 0xd8402f, [d * 9.3, 1.35, -21.2]), P(cyl(.14, .12, .35, 8), 0xffc93c, [d * 9.9, 1.4, -21.6])); props.push([d * 9.6, -19.7, 1.1], [d * 9.6, -21.3, 1.1]);
    for (const z of [-7, -13, -19]) { f.push(P(cyl(.09, .13, 2.6, 6), 0x5a4434, [d * 4.3, 1.3, z]), P(cyl(.3, .16, .4, 8), 0x3d3d48, [d * 4.3, 2.7, z]), P(new T.ConeGeometry(.24, .8, 7), 0xffa02c, [d * 4.3, 3.2, z]), P(new T.ConeGeometry(.13, .5, 7), 0xffe27a, [d * 4.3, 3.15, z + .12], [0, 0, 0], { ink: 0 })); props.push([d * 4.3, z, .3]); }
  }
  const yard = meshOf(merge(f, .035)); yard.castShadow = true; root.add(yard); yard.userData.c = [0, 0, -15];
  for (const p of pieces) p.userData.home = p.position.clone();
  return { root, pieces, flags, doors, props, yard, cage };
}

// ---------- first person: your own arms, sword, shield and bow ----------
function roundBox(w, h, d, r) { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); }
function makeHands(look = 'old', scene = new T.Scene()) {
  const H = HANDS[look] || {}, skin = H.skin || SKIN, sleeve = H.sleeve || TEAM.us.main, own = f => typeof f === 'function' ? f(arm) : f, v = {}, arm = d => [P(cyl(.1, .15, .95, 10), skin, [d * .27, -.46, .22], [-.4, 0, d * .5]), P(ball(.135), skin, [0, 0, 0], [0, 0, 0], { s: [1, 1.15, 1] }), P(cyl(.17, .2, .4, 10), sleeve, [d * .46, -.8, .38], [-.4, 0, d * .5])];
  const put = (parts, name) => { const m = meshOf(merge(parts, .011)); m.castShadow = m.receiveShadow = false; v[name] = m; scene.add(m); };
  put([...arm(1), ...(H.sword || [P(box(.19, 1.15, .045), 0xcdd3da, [0, .86, 0]), P(box(.05, 1.05, .055), 0xeef2f5, [0, .84, 0], [0, 0, 0], { ink: 0 }), P(new T.ConeGeometry(.134, .26, 4), 0xcdd3da, [0, 1.565, 0], [0, PI / 4, 0], { s: [1, 1, .24] }), P(box(.5, .12, .16), 0xe0952a, [0, .23, 0]), P(cyl(.05, .05, .34, 8), 0x5a3418, [0, .04, 0]), P(ball(.075), 0xe0952a, [0, -.17, 0])])], 'sword');
  const pl = H.shield ? [...H.shield] : [P(roundBox(1.02, 1.2, .09, .24), TEAM.us.main, [0, 0, -.06]), P(roundBox(.86, 1.04, .05, .18), 0x7a4a26, [0, 0, .03])];
  if (!H.shield) for (const x of [-.21, 0, .21]) pl.push(P(box(.022, .98, .02), 0x3b2212, [x, 0, .085], [0, 0, 0], { ink: 0 }));
  if (!H.shield) pl.push(P(box(.8, .15, .05), 0x5a3418, [0, -.12, .1])); pl.push(...arm(-1).map(q => ({ ...q, p: [q.p[0] + .05, q.p[1] - .1, q.p[2] + .16] }))); put(pl, 'shield');
  put(arm(1), 'fistR'); put(arm(-1), 'fistL');
  put(H.bow ? [...arm(look === 'pirate' || look === 'ninja' ? 1 : -1), ...H.bow] : [...arm(-1), P(new T.TorusGeometry(.8, .035, 6, 18, PI), 0x8a5630, [0, 0, .4], [-PI / 2, 0, PI / 2, 'ZYX'], { s: [1, .5, 1] }), P(cyl(.006, .006, 1.6, 4), 0xffffff, [0, 0, .4], [0, 0, 0], { ink: 0 })], 'bow');
  if (H.arrow === null) v.arrow = group(); else put(H.arrow ? own(H.arrow) : [P(cyl(.014, .014, 1.05, 5), 0x8a5630, [0, 0, 0], [PI / 2, 0, 0]), P(new T.ConeGeometry(.04, .13, 5), 0xdfe6ec, [0, 0, -.58], [-PI / 2, 0, 0]), P(box(.12, .015, .16), 0xf4f1e6, [0, 0, .46])], 'arrow');
  const gun = (parts, name) => { const g = group(), b = meshOf(merge(parts, .006)); b.rotation.y = PI; b.castShadow = b.receiveShadow = false; g.add(b); const a = meshOf(merge([...arm(1).map(q => ({ ...q, c: q.c === sleeve && !H.sleeve ? ARMY.us.cloth : q.c, p: [q.p[0] + .02, q.p[1] - .14, q.p[2] + .16] })), ...arm(-1).map(q => ({ ...q, c: q.c === sleeve && !H.sleeve ? ARMY.us.cloth : q.c, p: [q.p[0] - .03, q.p[1] - .08, q.p[2] - .42] }))], .009)); a.castShadow = a.receiveShadow = false; a.scale.setScalar(.8); g.add(a);
    const f = new T.Mesh(new T.ConeGeometry(.07, .3, 6), new T.MeshBasicMaterial({ color: H.flash || 0xffe07a })); f.rotation.x = -PI / 2; f.position.set(0, .02, name === 'm16' ? -1.16 : -1.45); f.visible = false; g.add(f); g.flash = f; v[name] = g; scene.add(g); };
  gun(H.m16 || m16Parts(), 'm16'); gun(H.sniper || sniperParts(), 'sniper'); for (const k in v) v[k].visible = false;
  return { scene, v };
}

// Sandbags and steel barriers for the modern rounds. spots are [x, z, radius].
function buildCover() {
  const a = [], spots = [];
  for (const [x, z] of [[-6, -22], [7, -19], [-15, -12], [14, -8], [-5, -5], [6, 4], [-14, 9], [15, 13], [-7, 19], [6, 22]]) { for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) a.push(P(ball(.42, 8, 6), (i + row) % 2 ? 0xb39a68 : 0xc4ab78, [x + (i - (4 - row) / 2) * .72, .22 + row * .32, z], [0, i, 0], { s: [1, .5, .8] })); spots.push([x - .9, z, .75], [x, z, .75], [x + .9, z, .75]); }
  for (const [x, z] of [[-19, -20], [20, -24], [-20, 20], [20, 3], [11, -27], [-11, 28]]) { for (const q of [[.8, 0, .8], [-.8, .7, 0], [0, 2.2, .8]]) a.push(P(box(.2, 2.2, .2), 0x54463e, [x, .75, z], q)); spots.push([x, z, .7]); }
  for (let i = 0; i < 12; i++) a.push(P(cyl(rand(1, 2), rand(.6, 1), .06, 12), 0x5a4a34, [rand(-22, 22), .01, rand(-30, 30)], [0, 0, 0], { ink: 0 }));
  return { mesh: meshOf(merge(a, .03)), spots };
}

// ---------- the land ----------
function buildWorld(scene, G) {
  const U = { lo: { value: new T.Color() }, mid: { value: new T.Color() }, hi: { value: new T.Color() }, stars: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(420, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: U, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 lo,mid,hi;uniform float stars;varying vec3 p;float n(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.72)))*43758.5);}void main(){float h=clamp(p.y*1.7,0.,1.);vec3 c=mix(lo,mid,smoothstep(0.,.42,h));c=mix(c,hi,smoothstep(.35,1.,h));vec3 g=floor(p*150.);float s=step(.9975,n(g))*smoothstep(.75,.2,length(fract(p*150.)-.5));c+=s*stars*smoothstep(.1,.4,h);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  scene.add(sky);
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#58a63a'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 420; i++) { x.fillStyle = ['#4c9732', '#66b645', '#529f36', '#70bd4c'][i % 4]; x.globalAlpha = .55; x.beginPath(); x.ellipse(rand(0, 1024), rand(0, 1024), rand(14, 46), rand(8, 24), 0, 0, 7); x.fill(); }
  const gt = new T.CanvasTexture(c); gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(18, 18); gt.colorSpace = T.SRGBColorSpace; gt.anisotropy = 8;
  const ground = new T.Mesh(new T.CircleGeometry(400, 40), new T.MeshToonMaterial({ map: gt, gradientMap: ramp })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; const plain = group(); scene.add(plain); plain.add(ground);
  // on the other maps the land in the middle comes from maps.js, and this ring lies around it
  const aroundMat = new T.MeshToonMaterial({ color: 0xffffff, gradientMap: ramp }), ringOf = (x, z) => { const hole = new T.Path([[-x, -z], [-x, z], [x, z], [x, -z]].map(q => new T.Vector2(...q))), rs = new T.Shape(); rs.absarc(0, 0, 400, 0, PI * 2); rs.holes.push(hole); const m = new T.Mesh(new T.ShapeGeometry(rs, 40), aroundMat); m.rotation.x = -PI / 2; m.receiveShadow = true; m.visible = false; scene.add(m); return m; };
  // worn road between the gates
  const road = new T.Shape(); const e = []; for (let i = 0; i <= 96; i++) e.push([3 + Math.sin(i * .37) * .35 + Math.sin(i * .9) * .15, -G + i * G / 48]);
  road.moveTo(-3, -G); for (const p of e) road.lineTo(p[0], p[1]); for (const p of e.reverse()) road.lineTo(-p[0] + Math.sin(p[1]) * .5, p[1]);
  const rm = new T.Mesh(new T.ShapeGeometry(road), new T.MeshToonMaterial({ color: 0xb99a62, gradientMap: ramp })); rm.rotation.x = -PI / 2; rm.position.y = .02; rm.receiveShadow = true; plain.add(rm);
  // mountains
  const mp = [];
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * PI * 2 + rand(-.08, .08), d = rand(230, 300), h = rand(70, 135), r = h * rand(.75, 1), y = -4;
    const g = new T.ConeGeometry(r, h, 7, 4), q = g.attributes.position; for (let j = 0; j < q.count; j++) if (q.getY(j) < h / 2 - 1) { const n = Math.sin(q.getX(j) * 3.1 + q.getZ(j) * 1.7 + i) * r * .07; q.setX(j, q.getX(j) + n); q.setZ(j, q.getZ(j) - n); }
    const px = Math.cos(a) * d, pz = Math.sin(a) * d;
    mp.push(P(g, i % 2 ? 0x9dbccb : 0xb4ccd6, [px, h / 2 + y, pz], [0, a, 0], { flat: 1 }), P(new T.ConeGeometry(r * .36, h * .36, 7), 0xffffff, [px, h * .83 + y, pz], [0, a, 0], { flat: 1 }));
  }
  const mm = new T.Mesh(merge(mp, 0).g, new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, fog: false })); scene.add(mm);
  // hills, trees, rocks, clouds
  const far = [], stakes = [], tinted = mat.clone();
  for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; far.push(P(ball(30, 14, 8), i % 2 ? 0x5fae47 : 0x72b957, [Math.cos(a) * 165, -9, Math.sin(a) * 165], [0, 0, 0], { s: [1.4, rand(.6, .95), 1.4], ink: 0 })); }
  const nearOf = (W, G) => { const near = [], big = G > 38, k = G / 38;
  for (let i = 0; i < (big ? 150 : 95); i++) {
    const s = i % 2 ? 1 : -1, px = s * rand(W + 8, W + 60), pz = rand(-90, 90) * k, h = rand(.8, 1.7);
    if (px > 0 && px < 72 * k && Math.abs(pz) < 46 * k) continue; // keeps the title view open
    if (i % 5 === 0) near.push(P(new T.DodecahedronGeometry(1.6 * h), 0xb7aebb, [px, .4, pz], [i, i, 0], { s: [1.4, .8, 1], flat: 1 }));
    else if (i % 3) { const q = h * 1.15; near.push(P(cyl(.3 * q, .42 * q, 1.6 * q, 7), 0x5e3820, [px, .8 * q, pz])); for (let j = 0; j < 4; j++) near.push(P(new T.ConeGeometry((2.5 - j * .52) * q, 2.4 * q, 9), j % 2 ? 0x3c8a4a : 0x347d43, [px, (2.2 + j * 1.35) * q, pz], [0, j + i, 0], { flat: 1 })); }
    else near.push(P(cyl(.3 * h, .45 * h, 2.6 * h, 7), 0x7a4a2c, [px, 1.3 * h, pz]), P(ball(2 * h, 9, 7), 0x3f8f3a, [px, 3.7 * h, pz], [0, i, 0], { flat: 1 }), P(ball(1.4 * h, 9, 7), 0x57a845, [px + .7, 5.3 * h, pz], [0, i, 0], { flat: 1 }));
  }
  for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1; near.push(P(new T.DodecahedronGeometry(rand(.5, 1)), 0xa8a0ac, [s * rand(W + 2.5, W + 6), .2, rand(-36, 36) * k], [i, i, i], { flat: 1, s: [1.3, .8, 1] })); }
  for (const s of [-1, 1]) for (let z = 4 - G; z <= G - 4; z += 4) near.push(P(cyl(.16, .2, 1.7, 6), 0x8a5630, [s * (W + 1.6), .8, z]), P(box(.12, .22, 4), 0xa86f40, [s * (W + 1.6), 1.1, z + 2]));
  if (big) for (const s of [-1, 1]) for (const e of [-1, 1]) for (let x = 22; x < W + 1.6; x += 1.1) near.push(P(cyl(.42, .5, 4.2 + (x * 7 % 1), 7), 0x8a5630, [s * x, 2, e * (G + .6)]), P(new T.ConeGeometry(.45, .8, 7), 0x6b3f20, [s * x, 4.5 + (x * 7 % 1), e * (G + .6)])); // log walls next to the castles
  const m = meshOf(merge(near, .06), tinted); m.visible = false; scene.add(m); return m; }, frames = {}, frame = (W, G, own) => { const f = frames[G] ||= { near: nearOf(W, G), ring: ringOf(W + 7, G - 2) }; for (const q of Object.values(frames)) { q.near.visible = q === f; q.ring.visible = q === f && own; } }; frame(25, 38, false);
  for (const [x, z] of [[-7, -20], [7.5, -17], [-8, 18], [7, 21], [-13, -4], [14, 6]]) for (let i = 0; i < 4; i++) stakes.push(P(cyl(.03, .12, 2, 6), 0x6b3f20, [x + i * .65, .75, z], [z > 0 ? -.65 : .65, 0, rand(-.15, .15)]));
  const f = meshOf(merge(far), tinted); f.castShadow = false; scene.add(f); plain.add(meshOf(merge(stakes, .06)));
  const cl = []; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + rand(0, .3), y = rand(85, 135); for (let j = 0; j < 4; j++) cl.push(P(ball(rand(11, 17), 12, 8), 0xffffff, [Math.cos(a) * 250 + (j - 1.5) * 16 * Math.sin(a), y + rand(-2, 3), Math.sin(a) * 250 - (j - 1.5) * 16 * Math.cos(a)], [0, 0, 0], { s: [1.2, .5, 1.2] })); }
  const clouds = new T.Mesh(merge(cl, 0).g, new T.MeshBasicMaterial({ color: 0xf6fdff, fog: false, transparent: true, opacity: .85 })); scene.add(clouds);
  // grass tufts
  const tg = merge([-.16, 0, .16].map((d, i) => P(new T.ConeGeometry(.06, i === 1 ? .5 : .36, 3), 0x86cc55, [d, .18, i * .05], [0, 0, -d * 2])), 0).g;
  const tufts = [], grass = new T.InstancedMesh(tg, mat, 1500), o = new T.Object3D();
  for (let i = 0; i < 1500; i++) { let px = rand(-60, 60); if (Math.abs(px) < 4.5) px += 9; let pz = rand(-52, 52); if (Math.abs(px) < 24) pz *= .68; o.position.set(px, 0, pz); o.rotation.y = rand(0, 6); o.scale.setScalar(rand(.6, 1.5)); o.updateMatrix(); grass.setMatrixAt(i, o.matrix); tufts.push([grass, i, o.matrix.clone(), px, pz]); }
  grass.frustumCulled = false; scene.add(grass);
  const flowers = new T.InstancedMesh(merge([P(new T.ConeGeometry(.08, .6, 4), 0xffffff, [0, .3, 0])], 0).g, mat, 260), fc = new T.Color();
  for (let i = 0; i < 260; i++) { let px = rand(-55, 55); if (Math.abs(px) < 5) px += 10; o.position.set(px, 0, rand(-34, 34)); o.rotation.set(rand(-.2, .2), 0, rand(-.2, .2)); o.scale.setScalar(rand(.7, 1.3)); o.updateMatrix(); flowers.setMatrixAt(i, o.matrix); tufts.push([flowers, i, o.matrix.clone(), o.position.x, o.position.z]); flowers.setColorAt(i, fc.set([0xff6a4a, 0xffd23c, 0xffb8a0, 0xffffff][i % 4])); }
  flowers.frustumCulled = false; scene.add(flowers);
  const orb = new T.Mesh(new T.CircleGeometry(24, 32), new T.MeshBasicMaterial({ color: 0xfff2c0, fog: false })); scene.add(orb);
  const sprout = h => { for (const [q, i, a, x, z] of tufts) { const y = h(x, z); o.matrix.copy(a); o.matrix.elements[13] = y < -.6 || y > 2.5 && i % 3 ? -9 : y; q.setMatrixAt(i, o.matrix); } grass.instanceMatrix.needsUpdate = flowers.instanceMatrix.needsUpdate = true; };
  return { clouds, sky: U, mountains: mm.material, orb, plain, frame, aroundMat, sprout, tint: (c, glow = 0) => { tinted.color.set(c); tinted.emissive.set(glow); } };
}

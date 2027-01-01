// Age Blasters: first-person rules, fighting, kidnapping, computer soldiers, menus and sound.
const $ = id => document.getElementById(id); let G = 38, HALF_W = 25;   // gates sit at z = +-G; "us" is +z, "them" is -z
const PLAYER_HP = 100, GATE_HP = { us: PLAYER_HP, them: PLAYER_HP * 3 }; // their castle always has 3x yours
const CANNON_ROOM = 10, HEAL = 50;                                   // metres a cannon can roll, health a potion gives
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, t), pick = a => a[Math.floor(Math.random() * a.length)];
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, isPhone = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer:fine)').matches || /[?&]touch/.test(location.search);
// What the player picked in Settings: ctl is '' (guess), 'phone' or 'laptop'; evo is one of AGES (see ages.js).
const opt = { ctl: '', evo: 'mod', name: '', crazy: false, map: 'valley', view: 'first', mode: '', level: 'medium', vol: 100, mus: 70, wea: 'on', dra: 'off' }; try { Object.assign(opt, JSON.parse(localStorage.getItem('castle-war-settings'))); } catch {} if (!isAge(opt.evo)) opt.evo = 'mod'; if (!isMap(opt.map)) opt.map = 'valley';
let touch = opt.ctl ? opt.ctl === 'phone' : isPhone; document.body.classList.toggle('touch', touch);

const CLASSES = {
  soldier: { name: 'Soldier', cost: 0, text: 'Sword and shield. Can block.', speed: 6, dmg: 22, castle: 4, r: .5 },
  archer: { name: 'Archer', cost: 0, text: 'Shoots from far away. Weak against gates.', speed: 6.2, dmg: 22, castle: 2, r: .5 },
  horse: { name: 'Horse rider', cost: 120, text: 'Very fast. Charge to knock enemies down.', speed: 11, dmg: 28, castle: 5, r: .9 },
  cannon: { name: 'Cannon', cost: 150, text: 'Smashes gates and crowds. Rolls 10 metres at most.', speed: 3, dmg: 60, castle: 20, r: .9 },
};
// The second evolution. The same four jobs, with new gear.
const MODERN = {
  soldier: { ...CLASSES.soldier, name: 'M16 soldier', text: 'Armour, an M16 and grenades.' },
  archer: { ...CLASSES.archer, name: 'Sniper', text: 'Starts on our castle tower with a scope. Only snipers kill with one head shot.' },
  horse: { ...CLASSES.horse, name: 'Jeep', text: 'Fast, with a machine gun. Run enemies over.', speed: 12, r: 1.15 },
  cannon: { ...CLASSES.cannon, name: 'Tank', text: 'Thick armour and huge shells. Drives anywhere outside.', speed: 5.5, castle: 26, r: 1.35 },
};
const BIKE = { ...CLASSES.horse, name: 'Motorcycle', cost: 0, text: 'Two small guns and no armour.', speed: 14.5, dmg: 22, castle: 4, r: .8 }; // every evolution has one, free for everybody
// What each fighter is good and bad at. It is the same in every evolution, and odds() and the numbers next to it do the work.
const EDGES = { soldier: ['Heals twice as fast', 'Riders hit you 25% harder'], archer: ['25% more damage from far away', 'Takes 30% more damage up close'], horse: ['Runs enemies over 50% harder', 'Explosions and big guns hurt 40% more'], bike: ['The fastest, and turns quickly', 'Takes 40% more damage'], cannon: ['25% more damage to gates', 'Takes 40% more damage up close'] };
const kindOf = u => u.bike ? 'bike' : u.type;
const edgeText = k => EDGES[k].join(', but ').toLowerCase();
function odds(u, src, o) { // how much harder a hit is because of who hits whom
  const from = src?.type, d = from && src.pos ? flat(src.pos, u.pos) : 15; let k = from === 'archer' && d > 25 ? 1.25 : 1;
  if (u.type === 'soldier') { if (from === 'horse') k *= 1.25; } else if (u.type === 'archer') { if (d < 8) k *= 1.3; } else if (u.type === 'cannon') { if (d < 7) k *= 1.4; } else if (u.bike || o.blast || from === 'cannon') k *= 1.4;
  return k;
}
// [bullet damage for you, for others, seconds between shots, magazine, reload seconds, damage to gates]
const GUNS = { soldier: [10, 3.2, .1, 30, 1.7, .7], archer: [85, 26, 1.15, 5, 2.4, 3], horse: [9, 3, .11, 60, 2.2, .7], bike: [7, 2.5, .12, 40, 1.8, .5], cannon: [75, 26, 2.3, 1, 0, 26] };
const crazy = () => !!(duel() ? vs.crazy : opt.crazy); // weapons: normal ones are the same in every evolution, crazy ones each have a trick (ARMS in powers.js)
const evo = () => duel() ? vs.evo : opt.evo, age = () => AGES[evo()], modern = () => age().base === 'mod', eraOf = t => modern() && (evo() !== 'robot' || arena() || save.round > 1 || t === 'us' || Math.random() < .5) ? 'mod' : 'old', kitOf = a => { const { cannon, ...rest } = AGES[a].base === 'mod' ? MODERN : CLASSES, base = { ...rest, bike: BIKE, cannon }, at = k => k === 'bike' ? 4 : Object.keys(CLASSES).indexOf(k), words = crazy() ? 'kit' : 'plain', L = AGES[a][words]; return AGES[a][words + 'ted'] ||= Object.fromEntries(Object.keys(base).map(k => [k, { ...base[k], ...(L[at(k)] && { name: L[at(k)][0], text: L[at(k)][1] }) }])); }, kit = () => kitOf(evo()), pic = k => pics[k === 'heal' ? k : evo() + k];
// how somebody looks: like the evolution you picked, except the older fighters of a first round
const lookFor = era => era === age().base ? evo() : evo() === 'robot' ? 'droid' : 'old';
const CARDS = [{ k: 'soldier', cost: 2 }, { k: 'archer', cost: 3 }, { k: 'horse', cost: 5 }, { k: 'bike', cost: 4 }, { k: 'cannon', cost: 4 }, { k: 'heal', cost: 3 }], cardName = k => k === 'heal' ? '+50 HP' : k === 'bike' ? 'Bike' : age().cards[Object.keys(CLASSES).indexOf(k)];
const UPS = {
  sword: { name: 'Sharper weapons', text: '+20% damage to soldiers and gates', base: 40 },
  armour: { name: 'Stronger armour', text: 'You take 12% less damage', base: 40 },
  boots: { name: 'Faster boots', text: 'You move 7% faster', base: 30 },
  army: { name: 'Bigger army', text: 'One more ally, and all allies hit harder', base: 50 },
};
const ORDERS = { attack: 'Army: attack', defend: 'Army: guard our castle', follow: 'Army: follow me' };
const SAY = {
  run: ['Run!', 'I need help!', 'Too many of them!', 'Fall back!'], back: ["I'm back!", 'Round two!', 'Ready again!'], king: ['Get the king!', 'To the throne!'], got: ['We have the king!', 'Got him!'],
  help: ['They have our king!', 'Stop them!'], fists: ['My weapon!', 'Fists it is!'], kill: ['Ha!', 'Next!', 'One down!'], guard: ['Protect the king!', 'Not in here!'], gate: ['Break it down!', 'Push!'], free: ['Free the king!', 'We want our king back!', 'Open the cage!'], hide: ['Take cover!', 'Get down!', 'Hide!'], cover: ['Cover me!', 'Reloading!', 'Moving up!'], beg: ['Put me down!', 'Guards!', 'Unhand me!'],
};
// Every round has its own sky: [name, low sky, middle, top, sun colour, sun strength, ground light, fill strength, mountains, clouds, fog, stars, orb]
const MOODS = [
  ['A clear morning.', 0xd8f4f2, 0x7fd0e4, 0x2f86c4, 0xfff2d4, 2.3, 0x86a860, 1.7, 0xffffff, 0xf6fdff, 0xcdeef0, 0, 0xfff6d0],
  ['A golden evening.', 0xffe2a0, 0xf3b46a, 0x6a9cc0, 0xffd89a, 2.4, 0x9a9a50, 1.5, 0xf2cf9a, 0xfff0cc, 0xf6dba4, 0, 0xfff0b0],
  ['A red dusk.', 0xff9c72, 0xb86a84, 0x4b3f86, 0xffb27a, 2.3, 0x9a6a50, 1.5, 0xe8785a, 0xf0a070, 0xf0a080, .5, 0xffc98a],
  ['Moonlight.', 0x5a78b8, 0x2c3f7c, 0x121a44, 0xbcd0ff, 1.7, 0x4a5a80, 1.35, 0x6a80c0, 0x8a9ad0, 0x4a62a0, 1, 0xf4f6ff],
  ['A storm is coming.', 0xb8c4c4, 0x7c8c94, 0x47545e, 0xe4ecf0, 1.7, 0x707a68, 1.6, 0xa8b4b8, 0x9aa6ac, 0xa8b6b8, 0, 0xdfe8ea],
];
const fresh = () => ({ round: 1, best: 1, gold: 0, captive: false, own: ['soldier', 'archer', 'bike'], cls: 'soldier', place: 'field', up: { sword: 0, armour: 0, boots: 0, army: 0 }, pow: { freeze: 1 }, trap: { spikes: 2, spring: 1 } });
let save = fresh();
try { const s = JSON.parse(localStorage.getItem('castle-war')); if (s && s.up) { save = { ...save, ...s, up: { ...save.up, ...s.up }, pow: { ...(s.pow || save.pow) }, trap: { ...(s.trap || save.trap) } }; if (!save.own.includes('archer')) save.own.splice(1, 0, 'archer'); if (!save.own.includes('bike')) save.own.push('bike'); } } catch {}
// Friend battle: vs is set while two players are connected (see versus.js). One player's computer runs the battle; the other one's shows it.
let vs = null; const guest = () => !!vs && vs.role === 'g' && vs.on, duel = () => !!vs && vs.on;
const caged = () => save.captive && kingMap(); // their king sits in our cage; that only matters on the valley map
const store = () => { if (duel() || document.body.classList.contains('learn')) return; try { localStorage.setItem('castle-war', JSON.stringify(save)); } catch {} };

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.4 : 1.6)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(); scene.fog = new T.Fog(0xbfe8ea, 80, 330);
const camera = new T.PerspectiveCamera(70, 1, .08, 900), handCam = new T.PerspectiveCamera(50, 1, .05, 10);
const lights = s => { const h = new T.HemisphereLight(0xe8fbff, 0x86a860, 1.7), d = new T.DirectionalLight(0xfff2d4, 2.3); d.position.set(38, 62, 26); s.add(h, d, d.target); return { h, d }; };

// Draws each class once for the cards.
const pics = {};
{ const s = new T.Scene(), c = new T.PerspectiveCamera(28, 1.5, .1, 50); lights(s); renderer.setSize(360, 240, false);
  for (const era in AGES) for (const k of [...Object.keys(CLASSES), 'bike']) { const mod = AGES[era].base === 'mod', f = makeFighter('us', k, false, era); f.root.rotation.y = k === 'cannon' || k === 'horse' || k === 'bike' ? .95 : .4; s.add(f.root);
    if (mod) { f.m.armR.rotation.set(-1.1, .1, 0); f.m.armL.rotation.set(-1.35, -.6, 0); } else if (f.m.sword) { f.m.armR.rotation.x = -.7; f.m.armL.rotation.x = -.5; } if (f.m.bow) f.m.armL.rotation.x = era === 'cave' ? -.9 : -1.4;
    const big = k === 'horse' || k === 'cannon' || k === 'bike'; c.position.set(0, big ? 2.4 : 1.7, big ? 8.6 : 5.2); c.lookAt(k === 'cannon' ? .5 : 0, k === 'horse' ? 1.65 : 1.15, 0);
    if (big && (mod || k === 'bike')) { c.position.set(0, 2.6, k === 'cannon' ? 12.5 : k === 'bike' ? 7.6 : 9); c.lookAt(0, 1.2, 0); } renderer.render(s, c); pics[era + k] = renderer.domElement.toDataURL(); s.remove(f.root); }
  const p = meshOf(merge(potionParts())); s.add(p); c.position.set(0, .7, 2.6); c.lookAt(0, .36, 0); renderer.render(s, c); pics.heal = renderer.domElement.toDataURL(); }

const sun = lights(scene); sun.d.castShadow = true; sun.d.shadow.mapSize.set(2048, 2048); sun.d.shadow.bias = -.0006; sun.d.shadow.normalBias = .05; sun.d.shadow.camera.near = 5; sun.d.shadow.camera.far = 190;
const world = buildWorld(scene, G), hands = makeHands(), handSun = lights(hands.scene);
let shadowSize = 0; function shadowAt(p, size) { const c = sun.d.shadow.camera; if (size !== shadowSize) { shadowSize = size; Object.assign(c, { left: -size, right: size, top: size, bottom: -size }); c.updateProjectionMatrix(); } sun.d.target.position.set(Math.round(p.x), 0, Math.round(p.z)); sun.d.position.copy(sun.d.target.position).add(V(38, 62, 26)); }
let moodAt = 0; function mood(n) { const m = MOODS[moodAt = (n - 1) % MOODS.length]; world.sky.lo.value.set(m[1]); world.sky.mid.value.set(m[2]); world.sky.hi.value.set(m[3]); world.sky.stars.value = m[11];
  for (const l of [sun, handSun]) { l.d.color.set(m[4]); l.d.intensity = m[5]; l.h.color.set(m[1]).lerp(new T.Color(0xffffff), .45); l.h.groundColor.set(m[6]); l.h.intensity = m[7]; }
  world.mountains.color.set(m[8]); world.clouds.material.color.set(m[9]); scene.fog.color.set(m[10]); world.orb.material.color.set(m[12]); return m[0]; }
world.orb.position.set(150, 118, -300); world.orb.lookAt(0, 0, 0);

const cover = buildCover(), forts = { us: castle('us'), them: castle('them') }, other = t => t === 'us' ? 'them' : 'us';
for (const t in forts) { const f = forts[t]; f.team = t; f.s = t === 'us' ? 1 : -1; f.root.position.z = f.s * G; f.root.rotation.y = t === 'us' ? PI : 0; scene.add(f.root); f.hp = f.max = GATE_HP[t]; f.hit = f.swing = 0; f.open = false; }
// Castle coordinates: x across, z = 0 at the front wall, minus = inside.
const loc = (f, p) => ({ x: -f.s * p.x, z: G - f.s * p.z }), W = (f, x, z) => V(-f.s * x, 0, f.s * (G - z));
// Rooms: 0 field, 1 yard, 2 hall, 3 upstairs landing, 4 throne room. Doors link each room to the next: [outer z, inner z, half width].
const DOORS = [[1.7, -4.9, 1.1], [-25.6, -30.2, 1.1], [-35.6, -46, 2], [-48, -51.6, .9]], room = z => z > -2.2 ? 0 : z > -28 ? 1 : z > -41 ? 2 : z > -49.7 ? 3 : 4;
const TOWERS = [[12, -1.2, 12.85, 2.9], [-12, -1.2, 12.85, 2.9], [18.5, -10, 15.85, 3.2], [-18.5, -10, 15.85, 3.2]]; // snipers' nests: x, z, height, room to move
function ground(p) { const far = Math.abs(p.z); if (far < LZ) return land(p.x, p.z); if (far < G + 36) return 0; const L = loc(forts[p.z > 0 ? 'us' : 'them'], p), x = Math.abs(L.x); if (x > 10.5 || L.z < -63) return 0; return x > 3.5 ? 5 : clamp((-37 - L.z) / 8, 0, 1) * 5; }
const zone = p => { for (const t in forts) if (loc(forts[t], p).z < -2.2) return t; return 'field'; };
forts.them.cage.visible = false; scene.add(cover.mesh); let covers = [];
const kings = {}; for (const t in forts) { const k = kings[t] = makeFighter(t, 'king', false, opt.evo); k.look = opt.evo; k.team = t; k.pos = V(); k.yaw = 0; k.walk = 0; scene.add(k.root); }
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = handCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); handCam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();

// ---------- sparks, smoke, rubble ----------
const NB = 420, bits = Array.from({ length: NB }, () => ({ life: 0 })), bitMesh = new T.InstancedMesh(new T.IcosahedronGeometry(.5, 0), new T.MeshToonMaterial({ gradientMap: ramp }), NB);
bitMesh.frustumCulled = false; scene.add(bitMesh); let bitI = 0; const dummy = new T.Object3D(), tint = new T.Color();
for (let i = 0; i < NB; i++) bitMesh.setColorAt(i, tint.set(0xffffff));
function burst(p, n, color, o = {}) {
  for (let i = 0; i < n; i++) { const id = bitI++ % NB, b = bits[id], s = o.speed || 4;
    b.p = p.clone().add(V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(o.spread || .1)); b.v = V(rand(-1, 1) * s, rand(.2, 1.2) * s, rand(-1, 1) * s);
    b.life = b.max = (o.life || .6) * rand(.7, 1.3); b.size = (o.size || .14) * rand(.6, 1.4); b.g = o.g ?? 14; b.grow = o.grow || 0;
    bitMesh.setColorAt(id, tint.set(Array.isArray(color) ? color[i % color.length] : color)); }
  bitMesh.instanceColor.needsUpdate = true;
}
const smoke = (p, n = 6, size = .8) => burst(p, n, [0xe9e4dc, 0xbfb8b4, 0x8d878a], { speed: 1.6, size, life: 1.1, g: -1.2, grow: 1, spread: .4 });
function updateBits(dt) {
  bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.v.y -= b.g * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .05) { b.p.y = low; b.v.multiplyScalar(.5); b.v.y *= -.5; }
      const k = Math.max(0, b.life / b.max); dummy.position.copy(b.p); dummy.rotation.set(i + b.life * 5, i, 0); dummy.scale.setScalar(b.size * (b.grow ? Math.sin(k * PI) + .1 : Math.min(1, k * 2))); }
    else dummy.scale.setScalar(0); dummy.updateMatrix(); bitMesh.setMatrixAt(i, dummy.matrix); });
  bitMesh.instanceMatrix.needsUpdate = true;
}

// ---------- sound, made on the fly ----------
let ac, out, noiseBuf, sound = true;
function initSound() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; } try { ac = new AudioContext(); } catch { return; }
  out = ac.createGain(); out.gain.value = sound ? .5 * loudness('vol') : 0; out.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(v, len) { const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(out); return g; }
function noise(v, len, f, f2 = f, type = 'bandpass') { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), t = ac.currentTime; s.buffer = noiseBuf; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(q).connect(env(v, len)); s.start(t, Math.random() * .5, len); }
function tone(v, len, f, f2 = f, type = 'sine') { const o = ac.createOscillator(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); o.connect(env(v, len)); o.start(t); o.stop(t + len); }
const SFX = {
  swing: v => noise(.35 * v, .16, 900, 2600), hit: v => { noise(.5 * v, .1, 900, 300); tone(.5 * v, .13, 170, 60); }, punch: v => tone(.7 * v, .12, 200, 60),
  clang: v => { for (const f of [1180, 1770, 2630]) tone(.14 * v, .35, f * rand(.97, 1.03), f, 'triangle'); }, boom: v => { noise(1 * v, .7, 700, 60, 'lowpass'); tone(.9 * v, .5, 110, 30); },
  head: v => { tone(.3 * v, .12, 1500, 1500); tone(.25 * v, .25, 2200, 2100); },
  shot: v => { noise(.4 * v, .09, 1900, 500); tone(.22 * v, .06, 210, 70, 'square'); }, slide: v => { noise(.55 * v, .55, 1500, 350); noise(.3 * v, .4, 500, 200, 'lowpass'); }, laser: v => tone(.2 * v, .11, 1500, 260, 'sawtooth'), beam: v => { tone(.4 * v, .32, 2200, 120, 'sawtooth'); tone(.35 * v, .25, 300, 60); }, pistol: v => { noise(.75 * v, .22, 1500, 200, 'lowpass'); tone(.35 * v, .12, 190, 55); }, snipe: v => { noise(.9 * v, .4, 2400, 160, 'lowpass'); tone(.5 * v, .2, 150, 40); },
  bow: v => { tone(.3 * v, .12, 320, 140, 'triangle'); noise(.2 * v, .2, 2500, 900); }, stone: v => noise(.6 * v, .22, 420, 120, 'lowpass'), coin: v => { tone(.16 * v, .1, 990); setTimeout(() => tone(.16 * v, .25, 1320), 80); },
  ...SFX2, rain: v => noise(.05 * v, .6, 2600, 2200), thunder: v => noise(.35 * v, 1.4, 160, 60, 'lowpass'), poof: v => noise(.4 * v, .25, 1400, 300), horn: v => { for (const f of [196, 294, 392]) tone(.17 * v, 1.3, f * .97, f, 'sawtooth'); }, drum: v => tone(.4 * v, .2, 95, 45),
};
function play(name, at) { if (!ac || !sound) return; const v = at ? clamp(1.25 - at.distanceTo(camera.position) / 45, 0, 1) : 1; if (v > .04) SFX[name](v); }

// ---------- state ----------
let state = 'title', units = [], shots = [], blades = [], mounts = [], potions = [], timers = {}, player = null, respawn = 0, time = 0, slow = 0, shake = 0, hurt = 0, endT = 0, msgT = 0, camYaw = PI, camPitch = 0, order = 'attack', supplies = 5, prompt = '', grabBar = 0, swayX = 0, swayY = 0, rebuilt = null, ads = 0, kick = 0, armyLeft = 0, armyMax = 0, halved = false;
const keys = {}, input = { x: 0, y: 0, atk: false, block: false, jump: false, use: false, tap: 0, useTap: false };
const barG = new T.PlaneGeometry(1, .13), barBg = new T.MeshBasicMaterial({ color: INK }), barFg = { us: new T.MeshBasicMaterial({ color: 0xff5a45 }), them: new T.MeshBasicMaterial({ color: 0x58a8ff }) };
const bulletG = new T.BoxGeometry(.045, .045, 1.5), bulletMat = new T.MeshBasicMaterial({ color: 0xffe58a }), glintMat = new T.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), transparent: true, depthWrite: false, fog: false }), ringMat = new T.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false }), ringG = new T.RingGeometry(.5, .7, 24).rotateX(-PI / 2);
const warnMat = new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false }), warnG = new T.RingGeometry(2.3, 2.9, 32).rotateX(-PI / 2);
const ballG = merge([P(ball(.27), 0x34343f)]), arrowG = merge([P(cyl(.025, .025, .95, 5), 0x8a5630, [0, 0, 0], [PI / 2, 0, 0]), P(new T.ConeGeometry(.06, .18, 5), 0xdfe6ec, [0, 0, .53], [PI / 2, 0, 0]), P(box(.16, .02, .2), 0xf4f1e6, [0, 0, -.4])], .012), potionG = merge(potionParts());
const ghostMat = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // you can't see your own body, but it still has a shadow

const power = () => mode() === 'waves' ? .9 + .1 * (FX().w || 1) : mode() === 'night' ? .62 + .1 * (FX().n || 1) : arena() ? 1 : 1 + .1 * (save.round - 1) + (caged() ? .15 : 0), fwd = (yaw, d = 1) => V(Math.sin(yaw) * d, 0, Math.cos(yaw) * d), alive = t => units.filter(u => u.team === t && !u.dead);
const skill = u => arena() ? .45 : u.team === 'them' ? Math.min(.75, .22 + .06 * save.round) : .3 + .05 * save.up.army;
// The king a team wants to carry home. When theirs is captured, they want him back and we guard his cage.
const want = t => !kingMap() ? null : t === 'us' ? (caged() ? null : kings.them) : caged() ? kings.them : kings.us, holding = u => kings.us.by === u || kings.them.by === u;
const isGun = u => u.era === 'mod', sniper = u => !!u && isGun(u) && u.type === 'archer', cage = () => W(forts.us, -6.4, -55.8).setY(5);

const gunOf = (u, type) => isGun(u) ? (crazy() && u.look === 'robot' ? LASERS : GUNS)[u.bike ? 'bike' : type] : null;
function setType(u, type) { // turns a fighter into another job without losing health
  u.bike = type === 'bike'; if (type === 'bike') type = 'horse'; if (u.root) scene.remove(u.root); const f = makeFighter(u.team, u.bike ? 'bike' : type, u.elite || u.friend || u.bot, u.look); Object.assign(u, f, { type, tool: null, c: u.bike ? BIKE : (isGun(u) ? MODERN : CLASSES)[type], atk: null, white: null, anchor: null, perch: null, since: time, gun: gunOf(u, type), reload: 0 }); scene.add(u.root); if (u.elite) u.root.scale.setScalar(1.18);
  u.ammo = u.gun ? u.gun[3] : 0; if (u.look === 'zombie') { u.armed = false; for (const k of ['sword', 'shield']) if (u.m[k]) { u.m[k].visible = false; u.m[k] = null; } } if (u.m.sword) u.m.sword.visible = u.armed; if (type === 'cannon' && !isGun(u)) u.anchor = u.pos.clone();
  u.speed = u.hero ? u.c.speed * (1 + .07 * save.up.boots) : { soldier: 4, archer: 4, horse: u.bike ? 9 : 7.5, cannon: isGun(u) ? 2.6 : 1.9 }[type] * (u.bot ? 1.3 : 1) * lv(u).speed * rand(.92, 1.08); u.speed *= (armOf(u).speed || 1) * (u.look === 'zombie' ? u.hero ? 1.2 : 1.16 : 1);
  if (u.hero) ghost(u, true); u.root.position.copy(u.pos); u.root.rotation.y = u.yaw;
}
function takePerch(u) { const f = forts[u.team], t = TOWERS.find(t => !units.some(o => o !== u && !o.dead && o.perch?.t === t && o.team === u.team)); if (!t) return false; const p = W(f, t[0], t[1]); u.perch = { t, x: p.x, z: p.z, y: t[2], r: t[3] }; u.pos.copy(W(f, t[0], t[1] + t[3] - .6)).setY(t[2]); u.yaw = f.s > 0 ? PI : 0; return true; }
// how tall somebody is right now, and where to aim at them
const tall = u => (u.boss ? 2.1 : u.giant > time ? 1.7 : u.small > time ? .6 : 1) * (u.prone > .5 ? .8 : u.crouch > .5 ? 1.5 : u.type === 'horse' && !isGun(u) && !u.bike ? 2.9 : 2.1), middle = u => u.prone > .5 ? .35 : u.crouch > .5 ? .8 : 1.15;
// crouching right behind a rock or a wall of sandbags is taking cover
const nearCover = (u, more = .95) => Math.abs(u.pos.z) < G && u.pos.y < ground(u.pos) + .6 && !u.perch && coversBy(u.pos.x, u.pos.z).find(c => Math.hypot(c[0] - u.pos.x, c[1] - u.pos.z) < c[2] + u.c.r + more);
const shields = (u, from) => { if (!(u.crouch > .5 || u.prone > .5) || u.type === 'horse' || u.type === 'cannon') return false; const c = nearCover(u); if (!c) return false; const a = V(c[0] - u.pos.x, 0, c[1] - u.pos.z).normalize(), b = V(from.x - u.pos.x, 0, from.z - u.pos.z).normalize(); return a.dot(b) > .35; };
function slideOn(u, d, run, dt) { // a fast slide on the ground: it stops at cover, and knocks over anybody in the way
  const s = u.slide, stop = nearCover(u, .3), k = 1 - (s.t += dt) / .75; if (d.lengthSq() > .1) s.d.lerp(d.clone().normalize(), Math.min(1, dt * 1.6)).normalize();
  const wall = stop && V(stop[0] - u.pos.x, 0, stop[1] - u.pos.z).normalize().dot(s.d) > .4;
  if (k <= 0 || u.low !== s.n || u.stun > 0 || wall) { u.slide = null; u.slideAt = time + .35; if (wall) u.vel.set(0, 0, 0); else if (s.n === 1 && k <= 0 && run && d.lengthSq() > .1 && !nearCover(u)) u.low = 0; return; }
  u.vel.copy(s.d).multiplyScalar(u.speed * (1.6 + 1.1 * k)); if ((s.dust -= dt) < 0) { s.dust = .07; burst(u.pos.clone().add(V(0, .1, 0)), 3, [0xe8dcc0, 0xc8b48c], { speed: 2.4, size: .16, life: .45 }); }
  for (const e of units) if (foe(u, e) && !e.dead && !s.hit.has(e) && flat(e.pos, u.pos) < 1.7 && Math.abs(e.pos.y - u.pos.y) < 1.5) { s.hit.add(e); damage(e, 14 * might(u), u, { kb: 10, punch: 1 }); if (!guest() && !e.dead && !e.boss && !e.friend && !e.hero && e.type !== 'horse' && e.type !== 'cannon') { e.stun = 1; e.atk = null; } }
}
function setLow(n) { const u = player; if (state !== 'play' || !u || u.dead || propped(u) || u.type === 'horse' || u.type === 'cannon' || holding(u)) return; if (!u.low && u.onGround && !u.perch && u.spd > u.speed * 1.15 && !(u.slideAt > time)) { u.slide = { n, t: 0, d: u.vel.clone().setY(0).normalize(), hit: new Set(), dust: 0 }; play('slide'); } u.low = u.low === n ? 0 : n; if (n === 2 && u.perch) { u.low = 0; say("You can't lie down on a tower", 1); } }
function ghost(u, on) { u.ghost = on; u.rider.traverse(o => { if (!o.isMesh) return; if (o.material === inkMat) o.visible = !on; else o.material = on ? ghostMat : mat; }); }
let uid = 0;
function spawn(team, type, o = {}) {
  const f = forts[team], want0 = o.era || eraOf(team), era = want0 === 'old' && lookFor('old') === 'droid' && type !== 'soldier' ? 'mod' : want0, hp = o.hero || o.friend || o.bot ? PLAYER_HP : (type === 'horse' ? 75 : type === 'bike' ? 60 : type === 'archer' ? 38 : type === 'cannon' && era === 'mod' ? 190 : 50) * lv({ team, ...o }).hp * (o.elite ? 2.3 : 1) * (team === 'them' ? power() : 1 + .1 * save.up.army);
  const u = { team, era, look: lookFor(era), id: o.id ?? (uid = uid % 4000 + 1), friend: o.friend, bot: o.bot, slot: o.slot, puppet: o.puppet, elite: o.elite, post: o.post, hero: o.hero, guard: o.guard, hp, max: hp, pos: o.at || W(f, rand(-7, 7), o.guard ? rand(-20, -9) : 1.4), vel: V(), push: V(), yaw: f.s > 0 ? PI : 0, vy: 0, cd: o.hero ? 0 : rand(0, .6), walk: rand(0, 6), armed: true, stun: 0, flash: 0, safe: o.hero || o.friend || o.bot ? 2 : 0, combo: 0, spd: 0, lane: rand(-7, 7), calmT: 0,
    brave: Math.random(), side: Math.random() < .5 ? -1 : 1, sideT: 0, flee: 0, guardT: 0, grab: 0 };
  u.pos.y = ground(u.pos); setType(u, type); if (type === 'archer' && isGun(u) && !o.guard && !o.puppet && !o.friend && !o.bot && (o.foot || !takePerch(u) && !o.hero)) setType(u, o.foot ? 'archer' : 'soldier'); u.bar = group(); const bg = new T.Mesh(barG, barBg); bg.scale.set(1.1, 1.7, 1); u.fill = new T.Mesh(barG, barFg[team]); u.fill.position.z = .01; u.bar.add(bg, u.fill); u.bar.visible = false; scene.add(u.bar);
  units.push(u); return u;
}
function drop(list, x) { scene.remove(x.root || x.m); if (x.ring) scene.remove(x.ring); if (x.bar) scene.remove(x.bar); if (x.warn) scene.remove(x.warn); const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); }
function addMount(type, pos, yaw, anchor, team, era = 'old', look = lookFor(era)) { const f = makeFighter(team, type, false, look); f.rider.visible = false; const x = { ...f, type, era, look, pos: pos.clone().setY(ground(pos)), yaw, anchor, team, t: 0 }; x.root.position.copy(x.pos); x.root.rotation.y = yaw; scene.add(x.root); mounts.push(x); if (mounts.length > 7) drop(mounts, mounts[0]); }
function addPotion(pos) { if (racing()) return; const m = meshOf(potionG); m.scale.setScalar(1.5); m.position.copy(pos).setY(ground(pos) + .25); scene.add(m); const ring = new T.Mesh(ringG, ringMat); ring.position.copy(pos).setY(ground(pos) + .06); scene.add(ring); potions.push({ m, ring }); }
function heal(u) { const was = u.hp; u.hp = Math.min(u.max, u.hp + HEAL); play('coin'); say('+' + Math.round(u.hp - was) + ' HP', 1.1); }

// ---------- swords on the ground ----------
function dropBlade(p, kick, u) { const m = meshOf(weaponOf(u.look)); m.scale.setScalar(1.15); m.position.copy(p).y += 1.3; scene.add(m); const ring = new T.Mesh(ringG, ringMat); ring.visible = false; scene.add(ring); blades.push({ era: u.era, m, ring, v: kick.clone().add(V(rand(-2, 2), 6.5, rand(-2, 2))), t: 0, down: false }); if (blades.length > 14) drop(blades, blades[0]); }
function disarm(u, kick) { if (arena() && (u.hero || u.friend || u.bot) || !u.armed || !u.m.sword || u.perch || u.tool) return; u.armed = false; u.m.sword.visible = false; dropBlade(u.pos, kick, u); play('clang', u.pos); if (u.hero) say(isGun(u) ? 'Your gun fell! Punch, or run to it' : 'Your sword fell! Punch, or run to a sword', 2.4); else shout(u, 'fists', .5); }
function rearm(u, b) { drop(blades, b); u.armed = true; u.m.sword.visible = true; play('clang', u.pos); if (u.hero) say(isGun(u) ? 'Got a gun!' : 'Sword back!', 1); }

// ---------- getting hurt ----------
function damage(u, amt, src, o = {}) {
  if (u.dead || u.safe > 0 || state !== 'play') return; if (on(u, 'shield')) { if (src?.hero || u.hero) play('clang', u.pos); return; } if (!canHurt()) return; if (foe(src, u)) { u.lastBy = src; u.lastT = time; } if (u.boss) amt = Math.min(amt, 70) * (o.bullet && isGun(src || u) ? .35 : 1); if (on(u, 'giant')) amt *= .5; if (on(u, 'chick')) amt *= u.hero || u.friend ? 1.5 : 3; if (on(u, 'small')) amt *= 1.5; if (guest()) return netHit(u, amt, src, o); if (bitten(u, src, o)) return; amt *= odds(u, src, o);
  const from = o.from || src.pos, dir = u.pos.clone().sub(from).setY(0).normalize(), front = fwd(u.yaw).dot(dir) < -.2, blocked = u.block && front && !o.blast;
  if ((u.hero || u.friend) && (o.bullet || o.arrow || o.blast) && shields(u, from)) amt = Math.min(amt, 60) * (o.blast ? .4 : .15); // safe behind cover
  if (u.hero || u.friend) amt *= (1 - .12 * save.up.armour) * (isGun(u) ? { cannon: .35, horse: u.bike ? 1 : .7 }[u.type] || 1 : 1) * (o.bullet ? .65 : isGun(u) && o.blast ? .75 : 1);
  if (blocked) { amt *= .12; play('clang', u.pos); burst(u.pos.clone().add(V(0, 1.2, 0)).addScaledVector(dir, -.6), 7, [0xffe066, 0xffffff], { speed: 5, size: .09, life: .3 }); if (!u.hero && Math.random() < .4) u.guardT = 0; }
  else { play(o.punch ? 'punch' : 'hit', u.pos); if (!u.hero) burst(u.pos.clone().add(V(0, 1.2, 0)), 6, [0xffffff, 0xffc93c], { speed: 4, size: .12, life: .3 }); u.grab = 0;
    // after one stagger a soldier shrugs off hits for a moment, so nobody can be stun-locked
    if (u.friend) ; else if (u.hero) u.stun = o.bullet ? 0 : .08; else if (u.elite || u.boss || o.bullet && Math.random() < .7 || u.m.tank) ; else if (!(u.tough > time)) { u.stun = .3; u.tough = time + 1.5; if (u.atk && !u.atk.done) u.atk = null; } }
  if (mode() === 'shot' && src && (o.bullet || o.arrow)) amt = 9999; hitCounts(u, amt, src, o); u.hp -= amt; u.flash = .03; u.calmT = 0; if (src?.team && src.pos !== undefined && !src.dead && !u.hero && src.type) { if (!u.tgt || u.tgt.dead || Math.random() < (src.hero || src.friend ? .3 : .6)) u.tgt = src; if (o.bullet || o.arrow || o.blast) underFire(u, src); }
  u.push.addScaledVector(dir, (o.kb || 5) * (blocked ? .4 : u.hero ? .6 : 1) * (u.m.tank || u.boss ? .05 : u.type === 'horse' || u.type === 'cannon' ? .4 : 1));
  if (holes && (o.kb || 5) >= 2 && !u.boss && !u.m.tank && !blocked && deep(u.pos.clone().addScaledVector(dir, 2.6))) u.push.addScaledVector(dir, 17); // hit somebody at the edge of a pit and over they go
  if (src && src.hero) { number(u.pos, o.head ? 'Head shot!' : Math.round(amt), o.head ? '#ffc93c' : '#fff'); if (o.head) play('head'); if (!o.bullet) slow = .04; } if (u.hero) { hurt = blocked ? .25 : o.bullet ? Math.min(.8, hurt + .3) : .8; shake = Math.max(shake, o.bullet ? .08 : .22); }
  if (u.hp <= 0) return die(u, src, dir);
  if (!o.arrow && !u.elite && Math.random() < (u.hero ? (blocked ? .06 : .15) : .2)) disarm(u, dir.multiplyScalar(3));
}
function die(u, src, dir) { // on the guest's screen this only plays the picture: the other computer decides who dies
  if (u.hero) { u.slide = null; u.hides = false; ghost(u, false); u.root.visible = true; }
  const was = u.type; if (!guest()) for (const t in kings) if (kings[t].by === u) dropKing(kings[t]); u.perch = null;
  if (u.m.tank || u.m.jeep && isGun(u)) { burst(u.pos.clone().setY(1.2), 26, [0xff9a3c, 0xffd23c, 0x33343a], { speed: 10, size: .5, life: 1 }); smoke(u.pos.clone().setY(1), 8, 1.8); play('boom', u.pos); }
  if (!isGun(u) && ((u.type === 'horse' && Math.random() < .5) || u.type === 'cannon' && Math.random() < .6)) { const { pos, yaw, anchor } = u, type = kindOf(u); setType(u, 'soldier'); if (u.hero) ghost(u, false); addMount(type, pos, yaw, anchor, u.team, u.era, u.look); }
  u.dead = true; u.dt = 0; u.fall = dir; u.bar.visible = false; smoke(u.pos.clone().add(V(0, .6, 0)), 5, .5);
  if (u.armed && !u.tool && u.m.sword && (u.hero || Math.random() < .3)) { u.m.sword.visible = false; dropBlade(u.pos, dir.clone().multiplyScalar(3), u); }
  if (src && src.hero && !duel() && !propped(u)) { const g = { soldier: 8, archer: 9, horse: 14, cannon: 18 }[was] * (u.elite ? 3 : 1); save.gold += g; number(u.pos, '+' + g + ' gold', '#ffc93c', .5); play('coin'); } else if (src && src.brave !== undefined && !src.friend && !src.bot) shout(src, 'kill', .2);
  if (caged() && u.team === 'them' && !u.guard) armyLeft = Math.max(0, armyLeft - 1); someoneFell(u, src);
  if (u.hero) { respawn = 3; showDead(); }
}
function hitGate(team, amt, src, p) {
  const f = forts[team]; if (state !== 'play' || f.open || !kingMap()) return; if (guest()) return netGate(team, amt, src, p); if (src === player) my.gate += Math.min(amt, f.hp); f.hp = Math.max(0, f.hp - amt); f.hit = .25; play('stone', p);
  burst(p, 5, [0x8a5630, 0x6b3f20, team === 'us' ? 0x8b8a92 : 0xe6d29a], { speed: 5, size: .22, life: .7 }); if (src && src.hero) number(p, Math.round(amt), '#ffd9b0');
  if (f.hp <= 0) breakGate(team);
}
function breakGate(team) {
  const f = forts[team]; f.open = true; f.doors.forEach(d => d.visible = false); const c = W(f, 0, 0).setY(3); burst(c, 45, [0x8a5630, 0x6b3f20, 0x3d3d48], { speed: 11, size: .6, life: 1.4, spread: 2 }); smoke(c, 12, 2); play('boom'); shake = .5; play('horn');
  if (caged() && team === 'them') { const n = Math.ceil(armyLeft / 3); armyLeft -= n; say('Their gate is broken! ' + n + ' of them give up and go home', 3.2); } else say(team === 'them' ? 'Their gate is broken! Find the king upstairs!' : caged() ? 'Our gate is broken! Keep them away from the cage!' : 'Our gate is broken! Protect our king!', 3.2);
}

// ---------- kings ----------
const jailed = k => caged() && k.team === 'them';
const kingName = () => KINGS[evo()].name;
function dressKing(k) { scene.remove(k.root); Object.assign(k, makeFighter(k.team, 'king', false, evo())); k.look = evo(); scene.add(k.root); } // each evolution has its own kings
function resetKing(t) { const k = kings[t]; k.st = 'throne'; k.by = null; k.t = 0; k.pos.copy(jailed(k) ? cage() : W(forts[t], 0, -60.4).setY(5.25)); k.yaw = jailed(k) || t === 'us' ? PI : 0; k.root.visible = true; }
function takeKing(u) { const k = want(u.team); if (!k || k.by) return; if (guest()) { u.grab = 0; return netSend('t'); } k.st = 'held'; k.by = u; u.grab = 0; play('horn'); if (u.hero) say('You have ' + kingName() + '! Carry him to our castle!', 3); else { shout(u, 'got', 1); say(u.friend ? nameOf(u) + (u.team === 'us' ? ' has their king! Protect them!' : ' has our king! Stop them!') : u.team === 'us' ? 'An ally has their king! Protect them!' : caged() ? 'They opened the cage! Stop them!' : 'They took our king! Stop them!', 2.6); } }
function dropKing(k) { if (!k.by) return; if (guest()) return netSend('d'); k.pos.copy(k.by.pos); k.by = null; k.st = 'loose'; k.t = 0; say(jailed(k) ? 'Their king is running home! Catch him!' : k.team === 'us' ? 'Our king is free! Keep them off him!' : 'Their king got loose! Grab him again!', 2.2); }
function updateKings(dt) {
  for (const t in kings) if (kings[t].look !== evo()) dressKing(kings[t]);
  for (const t in kings) { if (goalNow() === 'walk' && gs) { walkKing(t, dt); continue; } const k = kings[t], f = forts[t], r = k.root, m = k.m, jail = jailed(k); if (guest() && k.to && k.st === 'loose') k.pos.lerp(k.to, Math.min(1, dt * 10)); m.body.rotation.set(0, 0, 0); let sit = false, moving = 0;
    if (k.st === 'held') { const b = k.by; if (!b || b.dead || !units.includes(b)) { if (!guest()) dropKing(k); } else {
        k.pos.copy(b.pos); const L = loc(forts[b.team], b.pos); if (state === 'play' && !guest() && L.z < 7 && Math.abs(L.x) < 9) { victory(b.team); }
        k.walk += dt * 14; m.legR.rotation.x = Math.sin(k.walk) * .7; m.legL.rotation.x = -Math.sin(k.walk) * .7; m.armR.rotation.x = -2 + Math.cos(k.walk) * .6; m.armL.rotation.x = -2 - Math.cos(k.walk) * .6;
        if (b.hero) { const a = camYaw; r.position.copy(b.pos).add(fwd(a, 1.75)).add(fwd(a + PI / 2, 2.35)).setY(b.pos.y + (b.type === 'horse' ? 1.75 : .5) + Math.sin(b.walk) * .03); r.rotation.set(-.25, a + PI + .35, -1.25, 'YXZ'); } else { r.position.copy(b.pos).add(V(0, 1.95, 0)).add(fwd(b.yaw + PI / 2, 1)); r.rotation.set(0, b.yaw, PI / 2, 'YXZ'); }
        if (Math.random() < dt * .35) bubble(k, jail ? 'Take me home!' : pick(SAY.beg)); continue; } }
    if (k.st === 'loose') { k.t += dt; const home = jail ? W(f, 0, 3) : W(f, 0, -58.4), d = way(k, home).sub(k.pos).setY(0);
      if (jail && k.t > .8 && units.some(u => u.team === 'us' && !u.dead && !u.perch && u.pos.distanceTo(k.pos) < 1.7)) { resetKing(t); say('Caught! Their king is back in the cage', 2); }
      else if (guest()) moving = k.moved ? 1 : 0; else if (k.t > 1.6 && state === 'play') { moving = 1; d.normalize(); const o = k.pos.clone(); k.pos.addScaledVector(d, (jail ? 2.7 : 3.4) * dt); collide(k.pos, o, .45, t); k.pos.y = Math.max(ground(k.pos), k.pos.y - 9 * dt); k.yaw = turn(k.yaw, Math.atan2(d.x, d.z), dt * 8); if (flat(k.pos, home) < 1) { if (jail) victory('them'); else { resetKing(t); if (t === 'us') say('Our king is safe on his throne', 1.8); } } } }
    else if (k.st === 'throne') sit = !jail;
    k.walk += dt * 10 * moving; const w = Math.sin(k.walk) * moving, near = u => u.team !== t && !u.dead && u.pos.distanceTo(k.pos) < 9, scared = !jail && units.some(near);
    r.position.copy(k.pos); r.rotation.set(0, k.yaw, 0, 'YXZ'); m.legR.rotation.x = sit ? -1.4 : w * .8; m.legL.rotation.x = sit ? -1.4 : -w * .8;
    m.armR.rotation.x = scared ? -2.6 + Math.sin(time * 15) * .3 : sit ? -.8 : jail && !moving ? -1.5 : -w * .6; m.armL.rotation.x = scared ? -2.6 - Math.sin(time * 15) * .3 : sit ? -.8 : jail && !moving ? -1.5 : w * .6; if (scared && Math.random() < dt * .3) bubble(k, 'Guards!'); if (jail && !moving && Math.random() < dt * .12) bubble(k, pick(['Let me out!', 'My army is coming!', 'You will be sorry!']));
  }
}

// ---------- walls ----------
const WALLS = [[-27, -29, 2.2], [-49, -50.5, 1.85]]; // hall door and throne room door: outer z, inner z, half width
function collide(p, old, r, team, big, hi) { // hi: a ninja, who may walk on top of things
  const rr = Math.min(r, .6);
  for (const t in forts) { const f = forts[t], L = loc(f, p), O = loc(f, old), pass = f.open || t === team && !one(); let x = L.x, z = L.z;
    const band = (a, b, half, ok) => { if (z < a + r && z > b - r) { const inWall = O.z < a && O.z > b && Math.abs(O.x) < half + .1; if (ok && (Math.abs(x) < half - rr + .3 || inWall)) { if (z < a && z > b) x = clamp(x, -half + rr, half - rr); } else z = O.z > (a + b) / 2 ? a + r : b - r; } };
    if (hi && p.y > WALL_TOP - .3) { if (z < .6 && z > -4) x = clamp(x, -7.4, 7.4); } else band(0, -3.4, 2.6, pass); for (const [a, b, h] of WALLS) band(a, b, h, !big);
    if (z < -3.4) { const side = (z > -28 ? 14 : 10) - r; x = clamp(x, -side, side); z = Math.max(z, -62.2 + r); for (const [a, b, q] of f.props) { const d = Math.hypot(x - a, z - b), m = q + rr; if (d < m && d > .001) { x = a + (x - a) / d * m; z = b + (z - b) / d * m; } } }
    else if (z > -.1) for (const a of [-12, 12]) { const d = Math.hypot(x - a, z + 1.2), m = 4.2 + r; if (d < m) { x = a + (x - a) / d * m; z = Math.max(r, -1.2 + (z + 1.2) / d * m); } }
    if (x !== L.x || z !== L.z) { p.x = -f.s * x; p.z = f.s * (G - z); } }
  if (Math.abs(p.z) < G) for (const c of coversBy(p.x, p.z)) { const [a, b, q] = c; if (hi && roofy(c) && p.y > lowAt(a, b) + c[3] - .35) continue; const dx = p.x - a, dz = p.z - b, d = Math.hypot(dx, dz), m = q + rr; if (d < m && d > .001) { p.x = a + dx / d * m; p.z = b + dz / d * m; } }
  p.x = clamp(p.x, -HALF_W, HALF_W);
  if (old.y !== undefined && ground(p) - old.y > .95) { const a = V(old.x, 0, p.z), b = V(p.x, 0, old.z); if (ground(a) - old.y <= .95) p.x = old.x; else if (ground(b) - old.y <= .95) p.z = old.z; else { p.x = old.x; p.z = old.z; } } // too high to step up: slide along it
}
function solidAt(p) { // is this point inside something solid? used by shots, aiming and seeing
  if (Math.abs(p.z) < G - 5) { const low = heights ? land(p.x, p.z) : 0; if (p.y < low) return { land: true }; for (const [a, b, q, tall = 1.02] of coversBy(p.x, p.z)) if (p.y - low < tall && Math.hypot(p.x - a, p.z - b) < q * .8) return { cover: true }; const c = gemAt(p); return c ? { gem: c } : null; }
  const f = forts[p.z > 0 ? 'us' : 'them'], L = loc(f, p), x = Math.abs(L.x), z = L.z;
  if (Math.hypot(x - 12, z + 1.2) < 3.8 && p.y < 12) return { f, front: z > -2 }; if (z > 0) return null;
  if (z > -3.4) return x < 21 && p.y < 9.4 && !(x < 2.6 && p.y < 6 && f.open) ? { f, front: z > -2 } : null;
  if (z > -27) return x > 14 && x < 22 && p.y < 9.5 ? { f } : null; if (z < -64.5 || x > 13 || p.y > 23) return null; if (p.y > 14.2) return { f };
  if (x > 10 || z < -62.2 || p.y < ground(p) - .05) return { f }; if (z > -29) return x < 2.2 && p.y < 5.5 ? null : { f }; if (z < -49 && z > -50.5) return x < 1.85 && p.y < 9.3 ? null : { f }; return null;
}
function sees(a, b, ya = 1.45, yb = 1.2) { if (flat(a.pos, b.pos) > farEyes()) return false; const p = a.pos.clone(), q = b.pos.clone(); p.y += ya; q.y += yb; const d = q.sub(p), L = d.length(), n = Math.ceil(L / .9); d.divideScalar(n); for (let i = 1; i < n - 1; i++) { p.add(d); const s = solidAt(p); if (s && !((s.cover || s.gem) && i > n - 4)) return false; } return true; }
function way(u, goal) { const w = nextDoor(u, goal); return holes && zone(u.pos) === 'field' ? roundPits(u, w) : w; }
function nextDoor(u, goal) { // finds the next door or stairs on the way
  const a = zone(u.pos), b = zone(goal), f = forts[a !== 'field' ? a : b]; if (!f) return goal.clone(); const L = loc(f, u.pos), here = a === 'field' ? 0 : room(L.z), there = a !== 'field' && b !== a ? 0 : room(loc(f, goal).z), x = Math.abs(L.x); if (here === there) return goal.clone();
  const out = there < here, [zo, zi, half] = DOORS[out ? here - 1 : here], o = clamp((u.lane || 0) * .2, -half * .8, half * .8); // walk to the near side of the door first, then through it
  if (out) return x > half + .5 && L.z < zi + .6 ? W(f, o, zi) : W(f, o, zo + .8); return x > half + .5 && L.z > zo - .9 ? W(f, o, zo) : W(f, o, zi - .8);
}
const place3 = p => { const t = zone(p); return t === 'field' ? t : t + room(loc(forts[t], p).z); }, canReach = (u, p) => { const a = zone(u.pos), b = zone(p); return a === b || [a, b].every(z => z === 'field' || z === u.team || forts[z].open); };

// ---------- attacking ----------
const nearGate = (u, reach) => { const f = forts[other(u.team)], L = loc(f, u.pos); return kingMap() && !f.open && !u.perch && L.z < reach && L.z > 0 && Math.abs(L.x) < 14 && fwd(u.yaw).z * f.s > .25 ? f : null; };
// How good the computer is. dmg, hp and speed multiply; miss: how far their shots go wide; wait: the time between attacks and new soldiers; block: how much more often they block or dodge; more: extra soldiers at once
const BOT_LV = {
  easy: { name: 'Easy', text: 'They hit softer, miss more, wait longer between attacks, and there are fewer of them.', dmg: .55, hp: .75, speed: .9, miss: 2.2, wait: 1.5, block: -.2, more: -2 },
  medium: { name: 'Medium', text: 'The usual bots.', dmg: 1, hp: 1, speed: 1, miss: 1, wait: 1, block: 0, more: 0 },
  hard: { name: 'Hard', text: 'They hit harder, aim better, attack more often, block more, and there are more of them.', dmg: 1.3, hp: 1.25, speed: 1.08, miss: .65, wait: .78, block: .15, more: 1 },
  super: { name: 'Super hard', text: 'They hit very hard, hardly miss, attack all the time, and there are a lot of them. Good luck!', dmg: 1.5, hp: 1.5, speed: 1.15, miss: .5, wait: .65, block: .3, more: 2 },
};
const botLevel = () => mode() !== 'rank' && !vs?.quick && Object.hasOwn(BOT_LV, opt.level) ? opt.level : 'medium'; // ranked games have their own strength
// Alone, the level is for your enemies and your own soldiers stay the same. With friends both armies get it, so it stays fair.
const lv = u => u.hero || u.friend || u.team === 'us' && !(duel() && !isFlat(mode())) && !teamsByRole() ? BOT_LV.medium : BOT_LV[botLevel()];
const might = u => (u.giant > time ? 2 : 1) * (u.boss ? 1.7 : 1) * (u.small > time ? .5 : 1) * (u.elite ? 1.45 : 1) * (u.bot ? botMight() : u.champ ? champForce(u) : 1) * lv(u).dmg * (u.hero ? 1 + .2 * save.up.sword : u.team === 'them' ? power() : 1 + .15 * save.up.army);
// your blade only hits what you point at: it goes where the dot in the middle looks, and is about as wide as a real swing
function bladeOn(e, u, reach, punch) { const m = e.c.r + (punch ? .2 : .36) + (touch ? .12 : 0), up = u.type === 'horse' ? 1.7 : third() ? .75 : .35, c = Math.cos(camPitch), x = Math.sin(camYaw) * c, z = Math.cos(camYaw) * c, y = Math.sin(camPitch), y0 = u.pos.y + eye;
  for (let t = 0; t <= reach + e.c.r * .6; t += .12) if (Math.hypot(u.pos.x + x * t - e.pos.x, u.pos.z + z * t - e.pos.z) < m && y0 + y * t > e.pos.y - up && y0 + y * t < e.pos.y + tall(e) + up) return true; return false; }
const swinging = u => u.atk && !u.hero && u.type !== 'archer' && u.type !== 'cannon' && !(u.gun && u.armed); // a soldier who swings can't turn with you any more, so you can step aside
function strike(u) {
  const punch = !u.armed, A = punch ? NOARM : armOf(u), reach = (punch ? 1.9 : u.type === 'horse' ? 3.2 : 2.6) + (A.reach || 0) + (u.boss ? 1.6 : 0), hard = A.third && u.combo % 3 === 0 ? A.third : 1, k = might(u) * hard; let hit = false;
  const base = u.hero ? (punch ? 11 : u.c.dmg) : punch ? (mode() === 'night' ? 7 + (FX().n || 1) : 4) : u.type === 'horse' ? 14 : u.team === 'them' ? 11 : 9, rush = (u.type === 'horse' ? 1 + u.spd / 16 * (A.rush || 1) : 1) * (A.dmg || 1);
  let round = false, foes = units.filter(e => foe(u, e) && !e.dead && flat(e.pos, u.pos) < reach + e.c.r * .6 && Math.abs(e.pos.y - u.pos.y) < 2.2 && sees(u, e) && (u.hero ? bladeOn(e, u, reach, punch) : fwd(u.yaw).dot(e.pos.clone().sub(u.pos).setY(0).normalize()) > (u.type === 'horse' ? .5 : .72))).sort((a, b) => flat(a.pos, u.pos) - flat(b.pos, u.pos));
  if (A.trick === 'spin' && hard > 1 && may(u, A)) { show('spin', u.pos, u.pos); foes = foesNear(u, u.pos, 4).filter(e => sees(u, e)); round = true; }
  for (const e of round ? foes : u.hero && !punch ? foes.slice(0, A.n || 3) : foes.slice(0, 1)) { damage(e, onFoe(u, A, e, base * k * rush * rand(.9, 1.1)), u, { kb: (u.type === 'horse' ? 9 : 5) * (A.kb || 1) * hard, punch }); hit = true; } onSwing(u, A, hit); if (hit && hard > 1 && u.hero && foes[0]) burst(foes[0].pos.clone().setY(foes[0].pos.y + 1.3), 9, [0xffffff, 0xffe066], { speed: 8, size: .1, life: .25 });
  const gem = !hit && gemNear(u, reach + .8); if (gem && fwd(u.yaw).dot(gem.p.clone().sub(u.pos).setY(0).normalize()) > .4) return smash(gem, base * k * rush, u, gem.p.clone().setY(gem.p.y + 1.6));
  if (!hit && nearGate(u, reach)) hitGate(other(u.team), u.hero ? (punch ? 2 : u.c.castle * (A.cd || 1) * (A.gate || 1)) * k : u.team === 'us' ? 1.3 * k : 1.3, u, u.pos.clone().add(fwd(u.yaw, 1.4)).add(V(0, 1.4, 0)));
}
function attack(u) { const was = u.cd; tryHit(u); if (!u.hero && u.cd > was) u.cd *= lv(u).wait; }
function tryHit(u) {
  if (u.cd > 0 || u.atk || u.stun > 0 || u.dead || u.reload > 0 || on(u, 'ice') || on(u, 'chick') || stuck(u)) return; if (propped(u)) return u.hero ? nextProp() : undefined; const h = u.hero; if (u.tool) return h ? useTool(u) : undefined;
  if (u.gun && (u.armed || !u.m.sword)) return pull(u);
  const slow = u.armed || u.type === 'cannon' ? armOf(u).cd || 1 : 1;
  if (u.type === 'archer') { u.atk = { t: 0, dur: h ? .5 : 1.1, hit: h ? .16 : .7 }; u.cd = (h ? .6 : rand(1.8, 2.6)) * slow; }
  else if (u.type === 'cannon') { u.atk = { t: 0, dur: .5, hit: h ? .05 : .4 }; u.cd = (h ? 1.9 : 5) * slow; }
  else { u.combo++; const f = u.gun ? 0 : u.armed; u.atk = f ? { t: 0, dur: h ? .38 : .78, hit: h ? .15 : .45 } : { t: 0, dur: h ? .28 : .6, hit: h ? .1 : .32 }; if (f) { u.atk.dur *= slow; u.atk.hit *= slow; } u.cd = h ? u.atk.dur + .03 : rand(.9, 1.9) * (u.elite ? .75 : 1) * slow; if (h) play('swing'); }
}
function pull(u) { // the trigger of a modern weapon
  const h = u.hero, [, , gap, , , ] = u.gun; if (u.type === 'archer' && !h) { u.atk = { t: 0, dur: 1.7, hit: 1.5, glint: true }; u.cd = rand(3.2, 5); return; } // enemy snipers flash before they shoot
  if (u.type === 'cannon') { u.cd = h ? gap : rand(4.5, 6.5); return fire(u); }
  if (h) { u.cd = gap; fire(u); } else { u.burst = Math.floor(rand(3, 6)); u.cd = rand(1.3, 2.4) * (u.elite ? .75 : 1); u.burstT = 0; }
}
function reload(u) { if (!u.gun || u.reload > 0 || u.ammo === u.gun[3] || u.type === 'cannon') return; u.reload = u.gun[4]; if (u.hero) { play('clang'); ads = 0; } else shout(u, 'cover', .2); }
const voice = u => u.look === 'ninja' ? 'swing' : u.look === 'robot' ? (u.type === 'archer' ? 'beam' : 'laser') : u.look === 'cave' ? 'swing' : u.type === 'archer' ? (isGun(u) ? 'snipe' : u.look === 'pirate' ? 'pistol' : 'bow') : 'shot'; // what it sounds like
function fire(u) {
  const big = u.type === 'cannon', h = u.hero, d = V(), from = h && !big ? muzzleAt(.8) : u.pos.clone().add(fwd(u.yaw, big ? 4 : u.type === 'horse' ? .6 : 1.2)).add(V(0, big ? 1.65 : u.type === 'horse' ? 2.05 : (u.type === 'archer' ? 1.42 : 1.25) + lift(u), 0));
  let to = h ? aim() : u.aim; if (!to) return; const D = to.distanceTo(from), s = (h ? (big ? 0 : u.type === 'archer' ? (ads > .6 ? 0 : .05) : lerp(.028, .006, ads) * (u.type === 'horse' ? 1.3 : 1)) : u.type === 'archer' ? .006 : big ? .03 : u.elite ? .04 : .06) * lv(u).miss; if (s) to = to.clone().add(V(rand(-s, s), rand(-s, s) * .7, rand(-s, s)).multiplyScalar(D));
  shoot(from, to, big ? 'shell' : 'bullet', u, u.team); u.muzzle = .05; if (h) { kick = Math.min(1.4, kick + (u.type === 'archer' || big ? 1.2 : .35)); camPitch = clamp(camPitch + (u.type === 'archer' ? .03 : big ? .012 : .0045), -1.3, 1.2); if (big) shake = .35; }
  if (big) { smoke(from, 9, .9); burst(from, 8, [0xffd23c, 0xff9a3c], { speed: 6, size: .3, life: .25 }); play('boom', from); u.kick = 1; } else { play(voice(u), from); if (!h || third()) burst(h ? u.pos.clone().add(fwd(u.yaw, 1.2)).add(V(-Math.cos(u.yaw) * .2, eye - .35, Math.sin(u.yaw) * .2)) : from, 1, 0xffe07a, { speed: .5, size: .32, life: .07, g: 0 }); }
  if (!big && --u.ammo <= 0) reload(u);
}
function grenade() { const u = player; if (sly(u) && state === 'play' && !rule().bare) return smokeBomb(u); if (rule().bare || state !== 'play' || !u || u.dead || !isGun(u) || u.type === 'cannon' || u.type === 'horse' || holding(u)) return; if (!(u.nades > 0)) return say('No grenades left', .9); u.nades--; const d = camera.getWorldDirection(V()), from = eyeAt.clone().addScaledVector(d, .6), s = shoot(from, from.clone().addScaledVector(d, 10), 'ball', u, 'us', 20); s.nade = true; s.m.scale.setScalar(.55); s.v.copy(d).multiplyScalar(19).setY(d.y * 19 + 4); if (s.fx) s.fx.v.copy(s.v); play('swing'); }
function release(u) {
  if (u.tool) return slam(u);
  if (u.gun && u.type === 'archer') return fire(u); if (u.type !== 'archer' && u.type !== 'cannon') return strike(u);
  const big = u.type === 'cannon', from = u.hero && !big ? muzzleAt(.7) : u.pos.clone().add(fwd(u.yaw, big ? 2.4 : .7)).add(V(0, big ? 1.2 : 1.35 + lift(u), 0));
  let to = u.hero ? aim() : u.aim; if (!to) return; if (!u.hero) { const e = to.distanceTo(u.pos) * .035 * lv(u).miss; to = to.clone().add(V(rand(-e, e), rand(-e, e) * .5, rand(-e, e))); }
  const A = armOf(u), n = big && A.balls || 1; for (let i = 0; i < n; i++) { const off = to.clone().sub(from).applyAxisAngle(V(0, 1, 0), (i - (n - 1) / 2) * .075); shoot(from, n > 1 ? from.clone().add(off) : to, big ? 'ball' : 'arrow', u, u.team, big ? 0 : A.v); } if (big) { smoke(from, 8, .7); play('boom', from); u.push.addScaledVector(fwd(u.yaw), -3); u.kick = 1; if (u.hero) shake = .3; } else { play(voice(u), from); if (u.look === 'pirate') { smoke(from, 3, .35); if (u.hero) camPitch = clamp(camPitch + .02, -1.3, 1.2); } }
}
function shoot(from, to, kind, src, team, speed, copy) { if (FLY[kind]) return launch(from, to, kind, src, team, copy); // the last one marks a copy of the other player's shot: it looks real but does no harm
  const bul = kind === 'bullet', big = !bul && kind !== 'arrow', g = bul ? 0 : kind === 'shell' ? 5 : big ? 16 : 7, d = to.clone().sub(from), t = Math.max(.01, d.length() / (speed || (bul ? 150 : kind === 'shell' ? 70 : big ? 36 : 46))), v = d.divideScalar(t); v.y += .5 * g * t;
  const m = bul ? new T.Mesh(bulletG, src?.look === 'robot' ? laserMat[src.team] : bulletMat) : flying(kind, src) || meshOf(big ? ballG : arrowG); m.position.copy(from); if (bul) { m.lookAt(to); if (src?.look === 'robot') m.scale.set(1.7, 1.7, 1.3); } scene.add(m); const arm = armOf(src), s = { m, v, g, kind, src, team, arm, thru: big ? 0 : arm.thru, life: bul ? 1.2 : 6, snipe: bul && sniper(src) }; shots.push(s); if (src === player && !copy && !big && player) my.shots++; if (duel() && !copy && (vs.role === 'h' || src === player)) noteShot(s, from); return s;
}
const muzzleAt = far => eyeAt.clone().add((third() ? aim().sub(eyeAt).normalize() : camera.getWorldDirection(V())).multiplyScalar(far)); // where your own shots start
function aim() { // where the dot in the middle points
  const d = camera.getWorldDirection(V()), foes = alive('them').filter(e => !propped(e)), p = camera.position.clone().addScaledVector(d, third() ? behind : 0);
  for (let s = 0; s < 150; s += .5) { p.addScaledVector(d, .5); if (p.y < .05 + ground(p) || s > 3 && solidAt(p)) return p; for (const e of foes) { if (touch && isGun(player) && player.type !== 'cannon' && flat(e.pos, p) < 1.5 && headHit(e, p, d, 1.6)) return headOf(e); const c = e.pos.clone(); c.y += e.type === 'horse' || e.m.tank ? 1.4 : 1.1; if (isGun(player) && player.type !== 'cannon' ? !touch && Math.hypot(p.x - c.x, p.z - c.z) < e.c.r && Math.abs(p.y - c.y) < 1 : c.distanceTo(p) < (touch ? 1.4 : .9)) return isGun(player) && !touch ? p : c; } } return p;
}
const headOf = e => e.m.body.localToWorld(V(0, 1.6, 0)), headR = e => .46 * (e.boss ? 2.1 : e.elite ? 1.18 : 1);
function headHit(e, p, dir, ahead) { const c = headOf(e).sub(p), t = c.dot(dir); return t > -.55 && t < ahead && c.addScaledVector(dir, -t).length() < headR(e); } // does a shot at p flying along dir go through this head?
function updateShots(dt) {
  for (const s of [...shots]) { if (flyStep(s, dt)) continue;
    s.life -= dt; s.v.y -= s.g * dt; const p = s.m.position, n = Math.ceil(s.v.length() * dt / .5), bul = s.kind === 'bullet', big = s.kind === 'ball' || s.kind === 'shell'; let end = s.life < 0, hero = s.src?.hero, k = s.src ? might(s.src) : 1, gun = s.src?.gun; const A = s.arm || NOARM;
    for (let i = 0; i < n && !end; i++) { p.addScaledVector(s.v, dt / n); const w = s.warn ? null : solidAt(p);
      if (w) { if (w.f && w.f.team !== s.team && w.front) s.fake || hitGate(w.f.team, bul ? (gun ? gun[5] * (hero ? k : .22) : 0) : big ? (hero ? (s.kind === 'shell' ? 33 : 25) * k : s.team === 'us' || duel() ? 7 : 4) * (A.gate || 1) : hero ? 2 * k : .4, s.src, p.clone()); else if (w.gem) s.fake || smash(w.gem, bul ? (gun ? gun[hero ? 0 : 1] : 5) * k : big ? (hero ? 60 : 24) * k : (hero ? 24 : 8) * k, s.src, p.clone()); else if (bul) burst(p, 2, 0xd8c8a0, { speed: 2, size: .12, life: .3 }); end = 'hit'; }
      else if (p.y < .1 + (heights ? ground(p) : 0)) { if (bul) burst(p, 2, 0x9a7a50, { speed: 2, size: .12, life: .3 }); end = 'hit'; }
      else for (const e of units) { if (!foe(s.src || s, e) || e.dead || flat(e.pos, p) > 2.6 || s.hit?.has(e)) continue; const inBody = flat(e.pos, p) < e.c.r + .12 && p.y < e.pos.y + tall(e) && p.y > e.pos.y, head = hero && !big && headHit(e, p, s.v.clone().normalize(), inBody ? 1.6 : .1); if (!inBody && !head) continue; if (s.src === player && !s.fake && !s.ok && !big) { s.ok = true; my.hits++; }
        if (head && s.snipe) { if (!s.fake) { onFoe(s.src, A, e, 60 * k, true); damage(e, 9999, s.src, { from: p.clone().addScaledVector(s.v, -.03), kb: 5, arrow: 1, bullet: 1, head }); } if (passes(s, e)) continue; end = 'hit'; break; } // a sniper's head shot always kills, from any other weapon it is a normal hit
        if (bul) { const tank = e.m.tank && !e.hero ? .25 : 1; if (!s.fake) damage(e, onFoe(s.src, A, e, (gun ? gun[hero ? 0 : 1] : 5) * k * tank), s.src, { from: p.clone().addScaledVector(s.v, -.03), kb: s.src?.type === 'archer' ? 5 : .7, arrow: 1, bullet: 1 }); }
        else if (s.kind === 'arrow' && !s.fake) { damage(e, onFoe(s.src, A, e, (hero ? 24 : 8) * k * (A.dmg || 1) * (A.near && s.src ? clamp(1.4 - flat(s.src.pos, e.pos) / 24, .35, 1.3) : 1)), s.src, { from: p.clone().addScaledVector(s.v, -.1), kb: 2.5 * (A.kb || 1), arrow: 1 }); } if (passes(s, e)) continue; end = 'hit'; break; } }
    if (s.kind === 'arrow') { s.m.lookAt(p.clone().add(s.v)); if (s.src?.look === 'ninja') s.m.rotateY(time * 26); } else if (big && Math.random() < .5) burst(p, 1, 0xd8d2cc, { speed: .3, size: .3, life: .4, g: 0 });
    if (end === 'hit' && !s.fake && s.src && !s.nade) onSpot(s.src, A, p, s.v);
    if (end) { if (end === 'hit' && big) { const R = (s.kind === 'shell' ? 4.2 : 3.4) * (A.blast || 1); burst(p, 14, [0xff9a3c, 0xffd23c, 0x5a4434], { speed: 8, size: .3 }); smoke(p, 7, 1.1); play('boom', p); shake = Math.max(shake, .45 * clamp(1 - p.distanceTo(camera.position) / 25, 0, 1));
        for (const e of [...units]) { const d = e.pos.clone().setY(e.pos.y + .8).distanceTo(p); if (foe(s.src || s, e) && !e.dead && d < R + .6 && !s.fake) { damage(e, (hero ? (s.kind === 'shell' ? 78 : 60) : 24) * k * (A.dmg || 1) * (1 - d / (6 * (A.blast || 1))), s.src || { pos: p }, { from: p.clone(), kb: 12 * (A.kb || 1), blast: 1 }); } } } drop(shots, s); }
  }
}

// ---------- computer soldiers: they get scared, block, dodge, circle, chase and shout ----------
let shoutAt = 0;
function shout(u, kind, chance = 1) { if (u.dead || u.hero || u.friend || time < shoutAt || Math.random() > chance || flat(u.pos, camera.position) > 28) return; shoutAt = time + 1.1; bubble(u, pick(SAY[kind])); }
function objective(u) { // what to do when nobody is close: returns a place to go
  const h9 = heroWay(u); if (h9) return h9; if (gs) return goalAim(u);
  const own = forts[u.team], foe = forms(u.team), prize = want(u.team), mine = want(other(u.team));
  if (holding(u)) return W(own, clamp(u.lane, -3, 3), 3); if (mine && mine.st !== 'throne' && (u.guard || u.brave > .35 || jailed(mine)) && canReach(u, mine.pos)) { shout(u, 'help', .02); return mine.pos.clone(); }
  if (u.post) return u.post.clone(); const o = u.team === 'us' ? order : duel() ? vs.orders.them : 'attack', lead = vs?.lead[u.team]?.unit || (u.team === 'us' ? player : units.find(f => f.friend && f.team === u.team && !f.dead));
  if (u.team === 'us' && lastFew()) { let to = null, d = 1e9; for (const e of units) if (e.team === 'them' && !e.dead && !e.perch && flat(e.pos, u.pos) < d) { to = e; d = flat(e.pos, u.pos); } if (to) return to.pos.clone(); } // finish off a parked cannon
  if (o === 'defend' || own.open && (u.team === 'us' || duel()) && u.brave > .75) return u.brave > .5 ? W(own, u.lane * 1.2, 4 + Math.abs(u.lane) * .5) : W(own, u.lane * 1.1, -13 - Math.abs(u.lane)); if (o === 'follow' && lead && !lead.dead && !lead.perch) return lead.pos.clone().add(fwd((lead.hero ? camYaw : lead.yaw) + PI + u.lane * .16, 3 + Math.abs(u.lane) * .3));
  if (!foe.open) return W(foe, u.lane * .8, u.type === 'cannon' ? 20 : u.type === 'archer' || u.gun ? 13 + Math.abs(u.lane) * .5 : 1.2); if (!prize) return W(foe, u.lane, 8); if (prize.st === 'held') return prize.pos.clone().add(V(u.side * 2.5, 0, own.s * 1.5));
  if (u.type === 'horse' || u.type === 'cannon') return W(foe, u.lane, u.type === 'cannon' ? 12 : -12); shout(u, caged() ? 'free' : 'king', .02); return prize.pos.clone();
}
const lastFew = () => !duel() && caged() && armyLeft <= 3 && kings.them.st === 'throne', forms = t => forts[other(t)];
// a tank or a tower sniper that just aimed at a player picks somebody else for a while, if it sees anybody else
const spared = (u, e) => (e.hero || e.friend) && u.spare > time ? 40 : 0, noteAim = u => { if (u.tgt && (u.tgt.hero || u.tgt.friend) && !(u.spare > time)) { u.spare = time + 14; u.scan = Math.max(u.scan, u.perch ? 4 : 5.5); } };
// soldiers slide and hide too
const onFoot = u => u.type === 'soldier' || u.type === 'archer';
function slip(u, to) { if (!u.onGround || u.spd < 1.5 || u.slide || on(u, 'chick')) return; u.low = 1; u.slide = { n: 1, t: 0, d: to.clone().sub(u.pos).setY(0).normalize(), hit: new Set(), dust: 0 }; u.slideNext = time + rand(6, 11); play('slide', u.pos); }
function takeCover(u, foe) { // find a rock or sandbags close by and stay on the far side of it
  if (u.hide || u.hideNext > time || !onFoot(u) || u.perch || u.boss || u.guard || holding(u) || u.load || Math.abs(u.pos.z) > G) return false; let best = 9, p = null;
  for (const c of covers) { const m = V(c[0], 0, c[1]), q = m.clone().add(m.clone().sub(foe.pos).setY(0).normalize().multiplyScalar(c[2] + .85)), d = flat(q, u.pos); if (d < best && flat(q, foe.pos) > 5 && !(holes && deep(q)) && !(MAP.size && coversBy(q.x, q.z).some(k => k !== c && Math.hypot(k[0] - q.x, k[1] - q.z) < k[2] + .35)) && !units.some(o => o !== u && o.hide && !o.dead && flat(o.hide.p, q) < 1.1)) { best = d; p = q; } }
  u.hideNext = time + (p ? rand(12, 18) : 1.5); if (!p) return false; u.hide = { p, foe, at: time, till: time + (u.gun || u.type === 'archer' ? rand(3.5, 5.5) : rand(2, 3.2)), slid: false }; shout(u, 'hide', .4); return true;
}
function underFire(u, src) { if (u.friend || u.hero || u.puppet || u.flee > 0) return; if (Math.random() < .45 && takeCover(u, src) || !onFoot(u) || u.slideNext > time || u.boss || u.perch || u.guard || holding(u) || Math.random() > .3) return; slip(u, u.pos.clone().add(fwd(u.yaw + PI / 2 * (Math.random() < .5 ? 1 : -1) * .8, 5))); }
function hideOn(u, e, ranged, dt) { // run there, slide in, duck, and pop up to shoot
  const h = u.hide, d = flat(h.p, u.pos); if (time > h.till || h.foe.dead || d > .8 && time - h.at > 4) { u.hide = u.bag = null; return false; } u.bag = h.p;
  if (d > .8) { if (d > 2.8 && d < 6.5 && !h.slid) { h.slid = true; slip(u, h.p); } steer(u, h.p, .3, 1.3, null, null, dt); return true; }
  const up = ranged && (time + u.id * .7) % 2.8 > 1.4 && !(u.reload > 0) || u.burst > 0 || !!u.atk; u.duck = up ? 0 : time + .2; if (up && e) { u.aim = e.pos.clone(); u.aim.y += e.m.tank ? 1 : e.type === 'horse' && !isGun(e) ? 1.8 : middle(e); attack(u); } steer(u, h.p, .35, .6, (e || h.foe).pos, null, dt); return true;
}
const lift = u => !u.hero && u.hide && flat(u.hide.p, u.pos) < 1 ? .5 : 0;
function think(u, dt) {
  const gun = u.gun && (u.armed || !u.m.sword), ranged = u.type === 'archer' || u.type === 'cannon' || gun, own = forts[u.team], theirs = want(u.team), carrying = holding(u) || !!u.load; let goal, stop = .7, face = null, sp = 1, side = null; if (botThink(u, dt)) return; u.block = false; u.crouch = lerp(u.crouch || 0, u.duck > time ? 1 : 0, Math.min(1, dt * 9)); if (u.burst > 0 && !(u.reload > 0) && (u.burstT -= dt) <= 0 && u.aim) { u.burst--; u.burstT = .11; fire(u); }
  if (u.perch) return watchTower(u, dt); const run = goalRun(u); if (run) { u.slide = u.hide = u.bag = null; u.low = 0; return steer(u, run, .8, 1.3, null, null, dt); }
  if (u.slide) { u.duck = time + .15; const d = u.slide.d; slideOn(u, V(), false, dt); if (!u.slide) u.low = 0; u.yaw = turn(u.yaw, Math.atan2(d.x, d.z), dt * 10); return; }
  if (!u.nerve && !u.elite && !u.boss && !carrying && u.type !== 'cannon' && u.hp < u.max * .36) { u.nerve = true; if (Math.random() < .75 - u.brave * .5) { u.flee = rand(5, 9); u.atk = null; shout(u, 'run'); } } // low health: some run, brave ones stay
  if (u.flee > 0) { u.flee -= dt; goal = W(own, u.lane, zone(u.pos) === u.team ? -20 : -9); const near = units.some(e => foe(u, e) && !e.dead && flat(e.pos, u.pos) < 8); if (!near) u.hp = Math.min(u.max, u.hp + 8 * dt); if (u.hp > u.max * .7 || u.flee <= 0) { u.flee = 0; if (u.hp > u.max * .55) u.nerve = false; shout(u, 'back'); } return steer(u, goal, 1, 1.25, null, null, dt); }
  u.scan = (u.scan || 0) - dt; const see = u.type === 'cannon' ? 38 : gun ? 30 : ranged ? 24 : u.guard ? 15 : 10;
  if (u.scan <= 0 || !u.tgt || u.tgt.dead) { const big = u.type === 'cannon', had = u.tgt; u.scan = big ? rand(2.5, 4) : rand(.3, .6); let best = big ? 99 : ranged ? see + 20 : see; u.tgt = null; const mk = want(other(u.team))?.by;
    for (const e of units) { if (!foe(u, e) || e.dead || e.safe > 0 || veiled(u, e)) continue; const d = flat(e.pos, u.pos); if (d > see && e !== mk || e.perch && !ranged) continue; if (ranged ? !sees(u, e, u.hide ? 1.75 : 1.45) : !canReach(u, e.pos) || place3(e.pos) !== place3(u.pos) && d > 6 && e !== mk) continue;
      const crowd = units.filter(o => o !== u && o.team === u.team && o.tgt === e && !o.dead && (!big || o.type === 'cannon')).length, s = e === mk ? d * .3 - 5 : big ? d * .2 + rand(0, 14) + crowd * 14 + spared(u, e) : d + crowd * (ranged ? 5 : 2.4) - (e === had && ranged ? 3 : 0); // they share you out: tanks pick anybody in sight, the others don't all shoot at the same one
      if (s < best) { best = s; u.tgt = e; } } if (u.tgt && u.guard) shout(u, 'guard', .06); if (big) noteAim(u); }
  if (carrying) { goal = objective(u); sp = .78; u.tgt = null; return steer(u, goal, .3, sp, null, null, dt); }
  if (!u.armed && !ranged) { const b = blades.filter(b => b.down && b.era === u.era && Math.abs(b.m.position.y - u.pos.y) < 2 && flat(b.m.position, u.pos) < 8 && zone(b.m.position) === zone(u.pos))[0]; if (b) return steer(u, b.m.position.clone().setY(0), .1, 1.15, null, null, dt); }
  const grabbable = theirs && theirs.st !== 'held' && u.type === 'soldier' && theirs.pos.distanceTo(u.pos) < 3.4;
  if (grabbable && !(u.tgt && flat(u.tgt.pos, u.pos) < (gun ? 6 : 2.2))) { u.grab += dt; if (u.grab > 1.6) return takeKing(u); return steer(u, theirs.pos, 2.2, 1, theirs.pos, null, dt); }
  const e = u.tgt; if (u.hide && hideOn(u, e, ranged, dt)) return;
  if (e) { const d = flat(e.pos, u.pos); face = e.pos;
    if (gun) { u.aim = e.pos.clone(); u.aim.y += e.m.tank ? 1 : middle(e); const best = u.type === 'cannon' ? 26 : u.type === 'horse' ? 9 : u.guard ? 9 : 13 + Math.abs(u.lane) * .8;
      if (u.type === 'horse') { u.pass = (u.pass || 0) - dt; if (d < 4) u.pass = 1.6; goal = u.pass > 0 ? u.pos.clone().add(fwd(u.hull ?? u.yaw, 9)) : e.pos; stop = 1; attack(u); return steer(u, goal, stop, 1, e.pos, null, dt); }
      goal = e.pos; stop = best; attack(u); u.sideT -= dt; if (u.sideT < 0) { u.sideT = rand(1, 2.6); if (Math.random() < .5) u.side *= -1; if (Math.random() < .35 && u.type === 'soldier') u.duck = time + rand(1, 2.2); u.bag = null; if (d > 7 && Math.abs(u.pos.z) < G) { let q = 9; for (const c of covers) { const p = V(c[0], 0, c[1]), b = p.clone().add(p.clone().sub(e.pos).setY(0).normalize().multiplyScalar(1.5)), l = flat(b, u.pos); if (l < q && flat(b, e.pos) < 26) { q = l; u.bag = b; } } if (Math.random() < .25) takeCover(u, e); } } // look for sandbags to hide behind
      if (u.bag && u.type === 'soldier') { goal = u.bag; stop = .5; if (flat(u.bag, u.pos) < .8) u.duck = Math.max(u.duck || 0, u.burst > 0 ? 0 : time + .2); } else if (d < stop && !(u.duck > time) && u.type !== 'cannon') { side = u.side; sp = .55; if (d < 5) { goal = u.pos.clone().multiplyScalar(2).sub(e.pos); stop = .1; } } }
    else if (ranged) { goal = e.pos; stop = see * .7; if (d < stop + 1) { u.aim = e.pos.clone(); u.aim.y += e.type === 'horse' ? 1.8 : 1.1; attack(u); } if (u.type === 'archer' && d > 7 && (u.sideT -= dt) < 0) { u.sideT = rand(1, 2.6); if (Math.random() < .4) takeCover(u, e); } if (u.type === 'archer' && d < 6) { goal = u.pos.clone().multiplyScalar(2).sub(e.pos); stop = .1; face = e.pos; sp = .8; } }
    else if (u.type === 'horse') { u.pass = (u.pass || 0) - dt; if (u.pass > 0) { goal = u.pos.clone().add(fwd(u.yaw, 8)); face = null; } else { goal = e.pos; stop = 1; if (d < 3) { attack(u); u.pass = 1.1; } } } // ride through, then turn round
    else { goal = e.pos; stop = 1.7; if (d > 4 && d < 6.5 && !u.boss && !(u.slideNext > time) && Math.random() < dt * .6) { slip(u, e.pos); if (u.slide) return; } u.sideT -= dt; if (u.sideT < 0) { u.sideT = rand(.6, 1.8); if (Math.random() < .5) u.side *= -1; }
      const danger = e.atk && !e.atk.done && d < 3.3 && fwd(e.yaw).dot(u.pos.clone().sub(e.pos).setY(0).normalize()) > .5; u.guardT -= dt;
      if (danger && !u.atk && !(u.react > time)) { u.react = time + rand(.5, 1.1) * lv(u).wait; if (Math.random() < skill(u) + lv(u).block) { if (u.armed && Math.random() < .65) u.guardT = rand(.35, .8); else u.push.add(u.pos.clone().sub(e.pos).setY(0).normalize().multiplyScalar(7)).add(fwd(u.yaw + PI / 2, u.side * 4)); } }
      if (u.guardT > 0 && !u.atk) { u.block = true; sp = .35; } else if (u.cd <= 0) { if (d < 2.25) attack(u); } else if (d < 3.6) { side = u.side; stop = 2.3; sp = .6; if (d < 1.9) { goal = u.pos.clone().multiplyScalar(2).sub(e.pos); stop = .1; } } } // wait for an opening, circling
    if (gs && ranged && u.type !== 'cannon' && !u.guard && bold(u) < .7 && d > 5) { goal = goalAim(u); stop = 1.2; side = null; sp = .85; } // on the maps with a goal they shoot on the way instead of standing still
  } else { goal = objective(u); const f = forts[other(u.team)], L = loc(f, u.pos), gem = gemNear(u, gun ? 14 : ranged ? 13 : 3);
    if (gem) { u.aim = gem.p.clone().setY(gem.p.y + 1.6); face = gem.p; stop = gun ? 11 : ranged ? 11 : 1.9; goal = gem.p.clone(); if (flat(gem.p, u.pos) < stop + 1.2) attack(u); }
    else if (kingMap() && !f.open && zone(u.pos) === 'field' && L.z < (u.type === 'cannon' ? (gun ? 30 : 72) : gun ? 20 : ranged ? 17 : 2) && !u.guard && (u.team === 'them' || order === 'attack' || L.z < 4)) { u.aim = W(f, u.lane * .3, 0).setY(3); face = W(f, L.x, 0); goal = u.type === 'cannon' || gun ? goal : u.pos; stop = u.type === 'cannon' || gun ? 1 : 99; attack(u); shout(u, 'gate', .004); } else if (flat(goal, u.pos) < 1) face = u.guard ? W(own, 0, u.pos.y > 3 ? -40 : 0) : null; }
  steer(u, goal, stop, sp, face, side, dt);
}
function watchTower(u, dt) { // a sniper on the castle: pick someone in sight, take aim, shoot
  u.vel.set(0, 0, 0); u.scan = (u.scan || 0) - dt; if (u.scan <= 0 || u.tgt?.dead) { u.scan = rand(.7, 1.3); let best = 199; u.tgt = null; for (const e of units) { if (!foe(u, e) || e.dead || e.safe > 0 || veiled(u, e) || flat(e.pos, u.pos) > 85) continue; const d = flat(e.pos, u.pos) * (e === want(other(u.team))?.by ? .3 : 1) + rand(0, 12) + spared(u, e) + units.filter(o => o !== u && o.team === u.team && o.perch && o.tgt === e && !o.dead).length * 25; if (d < best && sees(u, e)) { best = d; u.tgt = e; } } noteAim(u); }
  const e = u.tgt; if (!e) return; u.yaw = turn(u.yaw, Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z), dt * 5); if (!u.atk || u.atk.t < 1.2) { u.aim = e.pos.clone(); u.aim.y += middle(e); } attack(u); // aim locks just before the shot, so keep moving
}
function steer(u, goal, stop, sp, face, side, dt) {
  const w = way(u, goal), through = place3(u.pos) !== place3(goal), d = w.sub(u.pos).setY(0), L = d.length(), go = (L > stop || through || flat(w, goal) > .5 && flat(goal, u.pos) > stop) && !(u.atk && u.type !== 'horse'); if (L > .01) d.divideScalar(L);
  const dir = go ? d.clone() : V(); if (side && !through && !u.atk) dir.add(V(d.z, 0, -d.x).multiplyScalar(side)); if (dir.lengthSq() > 1) dir.normalize();
  if (dir.lengthSq() > .01) { for (const o of units) if (o !== u && !o.dead && o.team === u.team && flat(o.pos, u.pos) < 1.7) dir.addScaledVector(u.pos.clone().sub(o.pos).setY(0).normalize(), .35); // give friends room, step round props
    for (const t in forts) if (zone(u.pos) === t) { const q = loc(forts[t], u.pos); for (const [a, b, r] of forts[t].props) if (Math.hypot(q.x - a, q.z - b) < r + 1.1) { const o = W(forts[t], a, b), v = u.pos.clone().sub(o).setY(0).normalize(); dir.addScaledVector(V(v.z, 0, -v.x).multiplyScalar(Math.sign(v.z * d.x - v.x * d.z) || 1), .7); } } }
  if (dir.lengthSq() > .01 && Math.abs(u.pos.z) < G) for (const [a, b, r] of coversBy(u.pos.x, u.pos.z)) if (Math.hypot(u.pos.x - a, u.pos.z - b) < r + 1.2 && !(u.bag && flat(u.bag, u.pos) < 1.6)) { const v = V(u.pos.x - a, 0, u.pos.z - b).normalize(); dir.addScaledVector(V(v.z, 0, -v.x).multiplyScalar(Math.sign(v.z * d.x - v.x * d.z) || 1), .8); }
  // wants to walk but goes nowhere (a wall of boxes right ahead): step sideways for a moment, the other way each time
  u.stuckT = go && u.lastAt && flat(u.lastAt, u.pos) < dt * .4 ? (u.stuckT || 0) + dt : 0; (u.lastAt ||= V()).copy(u.pos); if (u.stuckT > .6) { u.stuckT = 0; u.asideS = -(u.asideS || u.side || 1); u.aside = time + rand(.7, 1.5); u.bag = null; }
  if (go && u.aside > time) dir.set(d.z * u.asideS - d.x * .25, 0, -d.x * u.asideS - d.z * .25);
  u.vel.lerp(dir.multiplyScalar(u.speed * sp * (u.crouch > .5 ? .4 : 1)), Math.min(1, dt * 7 * grip2())); const look = face && (!through || u.gun) ? face.clone().sub(u.pos) : u.vel; if (look.x * look.x + look.z * look.z > .05) u.yaw = turn(u.yaw, Math.atan2(look.x, look.z), dt * (swinging(u) ? .5 : 8));
}

// ---------- you ----------
function use(u, dt) { // everything the E key can do
  const k = want('us'), tap = input.useTap; input.useTap = false; prompt = ''; grabBar = 0; const E = touch ? 'Use' : 'E', mod = isGun(u);
  if (!holding(u) && dragonUse(u, tap)) return; if (holding(u)) { if (time % 9 < 3) prompt = E + ': put the king down'; if (tap) dropKing(k); return; }
  if (u.perch) { if (time - u.since < 6) prompt = E + ': climb down'; if (tap) { const t = u.perch.t; u.perch = null; u.pos.copy(W(forts.us, t[0] > 0 ? 9 : -9, -5.2)); u.since = time; } return; }
  if (k && k.st !== 'held' && k.pos.distanceTo(u.pos) < 4) { if (u.type === 'cannon' || u.type === 'horse') prompt = 'Get off first'; else { prompt = 'Hold ' + E + ' to grab the king'; if (keys.KeyE || input.use) { u.grab += dt; grabBar = u.grab / 1.3; if (u.grab >= 1.3) takeKing(u); } else u.grab = 0; return; } }
  if (u.type === 'horse' || u.type === 'cannon') { if (time - u.since < 5 || loc(forts.them, u.pos).z < -22 || loc(forts.us, u.pos).z < -22) prompt = E + (mod && !u.bike ? ': get out' : u.type === 'horse' ? ': get off' : ': leave the ' + (AGES[u.look] || AGES.old).gun); if (tap) { const { pos, yaw, anchor, era, look } = u, type = kindOf(u), h = u.hull ?? yaw; u.era = eraOf('us'); u.look = lookFor(u.era); setType(u, 'soldier'); addMount(type, pos, h, anchor, u.team, era, look); const o = u.pos.clone(); u.pos.addScaledVector(fwd(h + PI / 2), mod ? 2.3 : 1.6); collide(u.pos, o, .5, 'us'); } return; }
  const near = (list, r) => list.filter(x => flat(x.pos, u.pos) < r).sort((a, b) => flat(a.pos, u.pos) - flat(b.pos, u.pos))[0], x = near(mounts, 3.4), crew = near(duel() ? [] : units.filter(o => o.team === 'us' && !o.hero && !o.dead && (o.type === 'cannon' || o.m.jeep)), 3.4), L = loc(forts.us, u.pos), name = (t, l) => (AGES[l] || AGES.old)[{ bike: 'bike', horse: 'ride' }[t] || 'gun'];
  if (x) { prompt = E + (x.era === 'mod' && x.type !== 'bike' ? ': drive this ' : x.type !== 'cannon' ? ': ride this ' : ': use this ') + name(x.type, x.look); if (tap) { u.pos.copy(x.pos); camYaw = u.yaw = u.hull = x.yaw; u.era = x.era; u.look = x.look; setType(u, x.type); if (x.anchor) u.anchor = x.anchor; drop(mounts, x); play('clang'); say(name(x.type, x.look)[0].toUpperCase() + name(x.type, x.look).slice(1) + ': ' + (armOf(u).tip || edgeText(kindOf(u))), 2.4); } }
  else if (crew) { prompt = E + ': take over this ' + name(kindOf(crew), crew.look); if (tap) { const a = crew.anchor, p = crew.pos.clone(), t = kindOf(crew), h = crew.hull ?? crew.yaw; camYaw = crew.yaw; setType(crew, 'soldier'); crew.pos.add(fwd(h + PI / 2, 2.2)); u.pos.copy(p); u.hull = h; u.era = crew.era; u.look = crew.look; setType(u, t); if (a) u.anchor = a; } }
  else if (mod && L.z < -3 && L.z > -7 && Math.abs(Math.abs(L.x) - 9) < 1.8) { prompt = E + ': climb the tower with a sniper'; if (tap) { setType(u, 'archer'); if (!takePerch(u)) say('The towers are full', 1); camYaw = PI; } }
}
const healing = u => u.type === 'soldier' ? 8 : 4; // HP a second when nobody has hit you for a while
function control(u, dt) {
  if (racing()) return ride(u, dt); if (riding(u)) return flyDragon(u, dt);
  if (on(u, 'ice') || blind(u)) { u.vel.set(0, 0, 0); input.useTap = false; ads = 0; return; } const quick = on(u, 'fast'); if (quick) { u.cd -= dt; if (u.reload > 0) u.reload = Math.max(.001, u.reload - dt); }
  let x = input.x + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = input.y + (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; }
  const has = holding(u), aiming = input.block && u.gun && (u.armed || !u.m.sword) && !has && u.type !== 'cannon' && !(u.reload > 0), run0 = keys.ShiftLeft || keys.ShiftRight || (touch && L > .9), low = u.low = has || u.type === 'horse' || u.type === 'cannon' ? 0 : u.low || 0, run = low ? [1, .5, .24][low] : run0 ? 1.4 : 1; u.hides = low && !u.slide && !!nearCover(u); const peek = u.hides && (aiming || input.atk && (u.gun || u.type === 'archer')); u.crouch = lerp(u.crouch || 0, low === 1 && !peek ? 1 : 0, Math.min(1, dt * 10)); u.prone = lerp(u.prone || 0, low === 2 && !peek ? 1 : 0, Math.min(1, dt * 7)); u.peek = lerp(u.peek || 0, peek ? 1 : 0, Math.min(1, dt * 12)); ads = lerp(ads, aiming ? 1 : 0, Math.min(1, dt * 14)); u.block = input.block && !u.gun && !u.tool && u.type === 'soldier' && !has && !u.atk;
  const sp = u.speed * (quick ? 1.7 : 1) * (u.block ? .45 : u.type === 'cannon' ? 1 : aiming ? Math.min(.5, run) : u.gun && input.atk ? Math.min(1, run) : run) * (has ? .74 : u.load ? .88 : 1), d = fwd(camYaw, y).add(V(-Math.cos(camYaw) * x, 0, Math.sin(camYaw) * x)); u.vel.lerp(d.multiplyScalar(sp), Math.min(1, dt * (u.bike ? 6 : u.type === 'horse' ? 3.5 : 11) * (u.onGround ? grip2() : 1))); if (u.slide) slideOn(u, d, run0, dt); u.yaw = u.type === 'cannon' ? turn(u.yaw, camYaw, dt * 9) : camYaw;
  if ((input.atk || input.tap > time) && !u.block) { attack(u); if (u.atk && u.atk.t === 0 || u.cd > 0) input.tap = 0; } if ((input.jump || keys.Space) && low) { u.low = 0; u.upT = time + .3; } else if ((input.jump || keys.Space) && u.onGround && u.type !== 'cannon' && !u.perch && !(u.upT > time) && pace(u)) { u.vy = 8; u.pos.y += .02; u.onGround = false; } climb(u, y, dt);
  u.calmT += dt; if (u.calmT > 6 && !guest()) u.hp = Math.min(u.max, u.hp + healing(u) * dt); use(u, dt);
  if (u.type === 'horse' && u.spd > (crazy() ? 8 : 9)) for (const e of units) if (foe(u, e) && !e.dead && !(e.tram > time) && flat(e.pos, u.pos) < 1.9 && fwd(u.yaw).dot(e.pos.clone().sub(u.pos)) > 0) { e.tram = time + 1; const A = armOf(u); damage(e, (u.bike ? 10 : 24) * might(u) * (A.tram || 1), u, { kb: 13 * (A.kb || 1), punch: 1 }); }
  for (const p of [...potions]) if (p.m.position.distanceTo(u.pos) < 1.7 && u.hp < u.max) { drop(potions, p); heal(u); if (guest()) netSend('p'); }
}
function playCard(i) {
  const c = CARDS[i]; if (!c || rule().bare || state !== 'play' || !player || one() && c.k === 'cannon') return; if (one() && c.k !== 'heal' || c.k === 'bike') { // no soldiers here: the card changes what you are yourself. The bike is always for you
    if (holding(player)) return say('Put the king down first', 1.2);
    if (player.dead) return say('Wait until you are back', 1); if (kindOf(player) === c.k && !player.tool) return say('You already have this', 1); if (supplies < c.cost) return say('Not enough supplies yet', .9); supplies -= c.cost; myTool = 0; ads = 0; player.low = 0; player.slide = null; if (player.perch) { const t = player.perch.t; player.pos.copy(W(forts.us, t[0] > 0 ? 9 : -9, -5.2)); } if (!one()) { player.era = eraOf('us'); player.look = lookFor(player.era); } setType(player, c.k); if (c.k !== 'horse' && c.k !== 'bike') myKit = c.k; play('clang'); return say(kit()[c.k].name + ': ' + edgeText(c.k), 2.2); }
  if (supplies < c.cost) return say('Not enough supplies yet', .9); if (c.k === 'heal' && (player.dead || player.hp >= player.max)) return say(player.dead ? 'Wait until you are back' : 'You are already at full health', 1); if (c.k !== 'heal' && alive('us').length > (duel() ? 15 : 17)) return say('Your army is full', 1);
  supplies -= c.cost; if (guest()) { netSend('c', i); if (c.k === 'heal') heal(player); else play('drum'); } else if (c.k === 'heal') heal(player); else { const u = spawn('us', c.k, c.k === 'cannon' ? { at: W(forts.us, rand(-8, 8), 5) } : {}); smoke(u.pos.clone().setY(.6), 6, .6); play('drum'); }
}
function setOrder(o) { if (one()) return; order = o; if (vs) vs.lead.us = null; if (state !== 'play') return; say(ORDERS[o], 1.2); play('horn'); }
function move(u, dt) {
  if (riding(u)) return;
  const old = u.pos.clone(), big = u.type === 'horse' || u.type === 'cannon'; u.pos.addScaledVector(u.vel, dt * pace(u)).addScaledVector(u.push, dt); u.push.multiplyScalar(Math.exp(-dt * 7)); u.spd = Math.hypot(u.vel.x, u.vel.z);
  if (u.perch) { const p = u.perch, dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz), m = p.r - .5; if (d > m) { u.pos.x = p.x + dx / d * m; u.pos.z = p.z + dz / d * m; } u.pos.y = p.y; return; }
  for (const o of units) if (o !== u && !o.dead && Math.abs(o.pos.y - u.pos.y) < 2) { const dx = u.pos.x - o.pos.x, dz = u.pos.z - o.pos.z, r = u.c.r + o.c.r + (u.hero || o.hero ? .4 : 0), d = Math.hypot(dx, dz); if (d < r && d > .001) { const k = (r - d) / d * (u.m.tank ? .05 : u.hero ? .2 : .5); u.pos.x += dx * k; u.pos.z += dz * k; } }
  if (u.anchor) { const d = flat(u.pos, u.anchor); if (d > CANNON_ROOM) { u.pos.x = u.anchor.x + (u.pos.x - u.anchor.x) * CANNON_ROOM / d; u.pos.z = u.anchor.z + (u.pos.z - u.anchor.z) * CANNON_ROOM / d; } }
  collide(u.pos, old, u.c.r, u.team, big, climber(u)); if (holes && !u.hero && u.onGround && u.push.lengthSq() < 9 && deep(u.pos) && !deep(old)) { const a = V(old.x, 0, u.pos.z), b = V(u.pos.x, 0, old.z); if (!deep(a)) u.pos.x = old.x; else if (!deep(b)) u.pos.z = old.z; else { u.pos.x = old.x; u.pos.z = old.z; } } const h = climber(u) ? Math.max(ground(u.pos), roofAt(u)) : ground(u.pos), drop = MAP.grav || 22; // soldiers don't step into pits, but they can be knocked in; // stairs, floors, jumping and falling
  if (u.vy > 0 || u.pos.y > h + (u.onGround ? .8 : .01)) { u.onGround = false; u.vy -= drop * dt; u.pos.y += u.vy * dt; if (u.pos.y <= h) { u.pos.y = h; u.vy = 0; u.onGround = true; } } else { u.pos.y = h; u.vy = 0; u.onGround = true; }
}

// ---------- posing ----------
function pose(u, dt) {
  const m = u.m, r = u.root; r.position.copy(u.pos); if (m.tank || m.jeep) { u.hull ??= u.yaw; if (u.spd > .5) { let h = Math.atan2(u.vel.x, u.vel.z); if (Math.cos(h - u.hull) < -.3) h += PI; u.hull = turn(u.hull, h, dt * (m.tank ? 3 : m.bike ? 10 : 6)); } r.rotation.y = u.hull; if (m.turret) m.turret.rotation.y = u.yaw - u.hull; else u.rider.rotation.y = u.yaw - u.hull; } else r.rotation.y = u.yaw;
  if (u.dead) { u.dt += dt; const k = Math.min(1, u.dt / .45), a = fwd(u.yaw).dot(u.fall) > 0 ? 1 : -1; u.rider.rotation.x = a * k * k * 1.5; u.rider.position.y = lerp(u.rider.position.y, .25, k); if (m.horse) { m.horse.rotation.z = k * 1.45; m.horse.position.y = k * .4; } if (u.pos.y > ground(u.pos) + .1) { u.vy = (u.vy || 0) - 22 * dt; u.pos.y = Math.max(ground(u.pos), u.pos.y + Math.min(0, u.vy) * dt); } if (u.dt > 1.8) r.position.y = u.pos.y - (u.dt - 1.8) * 1.2; return; }
  const s = Math.min(1, u.spd / 3), legs = u.type !== 'horse' && !m.tank, seat = m.jeep || m.tank; u.walk += dt * (legs ? 3 + u.spd * 1.7 : 4 + u.spd * 1.1) * (s > .05 ? 1 : 0); const w = Math.sin(u.walk) * s;
  if (seat) { m.legR.rotation.x = m.legL.rotation.x = m.bike ? -.95 : -1.4; if (m.bike) { m.legR.rotation.z = -.3; m.legL.rotation.z = .3; u.tilt = lerp(u.tilt || 0, clamp(Math.sin(Math.atan2(u.vel.x, u.vel.z) - u.hull) * u.spd * .08, -.45, .45), Math.min(1, dt * 8)); m.jeep.rotation.z = -u.tilt; if (!u.dead) u.rider.rotation.z = -u.tilt; } if (m.tyres) m.tyres.forEach(t => t.rotation.x += u.spd * dt * 2.4); }
  else if (legs) { m.legR.rotation.x = w * .85; m.legL.rotation.x = -w * .85; u.rider.position.y = Math.abs(Math.cos(u.walk)) * .07 * s - (u.crouch || 0) * .22; if (u.crouch > .1) { m.legR.rotation.x = lerp(m.legR.rotation.x, -1.3, u.crouch); m.legL.rotation.x = lerp(m.legL.rotation.x, .7, u.crouch); } if (u.prone > .01 || u.flat) { const k = u.flat = u.prone > .01 ? u.prone : 0; u.rider.rotation.x = 1.4 * k; u.rider.position.y = lerp(u.rider.position.y, .28, k); u.rider.position.z = -.9 * k; } u.lean = lerp(u.lean || 0, u.crouch > .4 && u.spd > u.speed * 1.5 ? 1 : 0, Math.min(1, dt * 14)); if (u.lean > .02) { const k = u.lean; u.rider.rotation.x = -.75 * k; u.rider.position.y = lerp(u.rider.position.y, -.42, k); m.legR.rotation.x = lerp(m.legR.rotation.x, -.8, k); m.legL.rotation.x = lerp(m.legL.rotation.x, -.35, k); u.leant = true; } else if (u.leant) { u.leant = false; u.rider.rotation.x = 0; } }
  else { m.legR.rotation.set(-1.15, 0, -.5); m.legL.rotation.set(-1.15, 0, .5); const g = Math.sin(u.walk * 1.4) * s; m.horse.position.y = Math.abs(g) * .16; m.horse.rotation.x = g * .06; u.rider.position.y = 1.05 + Math.abs(g) * .2; m.hoofs.forEach((h, i) => h.rotation.x = Math.sin(u.walk * 1.4 + (i > 1 ? 2.4 : 0) + (i % 2) * .5) * .8 * s); }
  const scared = u.flee > 0; m.body.rotation.set(s * (scared ? .3 : .1), 0, w * .04); m.body.scale.y = 1 + Math.sin(time * 3 + u.walk) * .012 * (1 - s);
  let ax = w * -.5 - .55, ay = 0, lx = w * .5 - .45, ly = 0;
  if (u.gun || u.tool) { ax = -1.12; ay = .12; lx = -1.35; ly = -.62; if (u.reload > 0) { lx = -1 + Math.sin(time * 14) * .25; } }
  if (!u.armed && (u.m.sword || u.look === 'zombie')) { ax = -1.2 + w * .2; lx = -1.35 - w * .2; ay = .35; ly = -.35; } if (scared) { ax = -.2 - w * 1.3; lx = -.2 + w * 1.3; } if (u.block) { lx = -1.45; ly = -.75; ax = -.9; m.body.rotation.x = .2; } if (holding(u)) { ax = lx = -2.6; } else if (u.grab > 0) { ax = lx = -1.5 + Math.sin(time * 18) * .2; }
  if (m.tank) { ax = lx = -1; u.kick = Math.max(0, (u.kick || 0) - dt * 3); m.barrel.position.z = .9 - u.kick * .5; m.barrel.rotation.x = u.hero ? -clamp(camPitch, -.15, .4) : 0; }
  else if (u.type === 'cannon') { ax = lx = -1.15; m.wheels.forEach(o => o.rotation.x += u.spd * dt * 2.2); u.kick = Math.max(0, (u.kick || 0) - dt * 3); m.barrel.position.z = -(u.kick || 0) * .4; m.barrel.rotation.x = u.hero ? -clamp(camPitch + .16, -.05, .6) : -.18; }
  if (u.type === 'archer' && !u.gun) { lx = u.atk ? -1.5 : -.6 + w * .3; ax = u.atk ? -1.5 : -.3 - w * .4; }
  if (u.atk && !(u.gun && u.type === 'archer')) { const a = u.atk, k = a.t / a.dur, h = a.hit / a.dur;
    if (u.type === 'archer' && !u.gun) ay = k < h ? -.1 - k * 1.2 : .1;
    else if (u.type !== 'cannon') { const back = clamp(k / (h * .75), 0, 1), go = clamp((k - h * .75) / (h * .9), 0, 1);
      if (!u.armed || u.gun) { const e = go < 1 ? go : 1 - (k - h) / (1 - h); if (u.combo % 2) { ax = -1.55; ay = .15; m.body.rotation.y = e * .8 - back * .2; } else { lx = -1.55; ly = -.15; m.body.rotation.y = -e * .8 + back * .2; } }
      else if (u.combo % 3 === 0) { ax = lerp(-.6, -2.9, back); ax = lerp(ax, -.35, go); m.body.rotation.x = lerp(-.15 * back, .4, go); }
      else { const q = u.combo % 3 === 1 ? 1 : -1; ax = -1.45; ay = lerp(-1.3 * q * back, 1.5 * q, go); m.body.rotation.y = lerp(-.55 * q * back, .6 * q, go); } } }
  if (u.prone > .01 && legs) { ax -= 1.35 * u.prone; lx -= 1.35 * u.prone; } const e = Math.min(1, dt * 26); m.armR.rotation.x = lerp(m.armR.rotation.x, ax, e); m.armR.rotation.y = lerp(m.armR.rotation.y, ay, e); m.armL.rotation.x = lerp(m.armL.rotation.x, lx, e); m.armL.rotation.y = lerp(m.armL.rotation.y, ly, e);
  if (!u.hero) { const white = u.flash > 0; if (white !== u.white) { u.white = white; m.solid.forEach(o => o.material = white ? flashMat : mat); } }
  if (u.atk?.glint && !u.atk.done) { if (!u.glint) { u.glint = new T.Sprite(glintMat); u.root.add(u.glint); u.glint.position.set(-.18, 1.4, 1); } u.glint.visible = true; u.glint.scale.setScalar(.25 + Math.abs(Math.sin(u.atk.t * 9)) * (.4 + u.atk.t)); } else if (u.glint) u.glint.visible = false;
  u.bar.visible = !u.hero && !u.dead && u.hp < u.max; if (u.bar.visible) { u.bar.position.copy(u.pos).y += u.type === 'horse' ? 3.75 : m.tank ? 3.6 : 2.65; u.bar.quaternion.copy(camera.quaternion); u.bar.scale.setScalar(clamp(u.pos.distanceTo(camera.position) / 9, .34, 1.3)); const h = Math.max(.01, u.hp / u.max); u.fill.scale.x = h; u.fill.position.x = (h - 1) / 2; }
}
// your own hands: each frame picks a target place for sword, shield, bow or fists and glides to it
let hv = hands.v, wearing = 'old'; const handSets = { old: hands.v }, place = (o, x, y, z, a, b, c, e) => { o.position.lerp(V(x, y, z), e); o.rotation.set(lerp(o.rotation.x, a, e), lerp(o.rotation.y, b, e), lerp(o.rotation.z, c, e)); };
function sizeHands() { hv.sword.scale.setScalar(.66); hv.shield.scale.setScalar(.66); hv.bow.scale.setScalar(.6); hv.arrow.scale.setScalar(.7); hv.fistL.scale.setScalar(.9); hv.fistR.scale.setScalar(.9); hv.m16.scale.setScalar(.95); hv.sniper.scale.setScalar(.9); hv.sword.position.set(.6, -1.5, -1.3); hv.shield.position.set(-.7, -1.6, -1.2); }
sizeHands(); function wear(look) { for (const k in hv) hv[k].visible = false; wearing = look; const own = HANDS[look] ? look : 'old'; if (handSets[own]) hv = handSets[own]; else { hv = handSets[own] = makeHands(own, hands.scene).v; sizeHands(); } } // your arms fit your evolution
function updateHands(dt) {
  if (player && player.look !== wearing) wear(player.look); if (toolHands(dt)) return;
  const u = player, on = state === 'play' && u && !u.dead && u.type !== 'cannon', has = on && holding(u), mod = on && u.gun, sw = on && (mod ? u.type !== 'horse' && !u.armed : u.type !== 'archer'); hv.m16.visible = !!mod && u.type === 'soldier' && u.armed; hv.sniper.visible = !!mod && u.type === 'archer' && ads < .75; kick = Math.max(0, kick - dt * 7); hv.sword.scale.setScalar(camera.aspect < 1 ? .5 : .66); hv.shield.scale.setScalar(camera.aspect < 1 ? .46 : .66); hv.sword.visible = sw && u.armed && !mod; hv.fistR.visible = sw && !u.armed; hv.fistL.visible = sw && !u.armed && !has; hv.shield.visible = on && !mod && u.type === 'soldier' && u.armed && !has; hv.bow.visible = on && !mod && u.type === 'archer'; if (!on) { hv.arrow.visible = false; return; }
  swayX = lerp(swayX, 0, dt * 9); swayY = lerp(swayY, 0, dt * 9); const s = Math.min(1, u.spd / 5), bx = Math.sin(u.walk) * .022 * s + swayX, by = -Math.abs(Math.cos(u.walk)) * .03 * s + swayY + Math.sin(time * 1.8) * .005, narrow = clamp(camera.aspect / 1.6, .42, 1), e = Math.min(1, dt * 24); if (mod) for (const n of ['m16', 'sniper']) { const g = hv[n], re = u.reload > 0 ? Math.sin(clamp(u.reload / u.gun[4], 0, 1) * PI) : 0, a = ads; if (!g.visible) continue; place(g, lerp(.3 * narrow, 0, a) + bx * (1 - a * .8), lerp(-.27, n === 'm16' ? -.153 : -.13, a) + by * (1 - a * .8) - re * .22, lerp(-.72, -.55, a) + kick * .07, kick * .05 - re * .5, lerp(.05, 0, a), re * .5, Math.min(1, dt * 28)); g.flash.visible = u.muzzle > 0; g.flash.rotation.y = rand(0, 6); } // // hands come closer together on a phone
  let R = [.6, -.42, -1.35, -.3, -.1, .36], a = u.atk;
  if (u.block) R = [.72, -.62, -1.2, -.2, 0, .1];
  if (a && u.armed) { const k = a.t / a.dur, h = a.hit / a.dur, q = u.combo % 3; if (k < h * .7) R = q === 0 ? [.4, -.05, -1.05, .75, 0, .1] : q === 1 ? [.95, -.2, -1.2, -.2, .2, -.75] : [-.45, -.25, -1.2, -.3, -.2, 1.5]; else if (k < .8) R = q === 0 ? [.15, -.5, -1.5, -1.45, 0, .1] : q === 1 ? [-.35, -.42, -1.35, -.85, 0, 1.75] : [.95, -.4, -1.3, -.75, 0, -1.0]; }
  place(hv.sword, R[0] * narrow + bx, R[1] + by, R[2], R[3], R[4], R[5], a ? Math.min(1, dt * 30) : e * .5);
  const B = u.block ? [-.12, -.3, -1.05, 0, .1, 0] : [-.62, -.56, -1.3, -.12, .3, .1]; place(hv.shield, B[0] * (u.block ? 1 : narrow) + bx, B[1] + by, B[2], B[3], B[4], B[5], e * .7);
  const p = a && !u.armed ? Math.sin(clamp(a.t / a.dur, 0, 1) * PI) : 0, l = u.combo % 2 === 0; place(hv.fistR, (.42 - (l ? 0 : p * .3)) * narrow + bx, -.42 + by + (l ? 0 : p * .2), -1.05 - (l ? 0 : p * .75), -.2, 0, .1, 1); place(hv.fistL, (-.42 + (l ? p * .3 : 0)) * narrow + bx, -.42 + by + (l ? p * .2 : 0), -1.05 - (l ? p * .75 : 0), -.2, 0, -.1, 1);
  const ready = u.cd <= .15, pull = a && a.t < a.hit ? .3 : 0; place(hv.bow, .3 * narrow + bx, -.24 + by, -1.15, 0, .12, -.3, e); hv.arrow.visible = hv.bow.visible && !mod && (ready || a && a.t < a.hit); hv.arrow.position.copy(hv.bow.position).add(u.look === 'cave' ? V(.12, .06, .1 + pull * 1.6) : V(.05, .04, .12 + pull)); hv.arrow.rotation.set(.03, .04, 0);
}

// ---------- round flow ----------
const rideFor = type => type === 'horse' ? pick(['horse', 'bike']) : type; // a computer rider comes on a horse (or in a jeep) or on a motorcycle
function pickType(team) {
  if (duel()) { const q = Math.random(), few = (k, m) => alive(team).filter(u => u.type === k && !u.hero && !u.friend).length < m; return q < .08 && few('cannon', 1) ? 'cannon' : q < .2 && few('horse', 1) ? 'horse' : q < .36 && few('archer', 2) ? 'archer' : 'soldier'; }
  if (caged() && team === 'them' && armyLeft <= 6) return 'soldier';
  if (eraOf(team) === 'mod') { const r = Math.random(), n = save.round, has = (k, m) => alive(team).filter(u => u.type === k && !u.hero && !u.guard).length < m; if (team === 'them' ? r < .12 && has('cannon', n > 6 ? 2 : 1) : r < .07 && save.own.includes('cannon') && has('cannon', 1)) return 'cannon'; if (r < .24 && (team === 'them' || save.own.includes('horse')) && has('horse', 2)) return 'horse'; if (r < .42 && has('archer', team === 'them' ? Math.min(4, 1 + Math.floor(n / 4)) : 2)) return 'archer'; return 'soldier'; }
  const r = Math.random(), n = save.round;
  if (team === 'them') { if (n > 3 && r < Math.min(.16, .03 * n) && !alive('them').some(u => u.type === 'cannon')) return 'cannon'; if (n > 2 && r < .3) return 'horse'; if (n > 1 && r < .54) return 'archer'; return 'soldier'; }
  if (save.own.includes('horse') && r < .14) return 'horse'; return r < .34 ? 'archer' : 'soldier';
}
function clearField() { for (const l of [units, shots, blades, mounts, potions]) while (l.length) drop(l, l[0]); clearPowers(); clearGoal(); clearTraps(); }
function resetForts() { for (const k in forts) { const f = forts[k]; f.hp = f.max; f.open = false; f.fall = null; f.rise = rebuilt === k ? 0 : null; f.yard.visible = true; f.doors.forEach(d => { d.visible = f.rise == null; d.rotation.y = 0; }); f.pieces.forEach(p => { p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); p.visible = true; if (f.rise === 0) p.position.y = -30; }); resetKing(k); } rebuilt = null; }
function hero() {
  const f = forts.us, slot = mySlot(), inside = save.place === 'castle' && kingMap(), n = duel() ? ++vs.life : ++soloLife, far = one() && (n > 1 || isFlat(mode()) && !coop());
  player = spawn('us', one() ? 'soldier' : save.cls, { hero: true, slot, at: one() ? startsAt(slot, 'us', n === 1) : inside ? W(f, rand(-1.5, 1.5), -31) : W(f, duel() ? [0, -2, 2, -4, 4, 6][slot] : 0, save.cls === 'cannon' ? 8 : 7) }); if (one() && kitNow() !== 'soldier' && (kitNow() === 'archer' || racing())) setType(player, kitNow()); player.life = n;
  camYaw = racing() ? lastGate(tally.get(slot)).yaw : far && flat(player.pos, V()) > 2 ? Math.atan2(-player.pos.x, -player.pos.z) : PI; camPitch = player.perch ? -.16 : 0; player.yaw = camYaw; player.nades = 3; input.tap = 0; ads = 0; if (touch) input.block = false; if (myTool && !rule().bare && (player.type === 'soldier' || player.type === 'archer')) equip(player, myTool); if (inside && !player.perch) say(caged() ? 'Guard the cage!' : 'Guard our king!', 1.4);
}
// Where each castle keeps its soldiers: the yard, the hall, the landing, and royal guards (gold helmets) around the throne.
const POSTS = [[-3, -23], [3, -23], [-8, -13], [2.5, -34], [-2.5, -34], [5, -47], [-5, -47], [8, -16]], ROYAL = [[-2.6, -56.5], [2.6, -56.5], [0, -53], [-4.6, -59], [4.6, -59]];
const guards = { us: () => [3 + Math.floor(save.up.army / 2), 2], them: () => caged() ? [2, 0] : [Math.min(8, 4 + Math.floor(save.round / 2)), Math.min(5, 2 + Math.floor(save.round / 3))] };
function postGuards(t) { if (!kingMap()) return; const [n, e] = duel() ? [4, 3] : guards[t](), f = forts[t], free = p => !units.some(u => !u.dead && u.team === t && u.post && flat(u.post, p) < .5); for (const [list, max, elite] of [[POSTS, n, false], [ROYAL, e, true]]) for (const [x, z] of list.slice(0, max)) { const p = W(f, x, z); if (free(p)) { spawn(t, 'soldier', { guard: true, elite, at: p.clone(), post: p }); if (timers.posted) return; } } }
function startRound() {
  clearField(); myTool = 0; rested = {}; $('pow').hidden = $('trp').hidden = $('mps').hidden = true; dressMap(); const news = mood(!MAP.look ? save.round : LOOKS2[MAP.look].sky); forts.us.cage.visible = !!caged(); armyLeft = armyMax = caged() ? 14 + save.round * 4 : 0; resetForts(); state = 'play'; dressCards(); order = caged() ? 'defend' : 'attack'; supplies = 5; timers = { us: 1, them: 1, tower: 9, potion: 5, guard: 12 }; myKit = 'soldier'; startTally(); my.kingMap = kingMap(); startGoal(); document.body.classList.toggle('even', !kingMap()); document.body.classList.toggle('one', one()); document.body.classList.toggle('bare', !!rule().bare); document.body.classList.toggle('race', racing()); $('ol').textContent = one() ? 'You' : kingMap() ? 'Our castle' : 'Our team'; for (const id of ['title', 'shop', 'over', 'dead', 'set', 'res', 'mds']) $(id).hidden = true; $('hud').hidden = $('tools').hidden = false; $('touch').hidden = !touch; document.body.classList.toggle('touch', touch);
  startSky(); raiseBuilds(); clearDragon(); seenDr = 'x'; dragonT = opt.dra === 'on' ? rand(50, 75) : 0; hero(); if (!guest()) { if (!one()) for (let i = 0; i < 3; i++) { spawn('us', 'soldier'); spawn('them', 'soldier'); } for (const t in guards) postGuards(t); startBots(); } timers.posted = true;
  if (!kingMap()) for (let i = 0; i < 4; i++) addPotion(safeSpot()); else for (const [t, x, z] of [['us', 9, -10], ['us', -9, -10], ['them', 9, -10], ['them', -8, -46], ['us', 8, -46]]) addPotion(W(forts[t], x, z)); addPotion(safeSpot());
  say(one() ? rule().name + ': ' + rule().text : !kingMap() ? MAP.name + ': ' + MAP.text : duel() ? 'Break their gate and take their king!' : caged() ? 'They want their king back! Guard the cage!' : 'Round ' + save.round + '. ' + news, kingMap() ? 2.8 : 4.5); play('horn'); lock();
}
function revive(dt) { if (player.dead) { if (lost()) { respawn = Math.min(respawn, 0); $('dt').textContent = outText(); return; } respawn -= dt; $('dt').textContent = respawn > 0 ? 'Back in ' + Math.ceil(respawn) : 'Go!'; if (respawn <= 0) { $('dead').hidden = true; hero(); if (!vs?.menu) lock(); } } }
let lastBombed = null;
function rules(dt) {
  if (guest()) { supplies = Math.min(10, supplies + dt / 2.1); if ((timers.potion -= dt) < 0) { timers.potion = 16; if (potions.length < 7) addPotion(safeSpot()); } return revive(dt); }
  const mod = modern(), more = MAP.size ? 2 : 0, cap = one() ? { them: 0, us: 0 } : duel() ? { them: 6 + more, us: 6 + more } : { them: Math.min(mod ? 11 : 13, 4 + save.round) + (caged() ? 1 : 0), us: (mod ? 5 : 3) + save.up.army + Math.ceil(heroTeam().length / 2) }; const L = BOT_LV[botLevel()], slower = t => t === 'them' && !duel() ? L.wait : 1; if (!one() && !duel()) cap.them = Math.max(2, cap.them + L.more); supplies = Math.min(10, supplies + dt / 2.1);
  for (const t of ['us', 'them']) { timers[t] -= dt; if (timers[t] <= 0) { timers[t] = (t === 'them' && !duel() ? Math.max(1.5, 3.4 - save.round * .15) : 3) * slower(t); const n = alive(t).filter(u => !u.hero && !u.friend && !u.guard).length; if (n < cap[t] && !(caged() && t === 'them' && n >= armyLeft)) spawn(t, rideFor(pickType(t))); } }
  if (caged() && armyLeft <= 6) for (const u of alive('them')) if (u.perch) { const s = u.perch.t[0] > 0 ? 9 : -9; u.perch = null; u.pos.copy(W(forts.them, s * .6, 3)); setType(u, 'soldier'); shout(u, 'free', 1); } // the last few leave their towers and charge
  if (caged() && armyLeft <= 0) return victory('us');
  if ((timers.guard -= dt) < 0) { timers.guard = 13; for (const t in guards) if (!(forts[t].open && (t === 'them' || duel()))) postGuards(t); }
  if ((timers.potion -= dt) < 0) { timers.potion = 16; if (potions.length < 7) addPotion(safeSpot()); }
  const bombed = !arena() && save.round > 2 && (timers.tower -= dt) < 0 ? alive('us').filter(u => !u.perch && !u.boss && !on(u, 'unseen') && zone(u.pos) === 'field') : []; if (bombed.length) { timers.tower = Math.max(5, 12 - save.round * .6) * L.wait; // their castle fires at anybody in our team: run out of the ring
    const others = bombed.filter(u => u !== lastBombed), at = lastBombed = pick(others.length ? others : bombed), to = at.pos.clone().addScaledVector(at.vel, .8).setY(0); to.x = clamp(to.x, -HALF_W, HALF_W); to.z = clamp(to.z, -G + 5, G - 2); to.y = ground(to); const from = V(0, 14, -G + 2); const s = shoot(from, to, 'ball', null, 'them', from.distanceTo(to) / 1.9); play('boom', from); smoke(from, 5, 1);
    s.warn = new T.Mesh(warnG, warnMat); s.warn.position.copy(to).y += .12; scene.add(s.warn); for (const u of bombed) if (!u.hero && onFoot(u) && !holding(u) && !(u.slideNext > time) && flat(u.pos, to) < 3.5 && Math.random() < .5) slip(u, u.pos.clone().add(fwd(u.yaw + PI / 2 * u.side, 5))); }
  revive(dt);
}
function victory(team) { if (state !== 'play') return; state = team === 'us' ? 'won' : 'lost'; endT = 0; if (mode() === 'rank') ranked(team === 'us'); scoreMe(team === 'us'); if (vs) { vs.won = team; vs.menu = false; $('over').hidden = true; } const f = forts[other(team)], cap = caged(); if (!cap) { f.fall = 0; f.rise = null; f.doors.forEach(d => d.visible = false); f.cage.visible = false; } input.atk = input.block = false; ads = 0; $('dead').hidden = true; play('boom'); play('horn'); say(one() ? endText(team) : !kingMap() ? (team === 'us' ? 'We win ' : 'They win ') + MAP.name + '!' : cap ? (team === 'us' ? 'Their whole army is beaten! Their king stays here!' : 'They got their king back!') : team === 'us' ? 'You captured ' + kingName() + '! Their castle falls!' : 'They took our king! Our castle falls!', 4.5); if (player.dead === false || !player.dead) ghost(player, false); }
function finish() {
  $('set').hidden = true; if (vs) return netFinish(); if (mode()) return modeFinish();
  document.exitPointerLock?.(); $('touch').hidden = $('tools').hidden = $('hud').hidden = true; const won = state === 'won'; state = 'shop';
  const cap = caged(), more = save.up.army < 5, gift = () => { if (more) save.up.army++; else save.gold += 60; return more ? 'Your army grows for free.' : 'You get 60 more gold.'; };
  if (!kingMap()) { rebuilt = won ? 'them' : 'us'; if (won) { const g = 60 + save.round * 20; save.gold += g; save.round++; save.best = Math.max(save.best, save.round); shop('You won ' + MAP.name + '! +' + g + ' gold', 'Play it again against a stronger army, or choose another map.'); } else { const w = gift(); shop('They won ' + MAP.name, w + ' Try again, or choose another map.'); } }
  else if (won) { const g = 60 + save.round * 20; save.gold += g; save.round++; save.best = Math.max(save.best, save.round); save.captive = !cap; 
    if (!cap) { rebuilt = 'them'; shop('You captured ' + kingName() + '! +' + g + ' gold', 'He is locked in our castle, upstairs. They build their castle again and come back stronger to free him. Beat their whole army.'); } else shop('You kept ' + kingName() + '! +' + g + ' gold', 'They crown a new king who looks just like him, with a stronger castle and army. Go and capture him too.'); }
  else if (cap) { save.captive = false; const w = gift(); shop('They freed their king', 'He is back on his throne. Go and capture him again. ' + w); }
  else { rebuilt = 'us'; const w = gift(); shop('They took our king', 'We build our castle again and come back. ' + w + ' Try round ' + save.round + ' again.'); }
  store(); showStats($('sh').textContent, '');
}
const price = k => UPS[k].base + 35 * save.up[k];
function card(parent, h, img, text, foot, on, o = {}) { const b = document.createElement('button'); b.className = 'card' + (o.sel ? ' sel' : ''); b.disabled = !!o.off; if (img) { const i = new Image(); i.src = img; i.alt = ''; b.append(i); } for (const [t, s] of [['h3', h], ['span', text], ['b', foot]]) { const e = document.createElement(t); e.textContent = s; b.append(e); } if (o.edge) o.edge.forEach((s, i) => { const e = document.createElement('em'); e.className = i ? 'bad' : 'good'; e.textContent = (i ? '− ' : '+ ') + s; b.insertBefore(e, b.lastChild); }); b.onclick = on; parent.append(b); return b; }
function shop(head, sub) {
  if (head) { $('sh').textContent = head; $('ss').textContent = sub || ''; } $('purse').textContent = save.gold + ' gold'; dressHeroBtn(); $('cls').textContent = $('ups').textContent = ''; dressLevel(); $('go').textContent = (caged() ? 'Guard their king: round ' : 'Start round ') + save.round; $('shop').hidden = false; places(); $('mpb').textContent = 'Map: ' + MAP.name + ' · ' + MAP.job; document.querySelectorAll('[data-place]').forEach(b => b.hidden = !kingMap()); $('tpt').textContent = 'Traps: ' + (touch ? 'tap the trap button' : 'press B') + ' in battle to put them down'; trapCards($('tpw'), true);
  const K = kit(); $('cls').classList.add('five'); for (const k in K) { const c = K[k], own = save.own.includes(k); card($('cls'), c.name, pic(k), c.text, save.cls === k ? 'You start as this' : own ? 'Choose' : 'Unlock: ' + c.cost + ' gold', () => { if (!own) { save.gold -= c.cost; save.own.push(k); play('coin'); } save.cls = k; store(); shop(); }, { edge: EDGES[k], sel: save.cls === k, off: !own && save.gold < c.cost }); }
  for (const k in UPS) { const max = save.up[k] >= 5; card($('ups'), UPS[k].name, '', UPS[k].text, max ? 'Full' : 'Level ' + save.up[k] + ' of 5: ' + price(k) + ' gold', () => { save.gold -= price(k); save.up[k]++; play('coin'); store(); shop(); }, { off: max || save.gold < price(k) }); }
  mineCard(); $('pt').textContent = 'Powerups: ' + (touch ? 'tap the lightning button' : 'press T') + ' in battle to use them'; powerCards($('pw'), true); buildPlan();
}
function places() { document.querySelectorAll('[data-place]').forEach(b => { b.classList.toggle('sel', b.dataset.place === save.place); b.onclick = () => { save.place = b.dataset.place; places(); store(); }; }); }
const jobs = () => rule().bare ? [] : one() ? ['soldier', 'archer'] : Object.keys(kit()).filter(k => save.own.includes(k)), job = () => one() ? myKit : save.cls, setJob = k => { if (one()) myKit = k; else save.cls = k; pickDead(); }; // what you can come back as
function showDead() { const d = $('dc'); d.textContent = ''; d.classList.toggle('five', jobs().length > 4); $('dead').hidden = false; $('msg').style.opacity = msgT = 0; document.exitPointerLock?.(); $('dt').textContent = 'Back in 3'; places(); jobs().forEach((k, i) => card(d, kit()[k].name, pic(k), '', touch ? '' : 'Key ' + (i + 1), () => setJob(k), { sel: k === job() })); }
function pickDead() { myTool = 0; [...$('dc').children].forEach((b, i) => b.classList.toggle('sel', jobs()[i] === job())); }
$('go').onclick = () => { full(); initSound(); startRound(); };
$('play').onclick = () => { full(); initSound(); if (mode()) return startRound(); if (save.round > 1 || save.gold > 0) { $('title').hidden = true; state = 'shop'; shop('Welcome back', ''); } else startRound(); };
// The see-through phone buttons: [name, drawing]. Attack and aim look different for swords and for guns.
const gunNow = () => mode() === 'gun' && player ? isGun(player) : modern();
const PAD = {
  tA: () => racing() ? ['Turbo', '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'] : gunNow() ? ['Shoot', '<circle cx="12" cy="12" r="7"/><path d="M12 2v7M12 15v7M2 12h7M15 12h7"/>'] : ['Attack', '<path d="M20 4l-1 5-9 9-4-4 9-9zM4 14l6 6M7 17l-4 4"/>'],
  tB: () => gunNow() ? ['Aim', '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="2.5"/>'] : ['Block', '<path d="M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z"/>'],
  tJ: () => ['Jump', '<path d="M12 20V5M5.500 11.500L12 5l6.500 6.500"/>'],
  tC: () => ['Crouch, or slide when you run', '<circle cx="13" cy="5.500" r="2.500"/><path d="M12 10l-3 6h7v5M9 16l-1.500 5H4M12 11l5 2"/>'],
  tP: () => ['Lie down, or dive when you run', '<circle cx="19" cy="11" r="2.300"/><path d="M15.500 13L3 16.500M15 13.500l3.500 4M2 20.500h20"/>'],
  tE: () => ['Use or grab', '<path d="M8 12V5.500a1.500 1.500 0 013 0V11V4a1.500 1.500 0 013 0v7V5.500a1.500 1.500 0 013 0V14c0 4-2 7-5.500 7S6.500 19 4.500 14.500c-.7-1.700 1.300-2.600 2.300-1.200z"/>'],
  tR: () => ['Reload', '<path d="M19.500 12a7.500 7.500 0 11-2.300-5.400M20 3v4.500h-4.500"/>'],
  tG: () => ['Bomb', '<circle cx="11" cy="14.500" r="6.500"/><path d="M11 8V5h4l3 3"/>'],
  tQ: () => ['Change weapon', '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>'],
  tW: () => ['Powerups', '<path d="M13 2L5 13h6l-1 9 9-12h-6z"/>'],
  tT: () => ['Traps', '<path d="M3 13a9 9 0 0118 0M3 13l3-3 3 3 3-3 3 3 3-3 3 3M3 13v5h18v-5"/>'],
  tY: () => ['Quick messages', '<path d="M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5"/>'],
  tO: () => ['Army orders', '<path d="M6 21V4M6 4.500c4-2 7 2 12 0v8c-5 2-8-2-12 0"/>'],
};
const drawn = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + PAD[k]()[1] + '</svg>';
function dressPad() { for (const k in PAD) { $(k).innerHTML = drawn(k) + (k === 'tG' ? '<b></b>' : ''); $(k).setAttribute('aria-label', PAD[k]()[0]); } }
function aboutEdges() { // every evolution with its own five fighters
  const L = $('abe'); L.textContent = ''; for (const a in AGES) { const h = document.createElement('h3'), K = kitOf(a); h.textContent = AGES[a].name; L.append(h);
    for (const k in K) { const r = document.createElement('div'), im = new Image(); im.src = pics[a + k]; im.alt = ''; r.append(im); for (const [t, c, s] of [['b', '', K[k].name], ['em', 'good', '+ ' + EDGES[k][0]], ['em', 'bad', '− ' + EDGES[k][1]]]) { const e = document.createElement(t); e.className = c; e.textContent = s; r.append(e); } L.append(r); } } }
function dressCards() { const m = gunNow() ? 'mod' : ''; [...$('cards').children].forEach((b, i) => { const k = CARDS[i].k; b.children[0].src = pic(k); b.children[2].textContent = cardName(k); b.classList.toggle('gun', k === 'cannon'); }); $('cards').classList.add('six'); dressPad(); $('keys').innerHTML = racing() ? 'W gas · S back · A and D turn<br>Left click turbo · Space jump<br>E back to the last gate<br>P pause · L leave · O settings · H camera' + (vs ? '<br>Y quick messages' : '') : 'WASD move · Shift run · Space jump<br>C crouch, or slide if you run<br>V lie down, or dive if you run<br>' + (m ? 'Left click shoot · Right click aim<br>R reload · G grenade' : 'Left click attack · Right click block' + (evo() === 'ninja' ? '<br>G smoke bomb · Jump at a wall to climb' : '')) + '<br>Q change weapon · T powerups · B traps<br>1 to 6 cards · E use or grab<br>Z attack · X guard castle · F follow me<br>P pause · L leave · O settings · H camera' + (vs ? '<br>Y quick messages' : ''); }
// Android sends no click for a second finger, so buttons used while moving react to the touch itself.
function tapOn(b, f) { b.onpointerdown = e => { if (!touch) return; e.preventDefault(); f(); }; b.onclick = e => { if (!touch || e.detail === 0) f(); }; }
CARDS.forEach((c, i) => { const b = document.createElement('button'); b.className = 'send'; const im = new Image(); im.src = pic(c.k); im.alt = ''; const n = document.createElement('i'), s = document.createElement('span'); n.textContent = c.cost; s.textContent = cardName(c.k); b.append(im, n, s); tapOn(b, () => { playCard(i); b.blur(); }); $('cards').append(b); });

// ---------- input ----------
const paused = () => state === 'paused';
// On a phone: fill the screen, turn sideways and keep the screen awake. Must be called from a tap; phones that can't do it just carry on.
let awake = null; async function full() { if (!touch) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch {} try { awake ||= await navigator.wakeLock?.request('screen'); awake?.addEventListener('release', () => awake = null); } catch {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); }); document.addEventListener('fullscreenchange', () => { if (touch && !document.fullscreenElement) pause(true); });
const aiming = () => !touch && state === 'play' && !!player && !player.dead && !vs?.menu;
// Browsers refuse the mouse for about a second after Esc, so ask again a little later
let again = 0; function lock(retry = true) { if (touch) return; const no = () => { clearTimeout(again); if (retry) again = setTimeout(() => { if (aiming() && !locked) lock(false); }, 1400); }; try { $('c').requestPointerLock?.()?.catch?.(no); } catch { no(); } }
// Where the mouse can't be locked, holding it at the edge of the screen keeps turning
const edge = { x: 0, y: 0 }; function edgeTurn(dt) { document.body.classList.toggle('aim', aiming()); if (locked || !aiming()) edge.x = edge.y = 0; else if (edge.x || edge.y) look(edge.x * dt * 900, edge.y * dt * 500, .0024); }
function pause(on) { if (duel()) { if (state !== 'play') return; if (!on === !vs.menu) return; vs.menu = on; if (!on) $('pow').hidden = $('trp').hidden = true; for (const k in keys) keys[k] = false; input.atk = input.block = input.use = false; input.x = input.y = 0; $('over').hidden = !on; $('set').hidden = true; $('oh').textContent = 'Menu'; $('op').textContent = 'The battle goes on while you look at this.'; $('ob2').hidden = true; if (on) document.exitPointerLock?.(); else if (!player.dead) lock(); return; } if (!on) $('pow').hidden = $('trp').hidden = true; $('oh').textContent = 'Paused'; $('op').textContent = 'The battle is waiting for you.'; $('ob2').hidden = !!mode(); if (on && state === 'play') { state = 'paused'; for (const k in keys) keys[k] = false; input.atk = input.block = input.use = false; document.exitPointerLock?.(); $('over').hidden = false; } else if (!on && paused()) { state = 'play'; $('over').hidden = $('set').hidden = true; if (!player.dead) lock(); } }
$('ob1').onclick = () => { full(); pause(false); }; $('ob4').onclick = quit; $('sl').onclick = () => { store(); leaveMatch(); }; $('lv').onclick = askLeave; $('ob2').onclick = () => { $('over').hidden = true; $('hud').hidden = $('tools').hidden = $('touch').hidden = $('dead').hidden = true; state = 'shop'; shop('Change your plan', 'This round starts again from the beginning.'); };
addEventListener('keydown', e => { keys[e.code] = true; if (!e.repeat && !locked && e.code !== 'Escape' && aiming()) lock(); if (/^(Space|Arrow)/.test(e.code) && state === 'play') e.preventDefault(); if (e.repeat) return; if (!$('emo').hidden) { if (/^(KeyY|Escape)$/.test(e.code)) $('emo').hidden = true; else if (/^[1-8]$/.test(e.key)) emote(+e.key - 1); if (/^(KeyY|Escape|Digit.|Numpad.)$/.test(e.code)) return; } else if (e.code === 'KeyY' && vs?.on) return openEmotes(); if (!$('trp').hidden) { if (/^(KeyB|KeyP|Escape)$/.test(e.code)) closeTraps(); else if (/^[0-9]$/.test(e.key)) chooseTrap((+e.key + 9) % 10); return; } if (!$('pow').hidden) { if (/^(KeyT|KeyP|Escape)$/.test(e.code)) closePowers(); else if (/^[0-9]$/.test(e.key)) choosePower((+e.key + 9) % 10); return; } if (e.code === 'KeyT') openPowers(); if (e.code === 'KeyB') openTraps(); if (e.code === 'KeyL') askLeave(); if (e.code === 'KeyP' || e.code === 'Escape') pause(duel() ? !vs.menu : !paused()); if (state !== 'play' || vs?.menu) return; const n = +e.key - 1;
  if (player.dead) { if (jobs()[n]) setJob(jobs()[n]); if (e.code === 'KeyG' && !one()) { save.place = save.place === 'field' ? 'castle' : 'field'; places(); } return; }
  if (n >= 0) playCard(n); if (e.code === 'KeyE') input.useTap = true; if (e.code === 'KeyN') buildHere('wall'); if (e.code === 'KeyM') buildHere('tower'); if (e.code === 'KeyQ') swapWeapon(); if (e.code === 'KeyR') reload(player); if (e.code === 'KeyG') grenade(); if (e.code === 'KeyZ') setOrder('attack'); if (e.code === 'KeyX') setOrder('defend'); if (e.code === 'KeyF') setOrder('follow'); if (e.code === 'KeyO') gear(); if (e.code === 'KeyH') setView(opt.view === 'third' ? 'first' : 'third'); if (e.code === 'KeyC') setLow(1); if (e.code === 'KeyV') setLow(2); });
addEventListener('keyup', e => keys[e.code] = false);
let locked = false; document.addEventListener('pointerlockchange', () => { const now = !!document.pointerLockElement; if (locked && !now && state === 'play' && !player.dead) pause(true); locked = now; });
addEventListener('blur', () => pause(true));
const look = (x, y, k) => { k *= player?.type === 'archer' && player.gun ? lerp(1, .28, ads) : lerp(1, .65, ads); camYaw -= x * k; camPitch = clamp(camPitch - y * k, -1.3, 1.2); swayX = clamp(swayX - x * .0007, -.12, .12); swayY = clamp(swayY + y * .0007, -.1, .1); };
{
  addEventListener('mousemove', e => { if (!aiming()) return; look(clamp(e.movementX, -150, 150), clamp(e.movementY, -150, 150), .0024); if (!locked) { const on = e.target === $('c'), side = (v, max) => !on ? 0 : v < max * .05 ? -1 : v > max * .95 ? 1 : 0; edge.x = side(e.clientX, innerWidth); edge.y = side(e.clientY, innerHeight); } });
  document.addEventListener('mouseleave', () => edge.x = edge.y = 0);
  $('c').addEventListener('mousedown', e => { if (touch || state !== 'play' || player.dead) return; if (!locked) lock(); if (vs?.menu) return; if (e.button === 0) { input.atk = true; input.tap = time + .3; } if (e.button === 2) input.block = true; });
  addEventListener('mouseup', e => { if (touch) return; if (e.button === 0) input.atk = false; if (e.button === 2) input.block = false; });
}
addEventListener('contextmenu', e => e.preventDefault());
{ const st = $('stick'), nub = st.firstChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 44, y = (e.clientY - r.top - r.height / 2) / 44; const L = Math.max(1, Math.hypot(x, y)); input.x = x / L; input.y = -y / L; nub.style.transform = `translate(${input.x * 34}px,${-input.y * 34}px)`; };
  st.onpointerdown = e => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = mv; st.onpointerup = st.onpointercancel = st.onlostpointercapture = () => { id = null; input.x = input.y = 0; nub.style.transform = ''; };
  for (const [b, k] of [['tA', 'atk'], ['tJ', 'jump'], ['tE', 'use']]) { $(b).onpointerdown = e => { input[k] = true; if (k === 'atk') input.tap = time + .3; if (k === 'use') input.useTap = true; $(b).setPointerCapture(e.pointerId); }; $(b).onpointerup = $(b).onpointercancel = $(b).onlostpointercapture = () => input[k] = false; }
  { let x = 0, y = 0; const b = $('tA'), down = b.onpointerdown; b.onpointerdown = e => { x = e.clientX; y = e.clientY; down(e); }; b.onpointermove = e => { if (!input.atk) return; look(e.clientX - x, e.clientY - y, .006); x = e.clientX; y = e.clientY; }; } // slide on Attack to aim while shooting
  tapOn($('tB'), () => input.block = !input.block); tapOn($('tR'), () => player && !player.dead && reload(player)); tapOn($('tG'), grenade);
  tapOn($('tC'), () => setLow(1)); tapOn($('blw'), () => buildHere('wall')); tapOn($('blt'), () => buildHere('tower')); tapOn($('tP'), () => setLow(2)); tapOn($('tQ'), swapWeapon); tapOn($('tW'), openPowers); $('px').onclick = closePowers; tapOn($('tT'), openTraps); tapOn($('tY'), () => openEmotes()); $('tpx').onclick = closeTraps; $('mpb').onclick = () => openMaps('shop'); $('mt').onclick = () => openMaps('title'); $('mpx').onclick = closeMaps; $('md').onclick = () => openModes('title'); $('ab').onclick = () => { aboutEdges(); $('title').hidden = true; $('abt').hidden = false; $('abt').scrollTop = 0; }; $('abx').onclick = () => { $('abt').hidden = true; $('title').hidden = false; }; $('mdx').onclick = closeModes; $('rc').onclick = () => { $('res').hidden = true; }; $('ra').onclick = () => { if (vs) return rematch(); $('res').hidden = true; full(); initSound(); startRound(); }; tapOn($('tO'), () => { const o = Object.keys(ORDERS); setOrder(o[(o.indexOf(order) + 1) % 3]); });
  let lx, ly, lid = null; const c = $('c'); c.addEventListener('pointerdown', e => { if (touch && lid === null) { lid = e.pointerId; lx = e.clientX; ly = e.clientY; } }); c.addEventListener('pointermove', e => { if (e.pointerId === lid) { look(e.clientX - lx, e.clientY - ly, .007); lx = e.clientX; ly = e.clientY; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === lid) lid = null; }); }
$('snd').onclick = () => { sound = !sound; setVolume(); $('snd').textContent = sound ? 'Sound on' : 'Sound off'; }; tapOn($('pz'), () => pause(true)); tapOn($('cam'), () => { setView(opt.view === 'third' ? 'first' : 'third'); $('cam').blur(); }); $('cam').classList.toggle('on', opt.view === 'third');

// ---------- settings ----------
function showSettings() {
  dressHeroBtn(); dressVolume(); dressWeather(); dressDragon();
  $('set').hidden = false; document.querySelectorAll('[data-ctl]').forEach(b => { b.classList.toggle('sel', (b.dataset.ctl === 'phone') === touch); b.onclick = () => setControls(b.dataset.ctl); }); const E = $('ages'); E.textContent = ''; for (const a in AGES) { const b = document.createElement('button'), im = new Image(); im.src = pics[a + 'soldier']; im.alt = ''; b.dataset.evo = a; b.classList.toggle('sel', a === opt.evo); b.append(im, AGES[a].name); b.onclick = () => setEvolution(a); E.append(b); }
  document.querySelectorAll('[data-view]').forEach(b => { b.classList.toggle('sel', b.dataset.view === (opt.view === 'third' ? 'third' : 'first')); b.onclick = () => setView(b.dataset.view); });
  document.querySelectorAll('[data-level]').forEach(b => { b.textContent = BOT_LV[b.dataset.level].name; b.classList.toggle('sel', b.dataset.level === (Object.hasOwn(BOT_LV, opt.level) ? opt.level : 'medium')); b.onclick = () => setLevel(b.dataset.level); });
  $('lvt').textContent = guest() ? 'The player who made the room chooses the level.' : mode() === 'rank' ? 'In ranked games the bots get better with your rank, so the level doesn\'t count here.' : BOT_LV[botLevel()].text + (duel() ? ' Both teams get the same soldiers.' : '');
  $('evt').textContent = AGES[opt.evo].about + ' Special weapons: ' + TOOLS[opt.evo].map(t => t.name.toLowerCase()).join(' and ') + '. ' + (duel() ? 'This battle keeps its evolution. Your choice counts the next time you play.' : 'It changes at once, even in the middle of a battle. When you play with friends, the player who makes the room decides.');
  document.querySelectorAll('[data-arms]').forEach(b => { b.classList.toggle('sel', (b.dataset.arms === 'crazy') === opt.crazy); b.onclick = () => setCrazy(b.dataset.arms === 'crazy'); });
  $('art').textContent = opt.crazy ? 'Every weapon has its own trick. ' + ['hand', 'far', 'ride', 'gun', 'bike'].map((k, i) => AGES[opt.evo].kit[i][0] + ': ' + ARMS[opt.evo][k].tip + '.').join(' ') : 'Weapons work the same in every evolution. Choose Crazy to give each one its own trick.';
  const L = $('leg'); L.textContent = ''; if (touch) for (const k in PAD) { if (!modern() && (k === 'tR' || k === 'tG')) continue; const e = document.createElement('span'); e.innerHTML = '<i>' + drawn(k) + '</i>'; e.append(PAD[k]()[0]); L.append(e); } else for (const s of $('keys').innerHTML.split(/<br>| · /)) { const e = document.createElement('span'); e.textContent = s; L.append(e); }
}
const keepOpt = () => { try { localStorage.setItem('castle-war-settings', JSON.stringify(opt)); } catch {} };
function setControls(c) { opt.ctl = c; keepOpt(); touch = c === 'phone'; document.body.classList.toggle('touch', touch); for (const k in keys) keys[k] = false; input.atk = input.block = input.use = input.jump = false; input.x = input.y = 0; if (!touch && document.fullscreenElement) document.exitFullscreen?.(); showSettings(); }
function setCrazy(on) { // changes at once, also in the middle of a battle of your own
  if (on === opt.crazy) return; const was = units.map(u => armOf(u).speed || 1); opt.crazy = on; keepOpt();
  if (!duel()) { units.forEach((u, i) => { u.speed *= (armOf(u).speed || 1) / was[i]; if (u.gun) { u.gun = gunOf(u, u.type); u.ammo = Math.min(u.ammo, u.gun[3]); } }); if (state === 'shop') shop(); } showSettings();
}
function setEvolution(e) {
  if (e === opt.evo) return; opt.evo = e; keepOpt(); if (!duel()) { dressCards(); if (state === 'shop') shop(); if (state === 'play' || paused()) evolve(); } showSettings();
}
function evolve() { // everybody on the field changes gear where they stand
  for (const l of [blades, mounts]) while (l.length) drop(l, l[0]); dressMap();
  for (const u of units) { if (u.dead) continue; const era = eraOf(u.team), look = lookFor(era), was = u.era; if (look === u.look) continue; let p = u.perch; u.era = era; u.look = look; if (p && !u.hero && era === 'old') { u.pos.copy(W(forts[u.team], p.t[0] > 0 ? 5.4 : -5.4, 3)); u.pos.y = ground(u.pos); p = null; }
    if (u.type === 'cannon' && !u.hero && era !== was) { const k = era === 'mod' ? 3.8 : 1 / 3.8; u.hp *= k; u.max *= k; } u.gunL = undefined; u.armed = true; u.burst = 0; u.aim = null; const n = u.tool; setType(u, kindOf(u)); u.perch = p; if (n) equip(u, n); }
  input.block = false; ads = 0; if (player?.dead && !$('dead').hidden) { const t = $('dt').textContent; showDead(); $('dt').textContent = t; } play('horn');
}
let resume = false; // opened with the gear in the middle of a fight: Done goes straight back to it
function askLeave() { // the door button and the L key: ask first, so a wrong tap doesn't end the game
  if (state !== 'play' || vs?.menu) return; pause(true); $('oh').textContent = 'Leave the game?'; $('op').textContent = mode() === 'rank' ? 'Leaving now counts as a loss.' : vs?.role === 'h' ? 'You made the room, so the game ends for your friends too.' : vs ? vs.list.length > 2 ? 'Your friends keep playing without you.' : 'The game ends for your friend too.' : mode() ? 'This game will not be saved.' : 'Your gold and round are saved. This round starts again next time.';
}
function quit() { if (mode() === 'rank' && (state === 'play' || paused())) ranked(false); if (vs) return netLeave(); store(); leaveMatch(); }
function gear() { resume = state === 'play' && !vs?.menu; if (resume) pause(true); showSettings(); }
tapOn($('gear'), gear); $('ob3').onclick = () => { resume = false; showSettings(); }; $('sb').onclick = () => { $('set').hidden = true; if (resume) { full(); pause(false); } resume = false; };

// ---------- camera and screen ----------
const pool = (n, cls) => ({ i: 0, a: Array.from({ length: n }, () => { const e = document.createElement('div'); e.className = cls; e.hidden = true; $('nums').append(e); return { e, t: 0 }; }) }), nums = pool(16, 'num'), bubbles = pool(5, 'bub');
function number(p, s, color, up = 0) { const n = nums.a[nums.i++ % 16]; n.p = p.clone().add(V(rand(-.3, .3), 2.2 + up, 0)); n.t = .9; n.e.textContent = s; n.e.style.color = color; }
function bubble(u, s) { let n = bubbles.a.find(b => b.u === u && b.t > 0); if (n) return; n = bubbles.a[bubbles.i++ % 5]; n.u = u; n.t = 1.7; n.e.textContent = s; return n; }
function pin(e, p) { const far = p.distanceTo(camera.position), q = p.clone().project(camera); e.hidden = q.z > 1 || Math.abs(q.x) > 1.05 || Math.abs(q.y) > 1.05; if (!e.hidden) e.style.transform = `translate(${(q.x + 1) / 2 * innerWidth}px,${(1 - q.y) / 2 * innerHeight}px) translate(-50%,-100%)`; return far; }
function say(s, t = 1.5) { const m = $('msg'); m.textContent = s; m.classList.toggle('long', s.length > 26); m.style.opacity = 1; msgT = t; }
let eye = 1.62;
// third person: the camera floats behind you. Shots still leave from your own eyes (eyeAt) and fly to what the dot points at, so both views are equally exact.
let behind = 0, outside = false; const eyeAt = V(), third = () => outside, blockedAt = p => solidAt(p) || p.y < ground(p) + .25;
function setLevel(l) { // it counts at once: soldiers who are already there get stronger or weaker too
  const was = units.map(lv); opt.level = l; keepOpt(); if (!guest()) units.forEach((u, i) => { const a = was[i], b = lv(u); if (a === b) return; u.speed *= b.speed / a.speed; if (!u.bot && !u.boss) { u.hp *= b.hp / a.hp; u.max *= b.hp / a.hp; } }); dressLevel(); if (!$('set').hidden) showSettings(); if (vs && !vs.on) hall();
}
const nextLevel = () => { const L = Object.keys(BOT_LV); setLevel(L[(L.indexOf(Object.hasOwn(BOT_LV, opt.level) ? opt.level : 'medium') + 1) % L.length]); };
function dressLevel() { const n = mode() === 'rank' ? 'by rank' : BOT_LV[botLevel()].name; for (const id of ['lt', 'ls', 'vlv']) { $(id).textContent = 'Bots: ' + n; $(id).disabled = mode() === 'rank'; $(id).onclick = nextLevel; } }
function setView(v) { opt.view = v; keepOpt(); dressView(); if (!$('set').hidden) showSettings(); }
function dressView() { $('cam').classList.toggle('on', opt.view === 'third'); $('cam').setAttribute('aria-label', opt.view === 'third' ? 'Look through your own eyes' : 'See yourself from behind'); }
function follow(d, dt) {
  const u = player; eyeAt.copy(camera.position); const big = u.m.tank || u.m.jeep, scoped = u.gun && u.type === 'archer', gun = (u.gun && (u.armed || !u.m.sword) || u.type === 'archer' || u.tool) && !big, sm = on(u, 'giant') ? 1.6 : 1, tallScreen = camera.aspect < 1; // an upright phone shows little to the sides, so stand further back
  let want = riding(u) ? 11 : opt.view !== 'third' && !propped(u) ? 0 : scoped && input.block && !(u.reload > 0) ? 0 : (big ? 5.5 : u.type === 'horse' || u.type === 'cannon' ? 4.6 : lerp(3.4, 1.9, u.gun ? ads : 0)) * sm * (tallScreen ? 1.5 : 1);
  if (want) { // go sideways and up first, then back, and stop before walls
    const side = riding(u) ? 0 : (big || u.type === 'cannon' ? 0 : gun ? (tallScreen ? .6 : .75) : .35) * sm, up = riding(u) ? 3 : (big ? 1.2 : u.type === 'horse' ? .7 : tallScreen ? .8 : gun ? .3 : .75) * sm, a = eyeAt.clone(), step = V(-Math.cos(camYaw) * side, up, Math.sin(camYaw) * side), q = V(); let k = 0; for (let i = 1; i <= 6; i++) { if (blockedAt(q.copy(a).addScaledVector(step, i / 6 + .25))) break; k = i / 6; } a.addScaledVector(step, k);
    let far = 0; while (far < want && !blockedAt(q.copy(a).addScaledVector(d, -far - .45))) far += .15; far = Math.min(far, want); behind = far < behind ? far : lerp(behind, far, Math.min(1, dt * 9)); outside = behind > (outside ? .9 : 1.2); if (outside) camera.position.copy(a).addScaledVector(d, -behind);
  } else { behind = 0; outside = false; }
  if (u.ghost === outside) ghost(u, !outside);
}
let slid = 0; // how far into a slide the view is
function updateCamera(dt) {
  if (state === 'title' || state === 'shop') { const a = calm ? 0 : Math.sin(time * .16) * 3; camera.position.set(50 * G / 38, 12 * G / 38, a); camera.fov = innerWidth < innerHeight ? 100 : clamp(108 - camera.aspect * 24, 58, 84); camera.updateProjectionMatrix(); camera.lookAt(0, 9, a * .4); shadowAt(V(), 74 * G / 38); return; }
  const fv = state === 'play' && player?.gun ? lerp(70, player.type === 'archer' ? 15 : 48, ads) : 70 + 9 * slid; if (Math.abs(camera.fov - fv) > .05) { camera.fov = fv; camera.updateProjectionMatrix(); }
  if ((state === 'won' || state === 'lost') && watchDance(dt)) ; else if (state === 'won' || state === 'lost') { const s = (state === 'won') !== !!caged() ? -1 : 1, a = endT * .1; camera.position.lerp(V(-18 + a * 20, 15, s * (G - 30)), Math.min(1, dt * 2.5)); camera.lookAt(0, 8, s * G); shadowAt(V(0, 0, s * G), 50); }
  else if (player) {
    const cp = Math.cos(camPitch), d = V(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
    const w = player.dead && lost() && watched(); if (w) { behind = 0; outside = false; const at = w.pos.clone().add(V(0, 3.4, 0)).addScaledVector(fwd(w.yaw), -5.5); camera.position.lerp(at, Math.min(1, dt * 4)); camera.lookAt(w.pos.x, w.pos.y + 1.3, w.pos.z); }
    else if (player.dead) { behind = 0; outside = false; const at = player.pos.clone().add(V(0, 4.2, 0)).addScaledVector(fwd(camYaw), -3); camera.position.lerp(at, Math.min(1, dt * 4)); camera.lookAt(player.pos.x, player.pos.y + 1, player.pos.z); }
    else { const h = player.m.tank ? 3.35 : player.m.bike ? 2.5 : player.m.jeep ? 2.85 : { horse: 2.95, cannon: 2.4 }[player.type] || (1.62 - .6 * (player.crouch || 0) - 1.12 * (player.prone || 0) + .5 * (player.peek || 0)) * (on(player, 'chick') ? .45 : on(player, 'giant') ? 1.75 : 1); eye = lerp(eye, h, Math.min(1, dt * 12)); const s = Math.min(1, player.spd / 5), bob = calm ? 0 : Math.abs(Math.cos(player.walk)) * .055 * s; camera.position.copy(player.pos).add(V(0, eye + bob, 0)); if (player.m.jeep || player.m.tank) camera.position.addScaledVector(fwd(camYaw), player.m.tank ? -2.7 : player.gun ? -2.9 : -1.2); else if (player.anchor || player.type === 'horse') camera.position.addScaledVector(fwd(player.yaw), -.8); camera.lookAt(camera.position.clone().add(d)); slid = lerp(slid, player.slide && !calm ? 1 : 0, Math.min(1, dt * 12)); if (slid > .01) { camera.rotation.z += .07 * slid; camera.position.y -= .3 * slid; } follow(d, dt); } $('cov').hidden = !player?.hides || player.dead || player.peek > .4;
    shadowAt(player.pos.clone().addScaledVector(fwd(camYaw), 18), 42);
  }
  if (shake > 0) { shake = Math.max(0, shake - dt * 1.3); if (!calm) { camera.position.x += rand(-1, 1) * shake * .16; camera.position.y += rand(-1, 1) * shake * .16; camera.rotation.z += rand(-1, 1) * shake * .04; } }
}
const setBar = (id, v, max, text) => { const e = $(id); e.children[0].style.transform = `scaleX(${clamp(v / max, 0, 1)})`; e.children[1].textContent = text || Math.ceil(Math.max(0, v)); };
function hud(dt) {
  if (gs && one()) modeBars(); else if (gs) { setBar('ob', gs.us, maxNow(), scoreText('us')); setBar('eb', gs.them, maxNow(), scoreText('them')); } else setBar('ob', forts.us.hp, forts.us.max, forts.us.open && 'Broken'); if (gs) ; else if (caged()) setBar('eb', armyLeft, armyMax, armyLeft + ' soldiers left'); else setBar('eb', forts.them.hp, forts.them.max, forts.them.open && 'Gate broken'); if (!one()) $('rd').textContent = gs ? 'Their team' + (duel() ? '' : ', round ' + save.round) : duel() ? 'Their castle' : (caged() ? 'Their rescue army, round ' : 'Enemy castle, round ') + save.round; $('scope').hidden = !(state === 'play' && player?.gun && player.type === 'archer' && !player.dead && ads > .75); $('s0').textContent = (rule().bare ? '' : 'Supplies ' + Math.floor(supplies) + ' of 10') + (racing() ? player?.cd > 0 ? 'Turbo in ' + Math.ceil(player.cd) : 'Turbo ready' : player?.gun && !player.dead && !propped(player) ? (rule().bare ? '' : ' · ') + (player.reload > 0 ? 'Reloading' : player.type === 'cannon' ? (player.cd > 0 ? 'Loading shell' : 'Shell ready') : player.ammo + ' / ' + player.gun[3]) : player?.tool && !player.dead ? (player.cd > .15 ? ' · Loading' : ' · Ready') : ''); $('buf').textContent = buffText(); $('gold').textContent = one() ? rule().name : duel() ? 'We won ' + vs.score[vs.side] + ' · They won ' + vs.score[other(vs.side)] : save.gold + ' gold';
  [...$('cards').children].forEach((b, i) => { b.classList.toggle('no', supplies < CARDS[i].cost); b.style.setProperty('--f', clamp(supplies / CARDS[i].cost, 0, 1) * 100 + '%'); });
  if (player) { setBar('hp', player.hp, PLAYER_HP); const a = player.anchor; $('wt').textContent = racing() ? 'Motorcycle' : player.tool ? toolOf(player).name + (isGun(player) ? ' · ' + (player.nades || 0) + ' grenades' : '') : player.gun ? (player.armed || !player.m.sword ? kitOf(isAge(player.look) ? player.look : 'old')[kindOf(player)].name : 'Fists only') + (player.type === 'soldier' || player.type === 'archer' ? ' · ' + (player.nades || 0) + ' grenades' : '') : a ? (player.cd > 0 ? 'Loading' : 'Ready to fire') + ' · ' + Math.max(0, CANNON_ROOM - flat(a, player.pos)).toFixed(0) + ' m left to roll' : player.type === 'archer' ? AGES[player.look].far : player.armed ? AGES[player.look].hand : 'Fists only'; }
  $('ord').textContent = ORDERS[order]; const T1 = kings.them, U1 = kings.us, live = state === 'play';
  $('goal').hidden = $('low').hidden = $('side').hidden = $('keys').hidden = !live && !paused();
  $('goal').textContent = gs ? goalLine() : caged() ? (T1.st === 'held' ? 'Stop them! They are carrying their king home' : T1.st === 'loose' ? 'Catch their king before he gets home' : lastFew() ? 'Only a few left. Find them and finish them' : forts.us.open ? 'Guard the cage upstairs in our castle' : 'Beat their army and guard our gate') : U1.st === 'held' ? 'Stop them! They are carrying our king away' : T1.by?.hero ? 'Carry their king to our castle' : T1.st === 'held' ? 'Protect the ally carrying their king' : forts.them.open ? 'Go through the hall and up the stairs to their king' : 'Break their gate';
  if (sly(player) && !rule().bare && !racing()) $('wt').textContent += ' · ' + (player.nades || 0) + ' smoke bombs';
  if (touch) { $('tB').classList.toggle('on', input.block); $('hud').classList.toggle('down', !!player?.dead); const foot = player && (player.type === 'soldier' || player.type === 'archer'); $('tG').hidden = $('tQ').hidden = !foot; $('tG').lastChild.textContent = player?.nades || 0; if (player && !isGun(player) && !sly(player)) $('tG').hidden = true; $('tW').hidden = $('tT').hidden = !player || player.dead; $('tY').hidden = !vs; $('tR').hidden = !player?.gun || player.type === 'cannon'; $('tC').hidden = $('tP').hidden = !foot; $('tC').classList.toggle('on', player?.low === 1); $('tP').classList.toggle('on', player?.low === 2); $('tE').classList.toggle('hint', !!prompt); }
  $('use').textContent = live && !player.dead ? prompt : ''; $('grab').hidden = !(grabBar > 0); $('grab').firstChild.style.transform = `scaleX(${clamp(grabBar, 0, 1)})`;
  $('cross').hidden = !live || !player || player.dead; hurt = Math.max(0, hurt - dt * 1.8); $('hurt').style.opacity = hurt * .7; if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  for (const [id, k, on, name] of [['kT', T1, (caged() ? forts.us.open : forts.them.open) && !T1.by?.hero, kingName()], ['kU', U1, !caged() && forts.us.open, 'Our king']]) { const e = $(id); if (!on || !live) { e.hidden = true; continue; } const m = pin(e, k.pos.clone().setY(k.pos.y + 3)); e.textContent = name + ' ' + Math.round(m) + ' m'; }
  { const e = $('kH'); $('touch').hidden = !touch || !live || player.dead; if (live && T1.by?.hero) e.textContent = 'Bring him here ' + Math.round(pin(e, W(forts.us, 0, 4).setY(4))) + ' m'; else e.hidden = true; }
  for (const n of nums.a) { n.t -= dt; if (n.t <= 0) { n.e.hidden = true; continue; } pin(n.e, n.p.clone().add(V(0, (.9 - n.t) * 1.3, 0))); n.e.style.opacity = Math.min(1, n.t * 3); }
  for (const b of bubbles.a) { b.t -= dt; if (b.t <= 0 || b.u.dead) { b.e.hidden = true; continue; } if (pin(b.e, b.u.pos.clone().add(V(0, b.u.type === 'horse' ? 4 : 2.9, 0))) > 32) b.e.hidden = true; }
}
function updateForts(dt) {
  for (const k in forts) { const f = forts[k]; f.hit = Math.max(0, f.hit - dt); f.doors.forEach((d, i) => d.position.z = -1.2 - (f.hit > 0 ? Math.abs(Math.sin(time * 60)) * f.hit * .5 : 0)); f.flags.forEach((g, i) => g.rotation.y = Math.sin(time * 2.4 + i) * .35 + (k === 'us' ? 2.6 : -.4));
    const pal = near => units.some(u => u.team === k && !u.dead && Math.abs(loc(f, u.pos).x) < 3.4 && loc(f, u.pos).z < near && loc(f, u.pos).z > -6.5); f.swing = lerp(f.swing, pal(3) ? 1 : 0, Math.min(1, dt * 7)); f.doors.forEach((d, i) => d.rotation.y = (i ? -1 : 1) * f.swing * 1.45); // own soldiers can always open their gate
    if (f.open && f.fall == null && Math.random() < dt * 10) burst(W(f, pick([-3, 3]) + rand(-.5, .5), .5).setY(rand(3, 6.5)), 1, pick([0xff8a2c, 0xffc93c, 0x55505a]), { speed: 1, size: .7, life: 1, g: -3, grow: 1 });
    if (f.rise != null) { f.rise += dt; let done = true; f.pieces.forEach((p, i) => { const t = clamp((f.rise - i * .16) / 1.1, 0, 1), e = 1 - (1 - t) ** 3; p.position.y = -30 * (1 - e); if (t < 1) done = false; if (t > 0 && t < 1 && Math.random() < dt * 14) { const c = p.userData.c; smoke(W(f, c[0] + rand(-3, 3), c[2] + 2), 2, 1.8); } }); if (done) { f.rise = null; f.doors.forEach(d => d.visible = !f.open); } }
    if (f.fall != null) { f.fall += dt; f.pieces.forEach((p, i) => { const t = f.fall - i * .16; if (t < 0) return; p.position.y = -t * t * 7; p.rotation.z = (i % 2 ? 1 : -1) * t * .12; p.rotation.x = t * .08 * (i % 3 - 1); if (p.position.y < -40) p.visible = false; else if (p.position.y > -28 && Math.random() < dt * 20) { const c = p.userData.c, q = W(f, c[0] + rand(-4, 4), c[2] + rand(0, 4)).setY(rand(0, 6)); smoke(q, 2, 2.6); burst(q, 3, k === 'us' ? [0x8b8a92, 0x5c5b66] : [0xe6d29a, 0xb9a67c], { speed: 11, size: .8, life: 1.1 }); } }); } }
}
function step(dt) {
  if (paused()) return; time += dt; if (vs) netTick(dt); if (slow > 0) { slow -= dt; dt *= .15; }
  const live = state === 'play'; world.clouds.rotation.y += dt * .004;
  if (live && !learn) rules(dt);
  for (const u of [...units]) {
    if (u.dead) { if (u.wears?.was || on(u, 'ice') || u.spelled) { u.chick = u.ice = 0; for (const k of SPELLS) u[k] = 0; u.spelled = true; dressUp(u); u.spelled = false; } pose(u, dt); if (u.dt > 3.2) drop(units, u); continue; } if (u.reload > 0 && (u.reload -= dt) <= 0) u.ammo = u.gun[3]; u.muzzle = (u.muzzle || 0) - dt; u.cd -= dt; u.stun -= dt; u.flash -= dt; u.safe -= dt;
    if (u.puppet || u.friend) { netMove(u, dt); if (u.dead) continue; pose(u, on(u, 'ice') ? 0 : dt); dressUp(u); continue; } if (!live) u.vel.multiplyScalar(.9); else if (u.hero) control(u, dt); else if (helpless(u, dt)) ; else if (u.stun > 0) u.vel.multiplyScalar(.85); else think(u, dt); if (u.dead) continue;
    if (u.atk) { u.atk.t += dt; if (!u.atk.done && u.atk.t >= u.atk.hit) { u.atk.done = true; if (live) release(u); } if (u.atk && u.atk.t >= u.atk.dur) u.atk = null; } move(u, dt); pose(u, on(u, 'ice') ? 0 : dt); dressUp(u);
    if (!u.hero && u.spd > 8 && Math.random() < dt * 14) burst(u.pos.clone(), 1, 0xcbb487, { speed: 1, size: .35, life: .5, g: 1 });
  }
  for (const b of [...blades]) { b.t += dt; const p = b.m.position; if (!b.down) { const o = p.clone(); b.v.y -= 20 * dt; p.addScaledVector(b.v, dt); collide(p, V(o.x, 99, o.z), .7, ''); const h = ground(p); b.m.rotation.x += dt * 13; if (p.y < h + .9 && b.v.y < 0) { p.y = h + (b.era === 'mod' ? .12 : 1.1); b.down = true; b.m.rotation.set(b.era === 'mod' ? 0 : 1.35, rand(0, 6), b.era === 'mod' ? 1.5 : 0, 'YXZ'); b.ring.position.set(p.x, h + .1, p.z); play('clang', p); } }
    b.ring.visible = b.down && !!player && !player.armed && player.type !== 'cannon'; b.ring.scale.setScalar(1 + Math.sin(time * 6) * .15);
    if (b.down && b.t > .9) { const u = units.find(u => !u.dead && !u.armed && u.m.sword && u.era === b.era && flat(u.pos, p) < 1.3 && Math.abs(u.pos.y - p.y) < 2); if (u) rearm(u, b); else if (b.t > 40) drop(blades, b); } }
  for (const m of [...mounts]) if ((m.t += dt) > 60) drop(mounts, m); for (const p of potions) p.m.rotation.y += dt * 1.5;
  updateShots(dt); powersTick(dt); goalTick(dt); modesTick(dt); raceTick(dt); weatherTick(dt); buildsTick(dt); dragonTick(dt); ninjaTick(dt); petTick(dt); heroesTick(dt); learnTick(dt); window.fighterTags?.(dt); trapsTick(dt); updateBits(dt); updateForts(dt); if (state === 'won' || state === 'lost') { endT += dt; if (endT > 5) finish(); }
  updateCamera(dt); updateKings(dt); updateHands(dt); hud(dt);
}
renderer.autoClear = false; function draw() { renderer.clear(); renderer.render(scene, camera); if ((state === 'play' || paused()) && !third()) { renderer.clearDepth(); renderer.render(hands.scene, handCam); } }
mood(save.round); dressMap(); covers = []; cover.mesh.visible = false; dressCards(); forts.us.cage.visible = false; resetForts();
let last = performance.now(); function frame(now) { requestAnimationFrame(frame); const dt = clamp((now - last) / 1000, 0, .05); tune((now - last) / 1000); last = now; edgeTurn(dt); step(dt); draw(); } addEventListener('DOMContentLoaded', () => { last = performance.now(); requestAnimationFrame(frame); }); // the files after this one have to be there first
// If the phone is too slow, draw fewer pixels first, then drop the shadows.
let slowT = 0, slowN = 0, level = 0; function tune(d) { if (!touch || state !== 'play' || d > .5 || d <= 0) return; slowT += d; if (++slowN < 90) return; const avg = slowT / slowN; slowT = slowN = 0; if (avg < .027 || level > 2) return; level++; if (level < 3) { renderer.setPixelRatio(Math.min(devicePixelRatio, level === 1 ? 1.05 : .8)); resize(); } else { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.isLight) o.castShadow = false; if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true; }); } }
window.castleWar = { step, draw, input, keys, forts, kings, startRound, spawn, damage, disarm, hitGate, takeKing, setType, addMount, playCard, way, zone, W, loc, renderer, camera, hands, get units() { return units; }, get player() { return player; }, get state() { return state; }, get save() { return save; }, get blades() { return blades; }, get mounts() { return mounts; }, get supplies() { return supplies; }, set supplies(v) { supplies = v; }, get order() { return order; }, get covers() { return covers; }, get armyLeft() { return armyLeft; }, set armyLeft(v) { armyLeft = v; }, get shots() { return shots; }, usePower, equip, swapWeapon, afflict, get zones() { return zones; }, get gs() { return gs; }, get traps() { return traps; }, useTrap, ground, room, solidAt, sees, want, takePerch, grenade, reload, victory, set yaw(v) { camYaw = v; }, set pitch(v) { camPitch = v; } };

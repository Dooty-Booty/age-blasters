// Survive the nights: everybody together. By day you collect wood and build walls and towers round your fire, at night the zombies come to put it out.
// When the sun comes up the zombies burn. Hold out for 7 nights. The building itself uses build.js (built), and the fire's health, the wood and the walls travel in gs.x.
MODES.night = { name: 'Survive the nights', text: 'By day you collect wood and build walls. At night zombies come for your fire. Hold out for 7 nights together!', who: '1 to 6 players', max: 7, flat: 1, coop: 1, mates: 3, time: 35, both: 1 };
const DAY = 35, NIGHT_T = 75, COSTS = { wall: 2, tower: 6 }, MOST_BUILT = 26, coop = () => !!rule().coop;
const logParts = () => [[-.2, .17, 0], [.2, .17, .03], [0, .5, 0]].flatMap(([x, y, z]) => [P(cyl(.18, .18, 1.1, 9), 0x8a5630, [x, y, z], [PI / 2, 0, 0]), ...[-1, 1].map(s => P(cyl(.13, .13, .03, 9), 0xe2b878, [x, y, z + s * .56], [PI / 2, 0, 0], { ink: 0 }))]);
const hearthParts = () => [...Array.from({ length: 9 }, (_, i) => { const a = i * PI * 2 / 9; return P(ball(.34, 8, 6), [0x8d8a84, 0xa5a19a, 0x77746e][i % 3], [Math.sin(a) * 1.25, .15, Math.cos(a) * 1.25], [0, a, 0], { s: [1.1, .8, .9], flat: 1 }); }), ...[0, 1, 2, 3].map(i => P(cyl(.13, .15, 1.9, 7), 0x7d5326, [0, .45, 0], [1.1, i * PI / 2 + .3, 0, 'YXZ']))];
let hearthM = null, buildNo = 0;
function firePlace() { for (let n = 0; n < 260; n++) { const r = Math.sqrt(n) * .9, a = n * 2.4, x = Math.sin(a) * r, z = Math.cos(a) * r, y = land(x, z); if (Math.abs(x) < HALF_W - 9 && Math.abs(z) < G - 20 && !covers.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + 4) && [0, 1, 2, 3, 4, 5].every(q => { const h = land(x + Math.sin(q * PI / 3) * 4, z + Math.cos(q * PI / 3) * 4); return h > DROWN + .5 && Math.abs(h - y) < 1.2; })) return fit(x, z); } return fit(0, 0); }
const fireAt = () => gs?.spots[0]?.p || V(), nights = () => stars2().night || 0;
function zombieSpot() { for (let n = 0; n < 40; n++) { const a = rand(0, PI * 2), r = rand(30, 44), f = fireAt(), p = V(clamp(f.x + Math.sin(a) * r, 2.5 - HALF_W, HALF_W - 2.5), 0, clamp(f.z + Math.cos(a) * r, 9 - G, G - 9)); if (flat(p, f) > 20 && !deep(p) && roomAt(p.x, p.z, 1)) return p.setY(ground(p)); } return safeSpot(); }
function rise(boss) { // a zombie comes out of the ground
  const n = FX().n, u = spawn('them', 'soldier', { foot: true, elite: !boss && n > 3 && Math.random() < .16, at: zombieSpot() }); u.nerve = true; u.brave = 1; if (boss) { u.boss = true; u.hp = u.max = 260 + 70 * n + 60 * here().length; } zombify(u); if (boss) { u.c = { ...u.c, r: 1.3 }; u.speed = 2.5; } else u.speed *= rand(.72, 1.02) + n * .02; }
Object.assign(GOALS, { night: {
  start(g) { g.x = { n: 1, ph: 0, hp: 100, wd: 4, left: 0 }; g.q = 0; g.next = 0; g.spots = [{ p: firePlace(), R: 3, f: 0, own: 1, tag: 'Our fire' }]; for (let i = 0; i < 9; i++) thing(g, 'wood', { p: guest() ? V() : woodSpot(g) }); },
  aim(u, g) { const f = fireAt(); if (u.team === 'them') return f.clone(); if (!g.x.ph) { if ((u.bot || u.champ) && g.x.wd > 11 && bold(u) > .45) return spread(u, f, 5); const s = nearest(g.items.filter(s => s.on && !units.some(o => o !== u && o.team === 'us' && !o.dead && flat(o.pos, s.p) < flat(u.pos, s.p))), u.pos, s => s.p); return s ? s.p.clone() : spread(u, f, 4); }
    const z = nearest(units.filter(e => e.team === 'them' && !e.dead), f); return z && flat(z.pos, f) < 16 ? z.pos.clone() : spread(u, f, 5); },
  line(g) { const x = g.x; return !x.ph ? x.n === 1 ? 'Collect wood and build walls round the fire' : 'Night ' + (x.n - 1) + ' survived! Get ready for the next one' : x.hp < 35 ? 'The fire is going out! Get them away from it' : 'Keep the zombies away from the fire. ' + x.left + ' left'; },
  fell() {},
  tick(g, dt) { const x = g.x, f = fireAt(), crew = here();
    for (const s of g.items) { if (!s.on) { if ((s.t -= dt) < 0) { s.on = true; s.p.copy(woodSpot(g)); } continue; } const u = units.find(u => u.team === 'us' && !u.dead && flat(u.pos, s.p) < 1.7 && Math.abs(u.pos.y - s.p.y) < 2.5); if (u) { s.on = false; s.t = rand(5, 9); x.wd = Math.min(60, x.wd + 1); const r = rec(u); if (r) r.pts++; if (u.hero) { play('stone', u.pos); number(u.pos, '+1 wood', '#ffd9a0'); } } }
    if (!x.ph) { botBuild(g, dt); return; } const Z = units.filter(u => u.team === 'them' && !u.dead);
    if (g.q > 0 && (g.next -= dt) <= 0 && Z.length < Math.min(20, 6 + x.n * 2)) { g.next = rand(.5, 1.3); g.q--; rise(false); }
    const n = Z.filter(u => flat(u.pos, f) < 2.7).length; if (n) x.hp -= dt * Math.min(6, n) * 1.5; x.left = g.q + Z.length; if (x.hp <= 0) { x.hp = 0; keepNight(x.n - 1); return winners([]); } if (!x.left) dawn(g, crew); },
  late(g) { if (g.x.ph) return dawn(g, here()); const x = g.x, crew = here().length; x.ph = 1; g.t = NIGHT_T; g.next = 0; g.q = 2 + x.n * 3 + Math.round(crew * 1.5 * (.6 + x.n * .2)); if (x.n > 2 && x.n % 2) rise(true); },
} });
function woodSpot(g) { const f = g.spots[0].p; for (let i = 0; i < 20; i++) { const p = safeSpot(), d = flat(p, f); if (d > 6 && d < 34) return p; } return safeSpot(); }
function dawn(g, crew) { const x = g.x; for (const u of units.filter(u => u.team === 'them' && !u.dead)) { u.hp = 0; die(u, null, V(0, 0, 1)); } keepNight(x.n); if (x.n >= maxNow()) return winners(crew.map(r => r.slot)); x.n++; x.ph = 0; x.left = 0; x.hp = Math.min(100, x.hp + 30); x.wd = Math.min(60, x.wd + 2 + crew.length); g.t = DAY; for (const b of built) b.hp = Math.min(b.max, b.hp + b.max * .5); for (const u of units) if (!u.dead && u.slot !== undefined) u.hp = Math.min(u.max, u.hp + 50); }
function botBuild(g, dt) { // computer players build a ring with openings round the fire, and leave some wood for you
  if ((g.bt = (g.bt ?? 3) - dt) > 0) return; g.bt = 1.8; const x = g.x, f = fireAt(); if (x.wd < 10 || !units.some(u => (u.bot || u.champ) && !u.dead && flat(u.pos, f) < 10)) return;
  const towers = built.filter(b => b.k === 'tower').length, k = x.wd >= 14 && towers < 4 && built.length >= towers * 4 + 4 ? 'tower' : 'wall', n = k === 'tower' ? 4 : 16, r = k === 'tower' ? 5 : 7.6, from = Math.floor(rand(0, n));
  for (let i = 0; i < n; i++) { const j = (from + i) % n; if (k === 'wall' && j % 4 === 0) continue; const a = k === 'tower' ? (j + .5) * PI / 2 : j * PI / 8, p = fit(f.x + Math.sin(a) * r, f.z + Math.cos(a) * r); if (!cantBuild(k, p)) return raiseHere(k, p, a); } }
function keepNight(n) { const s = stars2(); if (n > s.night) { s.night = n; keepStars(s); } }
const nightsDone = () => { const x = FX(); return x.ph && state !== 'won' ? x.n - 1 : x.n; };
// ---------- building ----------
function spotFor(u, yaw) { const p = u.pos.clone().add(fwd(yaw, 2.7)); p.y = ground(p); return p; }
function buildHere(k) { // the two buttons, or the keys N and M
  const u = player; if (mode() !== 'night' || state !== 'play' || !u || u.dead) return; if (FX().wd < COSTS[k]) return say('You need ' + COSTS[k] + ' wood for that', 1); const p = spotFor(u, camYaw), no = cantBuild(k, p); if (no) return say(no, 1.2);
  if (guest()) { FX().wd -= COSTS[k]; return netSend('y', k === 'tower' ? 1 : 0, Math.round(p.x * 50) / 50, Math.round(p.z * 50) / 50, Math.round(camYaw * 100) / 100); } raiseHere(k, p, camYaw);
}
function cantBuild(k, p) { return built.length >= MOST_BUILT ? 'You have enough buildings' : flat(p, fireAt()) < 3.6 ? 'Too close to the fire' : Math.abs(p.x) > HALF_W - 1.5 || Math.abs(p.z) > G - 7 || deep(p) || covers.some(c => Math.hypot(c[0] - p.x, c[1] - p.z) < c[2] + (k === 'tower' ? 1.5 : .75)) ? 'Something is in the way here' : ''; }
function raiseHere(k, p, yaw) { if (FX().wd < COSTS[k] || cantBuild(k, p)) return; FX().wd -= COSTS[k]; const b = putBuild(k, p, yaw); b.id = buildNo = buildNo % 4000 + 1; b.hp = b.max = k === 'wall' ? 150 : 130; play('clang', p); smoke(p.clone().setY(p.y + .5), 5, .6); covers = [...covers, ...b.solid]; for (const u of units) if (!u.puppet && !u.dead && flat(u.pos, p) < 1.2) u.push.add(fwd(yaw + PI, 6)); }
const packBuilt = () => built.map(b => (b.k === 'tower' ? 'B' : 'A') + enc(b.id || 0, 2) + encPos(b.p) + encYaw(b.yaw) + enc(b.hp / b.max * 63, 1)).join('');
function readBuilt(str) { if (typeof str !== 'string') return; const seen = new Set(); let more = []; for (let i = 0; i + 12 <= str.length && i < 12 * 30; i += 12) { const id = dec(str, i + 1, 2); seen.add(id); let b = built.find(b => b.id === id); if (!b) { b = putBuild(str[i] === 'B' ? 'tower' : 'wall', decPos(str, i + 3), decYaw(str, i + 9)); b.id = id; b.max = 100; more.push(...b.solid); play('clang', b.p); } b.hp = dec(str, i + 11, 1) / 63 * b.max; } if (more.length) covers = [...covers, ...more]; for (const b of [...built]) if (!seen.has(b.id)) breakBuild(b); }
// ---------- every frame, on every computer ----------
let nightWas = {};
function nightTick(dt) {
  const yes = mode() === 'night' && gs && (state === 'play' || paused() || state === 'won' || state === 'lost'); $('bld').hidden = !(yes && state === 'play' && player && !player.dead); if (!yes) { if (hearthM) { scene.remove(hearthM); hearthM = null; } nightWas = {}; return; } const x = FX(), f = fireAt();
  for (const u of units) if (u.team === 'them' && !u.dead && u.look !== 'zombie') { const b = u.boss; zombify(u); if (b) u.c = { ...u.c, r: 1.3 }; }
  if (!guest()) sky2 = state === 'play' && x.ph ? 3 : 0;
  if (!hearthM) { hearthM = meshOf(cached('hearth', hearthParts)); hearthM.glow = new T.PointLight(0xffa04a, 0, 24, 1.2); hearthM.glow.position.y = 2.4; hearthM.add(hearthM.glow); scene.add(hearthM); } hearthM.position.copy(f); const k = Math.max(0, x.hp) / 100; hearthM.glow.intensity = (1 + 9 * darkK) * (.35 + k * .65) * (1 + Math.sin(time * 11) * .06 + Math.sin(time * 23) * .05);
  if (k > 0 && !paused() && Math.random() < dt * (14 + 30 * k)) burst(f.clone().add(V(rand(-.4, .4), .5, rand(-.4, .4))), 1, pick([0xff9a3c, 0xffd23c, 0xff5a2a]), { speed: .9, size: .3 + .45 * k, life: .5 + .35 * k, g: -6 });
  if (state !== 'play') return; if (x.ph !== nightWas.ph || x.n !== nightWas.n) { if (x.ph) { say('Night ' + x.n + (x.n > 2 && x.n % 2 ? ': a giant zombie is coming!' : ' of ' + maxNow() + '. They are coming!'), 3); play('thunder'); } else if (x.n > 1) { say('The sun is up! You survived night ' + (x.n - 1), 3); play('horn'); } nightWas = { ph: x.ph, n: x.n }; }
  for (const k2 of ['wall', 'tower']) { const b = $(k2 === 'wall' ? 'blw' : 'blt'), t = (touch ? '' : k2 === 'wall' ? 'N  ' : 'M  ') + BUILDS[k2].name + ': ' + COSTS[k2] + ' wood'; if (b.textContent !== t) b.textContent = t; b.classList.toggle('no', x.wd < COSTS[k2]); } const t = 'Wood: ' + (x.wd || 0); if ($('blc').textContent !== t) $('blc').textContent = t;
}

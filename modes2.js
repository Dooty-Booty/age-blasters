// Infection: everybody who gets caught becomes a zombie.
// Role 1 is a zombie, role 0 is still healthy. The roles travel with the tally, like in hide and seek, and everybody's computer dresses the zombies.
MODES.zombie = { name: 'Infection', text: 'One of you is a zombie. Everybody the zombies catch becomes a zombie too. Stay healthy until the time is up.', who: 'Up to 6 players', max: 6, flat: 1, fill: 6, time: 8, bare: 1 };
const teamsByRole = () => mode() === 'hide' || mode() === 'zombie', undead = u => !!u && mode() === 'zombie' && role(u) === 1;
const ROT = 0x86b85a, rotten = L => L.map(q => q.c === SKIN ? { ...q, c: ROT } : q);
SKINS.zombie = { body: (t, elite, type) => [...rotten(bodyParts(t, false, 'archer').slice(0, 17)), P(box(.24, .1, .05), 0x4a1518, [.03, 1.4, .34], [0, 0, .15], { ink: 0 }), P(box(.05, .06, .05), 0xfff6dc, [-.03, 1.425, .36], [0, 0, .15], { ink: 0 }), P(box(.05, .06, .05), 0xfff6dc, [.08, 1.385, .36], [0, 0, .15], { ink: 0 }), ...[[-.2, 1.9, .05, .5], [0, 1.97, -.05, 0], [.17, 1.92, .08, -.45], [.05, 1.9, -.24, -.1]].map(([x, y, z, r]) => P(new T.ConeGeometry(.09, .34, 5), 0x3c4a2a, [x, y, z], [0, 0, r])), ...[[-.2, .95, .3], [.22, .72, .31]].map(p => P(ball(.09), ROT, p, [0, 0, 0], { ink: 0, s: [1.2, .8, .6] }))], arm: t => rotten(armParts(t)) };
HANDS.zombie = { skin: ROT, sleeve: 0x6b5a48 };
Object.assign(GOALS, { zombie: {
  start(g) { g.x = { ph: 0 }; for (const r of here()) r.role = r.first = 0; }, aim: u => hunt(u),
  line(g) { const n = here().filter(r => !r.role).length, me = mine()?.role; return !g.x.ph ? 'Spread out! One of you becomes a zombie' : me ? 'Catch them: ' + n + ' left. Hit somebody once' : n === 1 ? 'You are the last one! Hold on' : 'Stay away from the zombies. ' + n + ' are healthy'; },
  fell(g, u, by) { const r = rec(u), b = rec(by); if (r && !r.role && g.x.ph) turnZombie(u, by); else if (b && !b.role) b.pts++; },
  tick(g) { if (!g.x.ph) return; const L = here(), ok = L.filter(r => !r.role); if (!ok.length) return winners(L.filter(r => r.first).map(r => r.slot)); if (ok.length === L.length) { const r = pick(L); r.role = 1; } }, // all the zombies left the game: a new one
  late(g) { if (!g.x.ph) { g.x.ph = 1; g.t = 150; const r = pick(here()); if (r) r.role = r.first = 1; return; } const L = here().filter(r => !r.role); for (const r of L) r.pts += 3; winners(L.map(r => r.slot)); },
} });
function turnZombie(u, by) { const r = rec(u), b = rec(by); if (!r || r.role) return; r.role = 1; if (b && b !== r) { b.pts++; b.k++; b.best = Math.max(b.best, ++b.streak); } u.hp = u.max; u.stun = .6; u.safe = 1; }
// A zombie's hit never hurts a healthy player: it turns them. Gives back true when that is all that happens.
function bitten(u, src, o) { if (!undead(src) || undead(u) || !rec(u) || !FX().ph) return false; if (!o.bullet || o.arrow) turnZombie(u, src); return true; }
function zombify(u) { u.era = 'old'; u.look = 'zombie'; u.perch = null; u.hide = u.bag = null; u.tool = null; u.burst = 0; setType(u, 'soldier'); burst(u.pos.clone().setY(u.pos.y + 1), 16, [0x9ad84a, 0x5a8a2c], { speed: 4, size: .18, life: .7 }); if (u.hero) { ads = 0; input.block = false; dressPad(); } }
function zombiesTick() { for (const u of units) if (!u.dead && undead(u) && u.look !== 'zombie') zombify(u); }
function scaredBot(u, dt) { // healthy computer players run from a zombie that comes close, and shoot while they back away
  if (mode() !== 'zombie' || !u.bot || undead(u) || !FX().ph) return false; if (u.fearT > time && u.fearTo) { u.crouch = 0; steer(u, u.fearTo, 1, 1.28, null, null, dt); return true; }
  const z = nearest(units.filter(e => undead(e) && !e.dead), u.pos); if (!z || flat(z.pos, u.pos) > (u.gun ? 7 : 9)) return false; let best = null, q = -1e9; // the best of a few places: far from every zombie, and not through one
  for (let i = 0; i < 8; i++) { const a = i * PI / 4 + rand(-.3, .3), p = V(clamp(u.pos.x + Math.sin(a) * 13, 2 - HALF_W, HALF_W - 2), 0, clamp(u.pos.z + Math.cos(a) * 13, 6 - G, G - 6)); if (deep(p)) continue; let s = flat(p, u.pos) * .4; for (const e of units) if (undead(e) && !e.dead) { const m = u.pos.clone().lerp(p, .5); s += Math.min(18, flat(e.pos, p)) + Math.min(10, flat(e.pos, m)); } if (s > q) { q = s; best = p; } }
  if (!best) return false; u.hide = u.bag = u.slide = null; u.low = 0; u.fearTo = best; u.fearT = time + rand(1, 1.7); return true;
}

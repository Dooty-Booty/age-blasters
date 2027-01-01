// Building in front of your castle between the rounds (only when you play the big battle on your own): walls to hide behind, towers and cannons that shoot by themselves.
// save.build says what stands on which spot. What you build stays for every round. If enemies break something, it is back in the next round.
const BUILDS = {
  wall: { name: 'Wall', gold: 30, most: 18, text: 'Stops bullets', icon: '<path d="M2 20V9h4v3h4V9h4v3h4V9h4v11zM2 16h20M8 12v4M15 16v4"/>' },
  tower: { name: 'Tower', gold: 80, most: 4, text: 'Shoots the closest enemy', icon: '<path d="M6 21l2-11h8l2 11M5 10V4h3v2h2.500V4h3v2H16V4h3v6zM7 16h10"/>' },
  cannon: { name: 'Cannon', gold: 120, most: 3, text: 'Big bang every few seconds', icon: '<path d="M4 13L17 5l3 5-12 7z"/><circle cx="8" cy="18" r="3.500"/>' },
};
const LOT = [13, 8.5, 4].flatMap(z => [-16.5, -11, -5.5, 5.5, 11, 16.5].map(x => [x, z + 4])); let built = [], tool2 = 'wall';
let lotsFor = null, lotsAt = [];
function lotAt(i) { // where spot i really is on this map: a few steps to the side when something is in the way
  if (lotsFor !== mapId) { lotsFor = mapId; lotsAt = []; const C = mapCovers(); for (const [x, z] of LOT) { let at = null; for (let n = 0; n < 60 && !at; n++) { const r = Math.sqrt(n) * .6, t = n * 2.4, X2 = x + Math.sin(t) * r, Z2 = z + Math.cos(t) * r, p = W(forts.us, X2, Z2); if (Math.abs(X2) < 3.6 || Math.abs(X2) > 18.5 || Z2 < 6 || deep(p) || C.some(c => Math.hypot(c[0] - p.x, c[1] - p.z) < c[2] + 1.7) || lotsAt.some(q => q && Math.abs(q.x - p.x) < 4 && Math.abs(q.z - p.z) < 3) || Math.abs(land(p.x + 1.4, p.z) - land(p.x - 1.4, p.z)) > 1.2) continue; at = p.setY(ground(p)); } lotsAt.push(at); } }
  return lotsAt[i];
}
const lotFree = i => !!lotAt(i);
const wallParts = () => { const L = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) L.push(P(box(.86, .5, .7), [0xa9a49a, 0x98938a, 0xb8b3a8][(x * 2 + y) % 3], [(x - 1.5) * .87 + (y % 2 ? .12 : -.06), .25 + y * .5, 0], [0, 0, 0], { flat: 1 })); for (const x of [-1.25, 0, 1.25]) L.push(P(box(.6, .4, .7), 0x98938a, [x, 1.68, 0])); return L; };
const towerParts = () => { const L = [P(box(2.5, .2, 2.5), 0x8a5a30, [0, 3.6, 0]), P(box(2.1, .14, .16), 0x6b3f20, [0, 1.9, 1]), P(box(2.1, .14, .16), 0x6b3f20, [0, 1.9, -1])]; for (const x of [-1, 1]) for (const z of [-1, 1]) L.push(P(box(.24, 3.7, .24), 0x8a5a30, [x, 1.8, z]), P(box(.2, 1, .2), 0x8a5a30, [x * 1.1, 4.1, z * 1.1])); for (const s of [-1, 1]) L.push(P(box(2.4, .3, .1), 0xb07a44, [0, 4.35, s * 1.15]), P(box(.1, .3, 2.4), 0xb07a44, [s * 1.15, 4.35, 0]), P(box(.12, 2.7, .1), 0x6b3f20, [s * 1, 1.8, 0], [.75 * s, 0, 0])); L.push(P(box(.9, .9, .06), 0xd8402f, [0, 2.8, -1.16])); return L; };
function putBuild(k, p, yaw = PI) { // one wall, tower or cannon on the field. The nights use it too, with walls that stand in any direction
  const look = age().base === 'mod' ? 'old' : evo(), b = { k, p, hp: k === 'wall' ? 220 : 110, max: k === 'wall' ? 220 : 110, t: rand(.5, 2), yaw, solid: [] }; let m;
  if (k === 'cannon') { const f = makeFighter('us', 'cannon', false, look); f.rider.visible = false; m = f.root; b.solid = [[p.x, p.z, 1, 1.1]]; } else { m = meshOf(cached('build' + k, k === 'wall' ? wallParts : towerParts)); b.solid = k === 'wall' ? [-1.15, 0, 1.15].map(x => [p.x + Math.cos(yaw) * x, p.z - Math.sin(yaw) * x, .72, 1.75]) : [[p.x, p.z, 1.35, 4.2]]; if (k === 'tower') { const f = makeFighter('us', 'archer', false, lookFor(eraOf('us'))); f.root.position.y = 3.7; if (f.m.sword) { f.m.armR.rotation.set(-1.1, .1, 0); f.m.armL.rotation.set(-1.35, -.6, 0); } else f.m.armL.rotation.x = -1.4; m.add(f.root); b.man = f.root; } }
  m.position.copy(p); m.rotation.y = k === 'tower' ? 0 : yaw; if (b.man) b.man.rotation.y = PI; b.m = m; scene.add(m); built.push(b); return b;
}
function raiseBuilds() { // at the start of a round
  clearBuilds(); if (arena() || !save.build) return; const more = [];
  for (const i in save.build) { const k = save.build[i]; if (!BUILDS[k] || !LOT[i] || !lotFree(i)) continue; more.push(...putBuild(k, lotAt(i).clone()).solid); }
  if (more.length) covers = [...covers, ...more];
}
function clearBuilds() { for (const b of built) scene.remove(b.m); built = []; }
function breakBuild(b) { scene.remove(b.m); built.splice(built.indexOf(b), 1); covers = covers.filter(c => !b.solid.includes(c)); smoke(b.p.clone().setY(b.p.y + 1), 10, 1); burst(b.p.clone().setY(b.p.y + 1), 22, [0x8a5a30, 0xa9a49a], { speed: 7, size: .28, life: 1 }); play('boom', b.p); say('They broke ' + (coop() ? 'a ' : 'your ') + BUILDS[b.k].name.toLowerCase() + '!', 1.6); }
function buildsTick(dt) {
  if (state !== 'play') { if (state === 'title' || state === 'shop') { if (built.length) clearBuilds(); } return; }
  if (!guest()) for (const b of [...built]) { const foes4 = units.filter(e => e.team === 'them' && !e.dead && !e.perch && !on(e, 'unseen')), close2 = foes4.filter(e => flat(e.pos, b.p) < (b.k === 'wall' ? 2.6 : 3)).length; if (close2) { b.hp -= dt * (b.k === 'wall' ? 5 : 9) * Math.min(4, close2); if (Math.random() < dt * 3) { burst(b.p.clone().setY(b.p.y + 1), 4, 0xa9a49a, { speed: 3, size: .16 }); } if (b.hp <= 0) { breakBuild(b); continue; } }
    if (b.k === 'wall' || (b.t -= dt) > 0) continue; const from = b.p.clone().setY(b.p.y + (b.k === 'tower' ? 5.1 : 1.3)), L = foes4.filter(e => flat(e.pos, b.p) < Math.min(farEyes(), b.k === 'tower' ? 24 : 42) && (b.k === 'tower' || flat(e.pos, b.p) > 7)), e = b.k === 'tower' ? nearest(L.filter(e => clearShot(from, e, b)), b.p) : L.length ? L.map(e => ({ e, n: L.filter(o => flat(o.pos, e.pos) < 4).length + Math.random() * .5 })).sort((a, c) => c.n - a.n)[0].e : null; if (!e) { b.t = .4; continue; }
    const yaw = Math.atan2(e.pos.x - b.p.x, e.pos.z - b.p.z); if (b.man) b.man.rotation.y = yaw; else b.m.rotation.y = yaw;
    if (b.k === 'tower') { b.t = 1.3; show('spark', from, mid(e)); damage(e, 13 * (1 + .1 * save.up.army), null, { from: b.p.clone(), kb: 1, bullet: 1, arrow: 1 }); play('bow', b.p); }
    else { b.t = 5; const to = e.pos.clone().addScaledVector(e.vel, .6); to.y = ground(to); from.add(fwd(yaw, 1.6)); shoot(from, to, 'ball', null, 'us', Math.max(14, from.distanceTo(to) / 1.1)); smoke(from, 6, .8); play('boom', from); } }
}
function clearShot(from, e, b) { const p = from.clone(), q = mid(e), n = Math.ceil(p.distanceTo(q)); for (let k = 0; k < n - 1; k++) { p.lerp(q, 1 / (n - k)); if (Math.hypot(p.x - b.p.x, p.z - b.p.z) > 1.6 && solidAt(p)) return false; } return true; }
// ---------- the plan in the shop ----------
function buildPlan() {
  const B = save.build ||= {}, tools2 = $('bdt'), grid = $('bdg'); tools2.textContent = grid.textContent = ''; const count = k => Object.values(B).filter(q => q === k).length;
  for (const k of [...Object.keys(BUILDS), 'sell']) { const D = BUILDS[k], b = document.createElement('button'); b.className = tool2 === k ? 'sel' : ''; if (D) b.insertAdjacentHTML('afterbegin', icon(D.icon)); const s = document.createElement('span'); s.textContent = D ? D.name + ': ' + D.gold + ' gold' : 'Take away'; b.append(s); b.onclick = () => { tool2 = k; buildPlan(); }; tools2.append(b); }
  $('bds').textContent = tool2 === 'sell' ? 'Tap something you built. You get half of the gold back.' : BUILDS[tool2].text + '. Tap a place to build it. You have ' + count(tool2) + (BUILDS[tool2].most < 18 ? ' of ' + BUILDS[tool2].most : '') + '.';
  LOT.forEach((_, i) => { const k = B[i], free = lotFree(i), b = document.createElement('button'); b.setAttribute('aria-label', k ? BUILDS[k].name : free ? 'Empty place' : 'You can\'t build here'); if (k) b.insertAdjacentHTML('afterbegin', icon(BUILDS[k].icon)); b.className = k ? 'has' : ''; b.disabled = !free && !k; if (i % 6 === 3) b.style.gridColumn = '5'; b.onclick = () => lotTap(i); grid.append(b); });
}
function lotTap(i) { const B = save.build, k = B[i], D = BUILDS[tool2], note = t => { $('bds').textContent = t; };
  if (!D) { if (!k) return note('There is nothing here.'); save.gold += Math.floor(BUILDS[k].gold / 2); delete B[i]; } else { if (k) return note('There is a ' + BUILDS[k].name.toLowerCase() + ' here already. Choose "Take away" first.'); if (Object.values(B).filter(q => q === tool2).length >= D.most) return note('You can have ' + D.most + ' of these.'); if (save.gold < D.gold) return note('You need ' + D.gold + ' gold for this.'); save.gold -= D.gold; B[i] = tool2; }
  play(D ? 'clang' : 'coin'); store(); const y = $('shop').scrollTop; shop(); $('shop').scrollTop = y; }

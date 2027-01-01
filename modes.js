// The game modes, and the numbers behind the stats screen. mode() is '' for the usual battle, or one of MODES.
// Everybody who plays has a slot (0 is the player who runs the battle) and a row in tally: name, points, kills, deaths and so on.
// Alone, or with too few friends, computer players (bots) take the empty places. The computer that runs the battle decides everything;
// packTally() and gs.x (sent by packGoal) bring it to the others, and everybody draws it in modesTick().
const LEVELS = [['mod', 'soldier'], ['robot', 'soldier'], ['pirate', 'soldier', 1], ['mod', 'archer'], ['robot', 'soldier', 1], ['old', 'archer'], ['cave', 'soldier', 1], ['pirate', 'archer'], ['old', 'soldier'], ['cave', 'soldier']]; // gun game: evolution, job, special weapon
// flat: no two teams, everybody sees the map the same way round. free: everybody is against everybody. rounds: who falls waits for the next round. fill: how many players at least.
const MODES = {
  one: { name: '1 against 1', text: 'Only you and one other player. First to 10 wins.', who: '2 players', max: 10, size: 1 },
  two: { name: '2 against 2', text: 'Two small teams and no soldiers. First team to 20 wins.', who: '2 to 4 players', max: 20, size: 2 },
  ffa: { name: 'Everyone for themselves', text: 'No teams. Everybody fights everybody. First to 15 wins.', who: 'Up to 6 players', max: 15, flat: 1, free: 1, fill: 4, time: 480 },
  gun: { name: 'Gun game', text: 'Every win gives you the next weapon. First to win with all 10 is the winner.', who: 'Up to 6 players', max: LEVELS.length, flat: 1, free: 1, fill: 4, time: 480, bare: 1 },
  shot: { name: 'One shot', text: 'Snipers only. One hit and you are out. Win 3 rounds.', who: 'Up to 6 players', max: 3, flat: 1, free: 1, fill: 4, rounds: 1, time: 100, bare: 1 },
  waves: { name: 'Survive the waves', text: 'You and your friends against armies that get stronger and stronger.', who: '1 to 6 players', max: 100, flat: 1 },
  hide: { name: 'Hide and seek', text: 'Some turn into objects and hide. The others look for them.', who: 'Up to 6 players', max: 6, flat: 1, fill: 4, time: 20, bare: 1 },
  last: { name: 'Last one standing', text: 'The safe area gets smaller and smaller. Win 2 rounds.', who: 'Up to 6 players', max: 2, flat: 1, free: 1, fill: 4, rounds: 1, time: 130 },
  cup: { name: 'Tournament', text: 'Two play, the others watch. Winners play each other until one is left.', who: '4 to 6 players', max: 3, flat: 1, free: 1, fill: 4, rounds: 1, time: 90 },
  rank: { name: 'Ranked 1 against 1', text: 'Win to get a star, lose and you drop one. Three stars and you go up a rank.', who: '2 players', max: 7, size: 1 },
};
const isMode = m => typeof m === 'string' && Object.hasOwn(MODES, m), mode = () => duel() ? vs.mode : isMode(opt.mode) ? opt.mode : '', rule = () => MODES[mode()] || {}, isFlat = m => !!MODES[m]?.flat, arena = () => duel() || !!mode();
const tally = new Map(), rec = u => u && u.slot !== undefined ? tally.get(u.slot) : undefined, mySlot = () => duel() && vs.role === 'g' ? vs.me?.slot || 0 : 0, mine = () => tally.get(mySlot());
let my = { shots: 0, hits: 0, t: 0, gate: 0 }, myKit = 'soldier', soloLife = 0, wins = [], myRound = 0, seenX = {}, ringM = null;
const FX = () => gs?.x || {}, here = () => [...tally.values()].filter(r => !r.gone), role = u => rec(u)?.role || 0;
// is b an enemy of a? With teams that is easy. Everybody for themselves: everybody else. Hide and seek: hiders against seekers.
const foe = (a, b) => { if (!a || !b || a === b) return false; const m = mode(); if (teamsByRole()) return a.slot !== b.slot && role(a) !== role(b); if (MODES[m]?.free) return a.slot !== b.slot; return a.team !== b.team; };
const foesOf = u => units.filter(e => foe(u, e) && !e.dead && !e.perch);
const BOTS = ['Max', 'Zoe', 'Rocky', 'Luna', 'Sparky', 'Nova'];
const newRow = (slot, name, team, bot = 0) => { const r = { slot, name, team, bot, pts: 0, k: 0, d: 0, h: 0, dmg: 0, streak: 0, best: 0, role: 0, prop: 0, lk: bot ? botLook() : 0, out: false, gone: false, n: 0, t: 0 }; tally.set(slot, r); return r; };
const teamIn = p => isFlat(mode()) ? coop() ? 'us' : 'them' : p.team; // on which side a guest stands for the computer that runs the battle

function startTally() { // before a match: a row for everybody, and computer players for the empty places
  tally.clear(); my = { shots: 0, hits: 0, t: 0, gate: 0 }; wins = []; myRound = 1; seenX = {}; soloLife = 0; if (guest()) return; const D = rule();
  if (duel()) for (const p of players()) newRow(p.slot, p.name, p.slot ? teamIn(p) : 'us'); else newRow(0, cleanName(opt.name, 'You'), 'us');
  const add = team => { const slot = [0, 1, 2, 3, 4, 5].find(i => !tally.has(i)); if (slot === undefined) return false; newRow(slot, BOTS.find(n => ![...tally.values()].some(r => r.name === n)), team, 1); return true; };
  if (D.mates) while (tally.size < Math.max(1, D.mates - heroTeam().length) && add('us')); if (D.fill) while (tally.size < D.fill && add('them')); if (D.size) { const count = t => [...tally.values()].filter(r => r.team === t).length, n = Math.max(D.size, count('us'), count('them')); for (const t of TEAMS) while (count(t) < n && add(t)); }
}
function startBots() { if (guest()) return; for (const r of tally.values()) if (r.bot && (!FX().play || FX().play.includes(r.slot))) spawnBot(r); }
const ringSpot = i => { const a = [0, 3, 1, 4, 2, 5][i % 6] * PI / 3 + .5; for (let n = 0; n < 60; n++) { const k = Math.max(.1, .8 - n * .006), p = V(Math.sin(a) * (HALF_W - 5) * k + rand(-1, 1) * n * .12, 0, Math.cos(a) * (G - 13) * k + rand(-1, 1) * n * .12); if (Math.abs(p.x) < HALF_W - 2 && Math.abs(p.z) < G - 8 && [0, 1, 2, 3].every(q => land(p.x + Math.sin(q * PI / 2) * 1.6, p.z + Math.cos(q * PI / 2) * 1.6) > DROWN + .5) && !covers.some(c => Math.hypot(c[0] - p.x, c[1] - p.z) < c[2] + .9)) return p.setY(ground(p)); } return safeSpot(); };
const startsAt = (slot, team, first) => racing() ? raceStart(slot) : mode() === 'night' ? fireAt().clone().add(V(Math.sin(slot * 1.05 + .5) * 3.6, 0, Math.cos(slot * 1.05 + .5) * 3.6)) : mode() === 'waves' ? W(forts.us, [0, -2, 2, -4, 4, 6][slot] || 0, 7) : first || rule().rounds ? rule().flat ? ringSpot(slot) : W(forts[team], [0, -2, 2, -4, 4, 6][slot] || 0, 7) : mode() === 'egg' ? W(forts[team], rand(-9, 9), 6) : farSpot({ slot, team });
const kitNow = () => ({ shot: 'archer', gun: 'soldier', hide: 'soldier', race: 'bike' })[mode()] || myKit;
function spawnBot(r) {
  const type = racing() ? 'bike' : mode() === 'shot' ? 'archer' : mode() === 'hide' || Math.random() < .7 ? 'soldier' : 'archer', u = spawn(r.team, type, { bot: true, slot: r.slot, at: startsAt(r.slot, r.team, !r.n) }); r.n++; r.t = 3; u.who = r.name; u.brave = rand(.2, .65); u.yaw = Math.atan2(-u.pos.x, -u.pos.z); return u;
}
const botMight = () => mode() === 'rank' ? 1.2 + .22 * rankAt().i : coop() ? 1 : 1.6;
function botsTick(dt) { if (rule().rounds) return; for (const r of tally.values()) if (r.bot && !r.gone && !units.some(u => u.slot === r.slot && !u.dead) && (r.t -= dt) <= 0) spawnBot(r); }
function winners(slots) { wins = slots; victory(slots.includes(mySlot()) ? 'us' : 'them'); }
function seatGuest(p) { const was = tally.get(p.slot); if (vs.quick && was && !isFlat(mode())) p.team = was.team; if (was?.bot) for (const u of units.filter(u => u.slot === p.slot)) drop(units, u); const r = newRow(p.slot, p.name, teamIn(p)); if (rule().rounds && FX().ph) { r.out = true; (gs.x.out ||= []).push(p.slot); if (!gs.x.play) gs.x.play = here().filter(q => q.slot !== p.slot).map(q => q.slot); } if (teamsByRole()) r.role = mode() === 'zombie' && FX().ph ? 1 : 0; } // somebody comes in later: they take over a computer player, and wait for the next round
function leaveSeat(slot) { const r = tally.get(slot); if (r) r.gone = true; if (gs?.x?.out && !gs.x.out.includes(slot)) gs.x.out.push(slot); }

// ---------- counting ----------
function hitCounts(u, amt, src, o) { const r = rec(src); if (!r || src.slot === u.slot) return; r.dmg += Math.min(amt, Math.max(0, u.hp)); if (o.head) r.h++; }
function fallCounts(u, src) { // who fell, and who did it (also when they were pushed into a pit a moment ago). Gives back who did it
  const by = src && src.slot !== undefined && foe(src, u) ? src : u.lastT > time - 5 && u.lastBy && foe(u.lastBy, u) ? u.lastBy : null, a = rec(u), b = rec(by); if (a) { a.d++; a.streak = 0; } if (b) { b.k++; b.best = Math.max(b.best, ++b.streak); } return by;
}
const canHurt = () => { const m = mode(); return m !== 'race' && !(MODES[m]?.rounds || teamsByRole()) || FX().ph !== 0; };

// ---------- the rules of each mode (the usual ones are in goals.js) ----------
const board = () => here().sort((a, b) => b.pts - a.pts || b.k - a.k || a.d - b.d), nameAt = slot => slot === mySlot() ? 'You' : tally.get(slot)?.name || 'Somebody';
const byKills = { start() {}, tick() {}, fell(g, u, by) { const r = rec(by); if (!r || r === rec(u)) return; r.pts = Math.min(maxNow(), r.pts + 1); if (r.pts >= maxNow()) winners([r.slot]); }, aim: u => hunt(u), late(g) { const [a, b] = board(); if (b && a.pts === b.pts) { g.t = 30; say('A tie! 30 seconds more', 2.4); } else winners([a.slot]); } };
const byRounds = { // one life each round
  start(g) { g.x = { r: 1, ph: 1, out: [] }; if (mode() === 'cup') drawCup(g); if (mode() === 'last') newZone(g); },
  fell(g, u) { const r = rec(u); if (g.x.ph && r && !g.x.out.includes(r.slot)) g.x.out.push(r.slot); },
  tick(g, dt) { const x = g.x; if (!x.ph) { if ((g.wait -= dt) <= 0) nextRound(g); return; } if (mode() === 'last') shrink(g, dt); if (state !== 'play') return;
    const left = here().filter(r => (!x.play || x.play.includes(r.slot)) && !x.out.includes(r.slot)); if (left.length < 2) endRound(g, left[0]); },
  late(g) { const x = g.x; if (!x.ph) { g.t = 5; return; } const left = here().filter(r => (!x.play || x.play.includes(r.slot)) && !x.out.includes(r.slot)), hp = r => units.find(u => u.slot === r.slot && !u.dead)?.hp || 0; endRound(g, left.sort((a, b) => hp(b) - hp(a))[0]); }, // time is up: the healthiest one wins
  aim: u => hunt(u),
};
function endRound(g, r) {
  const x = g.x; x.ph = 0; x.won = r ? r.slot : -1; g.wait = 3.5; if (mode() === 'cup') return cupRound(g, r); if (!r) return; r.pts++; if (r.pts >= maxNow()) winners([r.slot]);
}
function nextRound(g) { // everybody starts again; the guests' computers see the new number and bring their own player back (seat)
  const x = g.x; x.r++; x.ph = 1; x.out = []; g.t = rule().time; if (mode() !== 'cup') x.play = null; else if (g.up) { Object.assign(x, g.up); g.up = null; } while (shots.length) drop(shots, shots[0]); while (blades.length) drop(blades, blades[0]); clearTraps(); if (mode() === 'last') newZone(g);
  if (vs) for (const p of vs.guests.values()) { if (p.unit && units.includes(p.unit)) drop(units, p.unit); p.unit = null; p.min = (p.seen || 0) + 1; }
  for (const u of units.filter(u => u.bot)) drop(units, u); startBots();
}
// the tournament: a list of who is still in, played two at a time. An odd one out goes on without a match.
function drawCup(g) { const L = here().map(r => r.slot).sort(() => Math.random() - .5); g.cup = { in: L, next: [], at: 0, score: {} }; cupPair(g); Object.assign(g.x, g.up); g.up = null; }
function cupPair(g) { const c = g.cup; for (;;) { if (c.at >= c.in.length) { c.in = c.next; c.next = []; c.at = 0; } if (c.in.length === 1) return winners([c.in[0]]); const [a, b] = c.in.slice(c.at, c.at + 2); if (b === undefined) { c.next.push(a); c.at += 2; continue; } if (tally.get(a)?.gone || tally.get(b)?.gone) { c.next.push(tally.get(a)?.gone ? b : a); c.at += 2; continue; } c.score = { [a]: 0, [b]: 0 }; g.up = { play: [a, b], ms: [0, 0], fin: c.in.length === 2 ? 1 : 0 }; return; } }
function cupRound(g, r) { const c = g.cup, x = g.x; if (!r) return; c.score[r.slot]++; x.ms = x.play.map(s => c.score[s]); if (c.score[r.slot] < 2) return; r.pts++; c.next.push(r.slot); c.at += 2; g.wait = 5; cupPair(g); }
// the safe area
function newZone(g) { const x = g.x; x.R = 66; x.zx = Math.round(rand(-.4, .4) * HALF_W); x.zz = Math.round(rand(-.4, .4) * G); }
const outside2 = (p, k = 1) => mode() === 'last' && FX().R !== undefined && Math.hypot(p.x - FX().zx, p.z - FX().zz) > FX().R * k;
function shrink(g, dt) { const x = g.x; x.R = Math.max(2.5, x.R - dt * .62); for (const u of [...units]) if (!u.dead && !u.puppet && u.slot !== undefined && outside2(u.pos)) { u.hp -= 11 * dt; u.calmT = 0; if (u.hero) { hurt = Math.max(hurt, .35); } if (u.hp <= 0) die(u, null, V(0, 0, 1)); if (state !== 'play') return; } }
// the waves
const waveType = w => { const q = Math.random(), few = (k, m) => alive('them').filter(u => u.type === k).length < m; return w > 3 && q < .1 && few('cannon', w > 8 ? 2 : 1) ? 'cannon' : w > 2 && q < .26 && few('horse', 2) ? 'horse' : w > 1 && q < .5 && few('archer', 3 + Math.floor(w / 4)) ? 'archer' : 'soldier'; };
Object.assign(GOALS, {
  two: { ...GOALS.one, line: () => 'Beat the other team. First to ' + maxNow() + ' wins' }, rank: { ...GOALS.one, line: () => 'Beat them. First to ' + maxNow() + ' wins. You are ' + rankText() },
  ffa: { ...byKills, line: () => 'Everybody for themselves. First to ' + maxNow() + ' wins' },
  gun: { ...byKills, line: () => { const r = mine(), n = r ? r.pts : 0; return n >= LEVELS.length - 1 ? 'Last weapon! One more win' : 'Win a fight to get the next weapon'; } },
  shot: { ...byRounds, line: g => g.x.ph ? 'One hit and you are out. ' + leftText() : 'Next round in a moment' }, last: { ...byRounds, line: g => !g.x.ph ? 'Next round in a moment' : outside2(player.pos) ? 'Get back inside the ring!' : 'Stay inside the ring. ' + leftText() },
  cup: { ...byRounds, line: g => (g.x.fin ? 'Final: ' : 'Match: ') + (g.x.play || []).map((s, i) => nameAt(s) + ' ' + (g.x.ms?.[i] || 0)).join(' against ') + '. First to 2' },
  waves: { clock: 0, start(g) { g.t = 999; g.x = { w: 0, ph: 0, left: 0, lives: 2 }; g.brk = 4; g.q = 0; g.next = 0; }, aim: u => hunt(u), line: g => g.x.ph ? g.x.left + ' left · ' + (g.x.lives === 1 ? '1 extra life' : g.x.lives + ' extra lives') : 'Get ready for wave ' + (g.x.w + 1),
    fell(g, u) { const r = rec(u); if (!r) return; if (g.x.lives > 0) g.x.lives--; else r.out = true; }, late(g) { g.t = 999; },
    tick(g, dt) { const x = g.x, crew = here(); g.t = 999; if (crew.length && crew.every(r => r.out)) { x.ph = 2; keepBest(x.w); winners([]); return; }
      if (!x.ph) { if ((g.brk -= dt) > 0) return; x.w++; x.ph = 1; g.q = 3 + x.w * 2 + (crew.length - 1) * 2; if (x.w % 5 === 0) { const b = giantFor('them'); b.hp = b.max = 350 + 60 * x.w; } }
      if (g.q > 0 && (g.next -= dt) <= 0 && alive('them').length < Math.min(15, 5 + x.w + crew.length)) { g.next = .55; g.q--; spawn('them', rideFor(waveType(x.w)), { foot: true, elite: x.w > 5 && Math.random() < .12 }); }
      x.left = g.q + alive('them').length; if (!x.left) { x.ph = 0; g.brk = 6; keepBest(x.w); if (x.w % 3 === 0) x.lives++; for (const r of crew) r.out = false; if (player && !player.dead) player.hp = Math.min(player.max, player.hp + 40); for (const u of units) if (u.friend && !u.dead) u.hp = Math.min(u.max, u.hp + 40); } } },
  hide: { start(g) { g.x = { ph: 0 }; const L = here().sort(() => Math.random() - .5), n = Math.max(1, Math.floor(L.length / 3)), kinds = propKinds(); L.forEach((r, i) => { r.role = i < n ? 0 : 1; r.first = r.role; r.prop = Math.floor(rand(0, kinds.length)); }); }, aim: u => seekSpot(u),
    line: g => { const n = here().filter(r => r.role).length, me = mine()?.role; return !g.x.ph ? me ? 'Hide! Attack changes your object' : 'They are hiding' : me ? 'Stand still! ' + n + (n === 1 ? ' hider is left' : ' hiders are left') : 'Find them: ' + n + ' left. Shoot things that look wrong'; },
    fell(g, u, by) { const r = rec(u); if (r?.role) { r.role = 0; const b = rec(by); if (b) b.pts++; } }, tick(g) { if (g.x.ph && !here().some(r => r.role)) winners(here().filter(r => !r.first).map(r => r.slot)); },
    late(g) { if (!g.x.ph) { g.x.ph = 1; g.t = 150; } else { const L = here().filter(r => r.role); for (const r of L) r.pts++; winners(L.map(r => r.slot)); } } },
});
GOALS.one.line = () => 'Beat ' + (rival()?.name || 'your friend') + '. First to ' + maxNow() + ' wins';
const rival = () => here().find(r => r.team === 'them'), leftText = () => { const x = FX(), n = here().filter(r => !(x.out || []).includes(r.slot)).length; return n + ' left'; };

// ---------- hide and seek ----------
let kindsOf = null, kindsFor = ''; function propKinds() { if (kindsFor === mapId && kindsOf) return kindsOf; kindsFor = mapId; const small = k => THINGS[k] && k !== 'fire' && Math.max(...THINGS[k].solid.map(([a, c, q]) => Math.hypot(a, c) + q)) < 1.95, L = [...new Set(thingsOf(MAP).map(t => t[0]))].filter(small).sort(); return kindsOf = L.length > 1 ? L.slice(0, 12) : ['barrels', 'crates', 'hay', 'pots']; }
const propped = u => !!u && mode() === 'hide' && role(u) === 1 && !u.dead, blind = u => mode() === 'hide' && FX().ph === 0 && !!rec(u) && role(u) === 0;
const veiled = (u, e) => { if (on(e, 'unseen')) return true; if (!propped(e) || e.spotted > time) return false; const d = flat(u.pos, e.pos); if (d < 4.5 || e.spd > 1 && d < 16) { e.spotted = time + 2.5; return false; } return true; };
function nextProp() { if (!(player.propAt > time)) { player.propAt = time + .35; const n = propKinds().length, r = mine(); if (!r) return; r.prop = (r.prop + 1) % n; if (guest()) netSend('o'); play('poof'); burst(player.pos.clone().setY(player.pos.y + 1), 10, 0xffffff, { speed: 4, size: .16 }); } }
function dressProp(u) { // the object somebody hides in. It only turns when they walk, so looking around doesn't give them away
  const yes = propped(u) && (!u.hero || state === 'play' || paused()), w = u.wears; if (!w) return; if (!yes) { if (w.prop) { u.root.remove(w.prop.m); for (const o of w.prop.was) o.visible = true; w.prop = null; u.c = (isGun(u) ? MODERN : CLASSES)[u.type]; } return; }
  const K = propKinds(), k = K[rec(u).prop % K.length]; if (w.prop?.k !== k || w.prop.map !== mapId) { const was = w.prop ? w.prop.was : u.root.children.filter(o => o.visible); if (w.prop) u.root.remove(w.prop.m); const m = meshOf(cached('prop' + MAP.look + k, () => { const parts = []; stoneCols = MAP.stone || [0xb9ac98, 0xa89a86, 0xc4b8a4]; THINGS[k].draw((geo, col, a, b, c, o = {}) => parts.push(P(geo, col, [a, b, c], [0, 0, 0], o)), 0); return parts; }, .05)); u.root.add(m); w.prop = { k, map: mapId, m, was, yaw: w.prop?.yaw ?? u.yaw }; u.c = { ...u.c, r: 1 }; }
  for (const o of w.prop.was) o.visible = false; if (u.spd > .4) w.prop.yaw = u.yaw; w.prop.m.rotation.y = w.prop.yaw - u.root.rotation.y; u.bar.visible = false;
}
function setSides() { // seekers and hiders: who is with you is red, like always
  if (!teamsByRole() || !player) return; for (const u of units) if (u !== player && u.slot !== undefined && !u.dead) { const t = foe(player, u) ? 'them' : 'us'; if (u.team !== t) { u.team = t; if (u.wears?.prop) { u.root.remove(u.wears.prop.m); u.wears = null; } setType(u, kindOf(u)); u.fill.material = barFg[t]; } } }
function seekSpot(u) { const s = u.seek; if (!s || time > s.till || flat(s.p, u.pos) < 2.2) { const L = units.filter(e => propped(e)), c = covers.length ? pick(covers) : null; let p = Math.random() < .3 && L.length ? pick(L).pos.clone().add(V(rand(-8, 8), 0, rand(-8, 8))) : c ? V(c[0], 0, c[1]) : safeSpot(); p.x = clamp(p.x, 2 - HALF_W, HALF_W - 2); p.z = clamp(p.z, 8 - G, G - 8); u.seek = { p, till: time + 16 }; } return u.seek.p; }
function botThink(u, dt) { // what computer players do differently; true when that is all
  if (mode() === 'last' && u.slot !== undefined && outside2(u.pos, .82)) { u.hide = u.bag = u.slide = null; u.low = 0; u.crouch = 0; steer(u, V(FX().zx, 0, FX().zz), 1, 1.3, null, null, dt); return true; }
  if (scaredBot(u, dt) || raceBot(u, dt)) return true; if (mode() !== 'hide' || !u.bot) return false; if (blind(u)) { u.vel.set(0, 0, 0); return true; } if (!propped(u)) return false;
  if (!u.nest || u.hp < u.nestHp - 5 && u.spd < .5) { u.nest = pickNest(u); u.nestHp = u.hp; } steer(u, u.nest, .6, 1.4, null, null, dt); return true;
}
function pickNest(u) { let best = null, q = -1e9; for (let i = 0; i < 12; i++) { const p = safeSpot(), n = nearest(covers.map(c => ({ pos: V(c[0], 0, c[1]) })), p), d = (n ? -Math.abs(flat(n.pos, p) - 2.5) : 0) - flat(p, u.pos) * .06 + rand(0, 2); if (d > q) { q = d; best = p; } } return best; }

// ---------- every frame, on every computer ----------
function arm(u, n) { // gun game: put weapon n in somebody's hands
  const [look, type, tool] = LEVELS[n % LEVELS.length]; u.look = look; u.era = AGES[look].base; u.perch = null; u.gunL = n; u.armed = true; setType(u, type); if (tool && !u.bot && !rec(u)?.bot) equip(u, tool); if (u.hero) { ads = 0; input.block = false; dressPad(); if (n) { say('Weapon ' + (n + 1) + ' of ' + LEVELS.length + ': ' + weaponName(n), 1.8); play('coin'); } }
}
const weaponName = n => { const [look, type, tool] = LEVELS[n % LEVELS.length], A = AGES[look]; return tool ? TOOLS[look][tool - 1].name : A.base === 'mod' ? look === 'robot' ? 'Laser' : type === 'archer' ? 'Sniper' : 'M16' : type === 'archer' ? A.far : A.hand; };
const lost = () => player?.dead && (rule().rounds || mode() === 'waves' && mine()?.out); // you can't come back right now
function bench() { if (player) { if (units.includes(player)) drop(units, player); player.dead = true; player.hp = 0; player.dt = 9; } if (!player) return; showDead(); }
function seat() { // rounds: a new number means everybody back on the field, or watching when it isn't their turn
  const x = FX(), D = rule(); if (!D.rounds || state !== 'play' || !x.r) return; const plays = !x.play || x.play.includes(mySlot());
  if (x.r !== myRound) { myRound = x.r; if (player && units.includes(player)) drop(units, player); if (plays) { $('dead').hidden = true; hero(); if (!vs?.menu) lock(); } else bench(); } else if (!plays && player && !player.dead) bench();
}
const ringWall = new T.CylinderGeometry(1, 1, 16, 64, 1, true).translate(0, 5, 0), ringWallMat = new T.MeshBasicMaterial({ color: 0xff5ad0, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false });
function modesTick(dt) {
  const m = mode(), x = FX(); if (state === 'play') my.t += dt; if (m && state === 'play' && !guest()) botsTick(dt); if (m) { seat(); setSides(); }
  if (m === 'gun') for (const u of units) if (!u.dead && rec(u) && u.gunL !== rec(u).pts && rec(u).pts < LEVELS.length) arm(u, rec(u).pts); if (m === 'hide') for (const u of units) if (u.wears) dressProp(u); if (m === 'zombie') zombiesTick(); nestTick(dt); nightTick(dt);
  const ring = m === 'last' && x.R !== undefined && state === 'play'; if (ring && !ringM) { ringM = new T.Mesh(ringWall, ringWallMat); ringM.frustumCulled = false; } if (ringM) { if (ring && !ringM.parent) scene.add(ringM); ringM.visible = ring; if (ring) { ringM.position.set(x.zx, 0, x.zz); ringM.scale.set(x.R, 1, x.R); } }
  if (m && state === 'play') { if (x.w !== undefined && (x.w !== seenX.w || x.ph !== seenX.ph)) { if (x.ph === 1) { say('Wave ' + x.w + (x.w % 5 ? '' : ': a giant is coming!'), 2.4); play('horn'); } else if (!x.ph && x.w) { say('Wave ' + x.w + ' beaten!', 2.4); play('coin'); } }
    if (rule().rounds && x.ph !== seenX.ph && x.ph === 0) { say(x.won >= 0 ? (x.won === mySlot() ? 'You win the round!' : nameAt(x.won) + ' wins the round') : 'Nobody wins this round', 2.6); play('horn'); } if (rule().rounds && x.r !== seenX.r && x.r > 1) say(m === 'cup' && x.play ? nameAt(x.play[0]) + ' against ' + nameAt(x.play[1]) : 'Round ' + x.r, 2);
    if (m === 'hide') { if (x.ph === 1 && seenX.ph === 0) { say(mine()?.role ? 'They are looking for you! Stand still' : 'Ready or not, here you come!', 2.6); play('horn'); } if (seenX.role === 1 && mine()?.role === 0) say('Found! Now you help to look for the others', 3); }
    if (m === 'zombie' && mine()) { if (x.ph === 1 && seenX.ph === 0) { const z = here().find(r => r.role); say(mine().role ? 'You are the zombie! Catch them all' : (z ? z.name : 'Somebody') + ' is the zombie! Run!', 2.8); play('horn'); } else if (seenX.role === 0 && mine().role === 1) { say('Caught! Now you are a zombie too', 2.8); play('head'); } else if (x.ph && seenX.sick < here().filter(r => r.role).length) { say('One more zombie! ' + here().filter(r => !r.role).length + ' are still healthy', 2); play('poof'); } }
    seenX = { gates: seenX.gates, sick: here().filter(r => r.role).length, w: x.w, ph: x.ph, r: x.r, role: mine()?.role }; }
  const b = !!player && blind(player) && state === 'play'; $('blind').hidden = !b; if (b) $('blind').textContent = 'You are looking for them. They are hiding: ' + Math.ceil(gs.t);
  document.body.classList.toggle('prop', !!player && propped(player)); if ($('dead').hidden === false) { const no = !!lost(); $('dc').hidden = no; $('dead').classList.toggle('watch', no); }
}
function watched() { return units.find(u => u.slot !== undefined && u.slot !== mySlot() && !u.dead && !propped(u)); } // who to look at while you are out
const outText = () => { const x = FX(); if (mode() === 'waves') return 'You are out until this wave is beaten'; if (mode() === 'cup') return x.play?.includes(mySlot()) ? 'Wait for the next fight' : (x.play ? nameAt(x.play[0]) + ' against ' + nameAt(x.play[1]) : 'You are watching'); return 'You are out. Wait for the next round'; };
// the two bars at the top
function modeBars() {
  const m = mode(), me = mine(), D = rule(), x = FX(), best = board().find(r => r.slot !== mySlot()); if (!me) return;
  if (m === 'waves') { setBar('ob', x.w, 10, 'Wave ' + (x.w || 1)); setBar('eb', x.left, 5 + x.w * 2, x.ph ? x.left + ' enemies left' : 'Next wave soon'); $('rd').textContent = 'Their army'; $('ol').textContent = 'Your best: ' + (stars2().wave || 0); }
  else if (m === 'night') { setBar('ob', x.hp, 100, 'Fire: ' + Math.ceil(x.hp || 0) + '%'); setBar('eb', x.ph ? x.left : gs.t, x.ph ? 4 + x.n * 5 : DAY, x.ph ? x.left + (x.left === 1 ? ' zombie left' : ' zombies left') : 'Night ' + x.n + ' in ' + Math.ceil(Math.max(0, gs.t))); $('rd').textContent = x.ph ? 'Night ' + x.n + ' of ' + maxNow() : 'It is day'; $('ol').textContent = 'Your best: ' + nights() + (nights() === 1 ? ' night' : ' nights'); }
  else if (m === 'hide') { const n = here().filter(r => r.role).length, s = here().length - n; setBar('ob', me.role ? n : s, here().length, me.role ? n + ' hiding' : s + ' looking'); setBar('eb', me.role ? s : n, here().length, me.role ? s + ' looking' : n + ' hiding'); $('ol').textContent = me.role ? 'Hiders' : 'Seekers'; $('rd').textContent = me.role ? 'Seekers' : 'Hiders'; }
  else if (m === 'zombie') { const n = here().filter(r => r.role).length, s = here().length - n; setBar('ob', me.role ? n : s, here().length, me.role ? n + (n === 1 ? ' zombie' : ' zombies') : s + ' healthy'); setBar('eb', me.role ? s : n, here().length, me.role ? s + ' healthy' : n + (n === 1 ? ' zombie' : ' zombies')); $('ol').textContent = me.role ? 'Zombies' : 'Healthy'; $('rd').textContent = me.role ? 'Healthy' : 'Zombies'; }
  else if (m === 'race') { const L = placed(), o = L.find(r => r !== me); setBar('ob', me.pts, maxNow(), 'Lap ' + lapOf(me) + ' of ' + LAPS); setBar('eb', o?.pts || 0, maxNow(), 'Lap ' + lapOf(o) + ' of ' + LAPS); $('ol').textContent = 'You are ' + nth(L.indexOf(me) + 1); $('rd').textContent = o ? o.name + ' is ' + nth(L.indexOf(o) + 1) : ''; }
  else if (D.free) { setBar('ob', me.pts, maxNow(), me.pts + ' of ' + maxNow()); setBar('eb', best?.pts || 0, maxNow(), (best?.pts || 0) + ' of ' + maxNow()); $('ol').textContent = m === 'gun' ? weaponName(Math.min(me.pts, LEVELS.length - 1)) : 'You'; $('rd').textContent = best ? 'Best of the others: ' + best.name : ''; }
  else { setBar('ob', gs.us, maxNow(), scoreText('us')); setBar('eb', gs.them, maxNow(), scoreText('them')); $('ol').textContent = D.size > 1 ? 'Your team' : 'You'; $('rd').textContent = D.size > 1 ? 'Other team' : rival()?.name || 'Your friend'; }
}

// ---------- ranks: kept in this browser ----------
const RANKS = ['Wood', 'Stone', 'Bronze', 'Silver', 'Gold', 'Diamond', 'Hero', 'Legend'];
const stars2 = () => { try { const s = JSON.parse(localStorage.getItem('castle-war-rank')); return { stars: clamp(Math.floor(+s.stars) || 0, 0, 23), w: +s.w || 0, l: +s.l || 0, wave: +s.wave || 0, night: +s.night || 0 }; } catch { return { stars: 0, w: 0, l: 0, wave: 0, night: 0 }; } }, keepStars = s => { try { localStorage.setItem('castle-war-rank', JSON.stringify(s)); } catch {} };
const rankAt = (n = stars2().stars) => ({ i: Math.floor(n / 3), s: n % 3 }), rankText = n => { const q = rankAt(n); return RANKS[q.i] + ', ' + q.s + ' of 3 stars'; };
function ranked(won) { const s = stars2(), a = rankAt(s.stars).i; s.stars = clamp(s.stars + (won ? 1 : -1), 0, 23); s[won ? 'w' : 'l']++; keepStars(s); const b = rankAt(s.stars).i; my.rank = (b > a ? 'You go up a rank! ' : b < a ? 'You drop a rank. ' : '') + 'You are ' + rankText(s.stars) + '. ' + s.w + (s.w === 1 ? ' win, ' : ' wins, ') + s.l + (s.l === 1 ? ' loss.' : ' losses.'); }
function keepBest(w) { const s = stars2(); if (w > s.wave) { s.wave = w; keepStars(s); } }

// ---------- the end of a match, and the stats ----------
function endText(team) {
  const m = mode(), us = team === 'us'; if (m === 'night') return us ? 'You survived all ' + maxNow() + ' nights!' : nightsDone() ? 'You survived ' + nightsDone() + (nightsDone() === 1 ? ' night' : ' nights') : 'The fire went out in the first night'; if (m === 'waves') return 'You got to wave ' + FX().w + '!'; if (m === 'hide') return wins.some(s => tally.get(s)?.role) ? (us ? 'They did not find you. You win!' : 'The hiders win!') : us ? 'You found them all!' : 'The seekers found everybody!';
  if (m === 'zombie') return !here().some(r => !r.role) ? 'Everybody is a zombie now!' + (us ? ' You win!' : '') : us ? 'You stayed healthy. You win!' : wins.length === 1 ? nameAt(wins[0]) + ' stayed healthy and wins!' : 'The healthy ones win!';
  if (m === 'race') return us ? 'You win the race!' : nameAt(wins[0]) + ' wins the race! You came ' + nth(placeOf(mySlot()));
  if (rule().free) return us ? 'You win ' + (m === 'cup' ? 'the tournament!' : 'the game!') : nameAt(wins[0]) + ' wins ' + (m === 'cup' ? 'the tournament!' : 'the game!'); if (rule().size > 1) return us ? 'Your team wins!' : 'The other team wins!'; return us ? 'You win!' : (rival()?.name || 'Your friend') + ' wins!';
}
const clock2 = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function showStats(head, sub, again) {
  const me = mine(), box = $('rn'), tab = $('rt'); $('rh').textContent = head; $('rp').textContent = [sub, my.rank, my.prof].filter(Boolean).join(' '); $('rp').hidden = !$('rp').textContent; box.textContent = tab.textContent = ''; if (!me) return; $('res').hidden = false; $('res').scrollTop = 0; $('ra').hidden = !again; $('ry').hidden = !vs; $('ra').disabled = false; $('ra').textContent = vs ? 'Rematch' : 'Play again'; $('rc').textContent = vs ? 'Back to the room' : 'Continue'; $('rc').classList.toggle('alt', !!again);
  const put = (n, t) => { const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = n; s.textContent = t; d.append(b, s); box.append(d); };
  put(me.k, me.k === 1 ? 'Kill' : 'Kills'); put(me.d, me.d === 1 ? 'Death' : 'Deaths'); put(me.h, me.h === 1 ? 'Head shot' : 'Head shots'); put(me.best, 'Best streak'); put(Math.round(me.dmg), 'Damage'); put(my.shots ? Math.round(Math.min(1, my.hits / my.shots) * 100) + '%' : '-', 'Shots that hit'); put(clock2(my.t), 'Time'); put(my.kingMap ? Math.round(my.gate) : me.d ? (me.k / me.d).toFixed(1) : me.k, my.kingMap ? 'Damage to gates' : 'Kills per death');
  if (racing()) { box.textContent = ''; put(nth(placeOf(me.slot)), 'Place'); put(clock2(Math.max(0, my.t - 5)), 'Time'); put(bestLap ? bestLap.toFixed(1) + ' s' : '-', 'Best lap'); put(me.d, me.d === 1 ? 'Crash' : 'Crashes'); const order3 = placed(); raceTable(tab, order3); return; }
  const L = [...tally.values()]; if (L.length < 2) return; const pts = !!mode() && (rule().flat || mode() === 'egg') && mode() !== 'waves', cols = [['Player', r => r.name + (r.slot === mySlot() && r.name !== 'You' ? ' (you)' : '')], ...(pts ? [[{ gun: 'Weapons', shot: 'Rounds', last: 'Rounds', cup: 'Matches', egg: 'Eggs', night: 'Wood' }[mode()] || 'Points', r => r.pts]] : []), ['Kills', r => r.k], ['Deaths', r => r.d], ['Head shots', r => r.h], ['Damage', r => Math.round(r.dmg)], ['Best streak', r => r.best]];
  const line = (tag, cells, cls) => { const tr = document.createElement('tr'); if (cls) tr.className = cls; for (const c of cells) { const e = document.createElement(tag); e.textContent = c; tr.append(e); } tab.append(tr); }; line('th', cols.map(c => c[0]));
  for (const r of L.sort((a, b) => (pts ? wins.includes(b.slot) - wins.includes(a.slot) || b.pts - a.pts : 0) || b.k - a.k || a.d - b.d)) line('td', cols.map(c => c[1](r)), r.slot === mySlot() ? 'me' : '');
}
function modeFinish() { const head = endText(state === 'won' ? 'us' : 'them'), won = state === 'won'; if (won) save.gold += 50; store(); showStats(head, won ? '+50 gold for your castle.' : mode() === 'waves' ? 'Your best is wave ' + stars2().wave + '.' : mode() === 'night' ? 'Your best is ' + nights() + (nights() === 1 ? ' night.' : ' nights.') : '', true); leaveMatch(); }
function leaveMatch() { endLearn(); clearField(); player = null; for (const e of tags) e.hidden = true; for (const id of ['hud', 'tools', 'touch', 'over', 'dead', 'shop', 'set', 'pow', 'trp', 'mps', 'blind']) $(id).hidden = true; document.exitPointerLock?.(); document.body.classList.remove('one', 'even', 'bare', 'prop', 'race'); state = 'title'; dressMap(); covers = []; cover.mesh.visible = false; resetForts(); mood(save.round); $('title').hidden = false; dressMeBtn(); dressHeroBtn(); }

// ---------- friend battles ----------
const packTally = () => [...tally.values()].map(r => [r.slot, r.name, SIDES.indexOf(r.team), r.pts, r.k, r.d, r.h, Math.round(r.dmg), r.best, r.role, r.prop, (r.out ? 1 : 0) | (r.gone ? 2 : 0) | (r.bot ? 4 : 0), r.slot === 0 ? myXp.look : r.lk]);
function readTally(L) { if (!Array.isArray(L)) return; const seen = new Set(), flat2 = isFlat(mode()); for (const e of L.slice(0, 6)) { if (!Array.isArray(e)) continue; const slot = num(e[0], 0, 5), r = tally.get(slot) || newRow(slot, '', 'us'), f = num(e[11], 0, 7), n = i => num(e[i], 0, 1e7); seen.add(slot); Object.assign(r, { name: duel() && vs.quick ? f & 4 && BOTS.includes(e[1]) ? e[1] : playerName(slot) : cleanName(e[1], 'Player'), team: slot === mySlot() ? 'us' : flat2 ? coop() ? 'us' : 'them' : sideOf(SIDES[e[2]] || 'us'), pts: n(3), k: n(4), d: n(5), h: n(6), dmg: n(7), best: n(8), role: num(e[9], 0, 1), prop: slot === mySlot() && player?.propAt > time - .5 ? r.prop : num(e[10], 0, 20), out: !!(f & 1), gone: !!(f & 2), bot: f & 4, lk: lookNum(e[12]) }); } for (const k of [...tally.keys()]) if (!seen.has(k)) tally.delete(k); }
const packX = x => x ? { ...x, R: x.R === undefined ? undefined : Math.round(x.R * 10) / 10, ...(x.hp === undefined ? {} : { hp: Math.ceil(x.hp), bl: packBuilt() }) } : 0;
function readX(o) { if (!gs || !o || typeof o !== 'object') return; const x = {}, L = v => Array.isArray(v) ? v.slice(0, 6).map(n => num(n, 0, 5)) : null; for (const k of ['r', 'ph', 'w', 'left', 'lives', 'R', 'zx', 'zz', 'won', 'fin', 'mu', 'mt', 'n', 'hp', 'wd']) if (o[k] !== undefined) x[k] = num(o[k], -99, 1e5); x.play = L(o.play); x.out = L(o.out) || []; x.ms = L(o.ms); gs.x = x; if (mode() === 'night') readBuilt(o.bl); }

// ---------- choosing a mode ----------
let modeFrom = null;
function openModes(from) { modeFrom = from; $('title').hidden = $('vs').hidden = $('shop').hidden = true; $('mds').hidden = false; const box = $('mdc'); box.textContent = ''; const now = isMode(opt.mode) ? opt.mode : ''; card(box, 'Big battle', '', 'Two castles, two armies. Every map has its own goal.', '1 to 6 players', () => pickMode(''), { sel: now === '' }); for (const id in MODES) { const D = MODES[id]; card(box, D.name, '', D.text, id === 'rank' ? rankText() : id === 'waves' && stars2().wave ? 'Best: wave ' + stars2().wave : id === 'night' && nights() ? 'Best: ' + nights() + (nights() === 1 ? ' night' : ' nights') : D.who, () => pickMode(id), { sel: now === id }); } $('mds').scrollTop = 0; }
function pickMode(id) { opt.mode = id; if (id && !MAPS[opt.map].duo) opt.map = pick(Object.keys(MAPS).filter(k => MAPS[k].duo)); keepOpt(); dressMap(); closeModes(); }
function closeModes() { $('mds').hidden = true; if (modeFrom === 'vs' && vs) { vs.sig = ''; hall(); netPut(); } else $('title').hidden = false; }
function dressTitle() { dressLevel(); if (typeof dressLearn === 'function') dressLearn(); /* learn.js loads after this runs for the first time */ const D = MODES[mode()]; $('play').textContent = D ? 'Play: ' + D.name : save.round > 1 ? 'Continue: round ' + save.round : 'Fight!'; if (D) $('tp').textContent = D.text + ' Map: ' + MAPS[opt.map].name + '. Computer players take the empty places.'.slice(0, D.fill || D.size ? 99 : 1); }

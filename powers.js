// Powerups you buy, and the two special weapons of every evolution.
// Whoever uses one works out what it does. In a friend battle damage() and afflict() tell the other computer, and show() sends the picture.

// ---------- powerups ----------
// gold is the price in your own war. In a friend battle there is no gold, so they cost supplies.
const POWERS = {
  freeze: { name: 'Freeze', text: 'All enemies turn to ice for 5 seconds', gold: 40, sup: 7, icon: '<path d="M12 2v20M3.500 7l17 10M20.500 7l-17 10M9 3.500l3 3 3-3M9 20.500l3-3 3 3"/>' },
  chick: { name: 'Chickens', text: '6 enemies become chickens for 8 seconds', gold: 45, sup: 6, icon: '<path d="M4 11c1 7 5 8 8 8s7-2 7-8c0-4-2-7-4.500-7S11 6 11 9c-2 2-5 2-7 2zM19 8l3 1.500L19 11M10 19v3M14 19v3M13 4l1-2 1.500 2"/>' },
  storm: { name: 'Lightning', text: 'Bolts from the sky hit 6 enemies', gold: 50, sup: 6, icon: '<path d="M13 2L5 13h6l-1 9 9-12h-6z"/>' },
  meteor: { name: 'Meteor rain', text: 'Burning rocks fall on their army', gold: 60, sup: 7, icon: '<circle cx="8.500" cy="15.500" r="5.500"/><path d="M13 10l8-8M9 7l5-5M16.500 14.500L22 9"/>' },
  tornado: { name: 'Tornado', text: 'A whirlwind runs ahead and throws enemies', gold: 50, sup: 6, icon: '<path d="M3 4h18M5 8h14M8 12h10M9 16h6M11 20h3"/>' },
  giant: { name: 'Giant', text: 'Be huge for 12 seconds: double damage, half hurt', gold: 55, sup: 6, icon: '<path d="M12 21V4M5 10l7-7 7 7M4 21h16"/>' },
  shield: { name: 'Gold shield', text: 'Nothing can hurt you for 8 seconds', gold: 45, sup: 5, icon: '<path d="M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6zM8.500 12l2.500 2.500 4.500-5"/>' },
  fast: { name: 'Super speed', text: 'Run and hit much faster for 12 seconds', gold: 30, sup: 4, icon: '<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>' },
  unseen: { name: 'Invisible', text: 'Enemy soldiers cannot see you for 12 seconds', gold: 40, sup: 5, icon: '<path d="M5 21V10a7 7 0 0114 0v11l-3.500-2.500L12 21l-3.500-2.500zM9.500 10v1M14.500 10v1"/>' },
  guards: { name: 'Royal guards', text: '3 strong guards come to fight for you', gold: 60, sup: 8, icon: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>' },
};
const PK = Object.keys(POWERS), LASTS = { giant: 12, shield: 8, fast: 12, unseen: 12 }, REST = 20;
let rested = {}, myTool = 0, zones = [], zaps = [], meteors = null; // rested: when each powerup may be used again
const on = (u, k) => u[k] > time; // is this still working on somebody?
const icon = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';

function usePower(id) {
  const p = POWERS[id], u = player; if (!p || state !== 'play' || !u || u.dead) return false; if (one() && id === 'guards') return say('No soldiers in this game mode', 1), false; if (rule().bare) return false; if (on(u, 'ice') || on(u, 'chick')) return say('Not while you are ' + (on(u, 'ice') ? 'frozen' : 'a chicken') + '!', 1), false; if (rested[id] > time) return say('Ready again in ' + Math.ceil(rested[id] - time), 1), false;
  if (arena()) { if (supplies < p.sup) return say('Not enough supplies yet', 1), false; supplies -= p.sup; } else if (save.pow[id] > 0) save.pow[id]--; else if (save.gold >= p.gold) save.gold -= p.gold; else return say('Not enough gold', 1), false;
  rested[id] = time + REST; store(); say(p.name + '!', 1.3); play('power');
  const foes = alive('them').sort((a, b) => flat(a.pos, u.pos) - flat(b.pos, u.pos)), at = u.pos.clone();
  if (LASTS[id]) { u[id] = time + LASTS[id]; burst(at.clone().setY(at.y + 1), 14, [0xffc93c, 0xffffff], { speed: 5, size: .15 }); }
  if (id === 'freeze') { show('ice', at, at); for (const e of foes) afflict(e, 'ice', 5); }
  if (id === 'chick') for (const e of foes.slice(0, 6)) { afflict(e, 'chick', 8); show('poof', e.pos, e.pos); }
  if (id === 'storm') for (const e of foes.slice(0, 6)) { show('bolt', e.pos.clone().setY(e.pos.y + 28), e.pos); damage(e, 70 * might(u), u, { from: u.pos.clone(), kb: 4, bullet: 1, arrow: 1 }); afflict(e, 'stun', 1.2); }
  if (id === 'meteor') meteors = { n: 14, t: 0 };
  if (id === 'tornado') { const a = at.clone().addScaledVector(fwd(camYaw), 3); show('tornado', a, a.clone().add(fwd(camYaw, 5)), true); }
  if (id === 'guards') { if (guest()) netSend('w'); else callGuards(u); }
  return true;
}
function callGuards(u) { for (const s of [-1, 0, 1]) { const at = u.pos.clone().add(fwd((u.hero ? camYaw : u.yaw) + PI + s * .8, 2.4)), old = u.pos.clone(); collide(at, old, .5, u.team); const g = spawn(u.team, 'soldier', { elite: true, at }); smoke(g.pos.clone().setY(g.pos.y + .8), 6, .7); } play('horn', u.pos); }

// ---------- what can happen to somebody ----------
// ice and chick last a seconds, burn hurts for a seconds, stun and flee are for soldiers, push throws them (a, b) sideways and c up.
// fling is push, and landing hurts d. lift: up in the air, then slammed down for d. bomb: blows up after a seconds for d.
// pin: can't walk, bubble: floats, dance: has to dance, small: tiny and weak, slow: slow motion. Players get out of these faster than soldiers.
const SPELLS = ['pin', 'bubble', 'dance', 'small', 'slow', 'bomb', 'lift'], TROUBLE = ['ice', 'chick', 'burn', 'stun', 'flee', 'push', 'fling', ...SPELLS, 'home']; // home: the magic door trap sends you back to your castle
const OUCH = { pin: 'You are nailed down!', bubble: 'You are in a bubble!', dance: 'You have to dance!', small: 'You are tiny and weak!', bomb: 'You are a bomb! Run!', lift: 'Up you go!' };
const stuck = u => on(u, 'bubble') || on(u, 'dance') || on(u, 'lift'), pace = u => on(u, 'pin') || stuck(u) ? 0 : (on(u, 'slow') ? .3 : 1) * (on(u, 'small') ? .8 : 1), sturdy = u => u.perch || u.boss || on(u, 'giant') || on(u, 'shield');
function afflict(u, k, a = 0, b = 0, c = 0, src = player, d = 0) {
  if (!u || u.dead || state !== 'play') return; if (guest() && u.puppet) { const m = k === 'push' || k === 'fling' ? mir() : 1; return netSend('z', u.id, TROUBLE.indexOf(k), Math.round(a * m * 10) / 10, Math.round(b * m * 10) / 10, c, Math.round(d)); }
  if (on(u, 'shield')) return; if (u.friend && !u.puppet) { vs.zs.push([++vs.zq, TROUBLE.indexOf(k), a, b, c, u.slot]); if (vs.zs.length > 24) vs.zs.shift(); }
  if (foe(src, u)) { u.lastBy = src; u.lastT = time; } if (u.boss && ['ice', 'chick', 'push', 'home', 'stun', 'small', 'bubble', 'dance'].includes(k)) return;
  if (k === 'home') { if (u.perch) return; u.pos.copy(W(forts[u.team], rand(-3, 3), 6)); u.pos.y = ground(u.pos); u.vel.set(0, 0, 0); u.push.set(0, 0, 0); if (u.net) u.net.length = 0; if (u.hero) { say('Back to our castle!', 1.6); play('beam'); } }
  else if (k === 'ice') { u.ice = time + a; u.atk = null; u.burst = 0; u.vel.set(0, 0, 0); if (u.hero) { say('You are frozen!', 1.5); play('ice'); } }
  else if (k === 'chick') { for (const t in kings) if (kings[t].by === u) dropKing(kings[t]); u.chick = time + a; u.atk = null; u.burst = 0; if (u.hero) { say('You are a chicken!', 1.8); play('cluck'); } }
  else if (k === 'burn') { u.burn = time + a; u.burnBy = src; } else if (k === 'stun') { if (!u.hero && !u.friend) { u.stun = Math.max(u.stun, a); u.atk = null; } }
  else if (k === 'flee') { if (!u.hero && !u.friend && !u.elite && u.type !== 'cannon' && !u.perch) u.flee = Math.max(u.flee, a); }
  else if (SPELLS.includes(k)) { if (k === 'lift' && sturdy(u)) return; const man = u.hero || u.friend; if (man && k !== 'bomb' && k !== 'slow' && k !== 'lift') a *= .45; if (u.hero && OUCH[k] && !on(u, k)) say(OUCH[k], 1.3); u[k] = time + a; u.spelled = true; if (stuck(u)) { u.atk = null; u.burst = 0; if (!man) for (const t in kings) if (kings[t].by === u) dropKing(kings[t]); }
    if (k === 'bubble' || k === 'lift') { u.floatY = ground(u.pos); if (k === 'lift') u.land = { t: time + a, d, by: src }; } if (k === 'dance' && d) u.land = { t: time + a, d, by: src }; if (k === 'bomb') u.fuse = { t: time + a, d, by: src }; }
  else if (k === 'fling') { if (sturdy(u) || u.m.tank) return; const big = u.type === 'horse' || u.type === 'cannon' ? .6 : 1; u.push.x += a * big; u.push.z += b * big; u.vy = c * big; u.pos.y += .05; u.onGround = false; u.land = { t: time + .15, d, by: src, hit: new Set([u]) }; if (!u.hero && !u.friend) { u.stun = Math.max(u.stun, 1); u.atk = null; for (const t in kings) if (kings[t].by === u) dropKing(kings[t]); } }
  else if (k === 'push' && !u.m.tank && !u.perch && !on(u, 'giant')) { u.push.x += a; u.push.z += b; if (c > 0) { u.vy = c; u.pos.y += .05; u.onGround = false; } }
}
function helpless(u, dt) { // frozen soldiers stand still, chickens run in circles
  if (on(u, 'ice') || stuck(u)) { u.vel.set(0, 0, 0); return true; } if (!on(u, 'chick')) return false;
  if (!(u.hop > time)) { u.hop = time + rand(.4, 1.2); u.runTo = rand(0, 2 * PI); if (Math.random() < .3) play('cluck', u.pos); } u.vel.lerp(fwd(u.runTo, 3.4), Math.min(1, dt * 6)); u.yaw = turn(u.yaw, u.runTo, dt * 10); return true;
}
const iceMat = new T.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: .5, depthWrite: false }), goldMat = new T.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: .28, depthWrite: false }), iceG = new T.BoxGeometry(1.25, 2.3, 1.15).translate(0, 1.12, 0), bubbleG = new T.SphereGeometry(1.35, 18, 14).translate(0, 1.1, 0);
const chickenParts = () => [P(ball(.36), 0xffffff, [0, .5, 0], [0, 0, 0], { s: [.9, .9, 1.15] }), P(ball(.2), 0xffffff, [0, .92, .3]), P(new T.ConeGeometry(.07, .2, 6), 0xff9a2c, [0, .9, .54], [PI / 2, 0, 0]), P(ball(.07), 0xe0342c, [0, 1.12, .32], [0, 0, 0], { s: [.6, 1.1, 1.5] }), P(ball(.05), 0xe0342c, [0, .78, .46]), P(new T.ConeGeometry(.2, .4, 6), 0xf0ece0, [0, .72, -.42], [-.9, 0, 0], { s: [.5, 1, 1] }),
  ...[-1, 1].flatMap(s => [P(ball(.035), INK, [s * .13, .97, .44], [0, 0, 0], { ink: 0 }), P(ball(.2), 0xf0ece0, [s * .32, .52, -.02], [0, 0, 0], { s: [.35, .8, 1.2] }), P(cyl(.03, .03, .28, 5), 0xff9a2c, [s * .14, .14, 0])])];
const bubbleMat = new T.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: .38, depthWrite: false }), fuseMat = new T.MeshBasicMaterial({ color: 0xff3a2c }), domeMat = new T.MeshBasicMaterial({ color: 0xb9a0ff, transparent: true, opacity: .25, depthWrite: false, side: T.DoubleSide }), domeG = new T.SphereGeometry(1, 24, 10, 0, PI * 2, 0, PI / 2);
const pinParts = () => [P(cyl(.05, .05, 2.3, 6), WOOD, [.2, .95, .25], [.5, 0, .3]), P(cyl(.09, .09, .12, 6), 0xd8402f, [.05, 1.25, .38], [.5, 0, .3])];
function dressUp(u) { // ice, feathers, gold bubble and size
  const r = u.root, own = u.hero && state === 'play' && !third(); if (u.wears?.r !== r) u.wears = { r }; const w = u.wears, put = (k, yes, make) => { if (yes && !w[k]) { w[k] = make(); r.add(w[k]); } if (w[k]) w[k].visible = yes; };
  put('ice', on(u, 'ice') && !own, () => { const m = new T.Mesh(iceG, iceMat); if (u.type === 'horse' || u.type === 'cannon') m.scale.set(2, 1.5, 3); return m; }); put('gold', on(u, 'shield') && !own, () => new T.Mesh(bubbleG, goldMat));
  const c = on(u, 'chick') && !u.dead; if (c && !w.was) { w.was = r.children.filter(o => o !== w.ice && o !== w.gold && o.visible); burst(u.pos.clone().setY(u.pos.y + 1), 12, 0xffffff, { speed: 4, size: .16, g: 4 }); } if (w.was) for (const o of w.was) o.visible = !c; if (!c) w.was = null; put('hen', c && !own, () => { const m = meshOf(cached('hen', chickenParts)); m.scale.setScalar(1.25); return m; }); if (c && w.hen) w.hen.position.y = Math.abs(Math.sin(time * 13 + u.id)) * .16;
  if (u.spelled) { u.spelled = SPELLS.some(k => on(u, k)) || !!u.puppet; const ok = !u.dead; put('pin', ok && on(u, 'pin') && !own, () => { const m = meshOf(cached('pinned', pinParts)); return m; }); put('bub', ok && on(u, 'bubble') && !own, () => { const m = new T.Mesh(bubbleG, bubbleMat); m.scale.setScalar(u.type === 'horse' || u.type === 'cannon' ? 2 : 1.1); return m; });
    put('fuse', ok && on(u, 'bomb') && !own, () => { const m = new T.Mesh(new T.SphereGeometry(.3, 12, 9), fuseMat); m.position.y = 2.5; return m; }); if (w.fuse) w.fuse.scale.setScalar(1 + Math.sin(time * 22) * .3);
    if (ok && on(u, 'dance') && !own) { r.rotation.y += time * 9; r.position.y += Math.abs(Math.sin(time * 9)) * .45; u.m.armR.rotation.x = -2.6 + Math.sin(time * 14) * .5; u.m.armL.rotation.x = -2.6 - Math.sin(time * 14) * .5; if (Math.random() < .12) burst(u.pos.clone().setY(u.pos.y + 2.4), 1, pick([0xff5fa8, 0x5fd0ff, 0xffe066, 0x7fe08a]), { speed: 2, size: .16, life: .6, g: -2 }); }
    if (ok && on(u, 'lift') && Math.random() < .5) burst(u.pos.clone().add(V(rand(-.4, .4), rand(-.3, .2), rand(-.4, .4))), 1, 0x7fe3ff, { speed: .6, size: .16, life: .4, g: 6 }); if (ok && on(u, 'slow') && Math.random() < .1) burst(u.pos.clone().setY(u.pos.y + 1.6), 1, 0xb9a0ff, { speed: .4, size: .12, life: .7, g: 0 }); }
  const s = (u.boss ? 2.1 : u.elite ? 1.18 : 1) * (on(u, 'giant') ? 1.7 : 1) * (on(u, 'small') ? .42 : 1); if (Math.abs(r.scale.x - s) > .001) r.scale.setScalar(lerp(r.scale.x, s, .2)); if (u.friend) r.visible = u.team === 'us' || !on(u, 'unseen'); wearLook(u, own); if (state === 'won' || state === 'lost') danceTick(u);
}

// ---------- crazy weapons ----------
// Only when somebody picks Crazy in Settings. Normal weapons use NOARM: the plain numbers in game.js and no tricks.
// Every evolution's hand weapon, shooter, ride and big gun has its own trick (see FOE, SPOT_TRICK and SWING below), for you, your soldiers
// and the enemy. The numbers multiply the usual ones: dmg, cd (time between hits), kb (push), gate, speed. n: how many one swing hits,
// thru: how many a shot goes through, near: weaker from far away. rest: seconds before your trick works again, every: only each so many shots.
const ARMS = {
  cave: { hand: { dmg: 1.7, cd: 1.55, gate: 1.5, n: 2, trick: 'homer', tip: 'bats them far away like a ball' }, far: { dmg: 1.6, cd: 1.7, v: 38, trick: 'pin', tip: 'nails them to the ground' }, ride: { dmg: 1.3, cd: 1.5, n: 5, speed: .82, tram: 2.4, trick: 'quake', rest: 1, tip: 'stomps, and everybody around you flies up' }, bike: { trick: 'toss', rest: .6, tip: 'throws them over your head' }, gun: { dmg: .75, cd: .95, gate: .8, trick: 'roll', tip: 'the rock keeps rolling and runs them over' } },
  old: { hand: { n: 4, reach: .5, trick: 'wave', tip: 'every third swing throws a blade of light' }, far: { dmg: .8, cd: .8, v: 58, trick: 'rain', rest: 1.1, tip: 'every arrow calls more arrows from the sky' }, ride: { rush: 2.4, reach: .8, trick: 'toss', tip: 'the lance throws them over your head' }, bike: { trick: 'bomb', rest: .6, tip: 'the enemy you hit blows up a moment later' }, gun: { dmg: 1.1, cd: 1.15, blast: 1.2, trick: 'fire', tip: 'sets the ground on fire' } },
  pirate: { hand: { dmg: .55, cd: .62, kb: .5, n: 2, third: 1.6, trick: 'spin', tip: 'every third cut spins and hits everybody around you' }, far: { dmg: 1.9, cd: 2, kb: .5, v: 95, near: 1, trick: 'bomb', tip: 'the enemy you hit blows up a moment later' }, ride: { dmg: .9, cd: .75, n: 2, kb: .3, trick: 'bubble', tip: 'traps them in floating bubbles' }, bike: { trick: 'dance', rest: .6, tip: 'makes them dance' }, gun: { dmg: .7, cd: 1.15, trick: 'kraken', rest: 1, tip: 'calls a sea monster that grabs them' } },
  mod: { hand: { trick: 'pop', every: 8, tip: 'every eighth bullet explodes' }, far: { trick: 'hop', tip: 'the bullet jumps on to three more enemies' }, ride: { trick: 'mines', tip: 'drops mines behind you' }, bike: { trick: 'pop', every: 10, tip: 'every tenth bullet explodes' }, gun: { trick: 'cluster', tip: 'the shell breaks into six small bombs' } },
  robot: { hand: { trick: 'lift', rest: .4, tip: 'lifts them up and slams them down' }, far: { thru: 9, trick: 'shrink', tip: 'shrinks them until they are tiny and weak' }, ride: { trick: 'dance', rest: .5, tip: 'makes them dance' }, bike: { trick: 'pin', rest: .6, tip: 'nails them to the ground' }, gun: { dmg: .85, trick: 'slowdome', rest: 1, tip: 'a bubble where time goes slowly' } },
};
// like GUNS in game.js: lasers shoot slower than an M16 but hit harder, and the sniper beam loads faster
const LASERS = { soldier: [17, 4.6, .19, 24, 1.3, 1.1], archer: [68, 22, .8, 6, 2, 2.4], horse: [16, 4.2, .2, 40, 1.8, 1.2], bike: [12, 3.4, .2, 28, 1.6, .9], cannon: [66, 23, 1.7, 1, 0, 20] };
const NOARM = {}, armOf = u => u && crazy() && (ARMS[u.look] || ARMS.old)[u.bike ? 'bike' : { soldier: 'hand', archer: 'far', horse: 'ride', cannon: 'gun' }[u.type]] || NOARM;
const passes = (s, e) => { if (!(s.thru > 0)) return false; s.thru--; (s.hit ||= new Set()).add(e); return true; }; // does this shot fly on after hitting somebody?
const force = u => might(u) * (u.hero ? 1 : .4), mid = e => e.pos.clone().setY(e.pos.y + 1.2);
function may(u, A) { // soldiers do their trick now and then, you do it (almost) every time
  if (!A.trick || !u || u.dead || u.tool || u.tricky > time) return false; if (u.hero && A.every && (u.nth = (u.nth || 0) + 1) % A.every) return false; u.tricky = time + (u.hero ? A.rest || 0 : rand(4, 8)); return true;
}
const fresh2 = e => { if (e.spell > time || sturdy(e)) return false; e.spell = time + (e.hero || e.friend ? 5 : 2.6); return true; }; // nobody gets caught again and again without a break
const foesNear = (u, p, R, not) => units.filter(e => foe(u, e) && !e.dead && e !== not && flat(e.pos, p) < R && Math.abs(e.pos.y - p.y) < 3);
const FOE = { // done to the one you hit. They give back how much of the damage to do at once: the rest comes when they land
  homer(u, e, amt, d) { if (e.m.tank || !fresh2(e)) return amt; afflict(e, 'fling', d.x * 72, d.z * 72, 9.5, u, amt * .55); if (u.hero) { play('stone', e.pos); burst(mid(e), 10, [0xffffff, 0xffe066], { speed: 9, size: .12, life: .3 }); } return amt * .45; },
  toss(u, e, amt, d) { if (e.m.tank || !fresh2(e)) return amt; afflict(e, 'fling', d.x * -58, d.z * -58, 12, u, amt * .55); return amt * .45; },
  lift(u, e, amt) { if (!fresh2(e)) return amt; afflict(e, 'lift', 1.15, 0, 0, u, 34 * force(u)); return amt * .6; },
  pin(u, e, amt) { if (fresh2(e)) afflict(e, 'pin', 3.5, 0, 0, u); return amt; }, bubble(u, e, amt) { if (fresh2(e)) afflict(e, 'bubble', 3.2, 0, 0, u); return amt; }, dance(u, e, amt) { if (fresh2(e)) afflict(e, 'dance', 3.4, 0, 0, u); return amt; },
  bomb(u, e, amt) { if (!fresh2(e)) return amt; afflict(e, 'bomb', 1.5, 0, 0, u, 55 * force(u)); return amt * .5; },
  shrink(u, e, amt) { show('shrink', mid(e), mid(e)); afflict(e, 'small', 8, 0, 0, u); for (const o of foesNear(u, e.pos, 3.6, e)) afflict(o, 'small', 8, 0, 0, u); return amt; },
  hop(u, e, amt) { let a = e; const been = new Set([e]); for (let i = 0; i < 3; i++) { const n = foesNear(u, a.pos, 11).filter(o => !been.has(o) && sees(a, o)).sort((x, y) => flat(x.pos, a.pos) - flat(y.pos, a.pos))[0]; if (!n) break; been.add(n); show('spark', mid(a), mid(n)); damage(n, amt * .6, u, { from: a.pos.clone(), kb: 4, bullet: 1, arrow: 1 }); a = n; } return amt; },
};
function onFoe(u, A, e, amt, head) { // returns the damage to do now
  if (!FOE[A.trick] || e.dead || e.block || head && !['shrink', 'hop'].includes(A.trick) || !may(u, A)) return amt; const d = e.pos.clone().sub(u.pos).setY(0); if (d.lengthSq() < .01) d.copy(fwd(u.yaw)); return FOE[A.trick](u, e, amt, d.normalize());
}
const SPOT_TRICK = { // done where a shot comes down
  rain(u, p) { const top = solidAt(p.clone().setY(p.y + 12)) ? 4.5 : 17; for (let i = 0; i < 5; i++) { const q = p.clone().add(V(rand(-2.4, 2.4), 0, rand(-2.4, 2.4))); launch(q.clone().add(V(rand(-1, 1), top + i * 1.2, rand(-1, 1))), q, 'drop', u, u.team); } },
  pop(u, p) { blast(u, p, 2.9, 30 * force(u), 6); }, cluster(u, p) { for (let i = 0; i < 6; i++) { const a = i * PI / 3 + rand(-.3, .3), from = p.clone().setY(p.y + .5), s = launch(from, from.clone().add(V(0, 1, 0)), 'clus', u, u.team); s.v.set(Math.sin(a) * rand(5, 9), rand(6, 9), Math.cos(a) * rand(5, 9)); if (s.fx) s.fx.v.copy(s.v); } },
  roll(u, p, v) { const d = v.clone().setY(0).normalize(); show('roll', p.clone().setY(ground(p)), p.clone().setY(ground(p)).add(d.multiplyScalar(5)), u); },
};
for (const k of ['fire', 'kraken', 'slowdome']) SPOT_TRICK[k] = (u, p) => { const q = p.clone().setY(ground(p)); show(k, q, q, u); };
function onSpot(u, A, p, v) { if (SPOT_TRICK[A.trick] && may(u, A)) SPOT_TRICK[A.trick](u, p.clone(), v); }
function onSwing(u, A, hit) { // done by the swing itself. True: this cut goes all the way round
  const third = u.combo % 3 === 0;
  if (A.trick === 'quake' && hit && may(u, A)) { show('slam', u.pos, u.pos); if (u.hero) shake = .4; for (const e of foesNear(u, u.pos, 6.5)) if (!e.m.tank && fresh2(e)) { const d = e.pos.clone().sub(u.pos).setY(0).normalize(); afflict(e, 'fling', d.x * 14, d.z * 14, 10.5, u, 16 * force(u)); } }
  if (A.trick === 'wave' && third && may(u, A)) { const from = u.pos.clone().add(V(0, 1.1, 0)).add(fwd(u.yaw, .8)), dir = u.hero ? camera.getWorldDirection(V()) : fwd(u.yaw); dir.y = clamp(dir.y, -.15, .3); launch(from, from.clone().addScaledVector(dir.normalize(), 12), 'wave', u, u.team); if (u.hero) play('beam'); }
}
function blast(u, p, R, dmg, up, not) { show('pop', p, p); for (const e of foesNear(u, p, R + .5, not)) { const d = e.pos.clone().sub(p).setY(0), k = 1 - d.length() / (R * 1.8); d.normalize(); if (up && !e.m.tank && fresh2(e)) afflict(e, 'fling', d.x * 20, d.z * 20, up, u); damage(e, dmg * k, u, { from: p.clone(), kb: 4, blast: 1, arrow: 1 }); } }
function tricksTick(dt) { // floating, landing, bombs going off and jeeps dropping mines
  const live = state === 'play'; if (!live) return;
  for (const e of [...units]) { const mine = !e.puppet && !e.friend;
    if (mine && !e.dead && on(e, 'lift')) { const left = e.lift - time; e.onGround = false; e.vy = left > .22 ? clamp((e.floatY + 4.2 - e.pos.y) * 9, -2, 13) + 22 * dt : -34; if (e.vy > 0) e.pos.y += .001; }
    else if (mine && !e.dead && on(e, 'bubble') && !e.perch) { e.onGround = false; e.vy = clamp((e.floatY + 1.5 + Math.sin(time * 3 + e.id) * .25 - e.pos.y) * 5, -3, 5) + 22 * dt; if (e.vy > 0) e.pos.y += .001; }
    if (e.land && time > e.land.t) { const f = e.land, by = f.by; if (f.hit && !guest() && by && foe(by, e)) for (const o of units) if (foe(by, o) && !o.dead && !f.hit.has(o) && flat(o.pos, e.pos) < 1.5 && Math.abs(o.pos.y - e.pos.y) < 1.8) { f.hit.add(o); damage(o, 10 * force(by), by, { from: e.pos.clone(), kb: 9, bullet: 1, arrow: 1 }); } // knocks over whoever is in the way
      if (e.friend ? time > f.t + .7 : e.onGround || e.dead) { e.land = null; if (!e.dead) { burst(e.pos.clone().setY(e.pos.y + .1), 9, [0xcbb487, 0x9a7a50], { speed: 5, size: .22, life: .5 }); play('stone', e.pos); if (f.d > 0 && !guest()) damage(e, f.d, by, { from: e.pos.clone().add(V(.1, 0, 0)), kb: 0, bullet: 1, arrow: 1 }); } } }
    if (e.fuse && time > e.fuse.t) { const f = e.fuse; e.fuse = null; if (!guest()) { const by = f.by || { team: other(e.team), pos: e.pos }; show('pop', mid(e), mid(e)); for (const o of units.filter(o => foe(by, o) && !o.dead && flat(o.pos, e.pos) < 4.6)) damage(o, f.d * (1 - flat(o.pos, e.pos) / 8), f.by, { from: e.pos.clone().add(V(.1, 0, 0)), kb: 9, blast: 1, arrow: 1 }); } }
    if (mine && !e.dead && e.type === 'horse' && armOf(e).trick === 'mines' && e.spd > 4 && !((e.mineT ||= time + 1) > time)) { e.mineT = time + (e.hero ? 1.1 : 4); if (zones.filter(z => z.kind === 'mine' && z.by === e).length < (e.hero ? 6 : 2)) { const q = e.pos.clone().add(fwd(e.hull ?? e.yaw, -2.6)); q.y = ground(q); show('mine', q, q, e); } } }
}

// ---------- special weapons ----------
// kind: throw (flies), slam (hits the ground), zap (jumps between enemies). Everything is drawn pointing along +z.
const GLASS = 0x7fe3ff;
const TOOLS = {
  cave: [{ name: 'Bone boomerang', tip: 'It flies back and hits everybody twice', shot: 'boom', cd: 2.6 }, { name: 'Beehive', tip: 'Throw it: angry bees chase them away', shot: 'hive', cd: 5 }],
  old: [{ name: 'Crossbow', tip: 'One bolt goes through a whole row', shot: 'bolt', cd: 1.3 }, { name: 'War hammer', tip: 'Smash the ground and throw everybody back', slam: true, cd: 1.8 }],
  pirate: [{ name: 'Blunderbuss', tip: 'A cloud of lead. Get close!', shot: 'pellet', n: 9, spread: .085, cd: 1.5 }, { name: 'Harpoon', tip: 'Pulls an enemy to you', shot: 'hook', cd: 2 }],
  mod: [{ name: 'Flamethrower', tip: 'Hold to burn everybody in front of you', shot: 'flame', spread: .05, cd: .09 }, { name: 'Rocket launcher', tip: 'A huge blast, great against gates', shot: 'rocket', cd: 3 }],
  robot: [{ name: 'Lightning gun', tip: 'Jumps from enemy to enemy', zap: true, cd: .9 }, { name: 'Black hole', tip: 'Sucks everybody in, then bursts', shot: 'hole', cd: 7 }],
};
const toolOf = u => u.tool ? (TOOLS[u.look] || TOOLS.old)[u.tool - 1] : null;
const boneParts = () => [P(cyl(.05, .05, .5, 7), BONE, [.16, 0, .17], [PI / 2, 0, .75]), P(cyl(.05, .05, .5, 7), BONE, [-.16, 0, .17], [PI / 2, 0, -.75]), ...[[.36, -.02], [.3, -.1], [-.36, -.02], [-.3, -.1]].map(([x, z]) => P(ball(.075), BONE, [x, 0, z])), P(ball(.08), BONE, [0, 0, .36])];
const hiveParts = () => [P(ball(.2), 0xe0a030, [0, 0, 0], [0, 0, 0], { s: [1.15, .6, 1.15] }), P(ball(.18), 0xc98a24, [0, .12, 0], [0, 0, 0], { s: [1, .6, 1] }), P(ball(.17), 0xc98a24, [0, -.12, 0], [0, 0, 0], { s: [1, .6, 1] }), P(cyl(.05, .05, .03, 8), INK, [0, 0, .22], Z, { ink: 0 })];
const rocketParts = () => [P(cyl(.07, .07, .5, 9), 0xe9ece6, [0, 0, 0], Z), P(new T.ConeGeometry(.075, .2, 9), 0xd8402f, [0, 0, .34], Z), ...[0, 1, 2].map(i => P(box(.02, .16, .14), 0xd8402f, [Math.sin(i * 2.1) * .1, Math.cos(i * 2.1) * .1, -.22], [0, 0, -i * 2.1]))];
const TOOL_PARTS = {
  cave: [boneParts, () => hiveParts().map(q => ({ ...q, p: [q.p[0], q.p[1] + .12, q.p[2] + .08] }))],
  old: [() => [P(box(.09, .11, .8), WOOD, [0, 0, .15]), P(new T.TorusGeometry(.36, .03, 5, 12, PI), STEEL2, [0, .03, .3], [PI / 2, 0, 0], { s: [1, .55, 1] }), P(cyl(.008, .008, .72, 4), 0xffffff, [0, .05, .3], X, { ink: 0 }), P(cyl(.018, .018, .7, 5), 0xe9dcb6, [0, .09, .3], Z), P(new T.ConeGeometry(.045, .14, 4), STEEL, [0, .09, .7], Z)],
    () => [P(cyl(.04, .045, 1.15, 7), WOOD, [0, 0, .3], Z), P(box(.52, .3, .28), STEEL, [0, 0, .92]), P(box(.12, .34, .32), GOLD, [0, 0, .92]), P(box(.06, .36, .34), STEEL2, [.25, 0, .92]), P(box(.06, .36, .34), STEEL2, [-.25, 0, .92])]],
  pirate: [() => [P(box(.1, .15, .5), WOOD, [0, -.03, -.1]), P(cyl(.05, .06, .5, 9), GOLD, [0, .04, .32], Z), P(cyl(.16, .055, .26, 12), GOLD, [0, .04, .66], Z), P(cyl(.13, .13, .02, 12), INK, [0, .04, .795], Z, { ink: 0 }), P(box(.04, .12, .06), STEEL2, [0, .15, 0], [-.4, 0, 0])],
    () => [P(cyl(.07, .08, .6, 9), WOOD, [0, 0, .05], Z), P(cyl(.022, .022, .9, 6), STEEL2, [0, .05, .45], Z), P(new T.ConeGeometry(.07, .22, 4), STEEL, [0, .05, .98], Z), P(box(.2, .03, .05), STEEL, [0, .05, .86]), P(new T.TorusGeometry(.11, .035, 6, 12), 0xd9c08a, [0, -.12, .05], [0, PI / 2, 0])]],
  mod: [() => [P(cyl(.05, .05, .75, 8), DARK, [0, .02, .35], Z), P(cyl(.09, .06, .14, 8), 0x8d5a2c, [0, .02, .78], Z), P(cyl(.1, .1, .42, 10), 0xd8402f, [0, -.12, .08], Z), P(box(.09, .2, .1), DARK, [0, -.14, -.22]), P(ball(.04), 0xffa53c, [0, -.06, .84], [0, 0, 0], { ink: 0 })],
    () => [P(cyl(.12, .12, 1.15, 12), 0x55663a, [0, .06, .2], Z), P(cyl(.16, .12, .14, 12), 0x38432a, [0, .06, -.42], Z), P(new T.ConeGeometry(.1, .24, 10), 0xd8402f, [0, .06, .88], Z), P(box(.07, .2, .09), DARK, [0, -.13, .1]), P(box(.05, .1, .12), DARK, [-.13, .16, .2])]],
  robot: [() => [P(roundBox(.18, .2, .5, .05), 0xe9ece6, [0, 0, 0]), P(cyl(.045, .045, .4, 8), DARK, [0, .02, .4], Z), ...[.3, .42, .54].map(z => P(new T.TorusGeometry(.09, .025, 6, 12), GLASS, [0, .02, z])), P(ball(.08), GLASS, [0, .02, .66]), P(box(.08, .18, .1), DARK, [0, -.16, -.1])],
    () => [P(roundBox(.24, .24, .5, .07), 0xe9ece6, [0, 0, 0]), ...[0, 1, 2].map(i => P(box(.05, .05, .36), DARK, [Math.sin(i * 2.1) * .16, Math.cos(i * 2.1) * .16, .4])), P(ball(.12), 0x2a1048, [0, 0, .5]), P(new T.TorusGeometry(.15, .02, 6, 16), 0xb06aff, [0, 0, .5]), P(box(.08, .18, .1), DARK, [0, -.18, -.1])]],
};
const SPOT = { cave: [[.0, .06, -.12, .62], [0, .02, -.1, .62]] }; // small things sit closer to the hand
function equip(u, n) { // puts special weapon n (1 or 2) in somebody's hands
  const p = u.perch; setType(u, 'soldier'); u.perch = p; u.tool = n; u.gun = null; u.armed = true; const L = TOOL_PARTS[u.look] ? u.look : 'old'; if (u.m.sword) u.m.sword.visible = false; if (u.m.shield) u.m.shield.visible = false;
  const m = meshOf(cached('tool' + L + n, TOOL_PARTS[L][n - 1])); m.position.set(-.16, 1.13, .42); m.scale.setScalar(1.15); u.m.body.add(m); if (u.hero) ghost(u, true);
}
function swapWeapon() {
  const u = player; if (rule().bare || !u || u.dead || state !== 'play' || u.type === 'cannon' || u.type === 'horse' || holding(u) || on(u, 'chick') || on(u, 'ice')) return; const now = u.tool ? 1 + u.tool : u.type === 'archer' ? 1 : 0, next = (now + 1) % 4, p = u.perch, cd = u.cd;
  if (next < 2) { setType(u, next ? 'archer' : 'soldier'); u.perch = p; myTool = 0; const A = AGES[u.look] || AGES.old; const w = armOf(u); say((isGun(u) ? kitOf(u.look)[u.type].name : next ? A.far : A.hand) + (w.tip ? ': ' + w.tip : ''), 1.6); } else { equip(u, myTool = next - 1); const t = toolOf(u); say(t.name + ': ' + t.tip[0].toLowerCase() + t.tip.slice(1), 1.8); }
  u.cd = Math.min(Math.max(cd, 0), 1.5); ads = 0; play('swing');
}
function useTool(u) { // you pressed attack
  const t = toolOf(u); u.cd = t.cd; if (t.slam) { u.combo = 3; u.atk = { t: 0, dur: .75, hit: .34 }; return play('swing'); }
  const from = muzzleAt(.7), to = aim(), D = to.distanceTo(from), s = t.spread || 0; u.toolKick = 1;
  if (t.zap) return zapAt(u, from, to);
  for (let i = 0; i < (t.n || 1); i++) launch(from, s ? to.clone().add(V(rand(-s, s), rand(-s, s) * .7, rand(-s, s)).multiplyScalar(D)) : to, t.shot, u, u.team);
  play(FLY[t.shot].snd); if (t.n) { burst(from, 7, [0xffd23c, 0xe9e4dc], { speed: 5, size: .07, life: .25 }); shake = .3; u.push.addScaledVector(fwd(camYaw), -5); camPitch = clamp(camPitch + .04, -1.3, 1.2); } if (t.shot === 'rocket') shake = .3;
}
function slam(u) { // the war hammer comes down
  const c = u.pos.clone().add(fwd(camYaw, 1.6)), k = might(u); show('slam', c, c); shake = .5;
  for (const e of alive('them')) { const d = flat(e.pos, c); if (d > 5.5 || Math.abs(e.pos.y - u.pos.y) > 2 || !sees(u, e)) continue; const o = e.pos.clone().sub(u.pos).setY(0).normalize(); damage(e, 42 * k * (1 - d / 14), u, { from: u.pos.clone(), kb: 2, bullet: 1, arrow: 1 }); afflict(e, 'stun', 1.5); afflict(e, 'push', o.x * 22, o.z * 22, 6); }
  if (nearGate(u, 3)) hitGate('them', 14 * k, u, u.pos.clone().add(fwd(u.yaw, 1.6)).setY(u.pos.y + 1.4));
}
function zapAt(u, from, to) { // the first enemy near the dot, then up to four more close by
  const dir = to.clone().sub(from).normalize(), k = might(u), left = alive('them').filter(e => Math.hypot(e.pos.x - from.x, e.pos.z - from.z) < 26); let best = null, q = .93, a = from.clone().add(V(0, -.25, 0));
  for (const e of left) { const d = mid(e).sub(from).normalize().dot(dir); if (d > q && sees(u, e)) { q = d; best = e; } } play('zap');
  if (!best) { const p = from.clone().addScaledVector(dir, Math.min(14, to.distanceTo(from))), w = solidAt(p); show('arc', a, p); if (w?.f && w.f.team === 'them' && w.front) hitGate('them', 5 * k, u, p); return; }
  for (let i = 0, amt = 36; i < 5 && best; i++, amt *= .82) { const e = best, b = mid(e); show('arc', a, b); damage(e, amt * k, u, { from: u.pos.clone(), kb: 1, bullet: 1, arrow: 1 }); afflict(e, 'stun', .5); left.splice(left.indexOf(e), 1); a = b; best = left.filter(o => mid(o).distanceTo(b) < 8 && sees(e, o)).sort((x, y) => mid(x).distanceTo(b) - mid(y).distanceTo(b))[0]; }
}

// ---------- things that fly ----------
// v speed, g gravity, life seconds, dmg, r how close counts, gate damage to gates, thru goes through people, blast size of the bang
const FLY = {
  boom: { v: 25, g: 0, life: 4, dmg: 30, r: .55, gate: 3, thru: 1, snd: 'swing' }, hive: { v: 21, g: 16, life: 5, dmg: 8, r: .4, gate: 0, snd: 'swing' }, bolt: { v: 95, g: 3, life: 2, dmg: 46, r: .2, gate: 3, thru: 1, snd: 'bow' }, pellet: { v: 100, g: 0, life: .17, dmg: 13, r: .2, gate: 1.2, snd: 'pistol' }, hook: { v: 62, g: 2, life: .55, dmg: 32, r: .35, gate: 5, snd: 'bow' },
  flame: { v: 17, g: -1.5, life: .55, dmg: 3.4, r: .6, gate: .5, thru: 1, snd: 'fire' }, rocket: { v: 44, g: 0, life: 4, blast: 5, dmg: 95, r: .3, gate: 30, snd: 'snipe' }, hole: { v: 17, g: 0, life: 1.2, dmg: 0, r: .5, gate: 0, snd: 'beam' }, meteor: { v: 34, g: 0, life: 5, blast: 3.8, dmg: 48, r: .4, gate: 4, snd: 'swing' },
  drop: { v: 32, g: 0, life: 2, dmg: 8, r: .3, gate: 0, snd: 'bow' }, wave: { v: 24, g: 0, life: .62, dmg: 20, r: 1.2, gate: 3, thru: 1, snd: 'beam' }, clus: { v: 10, g: 16, life: 3, blast: 2.5, dmg: 18, r: .25, gate: 3, snd: 'swing' },
};
const flameMat = new T.MeshBasicMaterial({ color: 0xffa02c, transparent: true, opacity: .75, depthWrite: false }), flameG = new T.IcosahedronGeometry(.3, 1), holeMat = new T.MeshBasicMaterial({ color: 0x14061f }), ringPurple = new T.MeshBasicMaterial({ color: 0xb06aff, transparent: true, opacity: .85, side: T.DoubleSide }), ropeMat = new T.MeshBasicMaterial({ color: 0xd9c08a }), ropeG = new T.CylinderGeometry(.02, .02, 1, 5).rotateX(PI / 2);
const holeMesh = s => { const g = group(); g.add(new T.Mesh(new T.SphereGeometry(.5, 18, 14), holeMat), new T.Mesh(new T.TorusGeometry(.8, .07, 6, 28).rotateX(1.2), ringPurple)); g.scale.setScalar(s); return g; };
const waveMat = new T.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false }), waveG = new T.RingGeometry(1, 1.45, 24, 1, PI * .15, PI * .7).rotateX(PI / 2 - .25).translate(0, 0, -.9);
const LOOKS = {
  boom: () => meshOf(cached('flyboom', boneParts)), hive: () => meshOf(cached('flyhive', hiveParts)), bolt: () => { const m = meshOf(arrowG); m.scale.setScalar(1.3); return m; }, pellet: () => { const m = new T.Mesh(bulletG, bulletMat); m.scale.set(1, 1, .4); return m; }, hook: () => meshOf(cached('flyhook', () => [P(cyl(.025, .025, .8, 6), STEEL2, [0, 0, 0], Z), P(new T.ConeGeometry(.08, .24, 4), STEEL, [0, 0, .5], Z), P(box(.24, .03, .06), STEEL, [0, 0, .36])])),
  drop: () => meshOf(arrowG), clus: () => { const m = meshOf(ballG); m.scale.setScalar(.6); return m; }, wave: () => new T.Mesh(waveG, waveMat),
  flame: () => new T.Mesh(flameG, flameMat), rocket: () => meshOf(cached('flyrocket', rocketParts)), hole: () => holeMesh(.45), meteor: () => meshOf(cached('flymeteor', () => [P(ball(.55, 7, 5), 0x5a4038, [0, 0, 0], [0, 0, 0], { flat: 1 }), P(ball(.3, 6, 5), 0xff8a2c, [.2, .25, .2], [0, 0, 0], { flat: 1, ink: 0 }), P(ball(.25, 6, 5), 0xffc93c, [-.25, -.1, .25], [0, 0, 0], { flat: 1, ink: 0 })])),
};
function launch(from, to, kind, src, team, copy) { // copy: the other player's shot, which looks real but does no harm here
  const f = FLY[kind], d = to.clone().sub(from), t = Math.max(.01, d.length() / f.v), v = d.divideScalar(t); if (f.g > 0) v.y += .5 * f.g * Math.min(t, 1.6); const m = LOOKS[kind](); m.position.copy(from); if (kind !== 'flame' && kind !== 'boom') m.lookAt(from.clone().add(v)); scene.add(m);
  const s = { m, v, g: f.g, kind, src, team, life: f.life, age: 0, hit: new Set(), fake: !!copy }; if (kind === 'hook') { s.ring = new T.Mesh(ropeG, ropeMat); s.ring.frustumCulled = false; scene.add(s.ring); } shots.push(s); if (duel() && !copy && (vs.role === 'h' || src === player)) noteShot(s, from); return s;
}
function flyStep(s, dt) { // moves one of these; false for the usual shots
  const f = FLY[s.kind]; if (!f) return false; s.life -= dt; s.age += dt; const p = s.m.position, k = s.src ? might(s.src) : 1, me = s.src; let end = s.life < 0 ? 'out' : '';
  if (s.kind === 'boom') { s.m.rotation.y += dt * 22; if (!s.back && s.age > .75) { s.back = true; s.hit.clear(); } if (s.back) { if (!me || me.dead) end = 'out'; else { const h = me.pos.clone().setY(me.pos.y + 1.3).sub(p); if (h.length() < 1.2) { end = 'out'; if (me === player && me.tool) { me.cd = Math.min(me.cd, .12); play('clang'); } } else s.v.copy(h.normalize().multiplyScalar(28)); } } }
  s.v.y -= s.g * dt; const n = Math.max(1, Math.ceil(s.v.length() * dt / .5)), from = () => p.clone().addScaledVector(s.v, -.03);
  for (let i = 0; i < n && !end; i++) { p.addScaledVector(s.v, dt / n); const w = s.back || s.kind === 'meteor' && p.y > 9 ? null : solidAt(p);
    if (w) { if (!s.fake && f.gate && w.f && w.f.team !== s.team && w.front) hitGate(w.f.team, f.gate * k, me, p.clone()); if (w.gem && !s.fake) smash(w.gem, f.dmg * k, me, p.clone()); if (s.kind === 'boom') { s.back = true; s.hit.clear(); } else end = 'hit'; } else if (p.y < .12 + (heights ? ground(p) : 0) && !s.back) { if (s.kind === 'boom') { s.back = true; s.hit.clear(); } else end = 'hit'; }
    else for (const e of units) { if (!foe(s.src || s, e) || e.dead || s.hit.has(e) || flat(e.pos, p) > e.c.r + f.r || p.y < e.pos.y - .2 || p.y > e.pos.y + tall(e) + .2) continue; s.hit.add(e); if (!s.fake && !f.blast) strikeWith(s, e, f, k, from()); if (!f.thru) { end = 'hit'; break; } } }
  if (s.kind === 'flame') { s.m.scale.setScalar(.6 + s.age * 6); s.m.rotation.set(s.age * 9, s.age * 7, 0); } else if (s.kind === 'rocket' || s.kind === 'meteor') { if (Math.random() < .8) burst(p, 1, pick([0xff9a3c, 0xffd23c, 0x9a9290]), { speed: .6, size: s.kind === 'meteor' ? .7 : .35, life: .5, g: 0 }); } else if (s.kind === 'bolt' || s.kind === 'hook') s.m.lookAt(p.clone().add(s.v)); else if (s.kind === 'hive') s.m.rotation.x += dt * 7;
  if (s.ring && me) { const a = me === player ? eyeAt.clone().add(camera.getWorldDirection(V()).multiplyScalar(.6)).add(V(0, -.25, 0)) : me.pos.clone().setY(me.pos.y + 1.2), L = a.distanceTo(p); s.ring.position.copy(a).lerp(p, .5); s.ring.lookAt(p); s.ring.scale.z = L; }
  if (end) { if (f.blast) { if (end === 'hit') bang(s, f, k); } else if (!s.fake && s.kind === 'hive') show('bees', p, p, true); else if (!s.fake && s.kind === 'hole') show('hole', p.clone().setY(Math.max(1.4, p.y)), p, true); else if (s.kind === 'pellet' && end === 'hit') burst(p, 1, 0xd8c8a0, { speed: 2, size: .1, life: .25 }); drop(shots, s); }
  return true;
}
function strikeWith(s, e, f, k, from) {
  const src = s.src; damage(e, f.dmg * k * (src?.hero || !['drop', 'wave'].includes(s.kind) ? 1 : .5), src, { from, kb: { boom: 4, pellet: 3, hook: 0, flame: .3 }[s.kind] ?? 2, bullet: 1, arrow: 1 });
  if (e.dead && !e.puppet) return; if (s.kind === 'flame' && !(e.burn > time + 1.5)) { afflict(e, 'burn', 3); e.burn ||= 0; if (e.puppet) e.burn = time + 3; }
  if (s.kind === 'hook') { const d = src.pos.clone().sub(e.pos).setY(0), L = Math.min(15, Math.max(0, d.length() - 2.4)) * 7; d.normalize(); afflict(e, 'stun', 1.3); afflict(e, 'push', d.x * L, d.z * L, 3); }
}
function bang(s, f, k) { const p = s.m.position, R = f.blast; burst(p, 18, [0xff9a3c, 0xffd23c, 0x5a4434], { speed: 9, size: .35 }); smoke(p, 8, 1.3); play(s.kind === 'clus' ? 'stone' : 'boom', p); shake = Math.max(shake, (s.kind === 'clus' ? .15 : .5) * clamp(1 - p.distanceTo(camera.position) / 25, 0, 1)); if (!s.fake) for (const e of [...units]) { const d = e.pos.clone().setY(e.pos.y + .8).distanceTo(p); if (foe(s.src || s, e) && !e.dead && d < R + .6) damage(e, f.dmg * k * (1 - d / (R * 1.6)), s.src, { from: p.clone(), kb: 12, blast: 1, arrow: 1 }); } }

// ---------- pictures and places: bolts, bees, black holes, tornados ----------
const SHOWS = ['ice', 'poof', 'bolt', 'arc', 'slam', 'bees', 'hole', 'tornado', 'spark', 'pop', 'shrink', 'spin', 'fire', 'kraken', 'slowdome', 'roll', 'mine', 'blaze', 'smoke'], sparkMat = new T.MeshBasicMaterial({ color: 0xffd23c }), ZT = { bees: 5, hole: 3, tornado: 7, fire: 5, kraken: 3.2, slowdome: 5, roll: 2.6, mine: 22 }, boltMat = new T.MeshBasicMaterial({ color: 0xfff6a0 }), arcMat = new T.MeshBasicMaterial({ color: 0x8fefff }), slamMat = new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: .7, side: T.DoubleSide, depthWrite: false }), segG = new T.BoxGeometry(1, 1, 1);
const windParts = () => [0, 1, 2, 3, 4, 5].map(i => P(new T.TorusGeometry(.5 + i * .36, .16 + i * .03, 6, 18), i % 2 ? 0xdfe6ea : 0xaebac4, [Math.sin(i * 1.7) * .2, .3 + i * .85, Math.cos(i * 1.7) * .2], [PI / 2 + Math.sin(i) * .15, 0, 0]));
const tentacleParts = () => { const L = []; for (let i = 0; i < 9; i++) { const t = i / 8; L.push(P(ball(.42 - t * .3), i % 2 ? 0x8a3fa8 : 0x74309a, [Math.sin(t * 2.6) * 1.1, t * 3.4, 0])); } for (let i = 1; i < 7; i++) { const t = i / 8; L.push(P(ball(.11), 0xf3b8dc, [Math.sin(t * 2.6) * 1.1 + .33 - t * .2, t * 3.4, 0], [0, 0, 0], { ink: 0 })); } return L; };
const mineParts = () => [P(cyl(.38, .44, .14, 14), 0x55663a, [0, .08, 0]), P(cyl(.12, .12, .1, 10), 0xd8402f, [0, .19, 0], [0, 0, 0], { ink: 0 })];
// mine: true for you, or the soldier who did it
function show(kind, a, b, mine) { a = a.clone(); b = b.clone(); if (duel()) noteShow(kind, a, b); draw3(kind, a, b, mine); }
function draw3(kind, a, b, mine) { // mine: whoever did it, if this computer also works out what it does to people
  if (kind === 'ice') { play('ice'); for (const e of units) if (e.team !== 'us' && !e.dead) burst(e.pos.clone().setY(e.pos.y + 1), 5, [0x9fe6ff, 0xffffff], { speed: 3, size: .14 }); }
  else if (kind === 'smoke') puff(a);
  else if (kind === 'poof') { smoke(a.setY(a.y + 1), 5, .7); play('cluck', a); }
  else if (kind === 'bolt' || kind === 'arc') { const g = group(), big = kind === 'bolt', n = big ? 9 : 7, w = big ? .22 : .06, d = a.distanceTo(b), j = big ? 1.1 : Math.min(.45, d * .07); let p = a; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(V(rand(-j, j), rand(-j, j) * .6, rand(-j, j))); const m = new T.Mesh(segG, big ? boltMat : arcMat); m.position.copy(p).lerp(q, .5); m.lookAt(q); m.scale.set(w, w, p.distanceTo(q)); g.add(m); p = q; } scene.add(g); zaps.push({ m: g, t: big ? .28 : .14 }); if (big) { play('boom', b); burst(b, 12, [0xfff6a0, 0xffffff], { speed: 7, size: .18 }); } else burst(b, 3, 0x8fefff, { speed: 3, size: .09, life: .25 }); }
  else if (kind === 'blaze') { burst(a.clone().setY(a.y + .6), 30, [0xff9a3c, 0xffd23c, 0xff5a2c], { speed: 5, size: .5, life: .7, g: -9, spread: .8 }); play('fire', a); }
  else if (kind === 'slam') { const m = new T.Mesh(ringG, slamMat); m.position.copy(a).y += .12; scene.add(m); zaps.push({ m, t: .4, grow: 24 }); burst(a, 16, [0xcbb487, 0x9a7a50], { speed: 7, size: .25 }); play('boom', a); }
  else if (kind === 'spark') { const m = new T.Mesh(segG, sparkMat); m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(.07, .07, a.distanceTo(b)); scene.add(m); zaps.push({ m, t: .16 }); burst(b, 5, 0xffd23c, { speed: 5, size: .1, life: .25 }); play('clang', b); }
  else if (kind === 'pop') { burst(a, 13, [0xff9a3c, 0xffd23c, 0x5a4434], { speed: 8, size: .3 }); smoke(a, 5, .9); play('boom', a); shake = Math.max(shake, .25 * clamp(1 - a.distanceTo(camera.position) / 20, 0, 1)); for (const z of [...zones]) if (z.kind === 'mine' && flat(z.m.position, a) < .6) { scene.remove(z.m); zones.splice(zones.indexOf(z), 1); } }
  else if (kind === 'shrink') { burst(a, 14, [0x7fe3ff, 0xffffff], { speed: 5, size: .16, life: .4, g: 0 }); play('zap', a); } else if (kind === 'spin') { const m = new T.Mesh(ringG, slamMat); m.position.copy(a).y += 1.1; scene.add(m); zaps.push({ m, t: .2, grow: 26 }); play('swing', a); }
  else { const m = kind === 'kraken' ? group() : kind === 'roll' ? flying('ball', { look: 'cave' }) || meshOf(ballG) : kind === 'mine' ? meshOf(cached('mine', mineParts)) : kind === 'slowdome' ? new T.Mesh(domeG, domeMat) : kind === 'hole' ? holeMesh(1.3) : kind === 'tornado' ? meshOf(cached('wind', windParts)) : group(); m.position.copy(a); scene.add(m); if (kind === 'kraken') for (let i = 0; i < 5; i++) { const t = meshOf(cached('tentacle', tentacleParts)), q = i * PI * .4; t.position.set(Math.sin(q) * 2.2, -3.6, Math.cos(q) * 2.2); t.rotation.y = q + PI / 2; m.add(t); } if (kind === 'roll') m.scale.setScalar(2.3); if (kind === 'slowdome') m.scale.setScalar(4.6); const d = b.sub(a).setY(0); if (d.lengthSq() > 0) d.normalize(); zones.push({ m, kind, d, t: ZT[kind], tick: 0, mine, by: mine === true ? player : mine || null, hit: new Set() }); if (kind !== 'mine') play({ tornado: 'wind', hole: 'beam', slowdome: 'power', kraken: 'boom', roll: 'stone' }[kind] || 'fire', a); if (zones.length > 26) { scene.remove(zones[0].m); zones.shift(); } }
}
function clearPowers() { for (const l of [zones, zaps]) { for (const z of l) scene.remove(z.m); l.length = 0; } meteors = null; }
function powersTick(dt) {
  for (const z of [...zaps]) { z.t -= dt; if (z.grow) { z.m.scale.x += z.grow * dt; z.m.scale.z += z.grow * dt; } if (z.t <= 0) { scene.remove(z.m); zaps.splice(zaps.indexOf(z), 1); } }
  const live = state === 'play'; tricksTick(dt); let u = player;
  for (const z of [...zones]) { const p = z.m.position; z.t -= dt; z.tick -= dt; const u = z.by?.hero ? player : z.by, hit = z.mine && live && u && z.tick <= 0; if (z.tick <= 0) z.tick = .25;
    const near = R => units.filter(e => foe(u, e) && !e.dead && flat(e.pos, p) < R && Math.abs(e.pos.y - p.y) < 4), hurtBy = (e, n) => damage(e, n * force(u), u, { from: p.clone(), kb: 0, bullet: 1, arrow: 1 });
    if (z.kind === 'bees') { if (Math.random() < dt * 60) burst(p.clone().add(V(rand(-3.4, 3.4), rand(.4, 2.4), rand(-3.4, 3.4))), 1, pick([0xffc93c, 0x2a2118]), { speed: 2.4, size: .13, life: .5, g: 0 }); if (hit) for (const e of near(4)) { hurtBy(e, 4); afflict(e, 'flee', 1.4); } }
    else if (z.kind === 'hole') { z.m.rotation.y += dt * 6; z.m.scale.setScalar(1.3 + Math.sin(time * 14) * .12); if (Math.random() < dt * 40) burst(p.clone().add(V(rand(-3, 3), rand(-1, 1.5), rand(-3, 3))), 1, 0xb06aff, { speed: .4, size: .14, life: .4, g: 0 }); if (hit) for (const e of near(9)) { const d = p.clone().sub(e.pos).setY(0), L = Math.min(13, d.length() * 4); d.normalize(); hurtBy(e, 4); afflict(e, 'push', d.x * L, d.z * L, 1.5); } }
    else if (z.kind === 'fire') { for (let i = 0; i < 2; i++) if (Math.random() < dt * 45) { const a = rand(0, 2 * PI), R = Math.sqrt(Math.random()) * 3.3; burst(p.clone().add(V(Math.sin(a) * R, .15, Math.cos(a) * R)), 1, pick([0xff9a3c, 0xffd23c, 0xff5a2c]), { speed: .7, size: .42, life: .6, g: -5 }); } if (hit) for (const e of near(3.5)) { hurtBy(e, 3); if (!(e.burn > time + .8)) { afflict(e, 'burn', 2, 0, 0, u); if (e.puppet) e.burn = time + 2; } } }
    else if (z.kind === 'slowdome') { z.m.rotation.y += dt * .8; if (hit) for (const e of near(4.7)) { if (!(e.slow > time + .3)) { afflict(e, 'slow', .9, 0, 0, u); if (e.puppet) e.slow = time + .9; } hurtBy(e, 1.5); } }
    else if (z.kind === 'kraken') { const up = Math.min(1, (3.2 - z.t) * 3, z.t * 3); z.m.children.forEach((t, i) => { t.position.y = -3.6 * (1 - up); t.rotation.z = Math.sin(time * 5 + i * 1.7) * .3; t.rotation.x = Math.cos(time * 4 + i) * .2; }); if (Math.random() < dt * 14) burst(p.clone().add(V(rand(-2, 2), .1, rand(-2, 2))), 1, [0x5fb8e8], { speed: 4, size: .22, life: .5 }); if (hit) for (const e of near(3.9)) { hurtBy(e, 4); if (!(e.pin > time + .2)) { afflict(e, 'pin', .8, 0, 0, u); if (e.puppet) e.pin = time + .8; } } }
    else if (z.kind === 'roll') { const o = p.clone(); p.addScaledVector(z.d, dt * 11); if (solidAt(p.clone().setY(p.y + .8))) { p.copy(o); z.t = Math.min(z.t, .05); } p.y = ground(p) + .55; z.m.rotation.set(0, Math.atan2(z.d.x, z.d.z), 0); z.m.rotateX((2.6 - z.t) * 14); if (Math.random() < dt * 25) burst(p.clone().setY(p.y - .4), 1, 0xcbb487, { speed: 1.5, size: .25, life: .5 }); if (z.mine && live && u) for (const e of near(1.9)) if (!z.hit.has(e)) { z.hit.add(e); hurtBy(e, 26); if (!e.m.tank && fresh2(e)) { const s = z.d.x * (e.pos.z - p.z) - z.d.z * (e.pos.x - p.x) > 0 ? 1 : -1; afflict(e, 'fling', z.d.x * 16 - z.d.z * s * 14, z.d.z * 16 + z.d.x * s * 14, 6.5, u); } } }
    else if (z.kind === 'mine') { if (hit && near(1.9).length) { z.t = 0; blast(u, p.clone(), 3.4, 46 * force(u), 9); if (!zones.includes(z)) continue; } }
    else { z.m.rotation.y += dt * 11; p.addScaledVector(z.d, dt * 7); if (solidAt(p.clone().setY(p.y + 1.5)) || Math.abs(p.x) > HALF_W) z.d.negate(), p.addScaledVector(z.d, dt * 14); p.y = ground(p); if (Math.random() < dt * 30) burst(p.clone().add(V(rand(-1.5, 1.5), .2, rand(-1.5, 1.5))), 1, 0xcbb487, { speed: 3, size: .25, life: .6, g: -4 }); if (hit) for (const e of near(3.8)) { const a = rand(0, 2 * PI); hurtBy(e, 7); afflict(e, 'push', Math.sin(a) * 16, Math.cos(a) * 16, 8.5); afflict(e, 'stun', .8); } }
    if (z.t <= 0) { if (z.kind === 'hole') { burst(p, 24, [0xb06aff, 0xffffff, 0x2a1048], { speed: 11, size: .28 }); play('boom', p); if (z.mine && live && u) for (const e of near(5)) { damage(e, 45 * force(u), u, { from: p.clone(), kb: 11, blast: 1, arrow: 1 }); } } scene.remove(z.m); zones.splice(zones.indexOf(z), 1); } }
  if (meteors && live && u && (meteors.t -= dt) <= 0) { meteors.t = .28; const out = alive('them').filter(e => Math.abs(e.pos.z) < G + 1 && flat(e.pos, u.pos) < 60), to = out.length ? pick(out).pos.clone().add(V(rand(-1.5, 1.5), 0, rand(-1.5, 1.5))) : V(rand(-14, 14), 0, rand(-26, -6)); to.y = ground(to); launch(to.clone().add(V(rand(-9, 9), 32, 12)), to, 'meteor', u, 'us'); if (--meteors.n <= 0) meteors = null; }
  if (live && !guest()) for (const e of [...units]) if (!e.dead && on(e, 'burn')) { if (Math.random() < dt * 16) burst(e.pos.clone().add(V(rand(-.3, .3), rand(.5, 1.8), rand(-.3, .3))), 1, pick([0xff9a3c, 0xffd23c]), { speed: .8, size: .22, life: .4, g: -4 }); if (!(e.burnT > time)) { e.burnT = time + .5; const by = e.burnBy; if (by && foe(by, e)) damage(e, 4, by, { from: e.pos.clone().add(V(.1, 0, 0)), kb: 0, bullet: 1, arrow: 1 }); } }
}

// ---------- first person ----------
const toolMeshes = {}; let shownTool = null;
function toolHands(dt) { // true when your hands hold a special weapon, or are wings
  const u = player, up = state === 'play' && u && !u.dead, t = up && u.tool && !on(u, 'chick') ? u.look + u.tool : null; if (shownTool && shownTool !== toolMeshes[t]) { shownTool.visible = false; shownTool = null; } if (!t) { if (!up || !on(u, 'chick')) return false; for (const k in hv) hv[k].visible = false; return true; }
  for (const k in hv) hv[k].visible = false; const has = holding(u), L = TOOL_PARTS[u.look] ? u.look : 'old'; let m = toolMeshes[t];
  if (!m) { const H = HANDS[L] || {}, skin = H.skin || SKIN, sleeve = H.sleeve || (L === 'mod' ? ARMY.us.cloth : TEAM.us.main), arm = (d, x, y, z) => [P(cyl(.1, .15, .95, 10), skin, [d * .27 + x, -.46 + y, .22 + z], [-.4, 0, d * .5]), P(ball(.135), skin, [x, y, z]), P(cyl(.17, .2, .4, 10), sleeve, [d * .46 + x, -.8 + y, .38 + z], [-.4, 0, d * .5])], two = L !== 'cave', at = SPOT[L]?.[u.tool - 1] || [0, 0, 0, 1];
    m = toolMeshes[t] = group(); const b = meshOf(merge(TOOL_PARTS[L][u.tool - 1](), .008)), a = meshOf(merge([...(two ? arm(1, .02, -.14, .16) : arm(1, .02, .02, -.02)), ...(two ? arm(-1, -.03, -.08, -.42) : [])], .009)); b.rotation.y = PI; b.position.set(at[0], at[1], at[2]); b.scale.setScalar(at[3]); a.scale.setScalar(.8); for (const o of [a, b]) { o.castShadow = o.receiveShadow = false; m.add(o); } hands.scene.add(m); m.position.set(.3, -1, -.9); }
  shownTool = m; m.scale.setScalar(camera.aspect < 1 ? .62 : 1); m.visible = !has && !(u.look === 'cave' && u.tool === 1 && shots.some(s => s.kind === 'boom' && s.src === u)); swayX = lerp(swayX, 0, dt * 9); swayY = lerp(swayY, 0, dt * 9); u.toolKick = Math.max(0, (u.toolKick || 0) - dt * 5);
  const s = Math.min(1, u.spd / 5), n = clamp(camera.aspect / 1.6, .42, 1), k = u.toolKick, a = u.atk && toolOf(u).slam ? u.atk.t / u.atk.dur : -1, lift = a < 0 ? 0 : a < .4 ? a / .4 : Math.max(-.6, 1 - (a - .4) * 9); place(m, (u.look === 'cave' ? .42 : .32) * n + Math.sin(u.walk) * .022 * s + swayX, -.3 - Math.abs(Math.cos(u.walk)) * .03 * s + swayY + Math.max(0, lift) * .22, -.8 + k * .1, k * .12 + lift * 1.1 + (toolOf(u).slam ? .55 : 0), .06, 0, Math.min(1, dt * 26)); return true;
}

// ---------- buying and choosing ----------
const SFX2 = {
  power: v => { for (const [i, f] of [523, 659, 784, 1047].entries()) setTimeout(() => ac && tone(.2 * v, .22, f, f, 'triangle'), i * 60); }, ice: v => { for (const f of [2100, 2800, 3500]) tone(.12 * v, .5, f * rand(.97, 1.03), f * .8); noise(.3 * v, .3, 5000, 2500); }, cluck: v => { tone(.3 * v, .07, 700, 1100, 'square'); setTimeout(() => ac && tone(.3 * v, .12, 900, 500, 'square'), 90); },
  zap: v => { noise(.4 * v, .18, 3200, 1200); tone(.25 * v, .16, 900, 90, 'sawtooth'); }, fire: v => noise(.22 * v, .16, 700, 350, 'lowpass'), wind: v => noise(.8 * v, 1.6, 300, 900),
};
function powerCards(box, inShop) {
  box.textContent = ''; PK.forEach((k, i) => { const p = POWERS[k], have = save.pow[k] || 0, wait = !inShop && rested[k] > time ? Math.ceil(rested[k] - time) : 0, free = !arena() && have > 0, can = arena() ? supplies >= p.sup && !(one() && k === 'guards') : inShop ? have < 5 && save.gold >= p.gold : free || save.gold >= p.gold;
    const foot = wait ? 'Ready in ' + wait : arena() ? p.sup + ' supplies' : inShop ? (have >= 5 ? 'You have 5' : (have ? 'Have ' + have + ' · ' : '') + p.gold + ' gold') : free ? 'Use (' + have + ' left)' : p.gold + ' gold';
    const b = card(box, p.name, '', p.text, foot, () => { if (inShop) { save.gold -= p.gold; save.pow[k] = have + 1; play('coin'); store(); shop(); } else choosePower(i); }, { off: !can || wait > 0, sel: !inShop && free && !wait }); b.insertAdjacentHTML('afterbegin', icon(p.icon)); if (!inShop && !touch) b.querySelector('h3').textContent = (i + 1) % 10 + ' ' + p.name; });
}
function openPowers() { if (!$('pow').hidden) return closePowers(); if (rule().bare || state !== 'play' || !player || player.dead || vs?.menu) return; $('ph').textContent = arena() ? 'Supplies: ' + Math.floor(supplies) + ' of 10' : save.gold + ' gold'; powerCards($('pc')); pause(true); $('over').hidden = true; $('pow').hidden = false; }
function closePowers() { if ($('pow').hidden) return; $('pow').hidden = true; full(); pause(false); }
function choosePower(i) { const k = PK[i]; if (!k || $('pc').children[i]?.disabled) return; closePowers(); usePower(k); }
function buffText() { const u = player; if (!u || u.dead) return ''; const L = []; for (const k of ['ice', 'chick', ...Object.keys(LASTS)]) if (on(u, k)) L.push(({ ice: 'Frozen', chick: 'Chicken' }[k] || POWERS[k].name) + ' ' + Math.ceil(u[k] - time)); return L.join(' · '); }

// "Learn to play": about a minute alone on the green valley. You walk, beat a soldier, break the gate, go up to the king and carry him out.
// It runs on a fresh castle (like a friend battle does), so your own round and gold stay as they are. L or the button leaves it at any time.
let learn = null;
const beamMat = new T.MeshBasicMaterial({ color: 0xffd23c, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide }), inThem = (x, z) => { const p = W(forts.them, x, z); p.y = ground(p); return p; };
const LESSONS = [
  { text: () => touch ? 'Drag on the right side to look. Move your thumb on the left side to walk. Go to the yellow light!' : 'Move the mouse to look. Walk with W A S D. Go to the yellow light!', at: () => inThem(2.5, 23) },
  { text: () => touch ? 'Now run: push your thumb all the way. Go to the next light!' : 'Now run: hold Shift and W. Space is jump. Go to the next light!', at: () => inThem(-1, 13) },
  { text: () => (isGun(player) ? 'Point the dot at the soldier and ' + (touch ? 'hold Attack to shoot!' : 'hold the left mouse button to shoot!') : 'Go close, point the dot at the soldier and ' + (touch ? 'hold Attack!' : 'hold the left mouse button!')), start() { const u = spawn('them', 'soldier', { at: inThem(2, 7) }); u.hp = u.max = 40; u.yaw = 0; learn.foe = u; }, at: () => learn.foe.pos, ok: () => learn.foe.dead || !units.includes(learn.foe) },
  { text: () => 'Great! Now break their gate: ' + (isGun(player) ? 'shoot it.' : 'go up to it and hit it.'), start() { forts.them.hp = Math.min(forts.them.hp, isGun(player) ? 40 : 60); }, at: () => inThem(0, .6), ok: () => forts.them.open },
  { text: () => 'The gate is open! Run inside, and up the stairs to their king.', at: () => { const z = loc(forts.them, player.pos).z; return z > -28 ? inThem(0, -31) : z > -44 ? inThem(0, -47) : kings.them.pos; }, ok: () => kings.them.pos.distanceTo(player.pos) < 4 },
  { text: () => (touch ? 'Stand next to the king and hold Use to grab him.' : 'Stand next to the king and hold E to grab him.'), at: () => kings.them.pos, ok: () => holding(player) },
  { text: () => 'You have the king! Carry him out of the castle, to the light.', at: () => { if (!holding(player)) return kings.them.pos; const z = loc(forts.them, player.pos).z; return z < -50 ? inThem(0, -47) : z < -30 ? inThem(0, -27) : inThem(0, 5); }, ok: () => holding(player) && loc(forts.them, player.pos).z > 1.5 },
];
function startLearn() {
  if (vs?.on) return; full(); initSound(); learn = { n: -1, t: 0, save, opt: { map: opt.map, mode: opt.mode, wea: opt.wea } }; save = fresh(); Object.assign(opt, { map: 'valley', mode: '', wea: 'off' }); document.body.classList.add('learn'); startRound();
  for (const u of [...units]) if (u !== player) { scene.remove(u.root); units.splice(units.indexOf(u), 1); } for (const t in forts) forts[t].open = false; player.pos.copy(inThem(0, 30)); camYaw = player.yaw = PI; $('msg').style.opacity = 0; say('Learn to play', 1.5); nextLesson();
}
function nextLesson() { const L = learn; L.n++; L.t = 0; const q = LESSONS[L.n]; if (!q) return passed(); q.start?.(); if (L.n) play('coin'); $('lrt').textContent = q.text(); $('lrs').textContent = 'Step ' + (L.n + 1) + ' of ' + LESSONS.length; }
function passed() { // the last light: a page with what to do next
  const first = !myXp.taught; myXp.taught = true; keepMe(); play('horn'); leaveMatch(); if (first) payGold(50); $('title').hidden = true; $('lnd').hidden = false; $('lnp').textContent = (first ? 'You get 50 gold. ' : '') + 'In a real battle you carry the king all the way into your own castle, and their soldiers try to stop you. Your army helps you: send soldiers with the cards at the bottom.'; $('lng').onclick = () => { $('lnd').hidden = true; $('play').click(); }; $('lnb').onclick = () => { $('lnd').hidden = true; $('title').hidden = false; dressTitle(); };
}
function endLearn() { // called by leaveMatch, so every way out puts your own castle and settings back
  if (!learn) return; save = learn.save; Object.assign(opt, learn.opt); if (learn.beam) scene.remove(learn.beam); learn = null; document.body.classList.remove('learn'); $('lrn').hidden = $('lrg').hidden = true; dressLearn();
}
const dressLearn = () => $('lb').classList.toggle('alt', !!myXp.taught || save.round > 1 || save.gold > 0 || myXp.xp > 0);
function learnTick(dt) {
  if (!learn) return; const L = learn; $('lrn').hidden = state !== 'play'; if (state !== 'play') { $('lrg').hidden = true; return; } L.t += dt; const q = LESSONS[L.n]; if (player.dead) return; player.hp = player.max; if (L.foe) { L.foe.stun = 1; L.foe.vel.set(0, 0, 0); L.foe.cd = 9; }
  const at = q.at().clone(), d = Math.hypot(at.x - player.pos.x, at.z - player.pos.z); if (!L.beam) { L.beam = new T.Mesh(new T.CylinderGeometry(.9, .9, 9, 20, 1, true).translate(0, 4.5, 0), beamMat); scene.add(L.beam); } L.beam.position.copy(at); const w = (1 + Math.sin(time * 4) * .08) * (q.ok && d < 6 ? .4 : 1); L.beam.scale.set(w, 1, w); L.beam.visible = L.n !== 2 && L.n !== 5 && !(q.ok && d < 2.5); pin($('lrg'), at.setY(at.y + 2.6)); $('lrg').textContent = Math.round(d) + ' m';
  if (q.ok ? q.ok() : d < 1.9) nextLesson();
}
dressLearn(); $('lb').onclick = startLearn; $('lrx').onclick = () => leaveMatch();

// Play online: a game with players you don't know. There is no server of our own, so everybody meets on the free relays from versus.js.
// Whoever has an open game calls it out every two seconds on one shared channel. You listen for a moment and join a game with a free place,
// or start one yourself with computer players, and others drop in while you play. Two people who both wait alone find each other too.
// Safety: strangers never see the name you typed (only "Player 2"), can only send the quick messages, and the games go through the relays
// and never straight from computer to computer, so nobody can see anybody's internet address.
const LIVELY = ['ffa', 'egg', 'gun', 'two'], CALL = 'quick match ' + PROTO, ROOMFUL = MAX + 1; let Q = null;
const sleep9 = ms => new Promise(f => setTimeout(f, ms)), ticking = () => performance.now(), mineQ = q => Q === q && q.me === trying;
const playerName = slot => 'Player ' + (slot + 1);
function stopQuick() { if (!Q) return; for (const b of Q.buses) b.close(); Q = null; }
function hideTitle() { Q.me = trying; $('title').hidden = true; }
async function playOnline() {
  full(); initSound(); stopQuick(); trying++; const q = Q = { me: trying, buses: [], rooms: new Map(), bad: new Map(), lock: null, n: Math.floor(Math.random() * LIVELY.length), callT: 0 };
  $('title').hidden = true; looking(); try { q.lock = await lockOf(CALL); } catch { return noNet(q); } if (!mineQ(q)) return;
  for (const url of RELAYS) q.buses.push(mqttBus(url, [q.lock.topic + '/q'], async (_, bytes) => { if (bytes.length > 400) return; const d = await q.lock.unseal(bytes); if (Q !== q || !d || !/^[A-Z]{5}$/.test(d.c) || !(q.rooms.size < 80 || q.rooms.has(d.c))) return; q.rooms.set(d.c, { n: num(d.n, 1, ROOMFUL), at: ticking() }); }));
  search(q);
}
function looking(t) { room2(t || 'Looking for a game…', 'You play with people you don\'t know. They only see "Player 2" or so, never your name. If nobody is here yet, you start against computer players and others can join you.', { back: 'Stop' }); }
function noNet(q) { if (Q !== q) return; stopQuick(); room2('No connection', 'Could not reach the other players. Check your internet and try again. Some school and work networks block this.'); }
const openRooms = q => { const now = ticking(); for (const [c, r] of q.rooms) if (now - r.at > 5500) q.rooms.delete(c); for (const [c, t] of q.bad) if (now > t) q.bad.delete(c); return [...q.rooms].filter(([c, r]) => r.n < ROOMFUL && !q.bad.has(c) && c !== vs?.code).sort((a, b) => b[1].n - a[1].n || (a[0] < b[0] ? -1 : 1)).map(([c, r]) => ({ c, n: r.n })); };
async function search(q, text) {
  if (vs) netLeave(); if (Q !== q) return; hideTitle(); looking(text); const t0 = ticking(); while (!q.buses.some(b => b.up)) { if (ticking() - t0 > 12000) return noNet(q); await sleep9(150); if (!mineQ(q)) return; }
  await sleep9(3200); if (!mineQ(q)) return;
  for (let i = 0; i < 3; i++) { const r = openRooms(q)[0]; if (!r) break; if (await joinQuick(q, r.c)) return; if (Q !== q || q.me !== trying) return; }
  hostQuick(q);
}
async function joinQuick(q, code) { // true when we are in
  looking('Found a game! Joining…'); const t0 = ticking(); let net; const no = () => { q.bad.set(code, ticking() + 60000); return false; };
  try { net = await direct(code, 'g', () => mineQ(q) && ticking() - t0 < 9000, () => {}, true); } catch { return no(); } if (!mineQ(q)) { net.leave(); return false; }
  begin('g', code, net); vs.quick = 1; netPut(); for (const t1 = ticking(); ticking() - t1 < 8000;) { await sleep9(150); if (!mineQ(q)) return false; if (vs?.me) return true; } netLeave(); if (Q === q) hideTitle(); return no();
}
async function hostQuick(q) {
  const code = Array.from({ length: 5 }, () => pick(CODE)).join(''); let net; try { net = await direct(code, 'h', () => mineQ(q), () => {}, true); } catch { return mineQ(q) && noNet(q); } if (!mineQ(q)) return net.leave();
  begin('h', code, net); vs.quick = 1; startQuick(q); setTimeout(() => { if (mineQ(q) && vs?.on && !vs.guests.size) say('You are online. Others can join at any time', 3.5); }, 5000);
}
function startQuick(q) { vs.nextAt = 0; const m = LIVELY[q.n++ % LIVELY.length]; startDuel(vs.n + 1, 3, pick(Object.keys(AGES)), 'us', false, pick(Object.keys(MAPS).filter(k => MAPS[k].duo)), m); netPut(); }
function quickHall() { const n = players().length, s = vs.nextAt ? Math.max(1, Math.ceil((vs.nextAt - ticking()) / 1000)) : 0; room2(vs.msg || 'You are in!', (n > 1 ? n + ' players are here. ' : 'You are the only one here right now. ') + (s ? 'The next game starts in ' + s + '.' : 'The next game starts soon.'), { back: 'Leave' }); }
function quickGone(slot) { // a computer player takes the empty place
  const r = tally.get(slot); if (!r || !vs.on || state !== 'play') return; const free = BOTS.find(n => ![...tally.values()].some(r => r.name === n)) || BOTS[0]; newRow(slot, free, r.team, 1); }
function quickTick() { // twice a second, also when the tab is hidden
  document.body.classList.toggle('quick', !!vs?.quick); const q = Q; if (!q) return; if (q.me !== trying) return stopQuick(); if (!vs?.quick || vs.role !== 'h') return; const now = ticking();
  if (now > q.callT) { q.callT = now + 2000; q.lock.seal({ c: vs.code, n: players().length }).then(d => { if (Q === q) for (const b of q.buses) if (b.up) b.pub(q.lock.topic + '/q', d); }).catch(() => {}); }
  if (!vs.guests.size) { const r = openRooms(q).find(r => r.n > 1 || r.c < vs.code); if (r) { netLeave(); hideTitle(); joinQuick(q, r.c).then(ok => { if (!ok && mineQ(q)) search(q); }); return; } } // alone here, but not in the other game
  if (!vs.on) { vs.nextAt ||= now + 12000; if (now > vs.nextAt) startQuick(q); }
}
setInterval(quickTick, 500); $('qm').onclick = playOnline; $('qm').hidden = !!window.claude?.use || !window.crypto?.subtle;

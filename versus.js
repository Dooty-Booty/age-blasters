// Battles with friends. One person makes a room and shares its code or link, up to five others join, and everybody picks team 1 or 2.
// The one who made the room (role 'h', always in team 1) runs the whole battle. The others (role 'g') play their own soldier at once
// and show everybody else where the first computer says they are. Team 2 sees the world turned half round, so every player is in the
// red army at home. Each player keeps sending their latest news. On claude.ai it travels through the page's live room; anywhere else
// the browsers talk to the host with WebRTC, and PeerJS's free server helps them meet.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', DIG = Object.fromEntries([...ABC].map((c, i) => [c, i])), KINDS = ['soldier', 'archer', 'horse', 'cannon'], SHOTS = ['bullet', 'shell', 'ball', 'arrow', 'boom', 'hive', 'bolt', 'pellet', 'hook', 'flame', 'rocket', 'hole', 'meteor', 'drop', 'wave', 'clus', 'star', 'cracker'], KING_ST = ['throne', 'held', 'loose'];
const DELAY = .12, SEND = .066, CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', SIZE = 16, SHOT = 15;
const enc = (v, n) => { v = clamp(Math.round(v) || 0, 0, 64 ** n - 1); let s = ''; while (n--) { s = ABC[v & 63] + s; v = Math.floor(v / 64); } return s; }, dec = (s, i, n) => { let v = 0; while (n--) v = v * 64 + (DIG[s[i++]] || 0); return v; };
const PROTO = 15; // goes up when the messages change, so old and new versions of the game don't mix
const SIDES = ['us', 'them'], MAX = 5, sideOf = t => vs.side === 'them' ? other(t) : t; // the host's 'us' is team 1; sideOf turns the host's word into mine
const cleanName = (s, d) => String(s ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 12) || d;
const mir = () => vs.side === 'them' ? -1 : 1, encPos = p => enc((p.x * mir() + 40.96) * 50, 2) + enc((p.z * mir() + 102.4) * 20, 2) + enc((p.y + 8) * 64, 2), decPos = (s, i) => V((dec(s, i, 2) / 50 - 40.96) * mir(), dec(s, i + 4, 2) / 64 - 8, (dec(s, i + 2, 2) / 20 - 102.4) * mir());
const encYaw = y => { y += mir() < 0 ? PI : 0; return enc(((y / (2 * PI)) % 1 + 1) % 1 * 4095, 2); }, decYaw = (s, i) => dec(s, i, 2) / 4095 * 2 * PI + (mir() < 0 ? PI : 0), num = (v, a, b) => clamp(+v || 0, a, b);
const wait = (p, ms) => Promise.race([p, new Promise(f => setTimeout(() => f(null), ms))]);
let roomApi = null; try { roomApi = window.claude?.use?.('room')?.catch?.(() => null) || null; } catch {}

// ---------- connecting without claude.ai ----------
// First choice: the browsers talk straight to each other (WebRTC). PeerJS's free server helps them meet. Some phone networks and Wi-Fi
// routers block that, so there is a second way: free public message servers (MQTT) that pass every message on, locked with the room code.
const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js'; s.integrity = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu'; s.crossOrigin = 'anonymous'; s.onload = () => ok(); s.onerror = () => { s.remove(); no(Error('blocked')); }; document.head.append(s); });
const RELAYS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'], ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, onlyRelay = /[?&]relay\b/.test(location.search), noRelay = /[?&]norelay\b/.test(location.search);
// tiny MQTT 3.1.1 client over WebSocket: connect, subscribe, publish, ping
function mqttBus(url, topics, onMsg, onState = () => {}) {
  const T8 = new TextEncoder(), D8 = new TextDecoder(); let ws, dead = false, up = false, ping, buf = new Uint8Array(0), again;
  const str = s => { const b = T8.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pack = (head, ...parts) => { let n = 0; for (const p of parts) n += p.length; const len = []; let r = n; do { let b = r % 128; r = Math.floor(r / 128); len.push(r ? b | 128 : b); } while (r); const out = new Uint8Array(1 + len.length + n); out[0] = head; out.set(len, 1); let i = 1 + len.length; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
  const read = () => { for (;;) { let i = 1, n = 0, m = 1, b; do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128); if (buf.length < i + n) return; const kind = buf[0] >> 4, body = buf.slice(i, i + n); buf = buf.slice(i + n);
    if (kind === 2) { if (body[1]) { ws.close(); return; } topics.forEach((t, k) => ws.send(pack(0x82, [0, k + 1], str(t), [0]))); }
    else if (kind === 9) { if (!up) { up = true; onState(true); } }
    else if (kind === 3) { const l = body[0] << 8 | body[1]; onMsg(D8.decode(body.subarray(2, 2 + l)), body.slice(2 + l)); } } };
  const open = () => { clearTimeout(again); if (dead) return; buf = new Uint8Array(0); try { ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; const w = ws;
    w.onopen = () => w.send(pack(0x10, str('MQTT'), [4, 2, 0, 60], str('cw' + Math.random().toString(36).slice(2, 14))));
    w.onmessage = e => { if (w !== ws) return; const a = new Uint8Array(e.data), j = new Uint8Array(buf.length + a.length); j.set(buf); j.set(a, buf.length); buf = j; read(); };
    w.onclose = () => { if (w !== ws) return; if (up) onState(false); up = false; clearInterval(ping); if (!dead) again = setTimeout(open, 2500); }; clearInterval(ping); ping = setInterval(() => w.readyState === 1 && w.send(new Uint8Array([0xc0, 0])), 25000); };
  open();
  return { get up() { return up; }, busy: () => ws.bufferedAmount > 60000, wake: () => { if (!dead && ws.readyState > 1) open(); }, pub: (t, bytes) => { if (up) ws.send(pack(0x30, str(t), bytes)); }, close: () => { dead = true; clearInterval(ping); clearTimeout(again); try { ws.close(); } catch {} } };
}
async function lockOf(code) { // the room's secret name on the relays, and a key so that only people with the code can read the messages
  const sha = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), topic = 'castlewar/' + [...(await sha('castle-war topic ' + code)).slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', await sha('castle-war key ' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { topic, seal: async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(o)))), out = new Uint8Array(12 + d.length); out.set(iv); out.set(d, 12); return out; },
    unseal: async b => { try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)))); } catch { return null; } } };
}
async function direct(code, role, live = () => true, note = () => {}, relayOnly = onlyRelay) { // gives the same calls as a claude.ai room: peers(), presence() and leave()
  const id = 'castle-war-duel-' + code.toLowerCase(), host = role === 'h', links = new Map(), buses = [], tag = 'r' + Math.random().toString(36).slice(2, 12); let mine = {}, me = host ? 'host' : '', closed = false, bye = false, peer = null, again = 0, relayT = 0, won = null, lock = null;
  const drop = k => { const l = links.get(k); links.delete(k); try { l?.c?.close(); } catch {} };
  const take = (k, d) => { const l = links.get(k); if (!l || !d || typeof d !== 'object') return; if (d.bye) { bye = true; drop(k); return; } if (!d.s || typeof d.s !== 'object') return; l.at = performance.now(); if (d.s.q > l.q) { l.q = d.s.q; l.presence = { s: d.s }; wakeUp(); } };
  const link = (k, l) => { if (closed || !links.has(k) && links.size >= 8) { l.c?.close(); return false; } links.set(k, { q: 0, at: performance.now(), presence: {}, ...l }); return true; };
  const add = c => { if (!link(c.peer, { c, open: () => c.open && (c.dataChannel?.bufferedAmount || 0) < 60000, send: d => c.send(d) })) return; c.on('close', () => links.delete(c.peer)); c.on('error', () => links.delete(c.peer)); c.on('data', d => take(c.peer, d)); if (mine.s) c.send(mine); };
  const send = (b, o) => lock?.seal(o).then(d => { if (b.up && !b.busy()) b.pub(lock.topic + (host ? '/h' : '/g'), d); }).catch(() => {});
  // the relays: the host listens on all of them, and answers on the one a friend calls from
  const startRelays = async () => { if (noRelay || buses.length) return; try { lock ||= await lockOf(code); } catch { return; } if (closed || buses.length) return;
    for (const url of RELAYS) { const b = mqttBus(url, [lock.topic + (host ? '/g' : '/h')], async (_, bytes) => { const d = await lock.unseal(bytes); if (closed || !d) return;
        if (host) { if (d.hi) return send(b, { here: d.f }); if (typeof d.f !== 'string' || !d.s && !d.bye) return; const k = d.f.slice(0, 20); if (!links.has(k) && (d.bye || !link(k, { b }))) return; take(k, d); }
        else if (won) { if (won.b === b) take('relay', d); } else if (d.here === tag) { won = { b }; link('relay', { b }); me = tag; ok(); } }, up => { if (up) host ? ok() : hello(); }); buses.push(b); } };
  const hello = () => { if (!won && !closed && !host) for (const b of buses) if (b.up) send(b, { f: tag, hi: 1 }); };
  let ok, no; const ready = new Promise((a, b) => { ok = a; no = b; });
  const net = {
    peers: () => { const now = performance.now(); for (const [k, l] of [...links]) if (now - l.at > 25000) drop(k); return [{ peer: me, kind: 'viewer', sameTab: true, presence: mine }, ...[...links].map(([p, l]) => ({ peer: p, kind: 'viewer', sameTab: false, presence: l.presence }))]; },
    presence: async p => { mine = { ...mine, ...p }; const now = performance.now(), via = new Set(); for (const l of links.values()) if (l.b) via.add(l.b); else if (l.open()) l.send(mine); if (via.size && now - relayT > 85) { relayT = now; for (const b of via) send(b, host ? mine : { f: tag, ...mine }); } },
    get bye() { return bye; }, get via() { return [...links.values()].map(l => l.b ? 'relay' : 'direct'); },
    leave: async () => { if (closed) return; const last = { bye: 1, f: tag }, via = new Set([...links.values()].map(l => l.b).filter(Boolean)); for (const l of links.values()) if (l.c?.open) try { l.c.send(last); } catch {} closed = true; document.removeEventListener('visibilitychange', back); clearInterval(beatT); clearTimeout(again); for (const b of via) send(b, last); setTimeout(() => { for (const k of [...links.keys()]) drop(k); for (const b of buses) b.close(); peer?.destroy(); }, 400); } };
  const back = () => { if (document.hidden || closed) return; for (const b of buses) b.wake(); if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); };
  document.addEventListener('visibilitychange', back); // back from another app: phones cut the connection while you are away
  const retry = (ms, f) => { clearTimeout(again); again = setTimeout(() => { if (!closed && !won) f(); }, ms); };
  const call = () => { if (closed || won || !peer || peer.destroyed) return; if (peer.disconnected) { peer.reconnect(); return retry(3000, call); } const c = peer.connect(id, { serialization: 'json', reliable: true }); if (!c) return retry(3000, call); c.on('open', () => { if (closed || won) return c.close(); won = { c }; clearTimeout(again); me = peer.id; add(c); ok(); }); retry(9000, () => { try { c.close(); } catch {} call(); }); };
  const meet = () => { if (closed || relayOnly) return; peer = host ? new Peer(id, { debug: 0, config: ICE }) : new Peer({ debug: 0, config: ICE }); const p = peer; let first = true;
    p.on('open', () => { if (!first) return; first = false; if (host) { p.on('connection', c => c.on('open', () => add(c))); ok(); } else call(); });
    p.on('disconnected', () => { if (!closed) setTimeout(() => { if (!closed && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', e => { if (closed) return; if (e?.type === 'browser-incompatible') return; if (!host) startRelays(); if (p.destroyed) { clearTimeout(again); again = setTimeout(meet, 3000); } else if (!host && e?.type === 'peer-unavailable') { note('missing'); retry(3000, call); } }); };
  const beatT = setInterval(hello, 1500), t0 = performance.now(), limit = host ? 25000 : 120000, watch = setInterval(() => { if (!live()) no(Error('stopped')); else if (performance.now() - t0 > limit) no(Error('slow')); else if (!host && !won && performance.now() - t0 > 12000) note('slow'); }, 500);
  if (host || relayOnly) startRelays(); else setTimeout(() => { if (!won && !closed) startRelays(); }, 4500); // a friend tries the straight way first
  if (!relayOnly) loadPeer().then(meet, () => startRelays());
  try { await ready; } catch (e) { net.leave(); throw e; } finally { clearInterval(watch); }
  if (!host) { clearTimeout(again); if (won.b) { for (const b of [...buses]) if (b !== won.b) { b.close(); buses.splice(buses.indexOf(b), 1); } peer?.destroy(); } else { for (const b of buses) b.close(); buses.length = 0; } }
  return net;
}

// ---------- the room screen ----------
let trying = 0;
function room2(head, text, o = {}) { $('vs').hidden = false; $('vh').textContent = head; $('vp').textContent = text; $('vc').hidden = !o.code; $('vc').textContent = o.code || ''; $('vm').hidden = $('vj').hidden = $('vnl').hidden = !o.choose; $('vl').hidden = $('vq').hidden = !o.hall; $('vb').textContent = o.back || 'Back'; $('vs').classList.toggle('hall', !!o.hall); }
const choose = (t = 'Make a room and send the code to your friends, or type a code you got. Up to 6 players, each on their own screen.' + (window.claude?.use ? ' Easiest: everybody opens dooty-booty.github.io/age-blasters and plays there.' : '')) => room2('Play with friends', t, { choose: true });
const myName = d => cleanName(opt.name, d), players = () => vs.role === 'h' ? [{ peer: '', name: vs.quick ? 'Player 1' : myName('Player 1'), team: 'us', slot: 0 }, ...vs.guests.values()] : vs.list;
function hall() { // the lobby: who is here, and in which team
  if (vs.quick) return quickHall();
  dressRematch(); const L = players(), h = vs.role === 'h', me = h ? 0 : vs.me?.slot, ev = h ? opt.evo : vs.ev, wild = h ? opt.crazy : vs.crz, M = MAPS[h ? opt.map : vs.mpp] || MAPS.valley, S = vs.score, md = h ? isMode(opt.mode) ? opt.mode : '' : vs.mdp, D = MODES[md], level = md === 'rank' ? 'by rank' : BOT_LV[h ? botLevel() : Object.hasOwn(BOT_LV, vs.lvl) ? vs.lvl : 'medium'].name, flat2 = isFlat(md), solo = !!D && !flat2, sig = JSON.stringify([md, level, L.map(p => [p.name, p.team, p.slot]), ev, wild, M.name, S, vs.msg, me, touch, waiting4().length]); if (sig === vs.sig && !$('vs').hidden) return; vs.sig = sig;
  const ready = L.length > 1 && (!solo || D.size > 1 || SIDES.every(t => L.some(p => p.team === t))); room2(vs.msg || (h ? 'Your room' : 'You are in!'), (h ? ready ? (flat2 ? '' : 'Tap a friend to change their team. ') + (waiting4().length ? waiting4().map(p => p.name).join(' and ') + (waiting4().length === 1 ? ' wants' : ' want') + ' a rematch. Press Start.' : 'Press Start when everybody is here.') : 'Send the code or the link to your friends. They show up here.' : 'The battle starts when ' + (L[0]?.name || 'the host') + ' presses Start.') + (D ? ' ' + D.name + ': ' + D.text + (md === 'rank' ? ' You are ' + rankText() + '.' : '') + ' Map: ' + M.name : ' Map: ' + M.name + ', ' + M.job.toLowerCase()) + '. Evolution: ' + AGES[isAge(ev) ? ev : 'mod'].name + ', ' + (wild ? 'crazy' : 'normal') + ' weapons. Bots: ' + level.toLowerCase() + '.' + (h && !touch ? ' Change it in Settings.' : ''), { code: vs.code, hall: true, back: 'Leave' });
  const box = $('vl'); box.textContent = ''; box.classList.toggle('all', flat2); for (const [i, t] of flat2 ? [[0, 'all']] : [...SIDES.entries()]) { const d = document.createElement('div'), H = document.createElement('h3'); H.textContent = flat2 ? 'Players: ' + L.length + (D.fill > L.length ? '. The computer adds ' + (D.fill - L.length) : '') : 'Team ' + (i + 1) + (S.us + S.them ? ' · ' + S[t] + (S[t] === 1 ? ' win' : ' wins') : ''); d.append(H);
    const mine = L.filter(p => flat2 || p.team === t); for (const p of mine) { const can = h && p.slot > 0 && !flat2, e = document.createElement(can ? 'button' : 'span'); e.textContent = p.name + (p.slot === me ? ' (you)' : ''); if (can) { e.setAttribute('aria-label', 'Move ' + p.name + ' to the other team'); e.onclick = () => { p.team = other(p.team); hall(); }; } d.append(e); }
    if (!mine.length) { const e = document.createElement('i'); e.textContent = solo ? D.size > 1 ? 'Computer players' : 'Nobody yet' : 'Computer soldiers only'; d.append(e); } box.append(d); }
  $('vg').hidden = $('vmp').hidden = $('vo').hidden = $('vlv').hidden = !h; dressLevel(); $('vo').textContent = 'Game: ' + (D ? D.name : 'Big battle'); $('vg').disabled = !ready; $('vt').hidden = h || flat2; $('vk').hidden = !!window.claude?.use; $('vk').textContent = 'Send invite link';
}
const inviteLink = () => location.origin + location.pathname + '?room=' + vs.code;
async function invite() { const url = inviteLink(); if (touch && navigator.share) try { return await navigator.share({ title: 'Age Blasters', text: 'Play Age Blasters with me! Room code: ' + vs.code, url }); } catch (e) { if (e?.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); $('vk').textContent = 'Link copied!'; } catch { $('vp').textContent = 'Send this link: ' + url; } }
async function enter(code, role, live, note) {
  if (!window.claude?.use) try { return await direct(code, role, live, note); } catch (e) { throw Error(role === 'g' && e?.message === 'slow' ? 'Did not find the room ' + code + '. Check the letters, ask your friend to keep the game open, and try again.' : 'Could not connect. Check your internet and try again.'); }
  const api = await wait(roomApi || Promise.resolve(null), 20000); if (!api) throw Error("Friend battles don't work here. Make sure you are signed in, then try again.");
  try { return await api.join('castle-' + code.toLowerCase()); } catch (e) { throw Error(e?.code === 'not_permitted' || e?.code === 'not_granted' ? "You can't join rooms on this page. Ask the owner to share the game with you, and make sure you are signed in." : 'Could not connect. Try again in a moment.'); }
}
function begin(role, code, net) { vs = { role, code, net, on: false, side: 'us', guests: new Map(), list: [], me: null, ev: '', crz: false, crazy: false, map: 'valley', mpp: 'valley', mode: '', mdp: '', msg: '', sw: 0, life: 0, score: { us: 0, them: 0 }, n: 0, t: 0, sendT: 0, tick: 0, seq: 0, out: [], sent: 0, fx: [], fxSeq: 0, fxGot: 0, orders: { us: 'attack', them: 'attack' }, lead: {}, who: new Map(), menu: false, seen: 0, last: null, won: '', zs: [], zq: 0, zGot: 0, sh: [], shq: 0, shGot: 0 }; }
const others = role => vs.net.peers().filter(p => !p.sameTab && p.kind !== 'agent' && p.presence?.s?.v === PROTO && p.presence.s.role === role), myPeer = () => vs.net.peers().find(p => p.sameTab)?.peer;
function keepName() { opt.name = cleanName($('vn').value, ''); $('vn').value = opt.name; keepOpt(); }
async function makeRoom() {
  keepName(); const me = ++trying, code = Array.from({ length: 5 }, () => pick(CODE)).join(''); room2('Making a room…', '');
  try { const net = await enter(code, 'h', () => me === trying); if (me !== trying) return net.leave(); begin('h', code, net); hall(); netPut(); } catch (e) { if (me === trying) choose(e.message); }
}
async function joinRoom() {
  keepName(); const code = $('vi').value.trim().toUpperCase(); if (!/^[A-Z]{5}$/.test(code)) return choose('The code has 5 letters. Check it and try again.'); const me = ++trying; $('vi').blur(); room2('Joining ' + code + '…', '');
  try { const net = await enter(code, 'g', () => me === trying, k => { if (me === trying) $('vp').textContent = k === 'missing' ? 'Your friend is not there yet. Still trying! Check the letters, and ask your friend to go back to the game.' : 'This takes a bit longer. Still trying…'; }); if (me !== trying) return net.leave(); begin('g', code, net); netPut(); room2('Looking for the room…', 'Room ' + code);
    let tries = 0; const look = () => { if (me !== trying || !vs || vs.me) return; if (others('h').length && !vs.full && tries++ < 3) return setTimeout(look, 10000); const there = others('h').length, old = vs.net.peers().some(p => !p.sameTab && p.presence?.s && p.presence.s.v !== PROTO), vs0 = vs.full; netLeave(); $('title').hidden = true; choose(old ? 'You and your friend have different versions of the game. Refresh the page on both sides, then make a new room.' : vs0 ? 'That room is full. Six players is the most.' : there ? 'The connection is too slow right now. Try again.' : 'No room with the code ' + code + '. Check the letters, ask your friend to keep the game open, and refresh the page on both sides.'); }; setTimeout(look, 20000);
  } catch (e) { if (me === trying) choose(e.message); }
}
$('fr').onclick = () => { initSound(); $('title').hidden = true; choose(); }; $('vm').onclick = () => { full(); makeRoom(); }; $('vj').onsubmit = e => { e.preventDefault(); $('vi').blur(); full(); initSound(); joinRoom(); }; $('vi').onkeydown = $('vn').onkeydown = e => e.stopPropagation(); $('vb').onclick = netLeave; $('vn').value = cleanName(opt.name, '');
$('vmp').onclick = () => { if (vs?.role === 'h' && !vs.on) openMaps('vs'); }; $('vg').onclick = () => startVs(); $('vo').onclick = () => { if (vs?.role === 'h' && !vs.on) openModes('vs'); }; $('vt').onclick = () => { if (!vs) return; vs.sw++; netPut(); }; $('vk').onclick = invite;
{ const m = /[?&]room=([A-Za-z]{5})\b/.exec(location.search); if (m) { $('title').hidden = true; $('vi').value = m[1].toUpperCase(); choose('Your friend invited you! Type your name and press Join.'); } } // opened from an invite link

// ---------- starting, ending ----------
function startDuel(n, look, evo, side, crazy, map, m) { // the player who made the room picks the map, the evolution and the weapons
  if (!vs.solo) { vs.solo = save; vs.max = { us: forts.us.max, them: forts.them.max }; }
  const { cls, place } = vs.save || vs.solo; vs.save = save = { ...fresh(), round: look, own: [...KINDS, 'bike'], cls, place };
  Object.assign(vs, { on: true, side: isFlat(m) ? 'us' : side, mode: isMode(m) ? m : '', slots: new Map(), crazy: !!crazy, map: isMap(map) ? map : 'valley', evo: isAge(evo) ? evo : 'mod', n, life: 0, won: '', msg: '', sig: '', menu: false, orders: { us: 'attack', them: 'attack' }, heardOrder: '', lead: {}, who: new Map(), uid: 0, fx: [], out: [], seen: vs.t, zs: [], sh: [] }); for (const p of vs.guests.values()) { p.unit = null; p.order = ''; p.min = p.seen = 0; } for (const t in forts) forts[t].max = 250; rebuilt = null;
  $('vs').hidden = $('set').hidden = $('emo').hidden = true; document.body.classList.add('duel'); startRound(); cover.mesh.rotation.y = mir() < 0 ? PI : 0;
}
function netFinish() { const won = state === 'won', m = mode(), head = m ? endText(won ? 'us' : 'them') : won ? 'Your team wins!' : 'The other team wins!'; if (vs.role === 'h' && !isFlat(m)) vs.score[won ? 'us' : 'them']++; showStats(head, '', true); backToSolo(); vs.msg = head; hall(); }
function backToSolo() { if (vs?.solo) { save = vs.solo; for (const t in forts) forts[t].max = vs.max[t]; vs.solo = null; } if (vs) { vs.on = false; vs.menu = false; } clearField(); player = null; document.body.classList.remove('duel', 'one', 'bare', 'prop'); cover.mesh.rotation.y = 0; cover.mesh.visible = false; covers = []; for (const e of tags) e.hidden = true; for (const id of ['hud', 'tools', 'touch', 'over', 'dead', 'shop', 'set', 'pow', 'trp', 'mps', 'blind']) $(id).hidden = true; document.exitPointerLock?.(); state = 'title'; dressMap(); covers = []; cover.mesh.visible = false; document.body.classList.remove('even'); resetForts(); mood(save.round); }
function netLeave() { trying++; const v = vs; if (v) { backToSolo(); vs = null; v.net.leave()?.catch?.(() => {}); } $('vs').hidden = $('res').hidden = $('mds').hidden = $('emo').hidden = true; $('title').hidden = false; }
function hostGone() { if (vs.quick && Q) return search(Q, 'They left. Looking for another game…'); const code = vs.code, again = !window.claude?.use && !vs.net.bye; netLeave(); if (again) { $('title').hidden = true; $('vi').value = code; return joinRoom(); } $('title').hidden = true; choose('The player who made the room left, so the room is closed.'); }
function guestGone(p) { vs.guests.delete(p.peer); if (vs.on) { leaveSeat(p.slot); if (vs.quick) quickGone(p.slot); } for (const t of SIDES) if (vs.lead[t] === p) vs.lead[t] = null; const u = p.unit; if (vs.on && u && units.includes(u)) { for (const t in kings) if (kings[t].by === u) dropKing(kings[t]); drop(units, u); } if (vs.on && !vs.guests.size && state === 'play' && !vs.quick) { backToSolo(); vs.msg = 'Everybody left'; } if (vs.on) say(p.name + ' left the battle', 2); else hall(); }

// ---------- sending ----------
function netSend(kind, ...a) { if (vs?.on && vs.out.length < 60) vs.out.push([++vs.seq, kind, ...a]); }
function netHit(u, amt, src, o) { // the guest hit somebody: show it now, and tell the computer that runs the battle
  if (src !== player || !u.puppet) return; const n = Math.min(4000, Math.ceil(amt * 10) / 10), last = vs.out.find(e => e[1] === 'h' && e[2] === u.id && e[0] > vs.sent && !e[5] && !o.head && !e[6] === !o.blast);
  if (last) last[3] = Math.min(4000, last[3] + n); else netSend('h', u.id, n, Math.round(o.kb || 5), o.head ? 1 : 0, o.blast ? 1 : 0); u.flash = .03; number(u.pos, o.head ? 'Head shot!' : Math.round(amt * odds(u, src, o)), o.head ? '#ffc93c' : '#fff'); play(o.head ? 'head' : o.punch ? 'punch' : 'hit', u.pos); burst(u.pos.clone().add(V(0, 1.2, 0)), 5, [0xffffff, 0xffc93c], { speed: 4, size: .12, life: .3 });
}
function netGate(team, amt, src, p) { if (src !== player || team !== 'them' || !(amt > 0)) return; const last = vs.out.find(e => e[1] === 'g' && e[0] > vs.sent); if (last) last[2] += amt; else netSend('g', amt); number(p, Math.max(1, Math.round(amt)), '#ffd9b0'); play('stone', p); burst(p, 4, [0x8a5630, 0x6b3f20], { speed: 5, size: .2, life: .6 }); }
function noteShot(s, from) { s.fx = { q: ++vs.fxSeq, t: vs.t, id: s.src?.id || 0, kind: SHOTS.indexOf(s.kind), from: from.clone(), v: s.v.clone() }; vs.fx.push(s.fx); if (vs.fx.length > 30) vs.fx.shift(); }
const packShots = () => { vs.fx = vs.fx.filter(f => vs.t - f.t < .35); return vs.fx.length ? [vs.fx[0].q, vs.fx.map(f => enc(f.id, 2) + enc(f.kind, 1) + encPos(f.from) + [f.v.x * mir(), f.v.y, f.v.z * mir()].map(c => enc((c + 200) * 10, 2)).join('')).join('')] : 0; };
const flagsA = u => (u.flee > 0 ? 1 : 0) | (u.crouch > .5 ? 2 : 0) | (u.grab > 0 ? 4 : 0) | (u.reload > 0 ? 8 : 0) | (u.dead ? 16 : 0) | (u.perch ? 32 : 0), flagsB = u => (u.armed ? 1 : 0) | (u.atk ? 2 : 0) | (u.atk?.glint && !u.atk.done ? 4 : 0) | (u.hero || u.friend || u.bot ? 8 : 0) | (u.prone > .5 ? 16 : 0) | (u.block ? 32 : 0);
// ice, chicken, giant, invisible and gold shield, then the special weapon in hand
const flagsC = u => (on(u, 'ice') ? 1 : 0) | (on(u, 'chick') ? 2 : 0) | (on(u, 'giant') ? 4 : 0) | (on(u, 'unseen') ? 8 : 0) | (on(u, 'shield') ? 16 : 0) | (u.bike ? 32 : 0), flagsD = u => (u.tool || 0) | (on(u, 'burn') ? 4 : 0) | (SPELLS.findIndex(k => on(u, k)) + 1) * 8; // then one trick that is working on them
function noteShow(kind, a, b, slot = 0) { vs.sh.push([++vs.shq, vs.t, SHOWS.indexOf(kind), encPos(a) + encPos(b), slot]); if (vs.sh.length > 40) vs.sh.shift(); }
const kindAt = (str, i) => { const k = KINDS[dec(str, i + 2, 1) & 3]; return k === 'horse' && dec(str, i + 14, 1) & 32 ? 'bike' : k; }; // the motorcycle is a rider with a mark
const packUnit = u => enc(u.id, 2) + enc(KINDS.indexOf(u.type) | (u.team === 'us' ? 4 : 0) | (u.elite ? 8 : 0) | (u.era === 'mod' ? 16 : 0) | (u.boss ? 32 : 0), 1) + encPos(u.pos) + encYaw(u.yaw) + enc(u.hp / u.max * 63 + .49, 1) + enc(flagsA(u), 1) + enc(flagsB(u), 1) + enc(flagsC(u), 1) + enc(flagsD(u), 1);
function netPut() {
  const h = vs.role === 'h', s = { v: PROTO, role: vs.role, q: ++vs.tick, n: vs.n }, G2 = [...vs.guests.values()];
  if (h) { s.on = vs.on ? 1 : 0; s.ev = vs.on ? vs.evo : opt.evo; s.cz = (vs.on ? vs.crazy : opt.crazy) ? 1 : 0; s.mp = vs.on ? vs.map : opt.map; s.lv = botLevel(); s.md = vs.on ? vs.mode : isMode(opt.mode) ? opt.mode : ''; s.l = players().map(p => [p.peer, p.name, SIDES.indexOf(p.team), p.slot]); s.sc = [vs.score.us, vs.score.them]; s.em = packEmotes(); s.a = Object.fromEntries(G2.map(p => [p.slot, p.got])); } else { s.nm = vs.quick ? '' : myName(''); s.sw = vs.sw; s.re = vs.re || 0; s.lk = myXp.look; s.em = vs.emo || [0, 0]; }
  if (vs.on) { s.x = packShots(); vs.sh = vs.sh.filter(e => vs.t - e[1] < .5); if (vs.sh.length) s.h = vs.sh.map(e => [e[0], e[2], e[3], e[4]]);
    if (!h) { s.o = order; s.e = vs.out.slice(0, 40); vs.sent = vs.seq; if (player) s.p = [player.life, packUnit(player)]; }
    else { const k = kings; s.o = [order, vs.orders.them]; s.look = save.round; s.we = sky2; s.dr = packDragon(); s.w = vs.won; s.wn = wins; s.st = packTally(); s.z = vs.zs; s.g = packGoal(); s.tr = packTraps(); s.u = units.filter(u => !(u.dead && u.dt > 1)).slice(0, 60).map(packUnit).join(''); s.f = [Math.ceil(forts.us.hp), Math.ceil(forts.them.hp), forts.us.open ? 1 : 0, forts.them.open ? 1 : 0];
      s.m = [[0, 0, 0, 0, player?.id || 0], ...G2.filter(p => p.unit).map(({ slot, unit: f }) => [slot, f.life, Math.round(f.hp * 10) / 10, f.dead ? 1 : 0, f.id]), ...units.filter(u => u.bot && !u.dead).map(u => [u.slot, 0, Math.round(u.hp), 0, u.id])]; s.k = SIDES.map(t => [KING_ST.indexOf(k[t].st), k[t].by?.id || 0, encPos(k[t].pos) + encYaw(k[t].yaw)]); } }
  vs.net.presence({ s }).catch(() => {});
}

// ---------- every frame ----------
const tags = [$('kF'), ...Array.from({ length: MAX - 1 }, () => { const e = $('kF').cloneNode(); e.removeAttribute('id'); e.classList.add('foe'); $('kF').after(e); return e; })];
function netTick(dt) {
  vs.t += dt; const read = (f, s) => { try { f(s); } catch (e) { console.warn('skipped a bad message', e); } };
  if (vs.role === 'h') { const here = others('g');
    for (const { peer, presence } of here) { let p = vs.guests.get(peer); const s = presence.s; if (!p) { if (vs.guests.size >= MAX) continue; const taken = [...vs.guests.values()], slot = (vs.quick ? [3, 1, 4, 2, 5] : [1, 2, 3, 4, 5]).find(i => !taken.some(q => q.slot === i)), blue = taken.filter(q => q.team === 'them').length; vs.guests.set(peer, p = { peer, slot, team: blue <= taken.length - blue ? 'them' : 'us', name: 'Player ' + (slot + 1), got: 0, fxGot: 0, shGot: 0, last: null, gone: 0, unit: null, order: '', sw: 0 }); vs.sendT = 0; play('horn'); if (vs.on) { p.min = 1; seatGuest(p); } if (vs.on) say((vs.quick ? p.name : cleanName(s.nm, p.name)) + ' joined the battle', 2); }
      p.gone = 0; if (s !== p.last) { p.last = s; read(s => fromGuest(p, s), s); } }
    for (const p of [...vs.guests.values()]) if (!here.some(q => q.peer === p.peer) && (p.gone += dt) > 6) guestGone(p); if (!vs.on) hall();
  } else { const host = others('h')[0]; if (!host) { if (vs.me && (vs.gone = (vs.gone || 0) + dt) > 6) return hostGone(); } else { vs.gone = 0; if (host.presence.s !== vs.last) { vs.last = host.presence.s; vs.seen = vs.t; read(fromHost, vs.last); if (!vs) return; } }
    if (vs.on && state === 'play' && vs.t - vs.seen > 2.5) say('Waiting for ' + (vs.list[0]?.name || 'your friend') + '…', .5); }
  if ((vs.sendT -= dt) <= 0) { vs.sendT = !vs.on ? .3 : vs.guests.size > 2 ? .085 : SEND; netPut(); }
}
function fighterTags(dt) { // names over the heads of the other players
  const L = state === 'play' && player && !player.dead ? units.filter(u => (u.friend || u.bot || u.champ) && !u.dead && !(propped(u) && foe(player, u))) : []; tags.forEach((e, i) => { const u = L[i], ally = u?.team === 'us'; if (!u || !ally && on(u, 'unseen')) return e.hidden = true; if ((u.lookT = (u.lookT || 0) - dt) <= 0) { u.lookT = .25; u.seen = u.pos.distanceTo(player.pos) < 60 && (ally || sees(player, u)); } if (!u.seen) return e.hidden = true; e.textContent = nameOf(u); e.classList.toggle('ally', ally); pin(e, u.pos.clone().setY(u.pos.y + tall(u) + .9)); });
}
const nameOf = u => u.who || vs?.who.get(u.id) || 'Your friend';
function heard(s, p) { // things both sides send: shots and pictures to draw. p remembers what was already drawn; the host passes a guest's on to the others
  const h = vs.role === 'h';
  if (Array.isArray(s.h)) for (const e of s.h.slice(0, 40)) { const q = num(e?.[0], 0, 1e9); if (q <= p.shGot || typeof e[2] !== 'string') continue; p.shGot = q; if (state !== 'play' || !SHOWS[e[1]] || !h && e[3] === vs.me.slot) continue; const a = decPos(e[2], 0), b = decPos(e[2], 6); if (h) noteShow(SHOWS[e[1]], a, b, p.slot); draw3(SHOWS[e[1]], a, b, false); }
  if (Array.isArray(s.x) && typeof s.x[1] === 'string') { const first = num(s.x[0], 0, 1e9), str = s.x[1].slice(0, SHOT * 30); for (let i = 0; i * SHOT < str.length; i++) { if (first + i <= p.fxGot) continue; p.fxGot = first + i; if (state !== 'play') continue; const j = i * SHOT, id = dec(str, j, 2), kind = SHOTS[dec(str, j + 2, 1)] || 'bullet', from = decPos(str, j + 3), v = V(...[0, 2, 4].map(o => dec(str, j + 9 + o, 2) / 10 - 200)); v.x *= mir(); v.z *= mir();
      const src = h ? p.unit : units.find(u => u.id === id && u.puppet); if (!src) continue; const c = shoot(from, from.clone().add(v), kind, src, src.team, 0, true); c.v.copy(v); c.fake = true; if (h) noteShot(c, from); src.muzzle = .05; if (kind === 'bullet') { burst(from, 1, 0xffe07a, { speed: .5, size: .32, life: .07, g: 0 }); play(voice(src), from); } else if (kind === 'shell') { smoke(from, 6, .9); play('boom', from); src.kick = 1; } else if (FLY[kind]) play(FLY[kind].snd, from); else { play(kind === 'arrow' ? voice(src) : kind === 'ball' && src.type === 'cannon' ? 'boom' : 'swing', from); if (kind === 'ball' && src.type === 'cannon' || src.look === 'pirate') smoke(from, 4, .5); } } }
}
function fromGuest(p, s) { // p: what the host knows about this player
  p.name = vs.quick ? playerName(p.slot) : cleanName(s.nm, 'Player ' + (p.slot + 1)); const sw = num(s.sw, 0, 1e6); if (sw !== p.sw) { p.sw = sw; if (!vs.on) p.team = other(p.team); } p.re = num(s.re, 0, 1e6); hostEmote(p, s.em); p.lk = lookNum(s.lk); if (vs.on && tally.get(p.slot) && !tally.get(p.slot).bot) tally.get(p.slot).lk = p.lk;
  if (!vs.on || s.n !== vs.n) return; heard(s, p); const q = s.p, life = Array.isArray(q) ? num(q[0], 0, 1e6) : 0;
  if (ORDERS[s.o] && s.o !== p.order) { if (p.order) { vs.lead[p.team] = p; if (p.team === 'us') { order = s.o; say(p.name + ': ' + ORDERS[order], 1.6); } else vs.orders.them = s.o; } p.order = s.o; }
  if (life && typeof q[1] === 'string' && state === 'play') { p.seen = Math.max(p.seen || 0, life); let f = p.unit; const type = kindAt(q[1], 0); if ((!f || f.dead && life > f.life) && (life < (p.min || 0) || dec(q[1], 12, 1) & 16 || FX().play && !FX().play.includes(p.slot))) ; else if (!f || f.dead && life > f.life) { f = p.unit = spawn(teamIn(p), type, { friend: true, slot: p.slot, era: dec(q[1], 2, 1) & 16 ? 'mod' : 'old', at: decPos(q[1], 3) }); f.life = life; f.slot = p.slot; }
    if (f) f.who = p.name; if (f && !f.dead && f.life === life) { if (kindOf(f) !== type && mode() !== 'gun') setType(f, type); sample(f, q[1], 0); } }
  for (const e of Array.isArray(s.e) ? s.e.slice(0, 40) : []) { const q = num(e?.[0], 0, 1e9); if (q <= p.got) continue; p.got = q; if (state === 'play') guestDid(p, e); }
}
function guestDid(p, [, kind, a, b, c, head, up2, d]) {
  const f = p.unit, up = f && !f.dead, foe2 = other(teamIn(p)), target = () => units.find(u => u.id === a && f && foe(f, u) && !u.dead);
  if (kind === 'h') { const u = target(); if (u && f) damage(u, num(b, 0, 9999), f, { from: f.pos.clone(), kb: num(c, 0, 30), bullet: 1, arrow: 1, blast: up2 ? 1 : 0, head: !!head }); }
  else if (kind === 'g') { if (f) hitGate(foe2, num(a, 0, 200), f, W(forts[foe2], rand(-1.5, 1.5), .3).setY(2)); }
  else if (kind === 't') { const k = want(p.team); if (up && k && !k.by && k.pos.distanceTo(f.pos) < 7) takeKing(f); } else if (kind === 'd') { for (const t in kings) if (kings[t].by === f) dropKing(kings[t]); }
  else if (kind === 'z') { const u = target(), k = TROUBLE[num(b, 0, 20)]; if (u && f && k) afflict(u, k, num(c, -110, 110), num(head, -110, 110), num(up2, 0, 20), f, num(d, 0, 9999)); }
  else if (kind === 'k') { const c = gs?.gems.filter(c => c.team === foe2)[num(a, 0, 2)]; if (f && c) smash(c, num(b, 0, 400), f, c.p.clone().setY(c.p.y + 1.6)); }
  else if (kind === 'b') { const id = TK[Math.floor(num(a, 0, 14))], at = V(num(b, -HALF_W, HALF_W), 0, num(c, -60, 60)); if (up && id && flat(at, f.pos) < 9 && !deep(at)) setTrap(id, at, f).yaw = num(head, -999, 999); }
  else if (kind === 'o') { const r = tally.get(p.slot); if (r) r.prop = (r.prop + 1) % propKinds().length; }
  else if (kind === 'f') { if (up) hitDragon(num(a, 0, 120), f, dragon?.p.clone() || f.pos.clone()); } else if (kind === 'r') { if (up) { if (riding(f)) bye(); else mountDragon(f); } }
  else if (kind === 'y') { const at = V(num(b, -HALF_W, HALF_W), 0, num(c, -G, G)); at.y = ground(at); if (up && mode() === 'night' && flat(at, f.pos) < 6) raiseHere(a ? 'tower' : 'wall', at, num(head, -999, 999)); }
  else if (kind === 'w') { if (up && !one()) callGuards(f); }
  else if (kind === 'p') { if (up) f.hp = Math.min(f.max, f.hp + HEAL); }
  else if (kind === 'c') { const t = CARDS[num(a, 0, 5)]?.k; if (t === 'heal') { if (up) f.hp = Math.min(f.max, f.hp + HEAL); } else if (t && !one() && alive(p.team).length < 18) { const u = spawn(p.team, t, t === 'cannon' ? { at: W(forts[p.team], rand(-8, 8), 5) } : {}); smoke(u.pos.clone().setY(.6), 6, .6); } }
}
function fromHost(s) {
  const n = num(s.n, 0, 1e6), id0 = myPeer(); vs.list = (Array.isArray(s.l) ? s.l : []).slice(0, MAX + 1).map(e => ({ peer: e?.[0], name: vs.quick ? playerName(num(e?.[3], 0, MAX)) : cleanName(e?.[1], 'Player'), team: SIDES[e?.[2]] || 'us', slot: num(e?.[3], 0, MAX) })); const me = vs.list.find(p => p.peer === id0); vs.full = !me && vs.list.length > MAX; if (!me) return; vs.me = me; readEmotes(s.em); vs.ev = s.ev; vs.crz = !!s.cz; vs.mpp = s.mp; vs.lvl = s.lv; vs.mdp = isMode(s.md) ? s.md : ''; if (Array.isArray(s.sc)) vs.score = { us: num(s.sc[0], 0, 999), them: num(s.sc[1], 0, 999) };
  if (vs.on && state === 'play' && (!s.on || n !== vs.n)) backToSolo(); if (!vs.on) { if (s.on && n && n !== vs.n && !s.w) { startDuel(n, num(s.look, 2, 60), s.ev, me.team, s.cz, s.mp, vs.mdp); vs.zGot = Array.isArray(s.z) && s.z.length ? num(s.z[s.z.length - 1]?.[0], 0, 1e9) : vs.zGot; } else return hall(); }
  if (n !== vs.n || typeof s.u !== 'string') return; vs.out = vs.out.filter(e => e[0] > num(s.a?.[me.slot], 0, 1e9)); const o = s.o?.[SIDES.indexOf(vs.side)]; if (ORDERS[o] && o !== vs.heardOrder) { vs.heardOrder = o; order = o; }
  const M = (Array.isArray(s.m) ? s.m : []).filter(Array.isArray), mine = M.find(e => e[0] === me.slot); vs.uid = mine?.[4] || 0; vs.slots = new Map(M.map(e => [e[4], num(e[0], 0, 5)])); readTally(s.st); sky2 = num(s.we, 0, 3) | 0; readDragon(s.dr); vs.who = new Map(M.map(e => [e[4], tally.get(e[0])?.name || vs.list.find(p => p.slot === e[0])?.name]));
  heard(s, vs); if (state !== 'play') return; const seen = new Set(), u0 = s.u.slice(0, SIZE * 60);
  for (let i = 0; i + SIZE <= u0.length; i += SIZE) { const id = dec(u0, i, 2), t = dec(u0, i + 2, 1), type = kindAt(u0, i), slot = vs.slots.get(id), team = rule().free ? 'them' : sideOf(t & 4 ? 'us' : 'them'), dead = dec(u0, i + 12, 1) & 16, hero = dec(u0, i + 13, 1) & 8; if (id === vs.uid) continue; seen.add(id);
    let u = units.find(u => u.puppet && u.id === id); if (!u) { if (dead) continue; u = spawn(team, type, { id, slot, puppet: true, friend: !!hero, elite: !!(t & 8), era: t & 16 ? 'mod' : 'old', at: decPos(u0, i + 3) }); u.max = 100; u.hp = 100; if (t & 32) { u.boss = true; u.c = { ...u.c, r: 1.3 }; } } if (u.dead) continue;
    if (kindOf(u) !== type && mode() !== 'gun') setType(u, type); if (dead) { u.hp = 0; die(u, null, fwd(u.yaw, -1)); continue; } sample(u, u0, i); }
  for (const u of [...units]) if (u.puppet && !u.dead && !seen.has(u.id)) drop(units, u);
  readTraps(s.tr); readGoal(s.g);
  if (Array.isArray(s.f) && kingMap()) SIDES.forEach((q, i) => { const t = sideOf(q), f = forts[t], hp = num(s.f[i], 0, f.max); if (hp < f.hp) { f.hit = .25; if (t === 'us') play('stone', W(f, 0, 0)); } f.hp = hp; if (s.f[i + 2] && !f.open) breakGate(t); });
  if (Array.isArray(s.k)) s.k.slice(0, 2).forEach((q, i) => { const t = sideOf(SIDES[i]), ours = t === 'us', k = kings[t], st = KING_ST[q?.[0]] || 'throne', by = q[1] && q[1] === vs.uid ? player : units.find(u => u.puppet && u.id === q[1] && !u.dead) || null, was = k.st, wasBy = k.by; if (typeof q[2] !== 'string') return; k.st = st === 'held' && !by ? 'loose' : st; k.by = k.st === 'held' ? by : null; const at = decPos(q[2], 0); k.moved = k.st === 'loose' && flat(at, k.pos) > .1; k.to = at; k.yaw = decYaw(q[2], 6); if (k.st === 'throne') { k.pos.copy(at); k.yaw = ours ? PI : 0; }
      if (k.by && k.by !== wasBy) { play('horn'); const w = k.by.friend ? nameOf(k.by) : ''; say(k.by === player ? 'You have ' + kingName() + '! Carry him to our castle!' : ours ? (w ? w + ' has' : 'They took') + ' our king! Stop them!' : (w || 'An ally') + ' has their king! Protect them!', 2.8); } else if (was === 'held' && k.st === 'loose') say(ours ? 'Our king is free! Keep them off him!' : 'Their king got loose! Grab him again!', 2.2); });
  if (mine && player && mine[1] === player.life && !player.dead) { const hp = num(mine[2], 0, 100); if (hp < player.hp - .5) { hurt = Math.min(.8, hurt + .3); shake = Math.max(shake, .1); player.calmT = 0; play('hit'); } player.hp = hp; if (mine[3]) die(player, null, fwd(player.yaw, -1)); }
  if (Array.isArray(s.z)) for (const e of s.z.slice(0, 24)) { const q = num(e?.[0], 0, 1e9); if (q <= vs.zGot) continue; vs.zGot = q; if (e[5] !== me.slot) continue; const k = TROUBLE[num(e[1], 0, 20)], m = k === 'push' || k === 'fling' ? mir() : 1; if (k && k !== 'burn' && player && !player.dead) afflict(player, k, num(e[2], -110, 110) * m, num(e[3], -110, 110) * m, num(e[4], 0, 20)); }
  if (s.w === 'us' || s.w === 'them') { wins = Array.isArray(s.wn) ? s.wn.slice(0, 6).map(n => num(n, 0, 5)) : []; victory(isFlat(mode()) ? wins.includes(mySlot()) ? 'us' : 'them' : sideOf(s.w)); }
}

// ---------- drawing the other computer's soldiers smoothly ----------
function sample(u, str, i) { const b = dec(str, i + 12, 1), c = dec(str, i + 13, 1); (u.net ||= []).push({ t: vs.t, p: decPos(str, i + 3), y: decYaw(str, i + 9) }); if (u.net.length > 12) u.net.shift();
  const d = dec(str, i + 14, 1), n = dec(str, i + 15, 1) & 3, t1 = time + .5; for (const [k, bit] of [['ice', 1], ['chick', 2], ['giant', 4], ['unseen', 8], ['shield', 16]]) if (u.puppet || bit > 2) u[k] = d & bit ? t1 : 0; if (n < 3 && (u.tool || 0) !== n && u.type === 'soldier' && mode() !== 'gun') { const at = u.perch; if (n) equip(u, n); else setType(u, 'soldier'); u.perch = at; }
  if (u.puppet) { const q = SPELLS[(dec(str, i + 15, 1) >> 3) - 1]; for (const k of SPELLS) u[k] = k === q ? t1 : 0; u.spelled = true; }
  if (u.puppet && dec(str, i + 15, 1) & 4 && Math.random() < .5) burst(u.pos.clone().setY(u.pos.y + rand(.6, 1.7)), 1, 0xff9a3c, { speed: .8, size: .22, life: .4, g: -4 });
  if (u.puppet) { u.hp = dec(str, i + 11, 1) / 63 * u.max; if (!u.tool && u.m.sword && u.armed !== !!(c & 1)) { u.armed = !!(c & 1); u.m.sword.visible = u.armed; } }
  if ((b & 1) && !(u.flee > 0)) shout(u, 'run', .5); u.flee = b & 1; u.want = c & 16 ? 2 : b & 2 ? 1 : 0; u.block = !!(c & 32); u.grab = b & 4 ? 1 : 0; u.reload = b & 8 ? 1 : 0; if (b & 32) { if (!u.perch) { const at = u.net[u.net.length - 1].p, f = forts[u.team], t = [...TOWERS].sort((a, b) => flat(W(f, a[0], a[1]), at) - flat(W(f, b[0], b[1]), at))[0]; u.perch = { t }; } } else u.perch = null;
  if (c & 4) { u.atk ||= { t: 0, dur: 1.7, hit: 1.5, glint: true }; } else if (c & 2) { if (!u.atk) { u.combo++; u.atk = { t: 0, dur: .6, hit: .3 }; } } else if (!u.net.keep) u.atk = null; }
function netMove(u, dt) {
  const n = u.net; if (u.atk) u.atk.t += dt; u.crouch = lerp(u.crouch || 0, u.want === 1 ? 1 : 0, Math.min(1, dt * 9)); u.prone = lerp(u.prone || 0, u.want === 2 ? 1 : 0, Math.min(1, dt * 7)); if (u.friend && !u.puppet) { u.calmT += dt; if (u.calmT > 6) u.hp = Math.min(u.max, u.hp + healing(u) * dt); } if (!n?.length) return;
  const t = vs.t - DELAY; while (n.length > 2 && n[1].t <= t) n.shift(); const a = n[0], b = n[1] || a, k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1, old = u.pos.clone(), jump = a.p.distanceTo(b.p) > 6; u.pos.copy(jump ? b.p : a.p.clone().lerp(b.p, k)); u.yaw = turn(a.y, b.y, k);
  if (dt > 0) { const v = u.pos.clone().sub(old).divideScalar(dt); if (v.length() > 27) v.set(0, 0, 0); u.vel.lerp(v.setY(0), Math.min(1, dt * 12)); } u.spd = Math.hypot(u.vel.x, u.vel.z); if (u.spd < .15) u.spd = 0;
}
// a hidden tab stops drawing, so keep the battle going slowly for the other player
function wakeUp() { if (!vs) return; const now = performance.now(); let late = Math.min(1.5, (now - last) / 1000); if (late < .3) return; last = now; for (; late > 0 && vs; late -= 1 / 30) step(Math.min(late, 1 / 30)); }
setInterval(wakeUp, 200); // news from a friend also wakes it, because browsers slow down the timers of a hidden tab
// everybody needs the same version: if the website has a newer one, load it (once) before a battle starts
{ const V0 = +/versus\.js\?v=(\d+)/.exec([...document.scripts].map(s => s.src).join(' '))?.[1]; const check = async () => { if (!V0 || window.claude?.use || vs || state !== 'title') return; try { const t = await (await fetch(location.pathname, { cache: 'no-store' })).text(), v = +/versus\.js\?v=(\d+)/.exec(t)?.[1]; if (v > V0 && sessionStorage.getItem('castle-war-new') !== '' + v && !vs && state === 'title' && ($('vs').hidden || !$('vm').hidden)) { sessionStorage.setItem('castle-war-new', v); location.reload(); } } catch {} }; setTimeout(check, 1200); document.addEventListener('visibilitychange', () => document.hidden || check()); }

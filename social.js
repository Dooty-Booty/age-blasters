// Talking in friend battles: quick messages (emotes) and the rematch button.
// Everybody sends only their newest message with a number, and the host passes all of them on (s.em), so nothing gets lost or shown twice.
const EMOTES = ['Help!', 'Good game!', 'Follow me!', 'Attack!', 'Defend!', 'Thank you!', 'Nice one!', 'Oops!'];
let emoteAt = 0; const feed = [];
function openEmotes() { if (!vs) return; const box = $('emo'), now = box.hidden; box.hidden = !now; if (!now) return; box.textContent = ''; EMOTES.forEach((t, i) => { const b = document.createElement('button'); b.textContent = (touch ? '' : i + 1 + '  ') + t; tapOn(b, () => emote(i)); box.append(b); }); }
function emote(i) { $('emo').hidden = true; if (!vs || !EMOTES[i] || performance.now() < emoteAt) return; emoteAt = performance.now() + 1500; vs.emo = [(vs.emo?.[0] || 0) + 1, i]; vs.sendT = 0; showEmote(mySlot2(), i); }
const mySlot2 = () => vs.role === 'h' ? 0 : vs.me?.slot ?? -1;
function showEmote(slot, i) { // a speech bubble over their head, and a line on the left for when you can't see them
  const t = EMOTES[i]; if (!t) return; const me = slot === mySlot2(), u = vs.on && units.find(u => u.slot === slot && !u.dead), e = document.createElement('div'); if (u && !(propped(u) && foe(player, u))) { const b = bubble(u, t); if (b) b.t = 3; }
  e.textContent = (me ? 'You' : players().find(p => p.slot === slot)?.name || 'Your friend') + ': ' + t; $('feed').append(e); feed.push(e); while (feed.length > 3) feed.shift().remove(); setTimeout(() => { e.remove(); const k = feed.indexOf(e); if (k >= 0) feed.splice(k, 1); }, 5000); if (!me) play('coin');
}
const packEmotes = () => [[0, ...(vs.emo || [0, 0])], ...[...vs.guests.values()].map(p => [p.slot, ...(p.emo || [0, 0])])];
function hostEmote(p, e) { if (!Array.isArray(e)) return; const q = num(e[0], 0, 1e6), i = num(e[1], 0, EMOTES.length - 1) | 0, was = p.emo; if (was && was[0] === q) return; p.emo = [q, i]; if (q && (was || q === 1)) showEmote(p.slot, i); }
function readEmotes(L) { if (!Array.isArray(L)) return; vs.emos ||= new Map(); for (const e of L.slice(0, 6)) { if (!Array.isArray(e)) continue; const slot = num(e[0], 0, 5), q = num(e[1], 0, 1e6), was = vs.emos.get(slot); vs.emos.set(slot, q); if (was !== undefined && q !== was && q && slot !== mySlot2()) showEmote(slot, num(e[2], 0, EMOTES.length - 1) | 0); } }

// ---------- once more ----------
// The host's button starts the next battle at once. A friend's button tells the host that they are ready.
const waiting4 = () => vs.role === 'h' ? [...vs.guests.values()].filter(p => p.re === vs.n && vs.n) : [];
function startVs() { if (vs?.role !== 'h' || vs.on || !vs.guests.size) return; full(); startDuel(vs.n + 1, vs.n ? 2 + Math.floor(rand(0, 4)) : 6, opt.evo, 'us', opt.crazy, opt.map, isMode(opt.mode) ? opt.mode : ''); netPut(); }
function rematch() { full(); initSound(); if (vs.role === 'h') { if ($('vg').disabled) $('res').hidden = true; else startVs(); return; } vs.re = vs.n; vs.sendT = 0; dressRematch(); }
function dressRematch() { // keeps the words on the button right while everybody decides
  const b = $('ra'), h = vs.role === 'h', L = waiting4(), t = h ? L.length ? 'Rematch: ' + (L.length === 1 ? L[0].name + ' is' : L.length + ' friends are') + ' ready' : 'Rematch' : vs.re === vs.n ? 'Waiting for ' + (vs.list[0]?.name || 'the host') + '…' : 'Rematch'; if (b.textContent !== t) b.textContent = t; b.disabled = !h && vs.re === vs.n;
}
$('vy').onclick = $('ry').onclick = openEmotes;

// The gold mine: your castle earns gold by itself, also while the game is closed. It is full after 10 hours, so there is no need to come back all the time.
// save.mine = { lv: level 1 to 5, at: when you last emptied it }.
const MINE = [8, 14, 21, 30, 40], MINE_UP = [0, 80, 160, 260, 400], MINE_FULL = 10;
function myMine() { const m = save.mine, now = Date.now(); if (!m || !(m.at > 0) || !(m.lv >= 1)) { save.mine = { lv: 1, at: now }; store(); } else { m.lv = Math.min(5, Math.floor(m.lv)); if (m.at > now) m.at = now; } return save.mine; } // a clock that was set back starts counting again from now
const mineGold = () => { const m = myMine(); return Math.floor(Math.min(MINE_FULL, (Date.now() - m.at) / 36e5) * MINE[m.lv - 1]); };
function emptyMine() { const n = mineGold(); if (n < 1) return 0; save.gold += n; save.mine.at = Date.now(); store(); return n; }
function dressMine(took) { const n = mineGold(), m = save.mine, b = $('gmb'), full9 = n >= MINE_FULL * MINE[m.lv - 1]; b.textContent = took ? '+' + took + ' gold! You have ' + save.gold : n < 1 ? 'Gold mine: ' + MINE[m.lv - 1] + ' gold an hour' : 'Gold mine' + (full9 ? ' is full' : '') + ': take ' + n + ' gold'; b.disabled = n < 1; b.classList.toggle('ready', n > 0); }
function mineCard() { // in the shop
  const m = myMine(), top = m.lv >= 5, cost = MINE_UP[m.lv]; card($('ups'), 'Gold mine', '', 'Earns ' + MINE[m.lv - 1] + ' gold an hour, also while you are away', top ? 'Full' : 'Level ' + m.lv + ' of 5: ' + cost + ' gold', () => { if (save.gold < cost) return; emptyMine(); save.gold -= cost; m.lv++; play('coin'); store(); shop(); }, { off: top || save.gold < cost });
}
$('gmb').onclick = () => { const n = emptyMine(); if (!n) return; initSound(); play('coin'); dressMine(n); }; dressMine(); setInterval(() => { if (state === 'title' && !$('title').hidden) dressMine(); }, 20000);

// Music, made on the fly like the other sounds: every evolution has its own little band and its own tune.
// A song is a few bars of 12 or 16 steps. Letters in the drum lines are hits, numbers in tune and bass are steps of the scale ('.' is silence, a and b are 10 and 11).
const SCALE = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], five: [0, 3, 5, 7, 10], major: [0, 2, 4, 5, 7, 9, 11], japan: [0, 1, 5, 7, 8] };
const SONGS = {
  cave: { g: .75, bpm: 100, bar: 16, root: 45, scale: 'five', lead: 'wood', low: 'tom', chords: [0, 0, 3, 1], drums: { k: 'x...x.x...x.x...', t: '..x..x.x..x..x.x', h: '....s.......s...' },
    bass: '0.....0...0.0...', tune: ['5..7..5.3...5...', '5..7..8.7.......', '8..7..5.7..5..3.', '5...3...5.......', '5.5.7.5.8.7.5.3.', '3...5...7...5...', '8.8.7.8.a...8...', '7..5..3.5.......'] },
  old: { g: 1.4, bpm: 104, bar: 16, root: 50, scale: 'dorian', lead: 'lute', low: 'horn', chords: [0, 6, 3, 4], drums: { k: 'x.......x.......', t: '....x.xx....x...', h: '' },
    bass: '0.......4.......', tune: ['7...8.9.b...9.8.', '8...6...a...8...', '5...6.7.9...8.7.', '8.......4...6...', '7.8.9.b.9.8.7.6.', '6...8...a...8...', '7.7.8.7.5...3...', '4.......8.......'] },
  pirate: { bpm: 168, bar: 12, root: 45, scale: 'minor', lead: 'box', low: 'bass', chords: [0, 0, 5, 4], drums: { k: 'x.....x.....', t: '...x.x...x.x', h: '..h..h..h..h' },
    bass: '0..4..0..4..', tune: ['7.7.8.9...7.', '9.8.7.4.....', '5.5.7.9...b.', '8.....4.6...', '7.8.9.b...9.', '8.9.8.7.4...', '5.7.9.8.7.5.', '4...6.7.....'] },
  ninja: { g: 1.1, bpm: 132, bar: 16, root: 50, scale: 'five', lead: 'lute', low: 'tom', chords: [0, 0, 3, 2], drums: { k: 'x.....x...x.....', t: '..x.x.....x.x.xx', h: 's...h...s...h.h.' },
    bass: '0..0..0...0.0...', tune: ['a...9.8.7...5...', '7.8.7.5.3.......', '5.5.7.8.a...8...', '7.......5.......', 'a.c.a.9.8...a...', '7.8.9.a.8.7.5...', '3.5.7.5.8...7...', '5...............'] },
  mod: { bpm: 116, bar: 16, root: 40, scale: 'minor', lead: 'brass', low: 'bass', chords: [0, 5, 3, 4], drums: { k: 'x.....x.x.......', t: '', h: 's.ssx.s.s.ssx.ss' },
    bass: '0.0...0.0..0.0..', tune: ['7.......9...8...', '7.......5.......', '7...8...a...9...', '8...............', '7.......b...a...', '9...8...7.......', '5...7...8...7...', '4.......8.......'] },
  robot: { bpm: 128, bar: 16, root: 43, scale: 'minor', lead: 'chip', low: 'saw', chords: [0, 5, 2, 6], drums: { k: 'x...x...x...x...', t: '', h: '..h.x.h...h.x.hh' },
    bass: '0.00..0.0.00..7.', tune: ['7.9.b.9.7.9.b.9.', '7.9.b.9.7.9.b.9.', '4.7.9.7.b.9.7.4.', '6.8.a.8.6.8.a.8.', '7...b...9...7...', '5...9...7...5...', '7.b.9.b.7.b.9.b.', '8...a...8...6...'] },
};
let mout = null, mAt = 0, mStep = 0, mSong = '';
const hz = n => 440 * 2 ** ((n - 69) / 12), degree = (s, d) => { const L = SCALE[s.scale]; return s.root + L[d % L.length] + 12 * Math.floor(d / L.length); };
function voice2(c, o, t, f, len, v, type, cut, attack = .005, detune = 0) { const a = c.createOscillator(), q = c.createBiquadFilter(), g = c.createGain(); a.type = type; a.frequency.value = f; a.detune.value = detune; q.type = 'lowpass'; q.frequency.value = cut; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(.001, t + Math.max(attack + .02, len)); a.connect(q).connect(g).connect(o); a.start(t); a.stop(t + len + .05); }
function thump(c, o, t, v, f, f2, len) { const a = c.createOscillator(), g = c.createGain(); a.frequency.setValueAtTime(f, t); a.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); a.connect(g).connect(o); a.start(t); a.stop(t + len); }
function hiss(c, o, t, v, len, f, type) { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(q).connect(g).connect(o); s.start(t, Math.random() * .5, len); }
const BAND = {
  wood: (c, o, t, f, n) => { voice2(c, o, t, f, .32, .34, 'sine', 4000); voice2(c, o, t, f * 4, .09, .09, 'sine', 8000); },
  lute: (c, o, t, f, n) => { voice2(c, o, t, f, .55, .2, 'sawtooth', 1500); voice2(c, o, t, f * 2, .25, .07, 'triangle', 4000); },
  box: (c, o, t, f, n) => { voice2(c, o, t, f, n * 1.1, .11, 'square', 1700, .03, 6); voice2(c, o, t, f, n * 1.1, .11, 'sawtooth', 1700, .03, -7); },
  brass: (c, o, t, f, n) => { voice2(c, o, t, f, n * 1.3, .16, 'sawtooth', 900, .06, 4); voice2(c, o, t, f / 2, n * 1.3, .13, 'sawtooth', 600, .06, -4); },
  chip: (c, o, t, f, n) => { voice2(c, o, t, f, .2, .1, 'square', 2600); voice2(c, o, t, f * 1.005, .3, .07, 'sawtooth', 1800); },
  tom: (c, o, t, f, n) => thump(c, o, t, .5, f, f * .7, .3), horn: (c, o, t, f, n) => { voice2(c, o, t, f, n, .14, 'sawtooth', 420, .09); voice2(c, o, t, f * 1.5, n, .08, 'sawtooth', 500, .12); },
  bass: (c, o, t, f, n) => voice2(c, o, t, f, n, .36, 'triangle', 700, .01), saw: (c, o, t, f, n) => voice2(c, o, t, f, n, .2, 'sawtooth', 380, .005),
};
function playStep(c, o, s, i, t, calmer) { // one step of a song at time t; on the menus only the tune and the bass play
  const bars = s.tune.length, b = Math.floor(i / s.bar) % bars, k = i % s.bar, one16 = 60 / s.bpm / 4, chord = s.chords[b % s.chords.length], D = s.drums, n = ch => ch === undefined || ch === '.' ? -1 : parseInt(ch, 36);
  const m = n(s.tune[b][k]); if (m >= 0) { let len = 1; while (k + len < s.bar && s.tune[b][k + len] === '.') len++; BAND[s.lead](c, o, t, hz(degree(s, m) + 12), Math.min(8, len) * one16); }
  const l = n(s.bass[k]); if (l >= 0) { let len = 1; while (k + len < s.bar && s.bass[k + len] === '.') len++; BAND[s.low](c, o, t, hz(degree(s, chord) + (l ? [0, 0, 0, 0, 7, 0, 0, 12][l] : 0) - (s.root > 47 ? 12 : 0)), len * one16); }
  if (calmer) return; if (D.k[k] === 'x') thump(c, o, t, .7, 130, 42, .22); if (D.t[k] === 'x') thump(c, o, t, .34, 210, 95, .16); const h = D.h[k]; if (h === 'h') hiss(c, o, t, .1, .04, 7000, 'highpass'); if (h === 's') hiss(c, o, t, .1, .06, 2400, 'bandpass'); if (h === 'x') hiss(c, o, t, .34, .14, 1700, 'bandpass');
}
const songNow = () => SONGS[mode() === 'gun' && player ? player.look : evo()] || SONGS.old, loudness = k => { const v = +opt[k]; return Number.isFinite(v) ? clamp(v, 0, 100) / 100 : 1; };
function setVolume() { if (!out) return; out.gain.value = sound ? .5 * loudness('vol') : 0; if (mout) mout.gain.setTargetAtTime(sound ? .3 * (songNow().g || 1) * loudness('mus') * (state === 'play' ? 1 : paused() ? .35 : .7) : 0, ac.currentTime, .25); }
function musicTick() { // plans the next half second; a timer and not the picture, so that a slow phone keeps the beat
  if (!ac || ac.state !== 'running' || !sound || !loudness('mus') || document.hidden) { mAt = 0; return; } if (!mout) { mout = ac.createGain(); mout.gain.value = 0; mout.connect(ac.destination); } setVolume();
  const s = songNow(), now = ac.currentTime; if (mSong !== s || mAt < now) { if (mSong !== s) mStep = 0; mSong = s; mAt = now + .08; }
  while (mAt < now + .5) { playStep(ac, mout, s, mStep++, mAt, state === 'title' || state === 'shop'); mAt += 60 / s.bpm / 4; }
}
setInterval(musicTick, 120); for (const e of ['pointerup', 'keydown']) addEventListener(e, () => initSound(), { once: true }); // browsers only allow sound after a tap or a key
function dressVolume() { for (const [id, k] of [['rv', 'vol'], ['rm', 'mus']]) { const e = $(id), put = () => { $(id + 't').textContent = e.value > 0 ? e.value + '%' : 'Off'; }; e.value = Math.round(loudness(k) * 100); put(); e.oninput = () => { opt[k] = +e.value; if (!sound) $('snd').click(); initSound(); put(); setVolume(); keepOpt(); }; e.onchange = () => { if (k === 'vol') play('coin'); }; } }

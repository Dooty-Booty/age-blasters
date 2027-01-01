// Changing weather: rain (or snow) makes the ground slippery, in fog and at night nobody can see far.
// The computer that runs the battle picks it and sends the number along (s.we); every computer mixes the sky and the light itself.
const SKIES = ['clear', 'rain', 'fog', 'night'], DRY = ['moon', 'cave', 'toy']; // no weather in space, under the ground or in a bedroom
let sky2 = 0, skyT = 0, wetK = 0, fogK = 0, darkK = 0, skyWas = '', dropsM = null, rainT = 0;
const canWeather = () => opt.wea !== 'off' && !DRY.includes(MAP.look), snowy = () => MAP.look === 'snow', isNight = () => LOOKS2[MAP.look]?.sky === 4 || !MAP.look && save.round % 5 === 4;
function newSky(first) { const L = [1, 2, 3].filter(k => k !== sky2 && !(k === 3 && isNight())); sky2 = first ? Math.random() < .35 ? pick(L) : 0 : sky2 && Math.random() < .55 ? 0 : pick(L); skyT = first && !sky2 ? rand(30, 55) : rand(50, 85); }
function startSky() { if (guest()) return; sky2 = 0; if (canWeather() && mode() !== 'night') newSky(true); wetK = sky2 === 1 ? 1 : 0; fogK = sky2 === 2 ? 1 : 0; darkK = sky2 === 3 ? 1 : 0; skyWas = ''; seenSky = sky2; if (sky2) setTimeout(() => state === 'play' && tellSky(), 4800); }
let seenSky = 0; const tellSky = () => say(sky2 === 1 ? snowy() ? 'It is snowing! The ground is slippery' : 'It is raining! The ground is slippery' : sky2 === 2 ? 'Fog! Nobody can see far' : sky2 === 3 ? 'It is night. Nobody can see far' : 'The sky is clear again', 2.4);
const grip2 = () => 1 - .74 * wetK, farEyes = () => fogK > .5 ? 24 : darkK > .5 ? 34 : 999; // how well feet hold, and how far you can see somebody
function weatherTick(dt) {
  const live = state === 'play' || state === 'won' || state === 'lost' || paused(); if (!live) sky2 = 0; else if (state === 'play' && !guest() && canWeather() && mode() !== 'night' && (skyT -= dt) <= 0) newSky();
  if (state === 'play' && sky2 !== seenSky) { seenSky = sky2; if (mode() !== 'night') { tellSky(); play(sky2 ? 'thunder' : 'coin'); } }
  const go = (v, on2) => { const to = on2 ? 1 : 0; return !live ? 0 : Math.abs(to - v) < .004 ? to : v + clamp(to - v, -dt / 4, dt / 4); }; wetK = go(wetK, sky2 === 1); fogK = go(fogK, sky2 === 2); darkK = go(darkK, sky2 === 3); mixSky(); drops(dt);
  if (wetK > .5 && state === 'play' && !snowy() && (rainT -= dt) < 0) { rainT = .35; play('rain'); }
}
const colorA = new T.Color(), colorB = new T.Color();
function mixSky() { // the usual sky of the map, mixed with the sky of a storm, of fog and of the night
  const key = moodAt + '|' + wetK.toFixed(3) + '|' + fogK.toFixed(3) + '|' + darkK.toFixed(3); if (key === skyWas) return; skyWas = key; const m = MOODS[moodAt], r = MOODS[4], n = MOODS[3], grey = 0xc3ccd0;
  const c = (i, out) => out.copy(colorA.set(m[i]).lerp(colorB.set(r[i]), wetK * .85).lerp(colorB.set(n[i]), darkK)), v = i => lerp(lerp(m[i], r[i], wetK * .8), n[i], darkK);
  for (const [k, i] of [['lo', 1], ['mid', 2], ['hi', 3]]) { c(i, world.sky[k].value); world.sky[k].value.lerp(colorB.set(grey), fogK * .97); } world.sky.stars.value = lerp(m[11] * (1 - wetK), 1, darkK) * (1 - fogK);
  for (const l of [sun, handSun]) { c(4, l.d.color); l.d.intensity = v(5) * (1 - .45 * fogK) * (1 - .25 * darkK); l.h.color.copy(c(1, colorA)).lerp(colorB.set(0xffffff), .45); l.h.intensity = v(7) * (1 - .18 * darkK) + .25 * fogK; }
  c(8, world.mountains.color); c(9, world.clouds.material.color); c(10, scene.fog.color); scene.fog.color.lerp(colorB.set(grey), fogK); world.mountains.transparent = fogK > 0; world.mountains.opacity = 1 - fogK; world.mountains.needsUpdate = fogK < .1; c(12, world.orb.material.color); world.orb.visible = world.clouds.visible = fogK < .5;
  scene.fog.near = lerp(lerp(80, 30, wetK), 4, fogK); scene.fog.far = lerp(lerp(330, 210, wetK), 44, fogK);
}
function drops(dt) { // rain and snow fall in a box round the camera
  const k = wetK, white = snowy(); if (k <= .02) { if (dropsM) dropsM.visible = false; return; }
  if (!dropsM || dropsM.white !== white) { if (dropsM) { scene.remove(dropsM); dropsM.geometry.dispose(); } const n = white ? 420 : 460, p = []; for (let i = 0; i < n; i++) { const x = rand(-16, 16), y = rand(0, 16), z = rand(-16, 16); for (const up of [0, 16]) { p.push(x, y + up, z); if (!white) p.push(x + .03, y + up + .75, z); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); dropsM = white ? new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: .13, transparent: true, depthWrite: false, fog: false })) : new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, depthWrite: false, fog: false })); dropsM.white = white; dropsM.frustumCulled = false; scene.add(dropsM); }
  dropsM.visible = true; dropsM.material.opacity = k * (white ? .95 : .5); const c = camera.position; dropsM.position.set(c.x + (white ? Math.sin(time * .7) * .6 : 0), c.y - 14 - time * (white ? 3 : 24) % 16 + 6, c.z);
}
function setWeather(on3) { opt.wea = on3 ? 'on' : 'off'; keepOpt(); if (!on3 && !guest()) sky2 = 0; else skyT = Math.min(skyT, 10); showSettings(); }
function dressWeather() { document.querySelectorAll('[data-wea]').forEach(b => { b.classList.toggle('sel', (b.dataset.wea === 'off') === (opt.wea === 'off')); b.onclick = () => setWeather(b.dataset.wea === 'on'); }); $('wet').textContent = guest() ? 'The player who made the room chooses the weather.' : opt.wea === 'off' ? 'It always stays dry and clear.' : 'Rain makes the ground slippery, fog hides snipers, and it can turn to night.'; }

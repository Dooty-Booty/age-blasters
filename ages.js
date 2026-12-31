// The evolutions. base says how they fight: 'old' is swords, bows, horses and cannons; 'mod' is guns, scopes, jeeps and tanks. Only the modern one also has a motorcycle.
// The others fight like one of those two, with their own looks, names and sounds.
const face = t => bodyParts(t, false, 'archer').slice(10, 19); // nose, eyes, brows and beard
const headBall = (c = SKIN) => P(ball(.37, 18, 12), c, [0, 1.58, 0], [0, 0, 0], { s: [1, .98, .95] });
const around = (n, f) => Array.from({ length: n }, (_, i) => f(Math.sin(i * PI * 2 / n), Math.cos(i * PI * 2 / n), i));
const Z = [PI / 2, 0, 0], X = [0, 0, PI / 2], GOLD = 0xffc93c, BONE = 0xf3ead2, FUR = 0x6e4526, WOOD = 0x8a5630, ROCK = 0x8d8a86, STEEL = 0xc9d2dc, STEEL2 = 0x7f8a99, DARK = 0x2a2f3a, GLOW = { us: 0xff5a4a, them: 0x4fd8ff };

// What each evolution builds instead of the usual pieces. Held weapons point along +z.
const SKINS = {
  cave: {
    body(t, elite, type) {
      const k = TEAM[t], hair = t === 'us' ? 0x5a2f16 : 0x1f1512, a = [...face(t), headBall(), P(cyl(.32, .36, .62, 10), SKIN, [0, .93, 0], [0, 0, 0], { s: [1.12, 1, .82] }),
        P(cyl(.36, .5, .5, 9), k.main, [0, .7, 0], [0, 0, 0], { s: [1, 1, .84] }), P(box(.3, .8, .7), k.main, [-.2, 1.02, 0], [0, 0, -.42]), P(cyl(.4, .4, .07, 10), BONE, [0, .82, 0], [0, 0, 0], { s: [1.06, 1, .84] })];
      a.push(...around(8, (s, c) => P(new T.ConeGeometry(.12, .24, 4), k.dark, [s * .45, .42, c * .38], [PI, 0, 0]))); for (const [x, y] of [[.18, .66], [-.1, .6], [-.25, 1], [-.12, 1.18]]) a.push(P(ball(.055), k.dark, [x, y, .39 - Math.abs(y - .7) * .15], [0, 0, 0], { ink: 0, s: [1, 1, .5] }));
      a.push(P(ball(.41, 12, 9), hair, [0, 1.7, -.08], [0, 0, 0], { s: [1.06, .86, 1] }), ...around(9, (s, c, i) => P(new T.ConeGeometry(.13, .36, 5), hair, [s * .33, 1.9 - (c > 0 ? 0 : .2), c * .3 - .08], [c * .9, 0, -s * .9])));
      if (elite) a.push(P(cyl(.42, .42, .12, 14), GOLD, [0, 1.78, -.02]), ...[-1, 1].map(s => P(new T.ConeGeometry(.1, .5, 7), GOLD, [s * .46, 2.02, 0], [0, 0, -s * .5])));
      else if (type === 'archer') a.push(P(cyl(.415, .415, .08, 14), k.trim, [0, 1.76, -.02]), ...[-.16, 0, .16].map((x, i) => P(new T.ConeGeometry(.07, .55, 4), i === 1 ? k.trim : k.main, [x, 2.2, -.2], [-.2, 0, -x * 2], { s: [1, 1, .4] })));
      else a.push(P(cyl(.04, .04, .62, 7), BONE, [0, 2.08, .02], X), ...[-1, 1].map(s => P(ball(.085), BONE, [s * .33, 2.08, .02])));
      return a;
    },
    arm: () => [P(cyl(.12, .1, .42, 8), SKIN, [0, -.19, 0]), P(cyl(.125, .125, .08, 8), BONE, [0, -.38, 0]), P(ball(.13), SKIN, [0, -.5, 0])],
    leg: () => [P(cyl(.14, .12, .4, 8), SKIN, [0, -.18, 0]), P(cyl(.17, .18, .2, 8), FUR, [0, -.4, 0]), P(ball(.15), SKIN, [0, -.5, .08], [0, 0, 0], { s: [.95, .6, 1.4] })],
    sword: () => [P(cyl(.055, .06, .5, 7), WOOD, [0, 0, .05], Z), P(cyl(.17, .06, .85, 8), 0x9a6638, [0, 0, .7], Z), P(ball(.17), 0x9a6638, [0, 0, 1.12]), ...around(5, (s, c, i) => P(new T.ConeGeometry(.055, .18, 5), BONE, [s * .17, c * .17, .85 + (i % 2) * .22], [0, 0, -Math.atan2(s, c)]))],
    shield: t => [P(cyl(.42, .4, .09, 9), FUR, [0, 0, 0], Z, { flat: 1 }), P(cyl(.33, .33, .12, 9), 0xc49a64, [0, 0, 0], Z, { flat: 1 }), diamond(TEAM[t].main, 0, 0, .08, .13, .2), P(box(.72, .05, .05), BONE, [0, 0, .06], [0, 0, .7])],
    bow: () => [P(cyl(.03, .03, 1.7, 6), WOOD, [0, 0, .15], Z), P(new T.ConeGeometry(.09, .3, 4), ROCK, [0, 0, 1.12], Z, { s: [1, 1, .5] }), P(cyl(.045, .045, .12, 6), BONE, [0, 0, .94], Z)],
    horse(t) { // a mammoth
      const k = TEAM[t], c = t === 'us' ? 0x8a5a34 : 0x4a352c, d = t === 'us' ? 0x6b4224 : 0x33241e; return [P(ball(.62, 16, 12), c, [0, 1.18, -.1], [0, 0, 0], { s: [1, .95, 1.55] }), P(cyl(.62, .74, .5, 12), d, [0, .92, -.1], [0, 0, 0], { s: [.95, 1, 1.35] }), P(ball(.46), c, [0, 1.66, .92]), P(ball(.3), d, [0, 2.04, .84], [0, 0, 0], { s: [1.1, .8, 1] }),
        P(cyl(.17, .12, .62, 8), c, [0, 1.3, 1.36], [-.25, 0, 0]), P(cyl(.12, .08, .5, 8), c, [0, .86, 1.52], [-.5, 0, 0]), P(ball(.06), INK, [.22, 1.78, 1.29], [0, 0, 0], { ink: 0 }), P(ball(.06), INK, [-.22, 1.78, 1.29], [0, 0, 0], { ink: 0 }),
        ...[-1, 1].flatMap(s => [P(cyl(.36, .36, .09, 10), d, [s * .52, 1.7, .78], [PI / 2, 0, s * .5]), P(cyl(.075, .1, .5, 7), BONE, [s * .28, 1.28, 1.42], [1.1, 0, s * .2]), P(new T.ConeGeometry(.075, .5, 7), BONE, [s * .34, 1.32, 1.82], [.6, 0, -s * .15])]),
        P(cyl(.6, .7, .3, 12), k.main, [0, 1.52, -.2], [0, 0, 0], { s: [.9, 1, .95] }), P(cyl(.7, .7, .08, 12), k.trim, [0, 1.4, -.2], [0, 0, 0], { s: [.92, 1, .97] }), P(cyl(.05, .03, .5, 6), d, [0, 1.1, -1.12], [.4, 0, 0])]; },
    hoof: t => { const c = t === 'us' ? 0x7a4c2a : 0x3d2b24; return [P(cyl(.2, .2, .66, 9), c, [0, -.32, 0]), P(cyl(.22, .23, .14, 9), 0xd8c8a6, [0, -.7, 0])]; }, feet: [[-.34, .5], [.34, .5], [-.34, -.7], [.34, -.7]],
    carriage: () => [P(cyl(.13, .13, 1.9, 7), WOOD, [-.32, .5, -.3], [PI / 2 + .1, 0, 0]), P(cyl(.13, .13, 1.9, 7), WOOD, [.32, .5, -.3], [PI / 2 + .1, 0, 0]), P(cyl(.09, .09, 1.15, 7), 0x6b3f20, [0, .5, 0], X), P(cyl(.08, .08, .8, 7), 0x6b3f20, [0, 1, 0], X), ...[-1, 1].map(s => P(cyl(.08, .08, .75, 7), WOOD, [s * .36, .78, 0]))],
    wheel: () => [P(cyl(.45, .45, .2, 9), ROCK, [0, 0, 0], X, { flat: 1 }), P(cyl(.12, .12, .26, 7), WOOD, [0, 0, 0], X)],
    barrel: t => [P(cyl(.08, .1, 1.7, 7), 0x9a6638, [0, .16, .2], [PI / 2 - .3, 0, 0]), P(cyl(.34, .2, .24, 9), FUR, [0, .5, 1]), P(ball(.3, 7, 5), ROCK, [0, .72, 1], [0, 0, 0], { flat: 1 }), P(box(.3, .14, .16), TEAM[t].main, [0, .12, 0])],
  },
  pirate: {
    body(t, elite, type) {
      const k = TEAM[t], a = [...face(t), headBall()], cream = 0xf4ead2, coat = 0x3a2a24;
      for (let i = 0; i < 5; i++) a.push(P(cyl(.31 + i * .012, .322 + i * .012, .125, 10), i % 2 ? cream : k.main, [0, 1.17 - i * .12, 0], [0, 0, 0], { s: [1.12, 1, .82], ink: i ? .02 : .025 }));
      a.push(P(box(.2, .62, .62), coat, [-.32, .92, 0]), P(box(.2, .62, .62), coat, [.32, .92, 0]), P(box(.66, .62, .14), coat, [0, .92, -.27]), P(cyl(.4, .44, .16, 10), k.dark, [0, .62, 0], [0, 0, 0], { s: [1, 1, .84] }), P(cyl(.395, .4, .09, 10), 0x2a1d18, [0, .72, 0], [0, 0, 0], { s: [1.1, 1, .88] }), P(box(.17, .15, .07), GOLD, [0, .72, .35]), P(box(.13, .4, .06), k.main, [.27, .52, .3], [0, 0, .15]));
      if (elite || type === 'archer') { const c = elite ? GOLD : 0x23232b; a.push(P(dome(.4), c, [0, 1.76, -.02]), P(cyl(.6, .5, .1, 3), c, [0, 1.8, 0], [0, 0, 0], { s: [1.15, 1.6, 1] }), P(ball(.09), elite ? 0xffffff : BONE, [0, 1.93, .4]), P(box(.2, .035, .03), elite ? 0xffffff : BONE, [0, 1.84, .42], [0, 0, .5], { ink: 0 }), P(box(.2, .035, .03), elite ? 0xffffff : BONE, [0, 1.84, .425], [0, 0, -.5], { ink: 0 }), P(new T.ConeGeometry(.08, .5, 5), k.main, [.34, 2.12, -.15], [-.4, 0, -.5])); }
      else a.push(P(dome(.4), k.main, [0, 1.69, -.02], [-.12, 0, 0]), P(cyl(.405, .405, .07, 14), k.dark, [0, 1.72, -.01], [-.1, 0, 0]), P(ball(.09), k.main, [.3, 1.66, -.3]), P(new T.ConeGeometry(.08, .32, 4), k.main, [.36, 1.48, -.36], [PI + .2, 0, .2]), ...[[-.2, 1.88, .27], [.14, 1.94, .24], [0, 2.04, .08]].map(p => P(ball(.04), 0xffffff, p, [0, 0, 0], { ink: 0 })));
      a.push(P(cyl(.11, .11, .04, 10), INK, [.13, 1.63, .345], Z), P(box(.44, .035, .03), INK, [0, 1.71, .345], [0, 0, -.32], { ink: 0 }), P(new T.TorusGeometry(.055, .018, 5, 10), GOLD, [-.37, 1.42, .04], [0, PI / 2, 0], { ink: 0 })); return a;
    },
    arm: t => [P(cyl(.13, .12, .3, 8), 0xf4ead2, [0, -.15, 0]), P(cyl(.125, .125, .07, 8), TEAM[t].main, [0, -.22, 0]), P(cyl(.12, .1, .18, 8), SKIN, [0, -.36, 0]), P(ball(.13), SKIN, [0, -.5, 0])],
    leg: () => [P(cyl(.16, .15, .32, 8), 0x4b5568, [0, -.14, 0]), P(cyl(.16, .14, .26, 8), 0x241a18, [0, -.38, 0]), P(ball(.15), 0x241a18, [0, -.49, .08], [0, 0, 0], { s: [.95, .68, 1.45] })],
    sword: () => [P(cyl(.045, .045, .3, 7), 0x4a2c18, [0, 0, 0], Z), P(new T.TorusGeometry(.14, .03, 5, 10, PI), GOLD, [0, .02, .02], [0, PI / 2, -PI / 2]), P(cyl(.12, .12, .05, 10), GOLD, [0, 0, .16], Z), P(box(.05, .15, .42), STEEL, [0, 0, .38]), P(box(.05, .17, .42), STEEL, [0, .045, .74], [-.2, 0, 0]), P(new T.ConeGeometry(.12, .4, 4), STEEL, [0, .17, 1.08], [PI / 2 - .45, 0, 0], { s: [.35, 1, 1] })],
    shield: t => [P(cyl(.38, .38, .09, 14), 0x7a4a26, [0, 0, 0], Z), P(new T.TorusGeometry(.38, .045, 6, 16), 0x4a4d5a, [0, 0, 0]), P(cyl(.26, .26, .11, 14), TEAM[t].main, [0, 0, 0], Z), P(ball(.13), BONE, [0, .05, .06]), P(box(.13, .09, .1), BONE, [0, -.08, .07]), ...[-1, 1].map(s => P(ball(.036), INK, [s * .05, .05, .175], [0, 0, 0], { ink: 0 }))],
    bow: () => [P(box(.08, .13, .5), WOOD, [0, 0, .12]), P(cyl(.05, .05, .62, 8), 0x55585f, [0, .07, .34], Z), P(cyl(.075, .05, .1, 8), GOLD, [0, .07, .66], Z), P(box(.07, .3, .13), WOOD, [0, -.13, -.14], [.4, 0, 0]), P(box(.04, .12, .06), GOLD, [0, .14, -.02], [-.4, 0, 0])],
    horse(t) { // a giant crab
      const k = TEAM[t], c = k.main; return [P(ball(.72, 16, 10), c, [0, 1, 0], [0, 0, 0], { s: [1.25, .58, 1.1] }), P(ball(.66, 14, 8), k.trim, [0, .84, .04], [0, 0, 0], { s: [1.2, .45, 1.08] }), P(cyl(.42, .5, .16, 12), 0x6b3f20, [0, 1.42, -.08]), P(cyl(.5, .5, .05, 12), GOLD, [0, 1.36, -.08]),
        ...[-1, 1].flatMap(s => [P(cyl(.05, .05, .5, 6), c, [s * .3, 1.55, .62], [.2, 0, 0]), P(ball(.15), 0xffffff, [s * .3, 1.86, .68]), P(ball(.075), INK, [s * .3, 1.88, .8], [0, 0, 0], { ink: 0 }), P(cyl(.12, .1, .7, 7), c, [s * .92, 1, .75], [1.1, 0, -s * .5]), P(ball(.32, 12, 9), c, [s * 1, 1.24, 1.2], [0, 0, 0], { s: [.75, .9, 1.2] }), P(new T.ConeGeometry(.14, .5, 6), c, [s * 1.1, 1.42, 1.6], [1.3, 0, 0]), P(new T.ConeGeometry(.1, .42, 6), k.dark, [s * .92, 1.16, 1.6], [1.7, 0, 0])]),
        ...[[-.4, .1], [.45, -.2], [0, -.5]].map(([x, z]) => P(ball(.1), k.dark, [x, 1.33, z], [0, 0, 0], { ink: 0, s: [1, .5, 1] }))]; },
    hoof: t => [P(cyl(.1, .13, .5, 7), TEAM[t].main, [0, -.1, 0]), P(new T.ConeGeometry(.12, .5, 6), TEAM[t].dark, [0, -.52, 0], [PI, 0, 0])], feet: [[-.85, .3], [.85, .3], [-.8, -.45], [.8, -.45]],
    carriage: () => [P(box(.2, .42, 1.4), 0x7c3a22, [-.32, .56, -.2]), P(box(.2, .42, 1.4), 0x7c3a22, [.32, .56, -.2]), P(box(.6, .14, 1.2), 0x5a2a18, [0, .42, -.2]), P(cyl(.07, .07, 1.05, 6), 0x3a3a42, [0, .45, 0], X), P(box(.16, .14, .3), GOLD, [-.32, .8, -.5]), P(box(.16, .14, .3), GOLD, [.32, .8, -.5])],
    wheel: () => [P(cyl(.42, .42, .16, 14), WOOD, [0, 0, 0], X), P(cyl(.34, .34, .18, 14), 0x6b3f20, [0, 0, 0], X), P(cyl(.1, .1, .22, 8), GOLD, [0, 0, 0], X)],
    barrel: t => [P(cyl(.22, .33, 1.7, 14), 0x23252c, [0, 0, .45], Z), P(cyl(.29, .25, .2, 14), 0x23252c, [0, 0, 1.26], Z), P(cyl(.17, .17, .02, 12), 0x08080a, [0, 0, 1.37], Z, { ink: 0 }), ...[.1, .55, 1].map(z => P(cyl(.34 - z * .06, .34 - z * .06, .09, 14), GOLD, [0, 0, z], Z)), P(ball(.33), 0x23252c, [0, 0, -.38]), P(ball(.11), GOLD, [0, 0, -.74]), P(cyl(.02, .02, .22, 5), TEAM[t].trim, [0, .36, -.25])],
  },
  robot: {
    body(t, elite, type) {
      const k = TEAM[t], g = GLOW[t], h = elite ? GOLD : STEEL, a = [P(cyl(.4, .3, .5, 8), STEEL, [0, 1.02, 0], [0, PI / 8, 0], { s: [1.1, 1, .85], flat: 1 }), P(cyl(.2, .2, .2, 10), DARK, [0, .74, 0]), P(cyl(.3, .36, .2, 8), k.main, [0, .6, 0], [0, PI / 8, 0], { s: [1, 1, .84], flat: 1 }), P(box(.52, .3, .12), k.main, [0, 1.1, .29]), P(cyl(.11, .11, .06, 14), 0xffffff, [0, 1.09, .36], Z), P(cyl(.08, .08, .07, 14), g, [0, 1.09, .365], Z, { ink: 0 }),
        P(ball(.21), k.main, [.44, 1.2, 0]), P(ball(.21), k.main, [-.44, 1.2, 0]), P(box(.46, .46, .2), STEEL2, [0, 1.02, -.36]), P(cyl(.07, .09, .16, 8), g, [-.13, .74, -.4]), P(cyl(.07, .09, .16, 8), g, [.13, .74, -.4]), P(cyl(.13, .13, .14, 8), DARK, [0, 1.3, 0]),
        P(ball(.4, 16, 12), h, [0, 1.62, 0], [0, 0, 0], { s: [1, .9, .95] }), P(box(.6, .24, .24), DARK, [0, 1.62, .3]), ...[-1, 1].flatMap(s => [P(box(.17, .1, .04), g, [s * .14, 1.63, .42], [0, 0, s * (t === 'them' ? .25 : -.05)], { ink: 0 }), P(cyl(.1, .1, .12, 10), k.main, [s * .4, 1.62, 0], X)]), P(box(.24, .035, .03), STEEL2, [0, 1.42, .37], [0, 0, 0], { ink: 0 })];
      if (type === 'archer') a.push(P(cyl(.1, .12, .26, 10), DARK, [.14, 1.66, .46], Z), P(cyl(.08, .08, .02, 10), g, [.14, 1.66, .6], Z, { ink: 0 }), ...[-1, 1].map(s => P(new T.ConeGeometry(.06, .5, 5), k.main, [s * .38, 2, -.1], [-.3, 0, -s * .3]))); else a.push(P(cyl(.02, .02, .3, 5), STEEL2, [0, 2.1, 0]), P(ball(.07), g, [0, 2.28, 0]), P(box(.1, .1, .6), elite ? 0xffffff : k.main, [0, 1.97, -.02]));
      return a;
    },
    arm: t => [P(cyl(.1, .09, .26, 8), STEEL, [0, -.14, 0]), P(ball(.1), DARK, [0, -.28, 0]), P(cyl(.12, .13, .2, 8), TEAM[t].main, [0, -.38, 0]), P(ball(.12), STEEL2, [0, -.52, 0])],
    leg: t => [P(cyl(.12, .1, .26, 8), STEEL, [0, -.12, 0]), P(ball(.11), DARK, [0, -.26, 0]), P(cyl(.12, .17, .2, 8), TEAM[t].main, [0, -.38, 0]), P(box(.26, .14, .42), STEEL2, [0, -.51, .07])],
    m16: t => laserParts(t), sniper: t => [...sniperParts().map(q => ({ ...q, c: q.c === GUN ? DARK : q.c === GUN2 ? STEEL2 : 0xe8edf2 })), ...[.45, .65, .85, 1.05].map(z => P(cyl(.05, .05, .04, 10), GLOW[t], [0, .03, z], Z))],
    sword: t => [P(cyl(.05, .05, .3, 8), STEEL2, [0, 0, 0], Z), P(cyl(.08, .08, .07, 10), DARK, [0, 0, .17], Z), P(cyl(.05, .05, 1.1, 8), GLOW[t], [0, 0, .75], Z), P(cyl(.022, .022, 1.12, 6), 0xffffff, [0, .035, .76], Z, { ink: 0 })],
    shield: t => [P(cyl(.4, .4, .06, 6), GLOW[t], [0, 0, 0], Z), P(cyl(.32, .32, .09, 6), STEEL, [0, 0, 0], Z), P(ball(.12), GLOW[t], [0, 0, .06])],
    jeep(t) { // a hover bike
      const k = TEAM[t], g = GLOW[t]; return [P(ball(.5, 14, 10), k.main, [0, .85, .55], [0, 0, 0], { s: [1, .62, 2] }), P(box(.7, .3, 1.9), STEEL, [0, .72, -.5]), P(new T.ConeGeometry(.34, 1, 6), k.main, [0, .82, 1.75], Z, { flat: 1 }), P(box(.55, .12, .9), DARK, [0, 1.02, -.5]), P(box(.55, .5, .12), DARK, [0, 1.22, -.98], [-.2, 0, 0]), P(box(.72, .42, .05), 0xbdf3ff, [0, 1.36, .78], [-.6, 0, 0]),
        ...[-1, 1].flatMap(s => [P(box(.95, .1, .7), STEEL2, [s * .72, .62, .9], [0, 0, s * .12]), P(box(.95, .1, .8), STEEL2, [s * .72, .62, -.95], [0, 0, s * .12]), P(cyl(.16, .22, .8, 10), DARK, [s * .32, .85, -1.55], Z), P(cyl(.15, .15, .05, 10), g, [s * .32, .85, -1.97], Z), P(new T.ConeGeometry(.3, .7, 4), k.main, [s * .55, 1.2, -1.5], [-.5, 0, -s * .3], { s: [.25, 1, 1] }), P(ball(.09), 0xffffff, [s * .22, .92, 1.5])]), P(cyl(.05, .05, .9, 6), DARK, [0, 1.6, -1.1]), P(box(.16, .18, .6), STEEL, [0, 2.05, -.85]), P(cyl(.045, .045, .7, 8), g, [0, 2.08, -.25], Z)]; },
    tyre: t => [P(ball(.42, 14, 8), DARK, [0, .06, 0], [0, 0, 0], { s: [1, .4, 1] }), P(ball(.36, 14, 8), GLOW[t], [0, -.06, 0], [0, 0, 0], { s: [1, .4, 1], ink: 0 })], still: true,
    tank(t) { const k = TEAM[t], g = GLOW[t], a = [P(cyl(1.35, 1.75, .7, 8), STEEL, [0, .95, 0], [0, PI / 8, 0], { s: [.95, 1, 1.25], flat: 1 }), P(cyl(1.78, 1.6, .22, 8), k.main, [0, .6, 0], [0, PI / 8, 0], { s: [.95, 1, 1.25], flat: 1 }), P(cyl(1.5, 1.2, .16, 8), g, [0, .42, 0], [0, PI / 8, 0], { s: [.95, 1, 1.25], ink: 0 }), P(box(.9, .1, .5), k.main, [0, 1.27, 1.25], [.25, 0, 0])]; for (const s of [-1, 1]) a.push(P(cyl(.26, .34, 1, 10), DARK, [s * .7, .95, -2], Z), P(cyl(.25, .25, .05, 10), g, [s * .7, .95, -2.52], Z), P(box(.12, .14, 1.6), g, [s * 1.42, .95, .1], [0, 0, 0], { ink: 0 })); return a; },
    turret(t) { const k = TEAM[t], g = GLOW[t]; return [P(ball(.95, 16, 10), STEEL, [0, .18, -.1], [0, 0, 0], { s: [1, .62, 1.05] }), P(cyl(.98, 1.05, .16, 14), k.main, [0, .08, -.1]), P(box(.7, .5, .6), DARK, [0, .32, .72]), P(cyl(.3, .34, .14, 12), k.main, [-.3, .7, -.3]), P(ball(.13), g, [.45, .68, -.1]), P(cyl(.02, .02, 1.2, 4), STEEL2, [.6, 1.1, -.6]), P(ball(.08), g, [.6, 1.72, -.6])]; },
    gunBarrel: t => [P(cyl(.12, .16, 2.4, 8), STEEL2, [0, 0, 1.2], Z), ...[.7, 1.2, 1.7, 2.2].map(z => P(cyl(.21, .21, .1, 12), GLOW[t], [0, 0, z], Z)), P(cyl(.2, .14, .3, 10), DARK, [0, 0, 2.5], Z)],
  },
};
SKINS.droid = SKINS.robot; // first-round robots with laser swords
function laserParts(t) { const g = GLOW[t]; return [P(box(.09, .14, .5), 0xe8edf2, [0, 0, 0]), P(box(.075, .1, .5), STEEL2, [0, 0, .44]), P(box(.095, .03, .62), g, [0, .02, .28], [0, 0, 0], { ink: 0 }), P(cyl(.032, .032, .34, 8), DARK, [0, .01, .82], Z), P(cyl(.05, .05, .05, 10), g, [0, .01, .98], Z), P(box(.07, .16, .3), 0xe8edf2, [0, -.03, -.36]), P(cyl(.05, .05, .2, 8), g, [0, -.15, .12]), P(box(.05, .15, .07), DARK, [0, -.12, -.13], [-.3, 0, 0]), P(box(.03, .025, .24), DARK, [0, .13, 0]), P(box(.03, .07, .03), DARK, [0, .095, -.1]), P(box(.03, .07, .03), DARK, [0, .095, .1]), P(box(.02, .1, .03), DARK, [0, .1, .6])]; }

// Your own hands and weapons in first person. Here swords point up (+y) and everything thrown or shot points away (-z).
const steelHand = 0x9aa5b4, HANDS = {
  cave: { skin: SKIN, sleeve: FUR,
    sword: [P(cyl(.055, .05, .5, 8), 0x6b3f20, [0, .05, 0]), P(cyl(.17, .07, 1, 9), 0x9a6638, [0, .75, 0]), P(ball(.172, 12, 8), 0x9a6638, [0, 1.25, 0]), P(cyl(.115, .1, .1, 9), BONE, [0, .36, 0]), ...around(6, (s, c, i) => P(new T.ConeGeometry(.045, .17, 5), BONE, [s * .2, .85 + (i % 3) * .16, c * .2], [c * PI / 2, 0, -s * PI / 2]))],
    shield: [P(cyl(.62, .6, .1, 9), FUR, [0, 0, -.06], Z, { flat: 1 }), P(cyl(.52, .52, .08, 9), 0xc49a64, [0, 0, 0], Z, { flat: 1 }), P(box(.06, 1.1, .05), BONE, [-.2, 0, .06], [0, 0, .25]), P(box(.06, 1.1, .05), BONE, [.2, 0, .06], [0, 0, -.25])], bow: [],
    arrow: arm => [P(cyl(.024, .024, 2, 6), WOOD, [0, 0, 0], Z), P(new T.ConeGeometry(.075, .28, 4), ROCK, [0, 0, -1.1], [-PI / 2, 0, 0], { s: [1, 1, .5] }), P(cyl(.036, .036, .12, 6), BONE, [0, 0, -.94], Z), ...arm(1).map(q => ({ ...q, p: [q.p[0] + .02, q.p[1] - .05, q.p[2] + .35] }))] },
  pirate: { skin: SKIN, sleeve: 0xf4ead2,
    sword: [P(box(.17, .45, .04), 0xcdd3da, [0, .5, 0]), P(box(.19, .45, .04), 0xcdd3da, [-.05, .88, 0], [0, 0, .2]), P(new T.ConeGeometry(.15, .46, 4), 0xcdd3da, [-.19, 1.27, 0], [0, PI / 4, .5], { s: [1, 1, .22] }), P(box(.04, .8, .05), 0xf2f5f8, [.02, .66, 0], [0, 0, .1], { ink: 0 }), P(cyl(.15, .15, .06, 12), 0xe0952a, [0, .23, 0]), P(new T.TorusGeometry(.18, .028, 6, 12, PI), 0xe0952a, [0, .04, 0], [0, 0, -PI / 2]), P(cyl(.05, .05, .34, 8), 0x4a2c18, [0, .04, 0])],
    shield: [P(cyl(.55, .55, .09, 18), TEAM.us.main, [0, 0, -.06], Z), P(cyl(.47, .47, .06, 18), 0x7a4a26, [0, 0, .02], Z), ...[-.24, 0, .24].map(x => P(box(.02, .86, .02), 0x3b2212, [x, 0, .06], [0, 0, 0], { ink: 0 })), P(box(.7, .14, .05), 0x4a2c18, [0, -.1, .08])],
    bow: [P(box(.09, .13, .5), WOOD, [0, .1, -.2]), P(cyl(.05, .05, .68, 10), 0x55585f, [0, .19, -.42], Z), P(cyl(.05, .075, .09, 10), GOLD, [0, .19, -.78], Z), P(box(.08, .26, .13), WOOD, [0, 0, .03], [-.35, 0, 0]), P(box(.03, .13, .05), GOLD, [0, .27, .02], [.4, 0, 0]), P(box(.02, .04, .02), GOLD, [0, .27, -.7])], arrow: null },
  robot: { skin: steelHand, sleeve: TEAM.us.main, m16: laserParts('us'), sniper: SKINS.robot.sniper('us'), flash: 0xff8a7a },
};

// ---------- names ----------
const AGES = {
  cave: { base: 'old', name: 'Cavemen', about: 'Clubs, spears, mammoths and rock throwers.', swap: 'club or spear', hand: 'Club', far: 'Spears', ride: 'mammoth', gun: 'rock thrower', cards: ['Caveman', 'Spear', 'Mammoth', 'Rocks'],
    kit: [['Caveman', 'Club: damage 37, slow. Bats enemies far away. Can block.'], ['Spear thrower', 'Spear: damage 38. Nails enemies to the ground.'], ['Mammoth rider', 'Damage 36. Stomps, and all enemies around you fly up.'], ['Rock thrower', 'Rock: damage 45. Keeps rolling and runs them over.']],
    plain: [['Caveman', 'Spiky club and a hide shield. Can block.'], ['Spear thrower', 'Throws spears from far away. Weak against gates.'], ['Mammoth rider', 'Very fast. Charge to knock enemies down.'], ['Rock thrower', 'Smashes gates and crowds. Rolls 10 metres at most.']] },
  old: { base: 'old', name: 'Knights', about: 'Swords, bows, horses and cannons.', swap: 'sword or bow', hand: 'Sword', far: 'Bow', ride: 'horse', gun: 'cannon', cards: ['Soldier', 'Archer', 'Horse', 'Cannon'],
    kit: [['Soldier', 'Sword: damage 22. Every third swing throws a blade of light. Can block.'], ['Archer', 'Bow: damage 19. Every arrow calls more from the sky.'], ['Horse rider', 'Damage 28 to 74. The lance throws enemies over your head.'], ['Cannon', 'Cannonball: damage 66. Sets the ground on fire.']],
    plain: [] },
  pirate: { base: 'old', name: 'Pirates', about: 'Cutlasses, pistols, giant crabs and ship cannons.', swap: 'cutlass or pistol', hand: 'Cutlass', far: 'Pistol', ride: 'giant crab', gun: 'ship cannon', cards: ['Pirate', 'Pistol', 'Crab', 'Cannon'],
    kit: [['Pirate', 'Cutlass: damage 12, very fast. Every third cut hits all around you. Can block.'], ['Pistol pirate', 'Pistol: damage 59 close, 16 far. Who you hit blows up.'], ['Crab rider', 'Damage 25. Traps enemies in floating bubbles.'], ['Ship cannon', 'Damage 42. Calls a sea monster that grabs enemies.']],
    plain: [['Pirate', 'Cutlass and a small shield. Can block.'], ['Pistol pirate', 'Shoots a pistol from far away. Weak against gates.'], ['Crab rider', 'Very fast. Charge to knock enemies down.'], ['Ship cannon', 'Smashes gates and crowds. Rolls 10 metres at most.']] },
  mod: { base: 'mod', name: 'Modern', about: 'M16s, snipers, jeeps, motorcycles and tanks.', swap: 'M16 or sniper', ride: 'jeep', gun: 'tank', cards: ['M16', 'Sniper', 'Jeep', 'Tank'],
    kit: [['M16 soldier', 'M16: damage 10. Every eighth bullet explodes. Grenades.'], ['Sniper', 'Damage 85. The bullet jumps to 3 more enemies. Scope.'], ['Jeep', 'Damage 9, very fast. Drops mines behind you.'], ['Tank', 'Shell: damage 78. Breaks into 6 small bombs.'], ['Motorcycle', 'Damage 7. Every tenth bullet explodes.']],
    plain: [] },
  robot: { base: 'mod', name: 'Robots', about: 'Lasers, hover bikes and hover tanks.', swap: 'laser or sniper', ride: 'hover bike', gun: 'hover tank', cards: ['Robot', 'Sniper', 'Hover', 'Tank'],
    kit: [['Laser robot', 'Laser: damage 17. Lifts enemies up and slams them down.'], ['Laser sniper', 'Beam: damage 68. Makes enemies tiny and weak.'], ['Hover bike', 'Damage 16. Makes enemies dance.'], ['Hover tank', 'Damage 66. Makes a bubble where time goes slowly.']],
    plain: [['Laser robot', 'Steel body, a laser and bombs.'], ['Laser sniper', 'Starts on our castle tower with a scope. Only snipers kill with one head shot.'], ['Hover bike', 'Fast, with a laser gun. Run enemies over.'], ['Hover tank', 'Thick steel and huge plasma shots. Goes anywhere outside.']] },
};
// ---------- kings ----------
// Every evolution has its own king: t is 'us' (our king, in red) or 'them' (theirs, in blue). A piece left out is the usual one.
const crown = (y, r, c, gem, n = 6) => [P(cyl(r, r * .93, .2, 12), c, [0, y, 0]), ...around(n, (s, k) => P(new T.ConeGeometry(r * .3, .32, 4), c, [s * r * .85, y + .2, k * r * .85])), ...around(n, (s, k) => P(ball(.05), gem, [s * r * .98, y, k * r * .98], [0, 0, 0], { ink: 0 }))];
const KINGS = {
  cave: { name: 'King Ugg', // a huge old chief: bone crown with a skull, fur cloak, long white beard
    body(t) {
      const k = TEAM[t], hair = t === 'us' ? 0xb9b1a6 : 0xf1ede4; return [...bodyParts(t, false, 'king').slice(10, 19).filter((_, i) => i < 7), headBall(),
        P(ball(.5, 14, 10), SKIN, [0, .88, .02], [0, 0, 0], { s: [1, .95, .85] }), P(cyl(.47, .56, .46, 9), k.main, [0, .64, 0], [0, 0, 0], { s: [1, 1, .88] }), P(box(.32, .85, .98), k.main, [-.2, 1, .02], [0, 0, -.42]), ...around(9, (s, c) => P(new T.ConeGeometry(.13, .26, 4), k.dark, [s * .5, .36, c * .43], [PI, 0, 0])),
        P(cyl(.36, .66, 1.1, 10), FUR, [0, .72, -.3], [.08, 0, 0], { s: [1.15, 1, .55] }), ...around(10, (s, c) => P(ball(.17, 8, 6), 0x8a5a34, [s * .43, 1.24, c * .3 - .04], [0, 0, 0], { s: [1.1, .8, 1.1] })),
        P(ball(.4, 12, 9), hair, [0, 1.68, -.1], [0, 0, 0], { s: [1.08, .9, 1] }), P(ball(.27), hair, [0, 1.38, .19], [0, 0, 0], { s: [1.2, .8, .8] }), P(new T.ConeGeometry(.25, .62, 8), hair, [0, 1.08, .36], [PI + .12, 0, 0], { s: [1.1, 1, .6] }), P(box(.17, .035, .04), 0x7a1f1a, [0, 1.45, .405], [0, 0, 0], { ink: 0 }),
        P(cyl(.425, .425, .12, 14), 0x6b3f20, [0, 1.86, -.03]), ...around(9, (s, c) => P(new T.ConeGeometry(.075, .5, 6), BONE, [s * .4, 2.12, c * .4 - .03], [c * .22, 0, -s * .22])),
        P(ball(.16), BONE, [0, 1.96, .42]), P(box(.16, .1, .12), BONE, [0, 1.82, .44]), ...[-1, 1].map(s => P(ball(.045), INK, [s * .06, 1.96, .565], [0, 0, 0], { ink: 0 }))];
    }, arm: () => [P(cyl(.15, .12, .42, 8), SKIN, [0, -.19, 0]), P(cyl(.15, .15, .1, 8), FUR, [0, -.36, 0]), P(ball(.14), SKIN, [0, -.5, 0])], leg: t => SKINS.cave.leg(t) },
  old: { name: 'King Edmund' }, // the storybook king: long robe, golden crown, white beard
  pirate: { name: 'King Goldbeard', // golden beard in braids, a long coat, a crown on a captain's hat, a hook and a wooden leg
    body(t) {
      const k = TEAM[t], black = 0x23232b; return [...bodyParts(t, false, 'king').slice(10, 19).filter((_, i) => i < 7), headBall(),
        P(cyl(.36, .42, .66, 10), 0xf4ead2, [0, .92, 0], [0, 0, 0], { s: [1.1, 1, .84] }), ...[-1, 1].flatMap(s => [P(box(.27, 1, .7), k.main, [s * .32, .78, -.02], [0, 0, s * .1]), P(box(.06, .95, .06), GOLD, [s * .19, .8, .345], [0, 0, s * .1], { ink: 0 }), P(cyl(.23, .25, .09, 10), GOLD, [s * .43, 1.27, 0], [0, 0, -s * .2]), P(ball(.05), GOLD, [s * .33, 1.02, .345], [0, 0, 0], { ink: 0 }), P(ball(.05), GOLD, [s * .35, .8, .355], [0, 0, 0], { ink: 0 })]),
        P(box(.78, 1.05, .16), k.main, [0, .76, -.33], [.08, 0, 0]), P(box(.84, .1, .2), GOLD, [0, .27, -.37]), P(cyl(.42, .44, .13, 10), black, [0, .66, 0], [0, 0, 0], { s: [1, 1, .88] }), P(box(.22, .2, .08), GOLD, [0, .66, .38]),
        P(ball(.27), GOLD, [0, 1.38, .18], [0, 0, 0], { s: [1.2, .85, .85] }), P(box(.17, .035, .04), 0x7a1f1a, [0, 1.45, .41], [0, 0, 0], { ink: 0 }), ...[-.17, 0, .17].flatMap((x, i) => [P(cyl(.075, .05, .42, 7), 0xe8ab25, [x, 1.09 - (i === 1 ? .06 : 0), .36], [-.1, 0, x]), P(ball(.055), k.main, [x * 1.25, .87 - (i === 1 ? .06 : 0), .39])]),
        P(ball(.38, 12, 8), 0xe8ab25, [0, 1.56, -.12], [0, 0, 0], { s: [1.05, .85, .8] }), P(dome(.42), black, [0, 1.76, -.02]), P(cyl(.72, .58, .13, 3), black, [0, 1.81, 0], [0, 0, 0], { s: [1.2, 1.5, 1] }), P(cyl(.73, .73, .04, 3), GOLD, [0, 1.91, 0], [0, 0, 0], { s: [1.2, 1, 1], ink: 0 }), ...crown(2.16, .27, GOLD, 0xe2503d),
        P(ball(.09), BONE, [0, 1.95, .54]), P(new T.ConeGeometry(.1, .62, 5), k.trim, [.42, 2.2, -.2], [-.4, 0, -.6]),
        P(cyl(.11, .11, .04, 10), INK, [.13, 1.63, .345], Z), P(box(.44, .035, .03), INK, [0, 1.7, .35], [0, 0, -.32], { ink: 0 }), P(new T.TorusGeometry(.065, .02, 5, 10), GOLD, [-.38, 1.42, .04], [0, PI / 2, 0], { ink: 0 })];
    }, arm: t => [P(cyl(.14, .15, .38, 8), TEAM[t].main, [0, -.18, 0]), P(cyl(.165, .165, .1, 8), GOLD, [0, -.36, 0]), P(ball(.13), SKIN, [0, -.5, 0])],
    armL: t => [P(cyl(.14, .15, .38, 8), TEAM[t].main, [0, -.18, 0]), P(cyl(.165, .165, .1, 8), GOLD, [0, -.36, 0]), P(cyl(.1, .06, .14, 8), 0x3a3a42, [0, -.47, 0]), P(new T.TorusGeometry(.1, .032, 6, 12, PI * 1.4), STEEL, [0, -.63, .03], [0, PI / 2, -PI * .9])],
    leg: t => SKINS.pirate.leg(t), legR: () => [P(cyl(.16, .15, .3, 8), 0x4b5568, [0, -.12, 0]), P(cyl(.15, .13, .08, 8), GOLD, [0, -.28, 0]), P(cyl(.075, .05, .32, 7), WOOD, [0, -.44, 0])] },
  mod: { name: 'King Boomer', // a made-up army king: dark glasses, a huge grey moustache, a crown on a tank helmet, a cape and a belt of shells
    body(t) {
      const k = TEAM[t], coat = t === 'us' ? 0x4d5b34 : 0x46536a, dark = t === 'us' ? 0x38432a : 0x2f394c, hair = 0xc9c6bf, black = 0x17171d; return [headBall(0xd9945f),
        P(cyl(.4, .5, .74, 12), coat, [0, .92, 0], [0, 0, 0], { s: [1.14, 1, .92] }), P(cyl(.5, .53, .22, 12), dark, [0, .53, 0], [0, 0, 0], { s: [1.06, 1, .9] }), P(cyl(.48, .49, .11, 12), 0x2a1d18, [0, .68, 0], [0, 0, 0], { s: [1.12, 1, .93] }), P(cyl(.12, .12, .07, 6), GOLD, [0, .68, .46], Z),
        ...[0, 1, 2, 3, 4, 5, 6].map(i => P(cyl(.05, .05, .2, 7), i % 2 ? GOLD : 0xe0a02c, [.36 - i * .12, 1.24 - i * .085, .37 + Math.sin(i * .5) * .05], [0, 0, -.6], { ink: .015 })), ...[-1, 1].flatMap(s => [P(cyl(.24, .28, .1, 10), GOLD, [s * .46, 1.27, 0], [0, 0, -s * .2]), ...[-.14, 0, .14].map(z => P(cyl(.035, .035, .16, 5), GOLD, [s * .62, 1.15, z], [0, 0, 0], { ink: 0 }))]),
        P(box(1.02, 1.2, .08), k.main, [0, .68, -.42], [.16, 0, 0]), P(box(1.06, .12, .12), GOLD, [0, .1, -.52]), P(cyl(.35, .42, .16, 12), k.dark, [0, 1.27, -.05]), P(ball(.09), GOLD, [-.22, 1.08, .4]), P(cyl(.11, .11, .04, 5), k.main, [-.22, .94, .43], Z),
        P(box(.72, .15, .1), black, [0, 1.64, .33]), P(ball(.13), black, [.16, 1.61, .33], [0, 0, 0], { s: [1.15, .85, .5] }), P(ball(.13), black, [-.16, 1.61, .33], [0, 0, 0], { s: [1.15, .85, .5] }), ...[-1, 1].map(s => P(box(.09, .025, .02), 0xffffff, [s * .16 + .04, 1.65, .405], [0, 0, .6], { ink: 0 })), P(ball(.075), 0xc87f4c, [0, 1.52, .38]),
        P(ball(.15), hair, [.17, 1.42, .34], [0, 0, -.35], { s: [1.6, .7, .6] }), P(ball(.15), hair, [-.17, 1.42, .34], [0, 0, .35], { s: [1.6, .7, .6] }), P(new T.ConeGeometry(.075, .24, 7), hair, [.42, 1.49, .3], [0, 0, -.9]), P(new T.ConeGeometry(.075, .24, 7), hair, [-.42, 1.49, .3], [0, 0, .9]), P(box(.16, .03, .04), 0x7a1f1a, [0, 1.33, .31], [0, 0, 0], { ink: 0 }), P(ball(.36, 12, 8), hair, [0, 1.55, -.12], [0, 0, 0], { s: [1.04, .8, .8] }),
        P(dome(.45), dark, [0, 1.74, -.02]), P(cyl(.47, .47, .1, 16), k.main, [0, 1.77, -.02]), P(ball(.13), dark, [.43, 1.62, -.02], [0, 0, 0], { s: [.6, 1.3, 1] }), P(ball(.13), dark, [-.43, 1.62, -.02], [0, 0, 0], { s: [.6, 1.3, 1] }), ...crown(2.16, .31, GOLD, 0x4fd86a, 7)];
    }, arm: t => [P(cyl(.15, .13, .38, 8), t === 'us' ? 0x4d5b34 : 0x46536a, [0, -.18, 0]), P(cyl(.155, .155, .09, 8), GOLD, [0, -.35, 0]), P(ball(.15), 0x2a2a32, [0, -.5, 0])], leg: t => [P(cyl(.16, .14, .38, 8), t === 'us' ? 0x38432a : 0x2f394c, [0, -.18, 0]), P(cyl(.155, .16, .24, 8), 0x1b1b20, [0, -.4, 0]), P(cyl(.165, .165, .05, 8), GOLD, [0, -.28, 0]), P(ball(.16), 0x1b1b20, [0, -.49, .08], [0, 0, 0], { s: [.95, .68, 1.45] })] },
  robot: { name: 'King Gigabolt', // golden steel, a glowing heart, a crown of light and a cape
    body(t) {
      const k = TEAM[t], g = GLOW[t]; return [P(cyl(.48, .32, .58, 8), GOLD, [0, 1, 0], [0, PI / 8, 0], { s: [1.1, 1, .85], flat: 1 }), P(cyl(.2, .2, .2, 10), DARK, [0, .7, 0]), P(cyl(.32, .46, .28, 8), k.main, [0, .56, 0], [0, PI / 8, 0], { s: [1, 1, .84], flat: 1 }), P(box(.6, .36, .14), STEEL, [0, 1.08, .33]), P(cyl(.16, .16, .07, 16), 0xffffff, [0, 1.08, .4], Z), P(cyl(.12, .12, .08, 16), g, [0, 1.08, .41], Z, { ink: 0 }),
        ...[-1, 1].flatMap(s => [P(ball(.27), k.main, [s * .5, 1.22, 0]), P(new T.ConeGeometry(.1, .4, 5), GOLD, [s * .6, 1.5, 0], [0, 0, -s * .5]), P(box(.2, .12, .04), g, [s * .15, 1.66, .455], [0, 0, s * .22], { ink: 0 }), P(cyl(.12, .12, .14, 10), g, [s * .43, 1.64, 0], X)]), P(cyl(.14, .14, .14, 8), DARK, [0, 1.3, 0]),
        P(box(.96, 1.15, .07), k.main, [0, .72, -.42], [.13, 0, 0]), P(box(1, .1, .1), GOLD, [0, .17, -.5]), P(box(.9, .14, .2), GOLD, [0, 1.28, -.33]),
        P(ball(.44, 16, 12), GOLD, [0, 1.64, 0], [0, 0, 0], { s: [1, .9, .95] }), P(box(.66, .26, .26), DARK, [0, 1.65, .32]), ...[-.12, -.04, .04, .12].map(x => P(box(.045, .1, .04), DARK, [x, 1.4, .4], [0, 0, 0], { ink: 0 })),
        P(cyl(.36, .34, .16, 8), STEEL, [0, 2.02, 0], [0, PI / 8, 0], { flat: 1 }), ...around(6, (s, c) => P(new T.ConeGeometry(.085, .46, 4), g, [s * .31, 2.3, c * .31]))];
    }, arm: t => [P(cyl(.12, .11, .26, 8), GOLD, [0, -.14, 0]), P(ball(.11), DARK, [0, -.28, 0]), P(cyl(.14, .16, .22, 8), TEAM[t].main, [0, -.38, 0]), P(ball(.14), STEEL, [0, -.53, 0])], leg: t => [P(cyl(.13, .11, .26, 8), GOLD, [0, -.12, 0]), P(ball(.12), DARK, [0, -.26, 0]), P(cyl(.13, .19, .2, 8), TEAM[t].main, [0, -.38, 0]), P(box(.28, .14, .44), GOLD, [0, -.51, .07])] },
};

const isAge = a => typeof a === 'string' && Object.hasOwn(AGES, a);
const weaponOf = look => look === 'mod' ? cached('m16', m16Parts) : look === 'old' || !SKINS[look] ? cached('sword', swordParts) : look === 'robot' ? cached('robotm16us', () => laserParts('us')) : cached(look + 'swordus', () => SKINS[look].sword('us'));

// ---------- what flies through the air ----------
const laserMat = { us: new T.MeshBasicMaterial({ color: 0xff4a3a }), them: new T.MeshBasicMaterial({ color: 0x4fe0ff }) }, flyG = {
  rock: () => merge([P(ball(.32, 7, 5), ROCK, [0, 0, 0], [0, 0, 0], { flat: 1 })]), spear: () => merge([P(cyl(.03, .03, 1.7, 5), WOOD, [0, 0, 0], Z), P(new T.ConeGeometry(.08, .28, 4), ROCK, [0, 0, .95], Z, { s: [1, 1, .5] })], .012), lead: () => merge([P(ball(.09), 0x3a3c44)], .012),
  plasmaus: () => merge([P(ball(.32), GLOW.us), P(ball(.36), 0xffffff, [0, 0, 0], [0, 0, 0], { s: [.6, .6, 1.15] })]), plasmathem: () => merge([P(ball(.32), GLOW.them), P(ball(.36), 0xffffff, [0, 0, 0], [0, 0, 0], { s: [.6, .6, 1.15] })]) };
function flying(kind, src) { // the picture of a shot, or nothing for the usual one
  const n = src?.look; const k = n === 'cave' ? { ball: 'rock', arrow: 'spear' }[kind] : n === 'pirate' ? { arrow: 'lead' }[kind] : n === 'robot' ? { shell: 'plasma' + src.team }[kind] : null; return k ? meshOf(cache['fly' + k] ||= flyG[k]()) : null;
}

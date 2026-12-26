/* FRACTURA 3D — what the smith wears and carries. Every armour and every weapon has a shape of its own, not only a colour of its own.
   Fine voxels, half the size of the body's. Nothing stands higher than a little above the hood or wider than the arms can hide, so the fight stays in view.
   An armour gets the parts of the body and dresses them. It may give back live(t): a small movement, worked out from the time. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, F = 0.0525, GOLD = [0xe0a93a, 0xf0bf52], DK = [0x20242b, 0x292e36], hash = FW.hash, put = (p, fn, s) => FW.actors.part(p, s || F, fn, -0.5, -0.5, -0.5), lit = (k) => ({ glow: k || 0.85 }), sides = [-1, 1];

  // ---- shapes ----
  // Half an egg, open below: shoulders. The lowest row is its rim.
  const dome = (v, cx, cy, cz, rx, ry, rz, pal, rim) => { for (let x = -rx; x <= rx; x++) for (let y = 0; y <= ry; y++) for (let z = -rz; z <= rz; z++) { const q = (x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 + (z / (rz + 0.4)) ** 2, r = (x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2; if (q <= 1 && r > 0.42) v.set(cx + x, cy + y, cz + z, y === 0 && rim ? rim : typeof pal === "function" ? pal(x, y, z) : pal); } };
  // A cap over the hood. It leaves the face, the glowing eyes and the back of the hood free.
  const cap = (v, pal, rim, low) => { const R = [6.6, 5.4, 3.6]; for (let y = low; y <= 15; y++) { const r = y <= 12 ? 7 : R[y - 13]; for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const e = Math.max(Math.abs(x), Math.abs(z)), d = Math.abs(x) + Math.abs(z), one = y === low ? 1 : 0; if (e > r + one || d > r * 1.72 + one * 1.4) continue; if (y < 13 && e < 6 && d < 10) continue; v.set(x, y, z, one ? rim : pal); } } };
  const cheeks = (v, pal, rim) => sides.forEach((k) => { v.box(k * 7, 2, -6, k * 7, 9, -2, pal).box(k * 6, 2, -7, k * 6, 9, -7, pal).box(k * 5, 2, -7, k * 5, 3, -7, pal).box(k * 7, 1, -6, k * 7, 1, -2, rim); });
  const greaves = (p, pal, rim) => [p.legL, p.legR].forEach((l) => put(l, (v) => { v.box(-3, -13, -4, 3, -7, -4, pal).box(-2, -13, -5, 2, -8, -5, pal).box(-3, -6, -4, 3, -5, -4, rim).box(-2, -7, -5, 2, -5, -5, rim).box(-1, -4, -4, 1, -4, -4, rim); }));
  const bracers = (p, pal, rim) => put(p.armL, (v) => { v.box(-4, -13, -4, 4, -8, 4, pal, { skip: (x, y, z) => Math.abs(x) < 4 && Math.abs(z) < 4 }).box(-4, -8, -4, 4, -8, 4, rim, { skip: (x, y, z) => Math.abs(x) < 4 && Math.abs(z) < 4 }); });
  const arms = (p, fn) => sides.forEach((k) => put(k < 0 ? p.armL : p.armR, (v) => fn(v, k)));
  // A line of voxels through points in the (x, y) or any other plane.
  const run = (v, pts, c, o) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, ...a.map((q, j) => Math.abs(b[j] - q))); for (let t = 0; t <= n; t++) v.set(...a.map((q, j) => Math.round(q + ((b[j] - q) * t) / n)), c, o); } };
  const cog = (v, r, teeth, pal, hub) => { for (let y = -r - 2; y <= r + 2; y++) for (let z = -r - 2; z <= r + 2; z++) { const d = Math.hypot(y, z), a = (Math.atan2(y, z) / 6.2832) * teeth, tooth = Math.abs(a - Math.round(a)) < 0.27; if (d > r + (tooth ? 1.7 : 0.2)) continue; if (d > 1.7 && d < r - 1.6 && Math.abs(((a * 4) / teeth) - Math.round((a * 4) / teeth)) > 0.12) continue; v.box(0, y, z, 1, y, z, d <= 1.7 ? hub : pal, d <= 1.7 ? lit(0.9) : undefined); } };

  // ---- armour ----
  const ARMOUR = {
    // An apron with a pocket and a belt of tools.
    cloth(p) { const A = [0x6b4a30, 0x77543a, 0x5e402a]; put(p.body, (v) => { v.box(-5, -1, -6, 5, 11, -6, A).box(-5, -1, -7, 5, -1, -7, 0x8d6846).box(-3, 3, -7, 3, 6, -7, 0x8d6846).box(-2, 4, -7, 2, 6, -7, A).box(-4, 12, -6, -4, 14, -6, A).box(4, 12, -6, 4, 14, -6, A).box(-1, 6, -8, -1, 9, -8, 0xaab2bd).box(1, 6, -8, 1, 8, -8, 0xd9a441); }); },
    // Overlapping flaps, a strap across the chest, studs.
    leather(p) {
      const A = [0x6a4a30, 0x785538, 0x5c3f29], B = [0x9a744a, 0xa8825a], S = 0xd9b06a;
      arms(p, (v, k) => { dome(v, k * 1, -3, 0, 6, 3, 7, A, B); dome(v, k * 1, -1, 0, 5, 3, 6, A, B); dome(v, k * 1, 1, 0, 4, 3, 5, A, B); [-4, 0, 4].forEach((z) => v.set(k * 7, -2, z, S)); });
      put(p.body, (v) => { for (let i = 0; i <= 12; i++) v.box(-6 + i, 13 - i, -7, -5 + i, 14 - i, -7, i % 4 === 2 ? S : B); v.box(-2, 7, -8, 1, 9, -8, GOLD).box(-1, 8, -8, 0, 8, -8, A); v.box(-7, 1, -6, 7, 2, -6, B).box(3, -3, -6, 6, 1, -7, A).box(3, 1, -7, 6, 1, -7, S); }); bracers(p, A, B); greaves(p, A, B);
    },
    // Fish scales, scallop shells on the shoulders, small fins and a pearl.
    chain(p) {
      const A = [0x3f7078, 0x4b828a, 0x35626a], B = [0x8fd0d0, 0xa8e2de], scale = (x, y) => (((x + 40 + ((y >> 1) & 1) * 2) % 4 === 0 || (y & 1) === 0) ? 0x7fbcc0 : A);
      put(p.body, (v) => { for (let x = -7; x <= 7; x++) for (let y = 0; y <= 11; y++) v.set(x, y, -6, scale(x, y)); v.ball(0, 10, -7, 1.4, 0xd8fff6, lit(0.7)); [[-3, 11], [-2, 8], [3, 11], [2, 8]].forEach(([x, y]) => v.set(x, y, -7, B)); });
      arms(p, (v, k) => { dome(v, k * 1, -3, 0, 6, 8, 7, (x, y, z) => { const a = Math.atan2(z, y + 1) * 5; return Math.abs(a - Math.round(a)) < 0.26 ? [0x5fb0b4, 0x6cbec0] : y > 6 ? [0x9cc8c2, 0xa8d2cc] : [0xcfe4da, 0xdceee4]; }, B); });
      put(p.head, (v) => { for (let z = -4; z <= 7; z++) { const h = 14 + Math.round(3.2 * Math.sin(((z + 5) / 12) * 3.1)); v.box(0, 13, z, 0, h, z, z % 2 ? B : A); } }); bracers(p, A, B); greaves(p, A, B);
    },
    // A knight: a ridged breastplate, rounded shoulders in two layers, an open helmet with a crest.
    plate(p) {
      const A = [0x9ea5af, 0xb0b7c1, 0x8d949e], B = [0xc9d0d8, 0xd8dee5], R = [0xa82a2a, 0xbc3634];
      put(p.body, (v) => { for (let x = -7; x <= 7; x++) for (let y = 2; y <= 12; y++) if (Math.abs(x) < 7 || y > 4) v.box(x, y, -6 - (Math.abs(x) < 5 && y > 4 ? 1 : 0), x, y, -6, y === 2 ? GOLD : A); v.box(0, 3, -8, 0, 12, -8, B).box(-2, 9, -8, 2, 9, -8, GOLD).box(0, 6, -9, 0, 11, -9, GOLD).box(-5, 12, -7, 5, 13, -7, GOLD); });
      arms(p, (v, k) => { dome(v, k * 2, -3, 0, 5, 3, 6, A, GOLD); dome(v, k * 1, 0, 0, 6, 5, 7, A, GOLD); v.box(k * 1, 5, -5, k * 1, 5, 5, B); });
      put(p.head, (v) => { cap(v, A, GOLD, 9); cheeks(v, A, GOLD); v.box(0, 5, -8, 0, 13, -8, GOLD); for (let z = -6; z <= 8; z++) { const h = 15 + Math.round(3.4 * Math.sin(((z + 7) / 16) * 3.1)); v.box(0, 14, z, 0, h, z, R); } v.box(0, 7, 8, 0, 15, 8, R).box(0, 8, 9, 0, 14, 9, R); }); bracers(p, A, GOLD); greaves(p, A, GOLD);
    },
    // Bones of a giant: ribs over a red heart, a horned skull for each shoulder.
    titan(p) {
      const A = [0xd8ccaa, 0xe6dbbc, 0xc8bb98], D = [0x3a2a28, 0x453230], E = 0xe0182c;
      put(p.body, (v) => { v.box(-7, 1, -6, 7, 12, -6, D); [3, 6, 9].forEach((y) => { for (let x = 1; x <= 7; x++) sides.forEach((k) => v.box(k * x, y + Math.round(x * 0.35) - 1, -7, k * x, y + Math.round(x * 0.35), -7, A)); }); v.box(0, 1, -7, 0, 12, -7, A).ball(0, 7, -7, 1.7, E, lit(0.9)); });
      arms(p, (v, k) => { dome(v, k * 2, 0, 0, 6, 6, 6, A); v.box(k * 2 - 2, -2, -7, k * 2 + 2, -1, -4, A).box(k * 2 - 3, 1, -6, k * 2 + 3, 4, -6, A); [-2, 2].forEach((x) => v.box(k * 2 + x - (x > 0 ? 0 : 1), 2, -7, k * 2 + x + (x > 0 ? 1 : 0), 3, -7, E, lit(0.9))); v.set(k * 2, 0, -7, D); [-1, 1].forEach((x) => v.box(k * 2 + x, -3, -7, k * 2 + x, -3, -7, 0xfff6e0)); [0, 1].forEach((q) => { run(v, [[k * 7, 2 + q, q], [k * 10, 4 + q, q], [k * 11, 8, 1]], A); }); v.box(k * 11, 9, 1, k * 11, 10, 1, 0xfff6e0); });
      put(p.head, (v) => { cap(v, A, D, 10); v.box(-7, 10, -8, 7, 12, -8, A).box(-5, 9, -8, -3, 9, -8, A).box(3, 9, -8, 5, 9, -8, A).box(-1, 11, -9, 1, 12, -9, E, lit(0.8)); sides.forEach((k) => { run(v, [[k * 7, 11, -2], [k * 11, 12, -3], [k * 12, 16, -4]], A); run(v, [[k * 7, 12, -2], [k * 10, 13, -3], [k * 11, 16, -4]], A); run(v, [[k * 7, 11, -1], [k * 11, 12, -2], [k * 12, 14, -3]], A); v.box(k * 12, 17, -4, k * 12, 18, -4, 0xfff6e0); }); }); bracers(p, A, D); greaves(p, A, D);
    },
    // Brass and gears. The gears turn.
    clock(p) {
      const A = [0xb07c34, 0xc48f44, 0x9c6c2a], B = [0xeac06a, 0xf4d084], D = [0x3a2c22, 0x46362a], E = 0x7fe6ff, spin = [];
      put(p.body, (v) => { v.box(-7, 1, -6, 7, 12, -6, A).box(-7, 1, -7, 7, 1, -7, B).box(-7, 12, -7, 7, 12, -7, B); for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const d = Math.hypot(x, y); if (d <= 5.2) v.set(x, 7 + y, -7, d > 3.9 ? B : D); if (d <= 1.6) v.set(x, 7 + y, -8, E, lit(0.9)); } [[-6, 3], [6, 3], [-6, 10], [6, 10]].forEach(([x, y]) => v.set(x, y, -7, B)); });
      const hand = FW.actors.grp(p.body, 0, 7 * F, -8 * F); put(hand, (v) => v.box(0, 0, 0, 0, 3, 0, 0xfff4d0, lit(0.5))); 
      arms(p, (v, k) => { dome(v, k * 1, -1, 0, 5, 5, 6, A, B); dome(v, k * 2, -3, 0, 4, 2, 5, D, B); });
      sides.forEach((k) => { const w = FW.actors.grp(k < 0 ? p.armL : p.armR, k * 7.5 * F, 1.5 * F, 0); put(w, (v) => cog(v, 5, 8, B, E)); spin.push([w, k]); });
      put(p.head, (v) => { cap(v, A, B, 10); for (let a = 0; a < 40; a++) { const t = (a / 40) * 6.283; v.set(3 + Math.round(Math.cos(t) * 3), 7 + Math.round(Math.sin(t) * 3), -8, B); } v.box(6, 7, -8, 7, 8, -8, B).box(-1, 15, -4, 1, 16, 6, B).box(-1, 13, 7, 1, 15, 7, B); sides.forEach((k) => v.box(k * 8, 9, -1, k * 8, 12, 2, B).box(k * 9, 10, 0, k * 9, 11, 1, E, lit(0.8))); }); bracers(p, A, B); greaves(p, A, B);
      return (t) => { spin.forEach(([w, k]) => (w.rotation.x = t * 0.9 * k)); hand.rotation.z = -t * 1.1; };
    },
    // Storm steel: swept wings for shoulders, a bolt down the chest, a winged helmet. Now and then a small spark climbs a shoulder.
    thunder(p) {
      const A = [0x22355a, 0x2b4270, 0x1b2a48], B = [0x47689c, 0x5478b0], Y = [0xffc93c, 0xffd95e], E = 0x9fe8ff;
      put(p.body, (v) => {
        for (let y = 0; y <= 13; y++) { const w = y > 7 ? 7 : 5 + (y >> 2); for (let x = -w; x <= w; x++) { v.set(x, y, -6, A); if (Math.abs(x) < w - 1 && y > 3) v.set(x, y, -7, Math.abs(x) + (13 - y) * 0.5 > 5.2 ? B : A); } v.set(-w, y, -7, Y).set(w, y, -7, Y); }
        run(v, [[-5, 13, -7], [0, 11, -7], [5, 13, -7]], Y); run(v, [[2, 10, -8], [-1, 6, -8], [2, 6, -8], [-1, 1, -8]], E, lit(0.95)); run(v, [[1, 10, -8], [-2, 6, -8]], E, lit(0.95)); run(v, [[1, 6, -8], [-2, 1, -8]], 0xffffff, lit(0.7));
        sides.forEach((k) => { for (let i = 0; i < 3; i++) v.box(k * (4 + i), -5 + i, -6, k * (6 + i), 0, -6 + i, A).box(k * (4 + i), -6 + i, -6, k * (6 + i), -6 + i, -6 + i, Y); });
      });
      // Three plates of steel on each shoulder, one behind the other, swept up and back like a wing.
      arms(p, (v, k) => {
        dome(v, k * 1, -3, 0, 6, 6, 7, (x, y, z) => (z === 0 && y > 3 ? Y : A), Y);
        [[-2, 7, -3, 0.3, 0.3], [0, 8, 1, 0.6, 0.55], [2, 9, 4, 0.95, 0.8]].forEach(([y0, n, z0, up, back], i) => { for (let j = 0; j <= n * 2; j++) { const q = j / 2, x = Math.round(4 + q * 0.6), y = Math.round(y0 + 3 + q * up), z = Math.round(z0 + q * back), h = Math.round((6 + i) * Math.pow(1 - q / n, 0.7)); v.box(k * x, y - h, z, k * x, y, z + 1, h > 1 && i ? B : A).box(k * x, y, z, k * x, y, z + 1, Y); if (i && h > 2) v.box(k * (x + 1), y - 2, z, k * (x + 1), y - 2, z + 1, E, lit(0.75)); } });
      });
      put(p.head, (v) => { cap(v, A, Y, 9); cheeks(v, A, Y); v.box(-7, 9, -8, 7, 9, -8, Y).box(-2, 10, -8, 2, 12, -8, Y).box(-1, 8, -8, 1, 8, -8, Y).box(0, 10, -9, 1, 13, -9, E, lit(0.95)).box(-1, 9, -9, 0, 10, -9, E, lit(0.95)); sides.forEach((k) => { [[13, 11], [11, 9], [9, 6]].forEach(([y, n], i) => { for (let j = 0; j < n; j++) { const q = y - 2 + Math.round(j * 0.6); v.box(k * (8 + (j > 5 ? 1 : 0)), q, -4 + i + j, k * (8 + (j > 5 ? 1 : 0)), q + (j < n - 2 ? 1 : 0), -4 + i + j, j < 1 ? Y : [0xdfe8f4, 0xf2f7fd]); } }); v.box(k * 8, 9, -5, k * 8, 13, -4, Y); }); });
      bracers(p, A, Y); greaves(p, A, Y); put(p.armL, (v) => v.box(-5, -11, -2, -5, -10, 2, E, lit(0.8)));
      // The sparks fade in and out slowly enough that nothing flashes.
      const sparks = sides.map((k) => { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: new T.Color(1.3, 2.9, 4), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })), v = new FW.Vox(0.03); run(v, [[0, -3, 0], [k * 4, 1, 3], [k * 2, 5, 5], [k * 8, 9, 8], [k * 6, 13, 10], [k * 10, 18, 14]], 0xffffff); m.geometry = v.geometry(-0.5, -0.5, -0.5); m.position.set(k * 0.3, 0.12, 0); (k < 0 ? p.armL : p.armR).add(m); return m; });
      return (t) => sparks.forEach((m, i) => { const a = (t * 0.42 + i * 0.5) % 1; m.material.opacity = a < 0.22 ? Math.sin((a / 0.22) * Math.PI) * 0.9 : 0; m.visible = a < 0.22; m.rotation.y = Math.floor(t * 0.42 + i * 0.5) * 2.1; });
    },
    // Mirror mail: plates cut like a jewel, each facet a different grey, and a fan of broken glass on each shoulder. Two loose pieces float behind.
    mirror(p) {
      const D = [0x4a3a58, 0x564466, 0x3e304a], R = [0xd8957e, 0xeab09a], M = [[0xdfe8fa, 0xeef4ff], [0xa9b8d8, 0xb8c6e2], [0x7787ae, 0x8596bc], [0xc6b4dc, 0xd4c4e8]], facet = (u, w) => M[(Math.floor((u + w + 40) / 4) + Math.floor((u - w + 40) / 4) * 2) & 3], E = 0xffa8e8;
      put(p.body, (v) => {
        for (let y = 0; y <= 13; y++) { const w = y > 7 ? 7 : 5 + (y >> 2); for (let x = -w; x <= w; x++) { v.set(x, y, -6, D); const q = Math.abs(x) + Math.abs(y - 8) * 0.8; if (Math.abs(x) < w && y > 1) v.set(x, y, -7, facet(x, y)); if (q < 4.6) v.set(x, y, -8, q > 3.4 ? R : facet(x + 2, y)); } } v.box(0, 7, -9, 0, 9, -9, E, lit(0.9)).box(-1, 8, -9, 1, 8, -9, E, lit(0.9)); v.box(-7, 0, -7, 7, 1, -7, R);
        sides.forEach((k) => { for (let i = 0; i < 3; i++) { v.box(k * (1 + i * 2), -6 + i, -6, k * (2 + i * 2), -1, -6, M[(i + 1) & 3]).box(k * (1 + i * 2), -7 + i, -6, k * (2 + i * 2), -7 + i, -6, R); } });
      });
      arms(p, (v, k) => {
        dome(v, k * 1, -3, 0, 6, 6, 7, (x, y, z) => facet(z + x, y), R);
        [[4, 9, -4, 0.35], [6, 12, 0, 0.55], [5, 10, 4, 0.75]].forEach(([x0, n, z0, out], i) => { for (let j = 0; j <= n; j++) { const w = j < 3 ? 1 + (j >> 1) : Math.round((1 - (j - 3) / (n - 2)) * 2), x = Math.round(x0 + j * out * 0.55); for (let b = -w; b <= w; b++) v.set(k * x, j + 1, z0 + b, Math.abs(b) === w && w ? (i === 1 ? E : 0xffffff) : M[(i + (j >> 2)) & 3], Math.abs(b) === w && w ? lit(i === 1 ? 0.6 : 0.3) : undefined); } });
      });
      put(p.head, (v) => { cap(v, (M[1]), R, 9); cheeks(v, M[2], R); for (let y = 10; y <= 15; y++) { const r = y <= 12 ? 7 : [6, 5, 3][y - 13]; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (v.has(x, y, z)) v.set(x, y, z, facet(x + z, y * 2)); } v.box(-7, 9, -8, 7, 9, -8, R); [[0, 7], [-3, 5], [3, 5], [-6, 3], [6, 3]].forEach(([x, h]) => { for (let j = 0; j < h; j++) v.box(x, 10 + j, -8 + (j >> 2), x + (j < h - 3 && x === 0 ? 1 : 0), 10 + j, -8 + (j >> 2), j > h - 3 ? 0xffffff : M[(x + 6) & 3], j > h - 3 ? lit(0.4) : undefined); }); v.box(0, 10, -9, 1, 11, -9, E, lit(0.95)); });
      bracers(p, M[1], R); greaves(p, M[1], R);
      const loose = sides.map((k) => { const o = new T.Group(); o.position.set(k * 0.46, 0.98, 0.42); p.body.add(o); FW.actors.part(o, F, (v) => { for (let y = -5; y <= 6; y++) { const w = y < 0 ? Math.round((1 + y / 6) * 2) : Math.round((1 - y / 7) * 2); for (let x = -w; x <= w; x++) v.set(x, y, 0, Math.abs(x) === w ? 0xffffff : M[(x + y + 8) & 3], Math.abs(x) === w ? lit(0.45) : undefined); } }, -0.5, -0.5, -0.5); return [o, k]; });
      return (t) => loose.forEach(([o, k]) => { o.position.y = 0.98 + Math.sin(t * 1.3 + k) * 0.05; o.rotation.set(0.25, k * 0.5 + Math.sin(t * 0.8 + k) * 0.35, k * -0.35); });
    },
    // Seraph plate: ivory and gold, a sun on the chest, three rows of feathers on each shoulder, and a halo that hangs behind the hood by itself.
    seraph(p) {
      const D = [0x8e7040, 0x9c7e4c, 0x7e6236], I = [0xe9e0cc, 0xf4ecda, 0xddd3bd], Y = [0xe3aa36, 0xf4c050], B = [0x34489c, 0x3e54ac], E = 0xffe9a0;
      put(p.body, (v) => {
        for (let y = 0; y <= 13; y++) { const w = y > 7 ? 7 : 5 + (y >> 2); for (let x = -w; x <= w; x++) { v.set(x, y, -6, D); if (Math.abs(x) < w && y > 1) { const r = Math.hypot(x, y - 8), t = Math.atan2(y - 8, x), ray = Math.abs(((t / 6.283) * 12 + 12) % 1 - 0.5); v.set(x, y, -7, r < 7 && ray < 0.17 ? Y : I); if (r < 3) v.set(x, y, -8, r > 2.1 ? Y : E, r > 2.1 ? undefined : lit(0.9)); } } } v.box(-7, 0, -7, 7, 1, -7, Y);
        for (let y = -8; y < 0; y++) v.box(-2, y, -6, 2, y, -6, y === -8 ? Y : B).set(-2, y, -7, Y).set(2, y, -7, Y); v.box(0, -5, -7, 0, -3, -7, E, lit(0.7)); sides.forEach((k) => { for (let i = 0; i < 2; i++) v.box(k * (3 + i * 2), -4 + i, -6, k * (4 + i * 2), -1, -6, I).box(k * (3 + i * 2), -5 + i, -6, k * (4 + i * 2), -5 + i, -6, Y); });
      });
      arms(p, (v, k) => { dome(v, k * 1, -1, 0, 6, 5, 7, (x, y, z) => (z === 0 ? Y : I), Y); [[7, -2, 6], [8, -5, 5], [7, -8, 4]].forEach(([x, y, n], r) => { for (let z = -n; z <= n; z++) { const L = 3 + ((z + n) & 1 ? 0 : 1) - (Math.abs(z) > n - 1 ? 1 : 0); for (let j = 0; j < L; j++) v.set(k * x, y - j + 2, z, j === L - 1 ? Y : r === 1 ? [0xf8f2e4, 0xeee6d4] : I); } }); });
      put(p.head, (v) => { cap(v, I, Y, 9); cheeks(v, I, Y); v.box(-7, 9, -8, 7, 9, -8, Y); for (let j = 0; j < 7; j++) { const w = Math.max(0, 3 - Math.abs(j - 2)); v.box(-w, 9 + j, -8 + (j >> 2), w, 9 + j, -8 + (j >> 2), Y); } v.box(0, 10, -9, 0, 12, -9, E, lit(0.95)).box(-1, 11, -9, 1, 11, -9, E, lit(0.95)); sides.forEach((k) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 6 - i; j++) v.box(k * 8, 6 + i * 2 + (j >> 1), -3 + j + i, k * 8, 7 + i * 2 + (j >> 1), -3 + j + i, j === 5 - i ? Y : I); }); });
      bracers(p, I, Y); greaves(p, I, Y);
      const halo = new T.Group(); halo.position.set(0, 0.5, 0.5); p.head.add(halo); FW.actors.part(halo, F, (v) => { for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) { const r = Math.hypot(x, y), k = Math.abs(((Math.atan2(y, x) / 6.283) * 8 + 8.5) % 1 - 0.5); if (r > 7.4 && r < 9.2) v.set(x, y, 0, r < 8.3 ? E : 0xffc848, lit(0.8)); else if (r >= 9.2 && r < 10.8 && k < 0.07) v.set(x, y, 0, 0xffc848, lit(0.7)); } }, -0.5, -0.5, -0.5);
      return (t) => { halo.rotation.z = t * 0.35; halo.position.y = 0.5 + Math.sin(t * 1.6) * 0.02; };
    },
  };

  // ---- weapons ----
  // They point along −z. A blade is drawn slice by slice: at(t) gives [middle, half width], t from 0 at the hilt to 1 at the point.
  const LEATHER = [0x3a2a20, 0x4a372a], grip = (v, pal, end) => { for (let z = -1; z <= 6; z++) v.box(0, 0, z, 1, 1, z, (z >> 1) % 2 ? pal || LEATHER : [0x241a14, 0x2e221a]); v.box(-1, -1, 7, 2, 2, 8, end || GOLD); };
  const blade = (v, n, at, body, edge, o) => { o = o || {}; for (let i = 0; i <= n; i++) { const t = i / n, z = -4 - i, [m, w] = at(t, i); const a = Math.round(m - w), b = Math.round(m + w); for (let y = a; y <= b; y++) { const rim = y === a || y === b, one = o.single && y === (o.single > 0 ? a : b); if (rim && !one) { v.box(0, y, z, 1, y, z, edge, lit(o.edge || 0.85)); continue; } const c = typeof body === "function" ? body(t, y - m, w, i) : body, glow = Array.isArray(c) && c.lit; v.box(0, y, z, 1, y, z, glow ? c[0] : c, glow ? lit(c.lit) : undefined); if (Math.abs(y - m) < w * 0.5 && w > 1.4) v.box(-1, y, z, 2, y, z, glow ? c[0] : c, glow ? lit(c.lit) : undefined); } } };
  const hot = (hex, k) => Object.assign([hex], { lit: k || 0.8 });
  const WEAPON = {
    hammer(v, glow) { const M = [0x4a515c, 0x565e6a, 0x414853]; for (let z = -22; z <= 8; z++) v.box(0, 0, z, 1, 1, z, z > -2 ? ((z >> 1) % 2 ? LEATHER : [0x241a14, 0x2e221a]) : [0x6e4a2c, 0x7d5735]); v.box(-1, -1, 9, 2, 2, 11, GOLD); v.box(-4, -9, -30, 5, 10, -23, M, { skip: (x, y, z) => (y === -9 || y === 10) && (x < -2 || x > 3 || z < -28 || z > -25) }); [-6, 7].forEach((y) => v.box(-5, y - 1, -31, 6, y + 1, -22, GOLD, { skip: (x, _, z) => x > -5 && x < 6 && z > -31 && z < -22 })); v.box(-5, 0, -28, -5, 1, -25, glow, lit(0.9)).box(6, 0, -28, 6, 1, -25, glow, lit(0.9)).box(-1, -2, -31, 2, 3, -31, glow, lit(0.8)).box(-1, -1, -21, 2, 2, -20, GOLD); },
    // One curved edge and a hand guard.
    saber(v) { grip(v); blade(v, 30, (t) => [-5.5 * t * t + 1, t > 0.82 ? 2.4 * (1 - (t - 0.82) / 0.2) : 2.4], [0xa9b6c4, 0xc0ccd8, 0x98a5b3], 0x6fb8ff, { single: 1 }); v.box(-1, -3, -3, 2, 4, -2, GOLD); run(v, [[0, 4, -2], [0, 6, 1], [0, 6, 5], [0, 3, 8]], GOLD); run(v, [[1, 4, -2], [1, 6, 1], [1, 6, 5], [1, 3, 8]], GOLD); },
    // A waving blade with fire in its cracks.
    flame(v) { grip(v, [0x5a1c14, 0x6b241a]); blade(v, 34, (t) => [0.5 + Math.sin(t * 15) * 1.5 * (1 - t * 0.4), t > 0.86 ? 3.4 * (1 - (t - 0.86) / 0.16) : 3.4 - t * 0.7], (t, y, w, i) => (Math.abs(y - Math.sin(i * 0.9) * 0.9) < 0.6 ? hot(i % 5 ? 0xff8a2c : 0xffd27a) : [0x43201c, 0x552a22, 0x371a18]), 0xff6a1c); sides.forEach((k) => { run(v, [[0, 0, -2], [0, k * 5, -3], [0, k * 8, -6], [0, k * 7, -10]], [0x6b241a, 0x7d2e20]); run(v, [[1, 0, -2], [1, k * 5, -3], [1, k * 8, -6]], [0x6b241a, 0x7d2e20]); v.box(0, k * 7, -12, 0, k * 7, -11, 0xffb04a, lit(0.9)); }); v.ball(0, 0, -2, 1.8, 0xff8a2c, lit(0.8)); },
    // Forked lightning between two fangs.
    storm(v) { const zig = (i) => { const q = (i % 12) / 12; return (q < 0.66 ? q / 0.66 : (1 - q) / 0.34) * 5 - 2.2; }; grip(v, [0x27465a, 0x31566c]); blade(v, 34, (t, i) => [zig(i) * (1 - t * 0.35), t > 0.84 ? 2.6 * (1 - (t - 0.84) / 0.18) : 2.7], (t, y) => (Math.abs(y) < 0.6 ? hot(0xe8fbff, 0.7) : [0x3b6078, 0x4a748e, 0x31526a]), 0x5fdcff); [12, 24].forEach((i, n) => { const y = zig(i - 4) * 0.9, k = n ? -1 : 1; run(v, [[0, Math.round(y), -4 - i], [0, Math.round(y) + k * 4, -8 - i], [0, Math.round(y) + k * 5, -12 - i]], 0x9feaff, lit(0.85)); }); v.box(-1, -4, -3, 2, 5, -2, [0x31526a, 0x3b6078]); sides.forEach((k) => { run(v, [[0, k * 5, -2], [0, k * 7, -5], [0, k * 6, -10]], [0xe8e0c8, 0xf4ecd6]); run(v, [[1, k * 5, -2], [1, k * 7, -5], [1, k * 6, -8]], [0xe8e0c8, 0xf4ecd6]); }); },
    // A dark crescent with thorns, and an eye in the hilt.
    night(v) { const D = [0x231a3c, 0x2d224c, 0x1b1430]; grip(v, [0x2a1f48, 0x372a5c], [0x5b3f9c, 0x6a4cb0]); blade(v, 38, (t) => [2.5 - 9 * t * t + 2 * Math.sin(t * 3.1), t > 0.7 ? 3.7 * (1 - (t - 0.7) / 0.31) : 2.8 + t * 1.3], (t, y, w, i) => (hash(i >> 1, Math.round(y), 5) > 0.9 ? hot(0xb07cff, 0.8) : D), 0x9a5cff, { single: -1 }); [6, 14, 22].forEach((i) => { const t = i / 38, y = Math.round(2.5 - 9 * t * t + 2 * Math.sin(t * 3.1) + 2.8 + t * 1.3); run(v, [[0, y, -4 - i], [0, y + 3, -2 - i]], D); run(v, [[1, y, -4 - i], [1, y + 2, -3 - i]], D); }); sides.forEach((k) => { run(v, [[0, 0, -2], [0, k * 6, -1], [0, k * 9, -5]], D); run(v, [[1, 0, -2], [1, k * 6, -1], [1, k * 8, -4]], D); run(v, [[0, k * 4, -1], [0, k * 5, 3]], D); }); v.ball(0, 0, -2, 2, 0xc79aff, lit(0.95)).box(-2, 0, -4, -2, 0, -1, 0x120c20); },
    // A broad golden leaf rising out of a small sun.
    dawn(v) { grip(v, [0x8a5a20, 0x9c6a2a]); blade(v, 40, (t) => [0.5, t < 0.6 ? 2.6 + Math.sin((t / 0.6) * 1.57) * 2 : 4.6 * Math.pow(Math.max(0, 1 - (t - 0.6) / 0.4), 0.7)], (t, y) => (Math.abs(y) < 0.9 ? hot(0xfff6d0, 0.85) : Math.abs(y) < 1.9 ? [0xb8832c, 0xc9943a] : [0xf0c766, 0xffd980, 0xe2b652]), 0xffe9a0, { edge: 0.6 }); for (let y = -5; y <= 6; y++) for (let z = -8; z <= 3; z++) { const d = Math.hypot(y - 0.5, z + 2.5); if (d < 5.4) v.box(d > 3.6 ? -1 : -2, y, z, d > 3.6 ? 2 : 3, y, z, d > 3.6 ? GOLD : 0xffe08a, d > 3.6 ? undefined : lit(0.7)); } for (let a = 0; a < 8; a++) { const q = (a / 8) * 6.283 + 0.39; if (Math.cos(q) < -0.8) continue; run(v, [[0, Math.round(Math.sin(q) * 6 + 0.5), Math.round(Math.cos(q) * 6 - 2.5)], [0, Math.round(Math.sin(q) * 8 + 0.5), Math.round(Math.cos(q) * 8 - 2.5)]], GOLD); } },
    // Night sky in a blade: it brightens toward the point, and the last pieces float free.
    comet(v) { grip(v, [0x24346e, 0x2e4186], [0xbfe4ff, 0xe0f2ff]); blade(v, 36, (t) => [0.5, t < 0.12 ? 2.4 + t * 14 : 4.1 - t * 1.9], (t, y, w, i) => (hash(i, Math.round(y), 8) > 0.88 ? hot(0xffffff, 0.9) : t > 0.72 ? [0x9fd0ff, 0xb8deff] : t > 0.45 ? [0x4a6cc0, 0x5a7ed0] : [0x243472, 0x2e4188, 0x1d2a5e]), 0xbfe4ff); [[42, 1.6, 0], [46, 1.2, 2], [47, 0.8, -2]].forEach(([i, r, y]) => { for (let a = -2; a <= 2; a++) for (let b = -3; b <= 3; b++) if (Math.abs(a) + Math.abs(b) * 0.6 <= r) v.box(0, y + a, -i + b, 1, y + a, -i + b, 0xe8f6ff, lit(0.85)); }); for (let y = -8; y <= 9; y++) for (let z = -11; z <= 6; z++) { const a = Math.atan2(y - 0.5, z + 2.5), e = Math.hypot(y - 0.5, z + 2.5), r = 2.6 + 5.6 * Math.pow(Math.abs(Math.cos(a * 2.5 + 1.57 * 0)), 2.6); if (e <= r) v.box(e < 2.4 ? -2 : -1, y, z, e < 2.4 ? 3 : 2, y, z, e < 2.4 ? 0xffffff : [0x8fc4ff, 0xaad6ff], e < 2.4 ? lit(0.9) : undefined); } },
    // A splinter of clear crystal. White light goes in at the hilt, and the edge comes out in every colour.
    prism(v) { const HUE = [0xff5a6a, 0xff9a3c, 0xffe05a, 0x6aff8a, 0x5ad0ff, 0x8a7aff, 0xe07aff]; grip(v, [0x4a3a58, 0x564466], [0xd8957e, 0xeab09a]); const n = 39; for (let i = 0; i <= n; i++) { const t = i / n, z = -4 - i, w = t < 0.18 ? 2 + t * 12 : 4.2 * (1 - (t - 0.18) / 0.84), top = Math.round(0.5 + w), low = Math.round(0.5 - w * 0.72); for (let y = low; y <= top; y++) { const e = y === top || y === low; v.box(0, y, z, 1, y, z, e ? HUE[Math.min(6, Math.floor(t * 7))] : (y + (i >> 2)) % 5 === 0 ? 0xffffff : [0xc4d4f4, 0xd6e2fa, 0xb0c2e8], e ? lit(0.85) : (y + (i >> 2)) % 5 === 0 ? lit(0.5) : undefined); if (!e && Math.abs(y - 0.5) < w * 0.42) v.box(-1, y, z, 2, y, z, y > 0 ? [0xe4edff, 0xf2f7ff] : [0x9fb2dc, 0xafc0e6]); } }
      for (let k = 0; k < 3; k++) for (let i = 0; i <= 11; i++) { const a = -1.57 + k * 2.094, b = a + 2.094, q = i / 11, y = Math.round(0.5 + (Math.sin(a) * (1 - q) + Math.sin(b) * q) * 7), z = Math.round(-3 + (Math.cos(a) * (1 - q) + Math.cos(b) * q) * 7); v.box(-1, y, z, 2, y, z, [0xd8957e, 0xeab09a]); } v.box(-1, 0, -4, 2, 1, -2, 0xffffff, lit(0.95)); },
    // An ivory blade through a golden ring. The ring is only resting there.
    halo(v) { const I = [0xeee6d4, 0xf8f2e4, 0xe2d8c4], Y = [0xe3aa36, 0xf4c050]; grip(v, [0x34489c, 0x3e54ac], Y); const n = 40; for (let i = 0; i <= n; i++) { const t = i / n, z = -4 - i, w = t < 0.12 ? 2 : t < 0.62 ? 2.2 + Math.sin(((t - 0.12) / 0.5) * 3.14) * 1.4 : 2.4 * (1 - (t - 0.62) / 0.4), hi = Math.round(0.5 + w), lo = Math.round(0.5 - w); for (let y = lo; y <= hi; y++) { const e = y === hi || y === lo; v.box(0, y, z, 1, y, z, e ? 0xffcf5a : I, e ? lit(0.7) : undefined); if (!e && Math.abs(y - 0.5) < 1.2 && t < 0.8) v.box(-1, y, z, 2, y, z, i % 6 === 3 ? 0xfff0b0 : Y, i % 6 === 3 ? lit(0.95) : undefined); } }
      for (let y = -9; y <= 10; y++) for (let z = -10; z <= 10; z++) { const r = Math.hypot(y - 0.5, z), k = Math.abs(((Math.atan2(z, y - 0.5) / 6.283) * 8 + 8) % 1 - 0.5); if (r > 6.4 && r < 8.4) v.box(0, y, -13 + z, 1, y, -13 + z, r < 7.3 ? 0xfff0b0 : 0xffc848, lit(0.8)); else if (r >= 8.4 && r < 9.8 && k < 0.08) v.box(0, y, -13 + z, 1, y, -13 + z, Y); } sides.forEach((k) => { for (let i = 0; i < 6; i++) v.box(0, Math.round(0.5 + k * (2 + i)), -4 + Math.round(i * 0.7), 1, Math.round(0.5 + k * (2 + i)), -2 + Math.round(i * 0.9), i === 5 ? Y : I); }); v.box(-1, 0, -4, 2, 1, -2, Y); },
  };
  const fit = (list, id, or) => (Object.prototype.hasOwnProperty.call(list, id) ? list[id] : list[or]);
  FW.gear = { armour: (id, p) => fit(ARMOUR, id, "cloth")(p) || null, weapon: (id, p, glow) => put(p, (v) => fit(WEAPON, id, "hammer")(v, glow)), ARMOUR, WEAPON };
})(window);

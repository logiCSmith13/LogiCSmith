/* FRACTURA 3D — the smith, the Hollow, the Null Titan and things you can use. All voxels. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, { Vox, hash } = FW, C = FW.realm.C, solid = () => FW.gfx.solid;
  const grp = (p, x, y, z) => { const o = new T.Group(); o.position.set(x || 0, y || 0, z || 0); if (p) p.add(o); return o; };
  const part = (p, size, fn, ox, oy, oz) => { const v = new Vox(size); fn(v); const m = v.mesh(ox === undefined ? -0.5 : ox, oy || 0, oz === undefined ? -0.5 : oz, solid()); p.add(m); return m; };

  // Cosmetic cloaks. Coins only, never stats.
  const SKINS = [
    { id: "ember", name: "Ember", price: 0, cloak: 0x7d2320, glow: 0xff7a22 }, { id: "tide", name: "Tide", price: 60, cloak: 0x1d5560, glow: 0x4fd8ff }, { id: "coral", name: "Rose", price: 120, cloak: 0x8a3454, glow: 0xff6f9c },
    { id: "jade", name: "Moss", price: 200, cloak: 0x2e5a36, glow: 0x9dff6a }, { id: "gold", name: "Saint", price: 350, cloak: 0xb9a778, glow: 0xffc83d }, { id: "null", name: "Void", price: 500, cloak: 0x2a2145, glow: 0xb07cff },
  ];
  // What the smith wears and carries. Armour: plate colours, trim, shoulder size. Blades: length, two metals, edge glow.
  const WEAR = { cloth: [[0x4a505a, 0x545b66, 0x414750], 0x5e6672, 0], leather: [[0x5b4330, 0x67503a, 0x4f3a2a], 0x8a6a42, 0], chain: [[0x5c7078, 0x6b828a, 0x4f6168], 0x8fb0b8, 1], plate: [[0x8b8f96, 0x9da2aa, 0x7a7e86], 0xd9a441, 2], titan: [[0xb3aa92, 0xc6bda4, 0x9c947e], 0xff3b5c, 2] };
  const BLADE = { saber: [15, 1, [0x9aa7b4, 0xb3c0cc], 0x6fb8ff], flame: [17, 2, [0x4a2018, 0x5e2a1c], 0xff7a22], storm: [18, 1, [0x3b5568, 0x486a80], 0x6fe0ff], night: [20, 2, [0x1d1533, 0x2a1f48], 0x9a5cff] };
  function smith(skin, gear) {                                                // faces −z
    const K = SKINS.find((s) => s.id === skin) || SKINS[0], o = grp(), p = { o }, s = 0.105, wear = WEAR[(gear && gear.armour) || "cloth"], sword = BLADE[gear && gear.weapon], A = wear[0], big = wear[2], L = [0x3a2a20, 0x443226], cl = [K.cloak, K.cloak];
    p.hips = grp(o, 0, 0.78, 0); const leg = (x) => { const h = grp(o, x, 0.76, 0); part(h, s, (v) => v.box(-1, -7, -1, 1, -1, 1, L).box(-1, -4, -2, 1, -2, -2, A).box(-1, -7, -2, 1, -6, 1, A)); return h; }; p.legL = leg(-0.2); p.legR = leg(0.2);
    p.body = grp(o, 0, 0.74, 0); part(p.body, s, (v) => { v.box(-3, 0, -2, 3, 7, 2, A).box(-3, 0, -2, 3, 1, 2, L).box(-2, -2, -2, 2, -1, 2, cl).box(0, 1, -3, 0, 1, -3, C.gold).box(-1, 3, -3, 1, 6, -3, wear[1]).box(-4, 6, -2, 4, 8, 2, cl).box(-2, 3, -3, -2, 4, -3, C.gold); });
    if (big) part(p.body, s, (v) => [-1, 1].forEach((k) => { v.box(k * 4, 6, -2 - big, k * (5 + big), 8, 1 + big, A).box(k * 4, 8, -2 - big, k * (5 + big), 8, 1 + big, wear[1]); if (big > 1) v.box(k * 6, 9, 0, k * 6, 11, 0, wear[1]); }));
    p.head = grp(p.body, 0, 0.92, 0); part(p.head, s, (v) => { v.box(-3, 0, -3, 3, 6, 3, cl, { skip: (x, y, z) => (Math.abs(x) === 3 && Math.abs(z) === 3) || (y === 6 && (Math.abs(x) > 1 || z < -1)) }).cut(-2, 1, -3, 2, 4, -3).box(-2, 1, -2, 2, 4, -2, 0x15130f).box(-1, 6, 2, 1, 7, 4, cl).set(-1, 3, -2, K.glow, { glow: 0.9 }).set(1, 3, -2, K.glow, { glow: 0.9 }); });
    const arm = (x) => grp(p.body, x, 0.8, 0); p.armL = arm(-0.5); part(p.armL, s, (v) => v.box(-1, -6, -1, 1, 0, 1, L).box(-2, -1, -2, 1, 1, 2, A).box(-1, -7, -1, 1, -5, 1, A)); p.armR = arm(0.52); part(p.armR, s, (v) => v.box(-1, -4, -1, 1, 0, 1, L).box(-1, -1, -2, 2, 1, 2, A).box(-2, -8, -2, 2, -4, 2, A).box(-2, -5, -2, 2, -5, 2, K.glow, { glow: 0.55 }));
    p.hammer = grp(p.armR, 0, -0.68, 0); if (sword) part(p.hammer, s, (v) => { const [n, w, metal, glow] = sword; v.box(0, 0, 0, 0, 0, 4, L).set(0, 0, 5, C.gold).box(-1, -3, -1, 1, 3, -1, C.gold).box(0, -w, -n, 0, w, -2, metal, { skip: (x, y, z) => Math.abs(y) > (z + n) * 0.7 }).box(0, w, -n + 3, 0, w, -3, glow, { glow: 0.85 }); if (gear.weapon !== "saber") v.box(-1, 0, -n + 4, 1, 0, -3, glow, { glow: 0.6 }); }, -0.5, -0.5); else part(p.hammer, s, (v) => v.box(0, 0, -12, 0, 0, 5, C.wood).box(0, 0, 5, 0, 0, 6, C.gold).box(-2, -4, -15, 2, 4, -11, [0x3b4049, 0x464c57]).box(-2, -4, -14, 2, 4, -14, C.gold).box(-3, -1, -13, 3, 1, -13, K.glow, { glow: 0.8 }).box(0, -5, -13, 0, 5, -13, K.glow, { glow: 0.7 }), -0.5, -0.5);
    p.cloak = [0, 1, 2].map((i) => grp(i ? null : p.body, 0, i ? -0.42 : 0.84, i ? 0 : 0.26)); p.cloak[0].add(p.cloak[1]); p.cloak[1].add(p.cloak[2]); p.cloak.forEach((c, i) => part(c, s, (v) => v.box(-3 - (i > 0 ? 1 : 0), -4, 0, 3 + (i > 0 ? 1 : 0), 0, 0, cl, { skip: (x, y) => i === 2 && y < -2 && hash(x, 3, 1) > 0.5 })));
    const cm = new T.Color(K.glow).multiplyScalar(4); p.trail = new T.Mesh(new T.RingGeometry(0.9, 2.1, 20, 1, 0, 2.6), new T.MeshBasicMaterial({ color: cm, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); p.trail.rotation.x = -Math.PI / 2; p.trail.position.y = 0.95; o.add(p.trail); return p;
  }

  // A clay jar to smash, for fractions of a remainder.
  let jarG; function jar() { if (!jarG) { const v = new Vox(0.13), P = [0xd8d2c0, 0xe6e0cf, 0xc9c2ae]; [2.2, 3, 3.4, 3.4, 3, 2.2, 1.6].forEach((r, y) => v.ball(0, y, 0, r - 0.3, P, { sy: 0.05 })); v.ball(0, 7, 0, 2, 0x8c6a30, { sy: 0.05 }); for (let a = 0; a < 20; a++) v.set(Math.round(Math.cos(a) * 3.1), 3, Math.round(Math.sin(a) * 3.1), 0x5fe3d8, { glow: 0.35 }); jarG = v.geometry(-0.5, 0, -0.5); } const m = new T.Mesh(jarG, solid()); m.castShadow = true; const o = grp(); o.add(m); return o; }

  // Broken numbers in torn shrouds, facing +z: a walking 0, a crooked 7, a heavy 8.
  const foeG = {}, P0 = [0x6a5da0, 0x7768b4, 0x584c8a], P7 = [0x9a6c3a, 0xad7c46, 0x82592e], P8 = [0x9a4256, 0xae4e64, 0x7e3445];
  const ring = (v, cy, r, t, d, pal) => { for (let x = -Math.ceil(r); x <= r; x++) for (let y = -Math.ceil(r * 1.2); y <= r * 1.2; y++) { const q = Math.hypot(x, y * 0.82); if (q < r && q > r - t) v.box(x, y + cy, -d, x, y + cy, d, pal); } };
  function hollow(kind, mat) {
    if (!foeG[kind]) { const v = new Vox(kind === "eight" ? 0.155 : 0.13), eyes = (y, c, z) => v.box(-2, y, z, -1, y, z, c, { glow: 0.95 }).box(1, y, z, 2, y, z, c, { glow: 0.95 });
      if (kind === "zero") { ring(v, 10, 5.2, 2.5, 1, P0); eyes(14, 0xb07cff, 2); }
      if (kind === "seven") { v.box(-4, 11, -1, 4, 13, 1, P7).box(-4, 9, -1, -3, 10, 1, P7); for (let y = 0; y < 11; y++) { const x = Math.round(3 - (10 - y) * 0.5); v.box(x - 1, y, -1, x + 1, y, 1, P7); } eyes(12, 0xffa62e, 2); v.box(-3, 5, 0, 3, 5, 0, P7); }
      if (kind === "eight") { ring(v, 7, 6.4, 3, 2, P8); ring(v, 17, 4.8, 2.4, 2, P8); eyes(20, 0xff4a5e, 3); [-1, 1].forEach((s) => v.box(s * 6, 9, -1, s * 9, 11, 1, P8).box(s * 8, 3, -2, s * 10, 8, 2, P8)); }
      for (let x = -4; x <= 4; x++) for (let y = 0; y < 5 + (hash(x, 1, 1) > 0.5 ? 1 : 0); y++) if (kind !== "seven") v.set(x, 4 - y, 0, [0x2a2540, 0x332d4c], { sway: y / 5 }); foeG[kind] = v.geometry(-0.5, 0, -0.5); }
    const m = new T.Mesh(foeG[kind], mat || solid()); m.castShadow = true; const o = grp(); o.add(m); return o;
  }
  let oreG; function ore() {
    if (!oreG) { const v = new Vox(0.14); v.ball(0, 0, 0, 3.4, C.dark, { sy: 0.6 }); [[0, 0, 9], [2, 1, 6], [-2, 1, 5], [1, -2, 6], [-1, -2, 4]].forEach(([x, z, h]) => { for (let y = 1; y < h; y++) v.box(x, y, z, x + (y < h - 2 ? 1 : 0), y, z, [0xff7a22, 0xff9a3d], { glow: 0.42 }); }); oreG = v.geometry(-0.5, 0, -0.5); }
    const m = new T.Mesh(oreG, solid()); m.castShadow = true; const o = grp(); o.add(m); return o;
  }
  let urnG; function urn(i) {
    if (!urnG) urnG = [0, 1].map((k) => { const v = new Vox(0.12), P = k ? [0x6b4a35, 0x5d3f2c] : [0x4c5a62, 0x425058]; [2, 3, 4, 4, 3, 2, 2, 3].forEach((r, y) => v.ball(0, y, 0, r - 0.4, P, { sy: 0.05 })); for (let a = 0; a < 6; a++) v.set(Math.round(Math.cos(a) * 3.4), 3, Math.round(Math.sin(a) * 3.4), C.gold); return v.geometry(-0.5, 0, -0.5); });
    const m = new T.Mesh(urnG[i % 2], solid()); m.castShadow = true; const o = grp(); o.add(m); return o;
  }
  // A relic floats over a pale stone, under a teal light you can see from anywhere in the court.
  function relic() {
    const o = grp(), gem = grp(o, 0, 1.75, 0), G = FW.gfx, fx = (geo, frag) => { const m = new T.Mesh(geo, G.fxMat(frag)); m.layers.set(1); o.add(m); return m; };
    part(o, 0.15, (v) => v.box(-4, 0, -4, 4, 1, 4, 0xa9b4b8).box(-3, 2, -3, 3, 2, 3, 0x7f8b92).box(-2, 3, -2, 2, 5, 2, 0xa9b4b8).box(-3, 6, -3, 3, 6, 3, C.gold).box(-4, 1, 0, -4, 1, 0, 0x5fe3d8, { glow: 0.9 }).box(4, 1, 0, 4, 1, 0, 0x5fe3d8, { glow: 0.9 }).box(0, 1, 4, 0, 1, 4, 0x5fe3d8, { glow: 0.9 }));
    part(gem, 0.13, (v) => { for (let y = -5; y <= 5; y++) { const r = 3 - Math.floor(Math.abs(y) * 0.6); if (r >= 0) v.box(-r, y, -r, r, y, r, [0x18a59b, 0x24c4b8, 0x3fe0d2], { glow: 0.3, skip: (x, _, z) => Math.abs(x) + Math.abs(z) > r }); } }, -0.5, -0.5);
    [[0.09, 0.14, 0.4], [0.3, 0.42, 0.06]].forEach(([a, b, k]) => { const col = fx(new T.CylinderGeometry(a, b, 13, 14, 1, true), `void main(){ float a=pow(1.-vUv.y,1.3)*(.8+.2*sin(uTime*3.-vUv.y*24.)); gl_FragColor=vec4(vec3(.10,.95,.86)*a*${k.toFixed(2)},1.); }`); col.position.y = 8.6; });
    const halo = fx(new T.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), "void main(){ float l=length(vUv-.5)*2.; float w=fract(uTime*.45), r=smoothstep(.07,0.,abs(l-w))*(1.-w); gl_FragColor=vec4(vec3(.12,1.,.92)*(pow(max(1.-l,0.),2.)*.5+r*.9),1.); }"); halo.position.y = 0.06; return { o, gem };
  }
  // A beacon to light, for the beacon run.
  function beacon() { const o = grp(), lit = grp(o), G = FW.gfx; part(o, 0.15, (v) => v.box(-3, 0, -3, 3, 1, 3, C.dark).box(-1, 2, -1, 1, 8, 1, C.iron).box(-3, 9, -3, 3, 10, 3, C.gold).box(-2, 10, -2, 2, 10, 2, C.dark)); part(lit, 0.15, (v) => v.box(-2, 11, -2, 2, 13, 2, C.ember, { glow: 0.9 }).box(-1, 14, -1, 1, 16, 1, 0xffc24a, { glow: 0.9 }).set(0, 17, 0, 0xffe08a, { glow: 1 })); const m = new T.Mesh(new T.CylinderGeometry(0.35, 0.6, 12, 14, 1, true), G.fxMat("void main(){ gl_FragColor=vec4(vec3(1.3,.55,.14)*pow(1.-vUv.y,2.)*.3,1.); }")); m.position.y = 6; m.layers.set(1); lit.add(m); lit.visible = false; return { o, lit }; }
  // A rune plate to stand on.
  function plate() { const o = grp(), glow = grp(o), dead = grp(o); part(o, 0.2, (v) => v.box(-5, 0, -5, 5, 0, 5, [0x4a5a66, 0x54646f], { skip: (x, _, z) => Math.abs(x) + Math.abs(z) > 8 }), -0.5, 0, -0.5); const rim = (c, k) => (v) => { for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const q = Math.abs(x) + Math.abs(z); if (q <= 8 && (q === 8 || Math.abs(x) === 5 || Math.abs(z) === 5)) v.set(x, 1, z, c, { glow: k }); } }; part(glow, 0.2, rim(0x5fe3d8, 0.5)); part(dead, 0.2, rim(0x6a2f3e, 0.1)); dead.visible = false; return { o, glow, dead }; }
  function anvil() { const o = grp(), lit = grp(o); part(o, 0.15, (v) => v.box(-5, 0, -4, 5, 1, 4, C.dark).box(-3, 2, -2, 3, 4, 2, C.iron).box(-6, 5, -3, 6, 7, 3, [0x3f4651, 0x4a525e]).box(-8, 6, -1, -7, 7, 1, [0x3f4651, 0x4a525e])); part(lit, 0.15, (v) => v.box(-4, 8, -1, 4, 8, 1, C.ember, { glow: 0.8 }).box(-5, 2, -4, -5, 2, -4, C.ember, { glow: 1 }).box(5, 2, -4, 5, 2, -4, C.ember, { glow: 1 }).box(-5, 2, 4, -5, 2, 4, C.ember, { glow: 1 }).box(5, 2, 4, 5, 2, 4, C.ember, { glow: 1 })); return { o, lit }; }
  function keeper(kind, first) {
    const o = grp(), warm = first ? C.ember : 0x4fd8ff;
    if (kind === "chest") part(o, 0.15, (v) => { const m = first ? C.gold : [0x8b929c, 0x7b828c], w = first ? 6 : 4; v.box(-w, 0, -3, w, 5, 3, C.wood).box(-w, 0, -3, w, 0, 3, m).box(-w, 5, -3, w, 5, 3, m).box(-w, 0, 3, -w, 5, 3, m).box(w, 0, 3, w, 5, 3, m).box(-1, 2, 4, 1, 4, 4, m).box(-w, 6, -4, w, 10, -3, C.wood).box(-w, 10, -4, w, 10, -3, m); for (let x = 1 - w; x < w; x++) for (let z = -2; z < 3; z++) if (hash(x, z, w) > 0.35) v.set(x, 6, z, [0x4fe0c8, 0x6af0da], { glow: 0.45 }); });
    else if (kind === "tower") part(o, 0.18, (v) => { const h = first ? 15 : 8; v.box(-2, 0, -2, 2, h, 2, C.pale, { skip: (x, y, z) => Math.abs(x) === 2 && Math.abs(z) === 2 }).box(-3, h + 1, -3, 3, h + 1, 3, C.dark).box(-1, h + 2, -1, 1, h + 4, 1, warm, { glow: 0.7 }).box(-3, h + 5, -3, 3, h + 5, 3, C.dark).box(-1, h + 6, -1, 1, h + 7, 1, C.dark); [-3, 3].forEach((x) => v.box(x, h + 2, x, x, h + 4, x, C.iron).box(x, h + 2, -x, x, h + 4, -x, C.iron)); });
    else { part(o, first ? 0.19 : 0.14, (v) => v.box(-4, 5, -2, 4, 12, 2, C.stone).box(-3, 0, -1, -1, 4, 2, C.dark).box(1, 0, -1, 3, 4, 2, C.dark).box(-7, 3, -2, -5, 12, 2, C.stone).box(5, 3, -2, 7, 12, 2, C.stone).box(-2, 13, -2, 2, 16, 2, C.pale).box(-1, 8, 3, 1, 10, 3, warm, { glow: 0.7 }).set(-1, 15, 3, warm, { glow: 1 }).set(1, 15, 3, warm, { glow: 1 }).box(-7, 13, -2, -4, 13, 2, C.moss)); }
    return o;
  }
  function titan() {                                                    // faces +z, rises out of the water
    const o = grp(), S = 0.42, A = [0x2b2f3a, 0x323744, 0x252933], D = [0x191c25, 0x1f232d], G = [0x8c6a30, 0x7a5b28]; const t = { o };
    t.body = grp(o, 0, 0, 0); part(t.body, S, (v) => { v.box(-7, -14, -4, 7, 4, 4, A, { skip: (x, y, z) => Math.abs(x) > 5 && Math.abs(z) > 2 }).box(-10, 5, -5, 10, 9, 5, D, { skip: (x, y, z) => Math.abs(x) + Math.abs(z) > 12 }).box(-7, -2, 5, 7, -1, 5, G).box(-1, -14, 5, 1, 4, 5, D); for (let i = -6; i <= 6; i += 3) v.box(i, 0, 5, i, 7, 5, G); for (let i = 0; i < 40; i++) { const x = Math.round((hash(i, 1, 2) - 0.5) * 18); for (let y = 0; y < 5; y++) v.set(x, 4 - y, 6, C.moss, { sway: y / 6 }); } for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 6; i++) v.box(s * (9 + i), 9 + i, -1 + i % 2, s * (10 + i), 10 + i, 1, C.bone); });
    const arm = (x) => { const a = grp(o, x, 3, 0); part(a, S, (v) => v.box(-2, -13, -2, 2, 0, 2, A).box(-3, -3, -3, 3, 2, 3, D).box(-4, -18, -3, 4, -12, 4, D).box(-4, -13, -3, 4, -13, 4, G)); return a; }; t.armL = arm(-5); t.armR = arm(5);
    t.head = grp(o, 0, 4.2, 0.6); part(t.head, S, (v) => { for (let x = -7; x <= 7; x++) for (let y = -8; y <= 8; y++) { const d = Math.hypot(x, y * 0.86); if (d < 7.1 && d > 3.6) v.box(x, y + 8, -1, x, y + 8, 2, d > 6 ? D : A); } for (let i = -6; i <= 6; i += 3) v.box(i, 15 - Math.abs(i) / 3, 0, i, 19 - Math.abs(i) / 2, 0, G); v.box(-4, 13, 3, -2, 13, 3, 0xff3b5c, { glow: 1 }).box(2, 13, 3, 4, 13, 3, 0xff3b5c, { glow: 1 }); });
    t.core = grp(t.head, 0, 8.5 * S, 0); part(t.core, 0.3, (v) => { for (let y = -4; y <= 4; y++) { const r = 4 - Math.abs(y); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.abs(x) + Math.abs(z) <= r) v.set(x, y, z, [0xff1c30, 0xff3040], { glow: 0.62 }); } }, -0.5, -0.5); return t;
  }
  Object.assign(FW, { actors: { SKINS, smith, jar, hollow, ore, urn, relic, beacon, plate, anvil, keeper, titan, part, grp } });
})(window);

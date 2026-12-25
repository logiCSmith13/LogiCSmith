/* FRACTURA 3D — puzzles for the anvil that are not bar models. Each kit draws one question family from
   engine/trials.js and lets the player set it up with their hands before any number is typed.
     swap  a pit of beasts: swap one and watch the legs change
     tank  lay the floor and raise the water, cube by cube
     beam  choose the rule for the shape, then aim a real beam with the answer
   A kit returns { note, go, intro, state, controls(el), bounds(), labels(), tap(d), ready(), step(i,v), wrong(i,v), finish() }. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, cap = (s) => s[0].toUpperCase() + s.slice(1);
  function stepper(el, id, name, value, set, dot) { const d = document.createElement("div"); d.className = "frow"; d.dataset.row = id; d.innerHTML = `<span>${dot ? `<i class="dot" style="background:${dot}"></i>` : ""}${name}</span><button type="button" data-d="-1" aria-label="Less: ${name}">−</button><output>${value}</output><button type="button" data-d="1" aria-label="More: ${name}">+</button>`; d.querySelectorAll("button").forEach((b) => (b.onclick = () => set(+b.dataset.d))); el.appendChild(d); return d; }

  // ---- beasts, side on so every leg can be counted ----
  const toys = {}, SHADE = [0.62, 0.55, 1.45, 0.4, 1.05, 0.5];
  function toy(name) {                                                  // a voxel model that is readable without any scene light
    if (toys[name]) return toys[name]; const v = new FW.Vox(0.075), leg = (pts, c) => pts.forEach(([x, y, z]) => v.set(x, y, z, c)), line = (x0, y0, x1, y1, z, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) v.set(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), z, c); };
    if (name === "raven") { const B = [0x2c3348, 0x343d56, 0x262c40], D = [0x141828, 0x1a2034], K = [0x6d7484, 0x7d8596], L = 0xffb347;      // near black with a blue sheen, heavy grey beak, wedge tail
      for (let x = -6; x <= 6; x++) for (let y = -5; y <= 5; y++) for (let z = -2; z <= 2; z++) { const q = (x * 0.82 + y * 0.57) / 6.2, w = (y * 0.82 - x * 0.57) / 3.1; if (q * q + w * w + (z * z) / 7 <= 1) v.set(x, y + 10, z, B); }
      v.ball(5, 16, 0, 2.5, B).box(3, 18, -1, 5, 18, 1, D); v.box(7, 16, -1, 10, 17, 1, K).box(7, 15, 0, 11, 15, 0, 0x565c6a).box(11, 16, 0, 12, 16, 0, K).set(12, 15, 0, K).set(4, 12, 3, D).set(5, 13, 3, D); [-3, 3].forEach((z) => v.set(6, 17, z, 0xff5a3c, { glow: 1 }));
      for (let i = 0; i < 11; i++) { const h = 1 + Math.min(3, i >> 1); v.box(-8 + i, 5 + i - (h >> 1), 3, -8 + i, 5 + i + (h >> 1), 3, D); } for (let i = 0; i < 7; i++) v.box(-12 + i, 2 + i, -1, -10 + i, 3 + i, 1, D);
      [[-1, 2], [3, -1]].forEach(([x, z]) => { line(x, 6, x, 0, z, L); v.box(x, 6, z, x, 7, z, D).box(x - 1, 0, z, x + 3, 0, z, L).set(x + 2, 0, z + 1, L).set(x + 2, 0, z - 1, L); }); }
    if (name === "hound") { const B = [0xc4622a, 0xd4702f, 0xb35622], L = 0xffc27a; v.box(-8, 6, -2, 5, 11, 2, B, { skip: (x, y) => (x < -6 && y > 10) || (x > -3 && x < 2 && y === 6) }).box(3, 7, -3, 6, 12, 3, B).box(5, 11, -2, 10, 16, 2, B).box(10, 11, -1, 14, 13, 1, B).box(14, 13, -1, 15, 13, 1, 0x1b1210).box(10, 10, -1, 13, 10, 1, 0x7e3a18);
      [-2, 2].forEach((z) => v.box(5, 16, z, 6, 19, z, 0x7e3a18).set(9, 14, z > 0 ? 3 : -3, 0xffffff, { glow: 0.8 })); for (let i = 0; i < 6; i++) v.box(-9 - (i >> 1), 10 + i, 0, -8 - (i >> 1), 11 + i, 0, B); [[-8, 2], [-5, -2], [1, 2], [5, -2]].forEach(([x, z]) => v.box(x, 0, z, x + 1, 6, z, z > 0 ? L : 0xd98a45)); }      // legs are there to be counted: four, evenly apart as the player sees them, the far pair darker
    if (name === "spider") { const B = [0x7a4bb0, 0x8a58c4, 0x6a3f9c], L = 0xd2b0f8; v.ball(0, 9, -2, 4.6, B).ball(0, 8, 3, 2.8, 0x5a3488); [-2, 0, 2].forEach((x) => v.set(x, 9, 6, 0xffffff, { glow: 0.8 })); [-1, 1].forEach((k) => [[7, 4, 7, 5], [8, 7, 10, 8], [9, 9, 13, 11], [10, 11, 16, 14]].forEach(([y, a, top, out], n) => { const c = n % 2 ? 0x9466dc : L; line(k * 3, y, k * a, top, 1 - n, c); line(k * a, top, k * out, 0, 1 - n, c); })); }      // four arches a side, one inside the other, and none of them cross
    if (name === "beetle") { const B = [0x2f8a5b, 0x379c68, 0x28784e], L = 0xc8f08a; v.ball(-1, 7, 0, 6, B, { sy: 0.72, skip: (x, y) => y < -2 }); for (let x = -6; x <= 4; x++) v.set(x, 11 - Math.round(Math.abs(x + 1) * 0.35), 0, 0x1c5a3a); v.box(6, 5, -2, 9, 8, 2, 0x1f5c3e).box(10, 8, 0, 11, 9, 0, 0xffd27a).box(11, 10, 0, 12, 12, 0, 0xffd27a).set(8, 7, 3, 0xffffff, { glow: 0.8 }); [[-8, 2], [-6, -2], [-1, 2], [1, -2], [6, 2], [8, -2]].forEach(([x, z]) => { const c = z > 0 ? 0xd8f59a : 0x86a854, u = Math.max(-5, Math.min(6, x)); v.box(Math.min(x, u), 5, z, Math.max(x, u), 5, z, c).box(x, 0, z, x, 5, z, c); }); } void leg;
    const G = v.geometry(-0.5, 0, -0.5), n = G.attributes.normal, c = G.attributes.color, a = new Float32Array(c.count * 3), lit = G.attributes.fx; for (let i = 0; i < c.count; i++) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i), k = (lit.getX(i) > 0.3 ? 2 : SHADE[x > 0.5 ? 0 : x < -0.5 ? 1 : y > 0.5 ? 2 : y < -0.5 ? 3 : z > 0.5 ? 4 : 5]) * 1.25; a[i * 3] = c.getX(i) * k; a[i * 3 + 1] = c.getY(i) * k; a[i * 3 + 2] = c.getZ(i) * k; } G.setAttribute("color", new T.BufferAttribute(a, 3)); return (toys[name] = G);
  }

  function swap(cur, h) {
    const v = cur.rift.v, cols = innerWidth < innerHeight ? (v.n > 6 ? 4 : 3) : Math.ceil(Math.sqrt(v.n * 1.9)), rowsN = Math.ceil(v.n / cols), CW = 2.3, CH = 2.05, root = h.group(cur.rig), at = [], s = { tried: 0 }; let hi = 0, tally = "";
    const beast = (i, big) => { const o = h.group(root, (i % cols) * CW, (rowsN - 1 - Math.floor(i / cols)) * CH - 0.45, 0), name = big ? v.hi : v.lo, m = new T.Mesh(toy(name), h.flat); m.layers.set(1); m.rotation.y = name === "spider" ? 0 : -0.42; o.add(m); return o; };
    for (let i = 0; i < v.n; i++) { const o = h.group(root, (i % cols) * CW, (rowsN - 1 - Math.floor(i / cols)) * CH, 0); h.hit(o, CW, CH, { beast: i }); h.box(o, 1.9, 0.06, 0.7, "#4a5560", 0, -0.5, 0, 0.6); at.push({ big: false, o: beast(i, false), t: 0 }); }
    const count = (k) => `${k ? `${k} ${v.hi}${k > 1 ? "s" : ""}: ` : ""}${v.a * v.n + k * (v.b - v.a)} of ${v.total} legs`, set = (i, big, quiet) => { const a = at[i]; if (a.big === big) return; root.remove(a.o); a.big = big; a.o = beast(i, big); hi += big ? 1 : -1; if (!quiet) { FW.audio.place(big ? 5 : 2); h.pop(a.o); } };
    const user = (i, big) => { if (cur.phase !== "build" || i < 0) return; set(i, big); const d = v.b - v.a; if (big) { s.tried++; h.say(`One ${v.lo} out, one ${v.hi} in: ${d} more legs. Still ${v.n} beasts.`); } else h.say(`Back to a ${v.lo}: ${d} fewer legs. Still ${v.n} beasts.`); h.paint(); };
    return { state: s, note: "", ready: () => s.tried > 0, intro: `Here are ${v.n} ${v.lo}s. Click one to swap it for a ${v.hi}. Watch the legs.`,
      controls: (el) => stepper(el, "swap", `${cap(v.hi)}s in the pit`, hi, (d) => (d > 0 ? user(at.findIndex((a) => !a.big), true) : user(at.map((a) => a.big).lastIndexOf(true), false))),
      tap: (d) => { const a = at[d.beast], now = performance.now(); if (cur.phase !== "build") return; if (now - a.t < 380) return; a.t = now; user(d.beast, !a.big); },      // a double click counts once, so it never turns straight back
      bounds: () => ({ x0: -CW / 2, x1: (cols - 1) * CW + CW / 2, y0: -0.7, y1: (rowsN - 1) * CH + 1.5 }), labels: () => (tally ? [{ id: "tally", html: `<b>${tally}</b>`, x: ((cols - 1) * CW) / 2, y: (rowsN - 1) * CH + 1.6, cls: "good" }] : []),
      // The picture always shows the step being asked: all of one beast, then one swapped, then the swaps the player types.
      begin() { at.forEach((_, i) => set(i, false, true)); }, step(i) { if (i === 0) tally = count(0); if (i === 1) h.after(0.35, () => { set(0, true); }); if (i === 2) tally = count(1); },
      wrong(i, val) { if (i !== 3) return; const n = Math.max(0, Math.min(v.n, val)); at.forEach((_, k) => set(k, k < n, true)); tally = val > v.n ? tally : count(n); },
      finish() { at.forEach((_, k) => k >= v.x && set(k, false, true)); for (let k = 0; k < v.x; k++) h.after(0.1 + (k * 1.3) / v.x, () => { set(k, true); tally = count(k + 1); }); return 2.3; } };
  }

  function tank(cur, h) {
    const v = cur.rift.v, s = { L: 1, W: 1, h: 0 }, U = 0.8, M = v.blocks && cur.exam ? "cm" : "m", root = h.group(cur.rig), box = h.group(root); root.rotation.set(0.42, -0.55, 0); root.updateMatrix(); let level = 0;
    const water = new T.InstancedMesh(h.cube(v.blocks ? "#8fd6ee" : "#2fa9c9", 0.75), h.flat, 8 * 5 * 8 + 80), tile = new T.InstancedMesh(h.cube("#a9743c", 0.7), h.flat, 80), m4 = new T.Matrix4(); [water, tile].forEach((m) => { m.layers.set(1); m.frustumCulled = false; root.add(m); });
    const draw = () => {
      const top = cur.phase === "build" ? s.h : level; let n = 0, k = 0; for (let x = 0; x < s.L; x++) for (let z = 0; z < s.W; z++) { m4.makeScale(U * 0.94, 0.1, U * 0.94).setPosition((x + 0.5) * U, -0.06, (z + 0.5 - s.W) * U); tile.setMatrixAt(k++, m4); for (let y = 0; y < Math.ceil(top - 0.001); y++) { const f = Math.min(1, top - y); m4.makeScale(U * 0.93, U * 0.93 * f, U * 0.93).setPosition((x + 0.5) * U, (y + 0.5 * f) * U, (z + 0.5 - s.W) * U); water.setMatrixAt(n++, m4); } }
      tile.count = k; water.count = n; water.instanceMatrix.needsUpdate = tile.instanceMatrix.needsUpdate = true;
      box.clear(); const X = s.L * U, Y = v.H * U, Z = -s.W * U, e = (w, hh, d, x, y, z) => h.box(box, w, hh, d, "#fff6df", x, y, z, 0.7), t = 0.05; [0, Y].forEach((y) => { [0, Z].forEach((z) => e(X, t, t, X / 2, y, z)); [0, X].forEach((x) => e(t, t, -Z, x, y, Z / 2)); }); [0, X].forEach((x) => [0, Z].forEach((z) => e(t, Y, t, x, Y / 2, z))); for (let y = 1; y < v.H; y++) e(0.16, t, t, 0.08, y * U, 0);
    };
    const nudge = (k, max) => (d) => { const q = s[k] + d; if (q < (k === "h" ? 0 : 1)) return; if (q > max) { h.say(k === "h" ? `It is only ${v.H} ${M} ${v.blocks ? "deep" : "high"}.` : "That is too big. Read the size again.", "soft"); FW.audio.soft(); return; } s[k] = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); draw(); h.paint(); };
    draw(); const P = new T.Vector3(), pt = (x, y, z) => { P.set(x, y, z).applyMatrix4(root.matrix); return { x: P.x, y: P.y, z: P.z }; };
    return { state: s, note: v.blocks ? `Each block is 1 ${M} wide, long and high` : "Lines are 1 m apart", ready: () => s.L * s.W > 1, intro: v.blocks ? "Lay the floor, then stack the layers." : "Lay the floor, then raise the water.",
      controls(el) { stepper(el, "L", `Length (${M})`, s.L, nudge("L", 8)); stepper(el, "W", `Breadth (${M})`, s.W, nudge("W", 8)); stepper(el, "h", v.blocks ? "Layers of blocks" : `Water depth (m), out of ${v.H}`, s.h, nudge("h", v.H)); },
      bounds: () => { const c = [0, s.L * U].flatMap((x) => [0, v.H * U].flatMap((y) => [0, -s.W * U].map((z) => pt(x, y, z)))), X = c.map((q) => q.x), Y = c.map((q) => q.y); return { x0: Math.min(...X) - 0.8, x1: Math.max(...X) + 0.8, y0: Math.min(...Y) - 0.6, y1: Math.max(...Y) + 0.3 }; },
      labels: () => [Object.assign({ id: "L", html: `<b>${s.L} ${M}</b>` }, pt((s.L * U) / 2, -0.45, 0.2)), Object.assign({ id: "W", html: `<b>${s.W} ${M}</b>` }, pt(s.L * U + 0.35, -0.4, (-s.W * U) / 2)), Object.assign({ id: "H", html: `<b>${v.H} ${M}</b>` }, pt(-0.55, (v.H * U) / 2, 0))],
      begin() { level = v.blocks ? 1 : s.h; draw(); }, step() {}, finish() { const a = level, b = v.pour ? v.h + v.up : v.H; h.tween(1.4, (t) => { level = a + (b - a) * t; draw(); }); return 2; } };
  }

  function beam(cur, h) {
    const v = cur.rift.v, s = { rule: null }, root = h.group(cur.rig), RAD = Math.PI / 180, RR = 3.6, tags = [], HUES = ["#f0791f", "#46a8e6", "#b98af0"]; let b, ray, told = false;
    const bar = (o, len, hex, w) => { const m = h.box(o, len, w || 0.12, w || 0.12, hex, len / 2, 0, 0.05, 1); return m; };
    const line = (x0, y0, x1, y1, hex) => { const o = h.group(root, x0, y0, 0); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); bar(o, Math.hypot(x1 - x0, y1 - y0), hex || "#fff6df"); };
    const wedge = (x, y, from, size, hex, r, text, id, off) => { const n = Math.max(8, Math.round(size / 4)), flat = (geo, k, z, op) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k), transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, z); m.layers.set(1); root.add(m); return m; }, m = flat(new T.CircleGeometry(r, n, from * RAD, size * RAD), 0.8, 0, 1); flat(new T.RingGeometry(r, r + 0.09, n, 1, from * RAD, size * RAD), 2.2, 0.01, 1);      // solid colour with a bright rim, so an angle stands out in front of any room
       const a = (from + size / 2) * RAD, d = off ? -0.62 : r + 0.5; tags.push({ id, html: `<b>${text}</b>`, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, cls: id === "x" ? "want" : "" }); return m; };
    let O, start, dir = 1;
    if (v.rule === "triangle") {
      const A = v.type === "iso" ? v.x : v.known[0], B = v.type === "iso" ? v.x : v.known[1], cot = (d) => Math.cos(d * RAD) / Math.sin(d * RAD); let w = 7, H = w / (cot(A) + cot(B)); const k = Math.min(1, 5 / H); w *= k; H *= k; const cx = H * cot(A), thin = w < 5.2, r = Math.min(1.7, H * 0.42, w * (thin ? 0.4 : 0.26));      // a thin triangle has no room inside, so its labels stand outside the corners
       line(0, 0, w, 0); line(0, 0, cx, H); line(w, 0, cx, H); const C = 180 - A - B;
      if (v.type === "iso") { wedge(cx, H, 180 + A, C, HUES[0], r, v.known[0] + "°", "k0", thin); wedge(0, 0, 0, A, HUES[2], r, "?", "x", thin); wedge(w, 0, 180 - B, B, HUES[2], r, "?", "y", thin); O = [0, 0]; start = 0; [[cx / 2, H / 2, A], [(w + cx) / 2, H / 2, 180 - B]].forEach(([x, y, a]) => { const o = h.group(root, x, y, 0.1); o.rotation.z = (a + 90) * RAD; h.box(o, 0.5, 0.09, 0.1, "#46e6dc", 0, 0, 0, 1); }); }
      else { wedge(0, 0, 0, A, HUES[0], r, A + "°", "k0", thin); wedge(w, 0, 180 - B, B, HUES[1], r, B + "°", "k1", thin); wedge(cx, H, 180 + A, C, HUES[2], r, "?", "x", thin); O = [cx, H]; start = 180 + A; }
      const e = thin ? 1.1 : 0.6; b = { x0: Math.min(0, cx) - e, x1: Math.max(w, cx) + e, y0: -e, y1: H + e };
    } else { let a = v.rule === "turn" ? 90 : 0; if (v.rule === "line") line(-RR - 0.5, 0, RR + 0.5, 0); else if (v.rule === "corner") { line(0, 0, RR + 0.8, 0); line(0, 0, 0, RR + 0.8); } else line(0, 0, 0, RR); v.known.forEach((k, i) => { wedge(0, 0, a, k, HUES[i % 2 ? 1 : 0], 1.9 - i * 0.12, k + "°", "k" + i); a += k; line(0, 0, Math.cos(a * RAD) * RR, Math.sin(a * RAD) * RR); }); wedge(0, 0, a, v.x, HUES[2], 2.1, "?", "x"); O = [0, 0]; start = a; b = v.rule === "corner" ? { x0: -1, x1: RR + 1.2, y0: -0.6, y1: RR + 1 } : v.rule === "line" ? { x0: -RR - 0.8, x1: RR + 0.8, y0: -0.6, y1: RR + 0.4 } : { x0: -RR - 0.4, x1: RR + 0.4, y0: -RR - 0.3, y1: RR + 0.4 }; }
    const aim = (deg, keep) => { if (ray) root.remove(ray); ray = h.group(root, O[0], O[1], 0.25); bar(ray, RR + 0.6, "#ffe08a", 0.16); const r = ray; r.rotation.z = start * RAD; h.tween(0.7, (t) => (r.rotation.z = (start + dir * deg * t * (2 - t)) * RAD), () => { if (!keep) h.after(0.7, () => root.remove(r)); }); };
    const RULE = { corner: "A square corner", line: "A straight line", triangle: "A triangle", turn: "A full turn" }; delete RULE[cur.rift.level ? "corner" : "triangle"];
    return { state: s, note: "", ready: () => !!s.rule, intro: "Which rule fits the picture?",
      controls(el) { const d = document.createElement("div"); d.className = "rules"; Object.keys(RULE).forEach((k) => { const e = document.createElement("button"); e.type = "button"; e.dataset.rule = k; e.textContent = RULE[k]; e.className = s.rule === k ? "on" : ""; e.onclick = () => { s.rule = k; FW.audio.place(4); h.paint(); }; d.appendChild(e); }); el.appendChild(d); },
      bounds: () => b, labels: () => tags, begin() { told = true; h.say(`${g.FracturaTrials.RULES[v.rule].text}.`, "hint"); }, step() {},
      wrong(i, val) { if (i === cur.rift.steps.length - 1 && val > 0 && val < 360) aim(val); }, finish() { void told; tags.filter((t) => t.id === "x" || t.id === "y").forEach((t) => { t.html = `<b>${v.x}°</b>`; t.cls = "good"; }); aim(v.x, true); return 1.9; } };
  }
  Object.assign(FW, { kits: { swap, tank, beam, stepper } });      // kits2.js adds the rest
})(window);

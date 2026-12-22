/* FRACTURA 3D — puzzles for the anvil that are not bar models. Each kit draws one question family from
   engine/trials.js and lets the player set it up with their hands before any number is typed.
     swap  a pit of beasts: swap one and watch the legs change
     tank  lay the floor and raise the water, cube by cube
     beam  choose the rule for the shape, then aim a real beam with the answer
   A kit returns { note, go, intro, state, controls(el), bounds(), labels(), tap(d), ready(), step(i,v), wrong(i,v), finish() }. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, cap = (s) => s[0].toUpperCase() + s.slice(1);
  function stepper(el, id, name, value, set) { const d = document.createElement("div"); d.className = "frow"; d.dataset.row = id; d.innerHTML = `<span>${name}</span><button type="button" data-d="-1" aria-label="Less: ${name}">−</button><output>${value}</output><button type="button" data-d="1" aria-label="More: ${name}">+</button>`; d.querySelectorAll("button").forEach((b) => (b.onclick = () => set(+b.dataset.d))); el.appendChild(d); }

  function swap(cur, h) {
    const v = cur.rift.v, cols = Math.ceil(Math.sqrt(v.n * 2.1)), rowsN = Math.ceil(v.n / cols), CW = Math.max(1.5, v.b * 0.19 + 0.5), CH = 1.85, root = h.group(cur.rig), at = [], s = { tried: 0 }; let hi = 0, tally = "";
    const beast = (i, big) => {
      const x = (i % cols) * CW, y = (rowsN - 1 - Math.floor(i / cols)) * CH, o = h.group(root, x, y, 0), L = big ? v.b : v.a, w = L * 0.17 + 0.25, body = big ? "#f0791f" : "#5d86a8", top = big ? "#ffce6b" : "#a9cbe4";
      h.box(o, w, 0.55, 0.6, body, 0, 0.3, 0, 0.95); h.box(o, w * 0.94, 0.1, 0.62, top, 0, 0.58, 0, 1); h.box(o, 0.46, 0.4, 0.5, body, 0, 0.78, 0.12, 1.05); [-0.11, 0.11].forEach((e) => h.box(o, 0.09, 0.09, 0.04, "#fff6df", e, 0.8, 0.39, 1.2));
      for (let k = 0; k < L; k++) h.box(o, 0.09, 0.5, 0.09, top, (k - (L - 1) / 2) * 0.17 * (L < 4 ? 1.6 : 1), -0.22, 0.1, 0.95); h.hit(o, CW, CH, { beast: i }); return o;
    };
    for (let i = 0; i < v.n; i++) at.push({ big: false, o: beast(i, false) });
    const set = (i, big, quiet) => { const a = at[i]; if (a.big === big) return; root.remove(a.o); a.big = big; a.o = beast(i, big); hi += big ? 1 : -1; if (!quiet) { FW.audio.place(big ? 5 : 2); h.pop(a.o); } };
    const user = (i, big) => { if (cur.phase !== "build") return; if (big && hi >= 2) { h.say(`You could keep swapping, but ${v.n} beasts is slow. Work out how many swaps you need.`, "soft"); FW.audio.soft(); return; } if (i < 0) return; set(i, big); if (big) { s.tried++; h.say(`One ${v.lo} out, one ${v.hi} in. Same number of beasts, but count the legs!`, "good"); } h.paint(); };
    return { state: s, note: `Pretend they are all the same, then fix it by swapping`, go: "I see it", ready: () => s.tried > 0, intro: `Here are ${v.n} ${v.lo}s. Tap one to swap it for a ${v.hi}. What happens to the legs?`,
      controls: (el) => stepper(el, "swap", `${cap(v.hi)}s in the pit`, hi, (d) => (d > 0 ? user(at.findIndex((a) => !a.big), true) : user(at.map((a) => a.big).lastIndexOf(true), false))),
      tap: (d) => user(d.beast, !at[d.beast].big), bounds: () => ({ x0: -CW / 2, x1: (cols - 1) * CW + CW / 2, y0: -0.7, y1: (rowsN - 1) * CH + 1.5 }), labels: () => (tally ? [{ id: "tally", html: `<b>${tally}</b>`, x: ((cols - 1) * CW) / 2, y: (rowsN - 1) * CH + 1.75, cls: "good" }] : []),
      begin() { at.forEach((_, i) => set(i, false, true)); }, step(i) { if (i === 0) tally = `${v.a * v.n} of ${v.total} legs`; },
      finish() { for (let k = 0; k < v.x; k++) h.after(0.1 + (k * 1.3) / v.x, () => { set(k, true); tally = `${v.a * v.n + (k + 1) * (v.b - v.a)} of ${v.total} legs`; }); return 2.3; } };
  }

  function tank(cur, h) {
    const v = cur.rift.v, s = { L: 1, W: 1, h: 0 }, U = 0.8, root = h.group(cur.rig), box = h.group(root); root.rotation.set(0.42, -0.55, 0); root.updateMatrix(); let level = 0;
    const water = new T.InstancedMesh(h.cube("#2fa9c9", 0.75), h.flat, 8 * 5 * 8 + 80), tile = new T.InstancedMesh(h.cube("#a9743c", 0.7), h.flat, 80), m4 = new T.Matrix4(); [water, tile].forEach((m) => { m.layers.set(1); m.frustumCulled = false; root.add(m); });
    const draw = () => {
      const top = cur.phase === "build" ? s.h : level; let n = 0, k = 0; for (let x = 0; x < s.L; x++) for (let z = 0; z < s.W; z++) { m4.makeScale(U * 0.94, 0.1, U * 0.94).setPosition((x + 0.5) * U, -0.06, (z + 0.5 - s.W) * U); tile.setMatrixAt(k++, m4); for (let y = 0; y < Math.ceil(top - 0.001); y++) { const f = Math.min(1, top - y); m4.makeScale(U * 0.93, U * 0.93 * f, U * 0.93).setPosition((x + 0.5) * U, (y + 0.5 * f) * U, (z + 0.5 - s.W) * U); water.setMatrixAt(n++, m4); } }
      tile.count = k; water.count = n; water.instanceMatrix.needsUpdate = tile.instanceMatrix.needsUpdate = true;
      box.clear(); const X = s.L * U, Y = v.H * U, Z = -s.W * U, e = (w, hh, d, x, y, z) => h.box(box, w, hh, d, "#fff6df", x, y, z, 0.7), t = 0.05; [0, Y].forEach((y) => { [0, Z].forEach((z) => e(X, t, t, X / 2, y, z)); [0, X].forEach((x) => e(t, t, -Z, x, y, Z / 2)); }); [0, X].forEach((x) => [0, Z].forEach((z) => e(t, Y, t, x, Y / 2, z))); for (let y = 1; y < v.H; y++) e(0.16, t, t, 0.08, y * U, 0);
    };
    const nudge = (k, max) => (d) => { const q = s[k] + d; if (q < (k === "h" ? 0 : 1)) return; if (q > max) { h.say(k === "h" ? `The tank is only ${v.H} high.` : "That is wider than any tank here. Read the size again.", "soft"); FW.audio.soft(); return; } s[k] = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); draw(); h.paint(); };
    draw(); const P = new T.Vector3(), pt = (x, y, z) => { P.set(x, y, z).applyMatrix4(root.matrix); return { x: P.x, y: P.y, z: P.z }; };
    return { state: s, note: "1 cube is 1 m along, 1 m across and 1 m high", ready: () => s.L * s.W > 1, intro: "Build the tank first. Lay the floor, then raise the water to where it is now.",
      controls(el) { stepper(el, "L", "Along (m)", s.L, nudge("L", 8)); stepper(el, "W", "Across (m)", s.W, nudge("W", 8)); stepper(el, "h", `Water layers, out of ${v.H}`, s.h, nudge("h", v.H)); },
      bounds: () => { const c = [0, s.L * U].flatMap((x) => [0, v.H * U].flatMap((y) => [0, -s.W * U].map((z) => pt(x, y, z)))), X = c.map((q) => q.x), Y = c.map((q) => q.y); return { x0: Math.min(...X) - 0.8, x1: Math.max(...X) + 0.8, y0: Math.min(...Y) - 0.6, y1: Math.max(...Y) + 0.3 }; },
      labels: () => [Object.assign({ id: "L", html: `<b>${s.L} m</b>` }, pt((s.L * U) / 2, -0.45, 0.2)), Object.assign({ id: "W", html: `<b>${s.W} m</b>` }, pt(s.L * U + 0.35, -0.4, (-s.W * U) / 2)), Object.assign({ id: "H", html: `<b>${v.H} m</b>` }, pt(-0.55, (v.H * U) / 2, 0))],
      begin() { level = s.h; draw(); }, step() {}, finish() { const a = level, b = v.pour ? v.h + v.up : v.H; h.tween(1.4, (t) => { level = a + (b - a) * t; draw(); }); return 2; } };
  }

  function beam(cur, h) {
    const v = cur.rift.v, s = { rule: null }, root = h.group(cur.rig), RAD = Math.PI / 180, RR = 3.6, tags = [], HUES = ["#f0791f", "#46a8e6", "#b98af0"]; let b, ray, told = false;
    const bar = (o, len, hex, w) => { const m = h.box(o, len, w || 0.12, w || 0.12, hex, len / 2, 0, 0.05, 1); return m; };
    const line = (x0, y0, x1, y1, hex) => { const o = h.group(root, x0, y0, 0); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); bar(o, Math.hypot(x1 - x0, y1 - y0), hex || "#fff6df"); };
    const wedge = (x, y, from, size, hex, r, text, id) => { const m = new T.Mesh(new T.CircleGeometry(r, Math.max(6, Math.round(size / 5)), from * RAD, size * RAD), new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(1.5), transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, 0); m.layers.set(1); root.add(m); const a = (from + size / 2) * RAD, d = r + 0.5; tags.push({ id, html: `<b>${text}</b>`, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, cls: id === "x" ? "want" : "" }); return m; };
    let O, start, dir = 1;
    if (v.rule === "triangle") {
      const A = v.type === "iso" ? v.x : v.known[0], B = v.type === "iso" ? v.x : v.known[1], cot = (d) => Math.cos(d * RAD) / Math.sin(d * RAD); let w = 7, H = w / (cot(A) + cot(B)); const k = Math.min(1, 5 / H); w *= k; H *= k; const cx = H * cot(A), r = Math.min(1.7, H * 0.42, w * 0.26); line(0, 0, w, 0); line(0, 0, cx, H); line(w, 0, cx, H); const C = 180 - A - B;
      if (v.type === "iso") { wedge(cx, H, 180 + A, C, HUES[0], r, v.known[0] + "°", "k0"); wedge(0, 0, 0, A, HUES[2], r, "?", "x"); wedge(w, 0, 180 - B, B, HUES[2], r, "?", "y"); O = [0, 0]; start = 0; [[cx / 2, H / 2, A], [(w + cx) / 2, H / 2, 180 - B]].forEach(([x, y, a]) => { const o = h.group(root, x, y, 0.1); o.rotation.z = (a + 90) * RAD; h.box(o, 0.5, 0.09, 0.1, "#46e6dc", 0, 0, 0, 1); }); }
      else { wedge(0, 0, 0, A, HUES[0], r, A + "°", "k0"); wedge(w, 0, 180 - B, B, HUES[1], r, B + "°", "k1"); wedge(cx, H, 180 + A, C, HUES[2], r, "?", "x"); O = [cx, H]; start = 180 + A; }
      b = { x0: Math.min(0, cx) - 0.6, x1: Math.max(w, cx) + 0.6, y0: -0.6, y1: H + 0.6 };
    } else { let a = v.rule === "line" ? 0 : 90; if (v.rule === "line") line(-RR - 0.5, 0, RR + 0.5, 0); else line(0, 0, 0, RR); v.known.forEach((k, i) => { wedge(0, 0, a, k, HUES[i % 2 ? 1 : 0], 1.9 - i * 0.12, k + "°", "k" + i); a += k; line(0, 0, Math.cos(a * RAD) * RR, Math.sin(a * RAD) * RR); }); wedge(0, 0, a, v.x, HUES[2], 2.1, "?", "x"); O = [0, 0]; start = a; b = v.rule === "line" ? { x0: -RR - 0.8, x1: RR + 0.8, y0: -0.6, y1: RR + 0.4 } : { x0: -RR - 0.4, x1: RR + 0.4, y0: -RR - 0.3, y1: RR + 0.4 }; }
    const aim = (deg, keep) => { if (ray) root.remove(ray); ray = h.group(root, O[0], O[1], 0.25); bar(ray, RR + 0.6, "#ffe08a", 0.16); const r = ray; r.rotation.z = start * RAD; h.tween(0.7, (t) => (r.rotation.z = (start + dir * deg * t * (2 - t)) * RAD), () => { if (!keep) h.after(0.7, () => root.remove(r)); }); };
    const RULE = { line: "A straight line", triangle: "A triangle", turn: "A full turn" };
    return { state: s, note: "The shape tells you what all the angles add up to", ready: () => !!s.rule, intro: "Where do these angles sit? Choose the rule that fits the picture.",
      controls(el) { const d = document.createElement("div"); d.className = "rules"; Object.keys(RULE).forEach((k) => { const e = document.createElement("button"); e.type = "button"; e.dataset.rule = k; e.textContent = RULE[k]; e.className = s.rule === k ? "on" : ""; e.onclick = () => { s.rule = k; FW.audio.place(4); h.paint(); }; d.appendChild(e); }); el.appendChild(d); },
      bounds: () => b, labels: () => tags, begin() { told = true; h.say(`${g.FracturaTrials.RULES[v.rule].text}. Now find the numbers.`, "good"); }, step() {},
      wrong(i, val) { if (i === cur.rift.steps.length - 1 && val > 0 && val < 360) aim(val); }, finish() { void told; tags.filter((t) => t.id === "x" || t.id === "y").forEach((t) => { t.html = `<b>${v.x}°</b>`; t.cls = "good"; }); aim(v.x, true); return 1.9; } };
  }
  Object.assign(FW, { kits: { swap, tank, beam } });
})(window);

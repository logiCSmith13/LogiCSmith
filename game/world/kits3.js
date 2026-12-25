/* FRACTURA 3D — anvil puzzles for the families in engine/p5.js. Same shape as kits2.js: build the picture first, then the numbers. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, pane = new T.PlaneGeometry(1, 1), { stepper } = FW.kits, { kit, brick, cap, ORANGE, TEAL, BLUE, RED, CREAM, SLATE } = FW.kitbox;

  const tight = () => innerWidth < 700 || innerHeight < 520;                // a phone: short labels only
  // ---- percentage: the whole is 10 blocks of 10%, and the part asked about fills up from the left ----
  function percent(cur, h) {
    const s = { cut: 0 };
    return kit(cur, h, s, { draw(K) {
        const v = K.v, st = K.stage, gap = st > 2 ? 0.6 : 0, keep = 10 - s.cut; for (let i = 0; i < 10; i++) { const x = i + (i < s.cut ? 0 : gap); brick(h, K.root, x, 0, i < s.cut ? TEAL : null); K.face(st > 1 ? v.u : "10%", x + 0.5, 0, 0.47, 0.8); if (!st) K.tap(x + 0.5, 0, 1, 1.5, { n: i + 1 }); }
        const cx = Math.max(tight() ? 1.6 : 0.6, s.cut / 2); K.lab("W", `100% = ${v.W}`, 5, 1.15); if (!st) { if (s.cut) K.lab("c", `${s.cut * 10}%`, s.cut / 2, -0.95, "good"); return; }
        K.lab("c", st > 2 ? `${v.p}% = ${v.cut} ${K.nm(0)}` : `${v.p}% ${K.nm(0)}`, cx, -0.95, st > 90 ? "" : "good"); if (st > 2) K.lab("k", st > 90 ? `${v.left} ${K.nm(1)}` : K.nm(1), Math.max(s.cut + keep / 2, tight() ? cx + 5 : 1) + gap, -0.95, st > 90 ? "good" : "want"); },
      api: (K, set) => ({ note: "1 block = 10%", intro: `The bar is all ${K.v.W}. Mark the ${K.v.p}%.`, tap: (d) => set("cut", (d.n === s.cut ? d.n - 1 : d.n) - s.cut, 9, "That would be everything."), ready: () => s.cut > 0, bounds: () => ({ x0: -0.8, x1: 11.4, y0: -1.5, y1: 1.7 }), controls: (el) => stepper(el, "cut", cap(K.nm(0)) + ", in blocks of 10%", s.cut, (d) => set("cut", d, 9, "That would be everything.")) }) });
  }

  // ---- rate: share the work into minutes ----
  function rate(cur, h) {
    const s = { cols: 1 }, U = 0.62, G = 0.95, item = (K, x, y, hex) => { h.box(K.root, U * 0.86, U * 0.86, 0.5, hex, x, y, 0, 0.92); h.box(K.root, U * 0.88, 0.07, 0.52, CREAM, x, y + U * 0.36, 0, 0.8); };
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage, end = st > 3, cols = end ? v.m : s.cols, each = end ? v.r : Math.floor(v.T0 / s.cols), over = end ? 0 : v.T0 - each * s.cols, split = each > 10 ? Math.ceil(each / 10) : 1, step = split * U + G - U; K.top = (Math.min(10, each) + 0.5) * U;
        for (let c = 0; c < cols; c++) { const x0 = c * step; h.box(K.root, split * U + 0.12, 0.1, 0.8, SLATE, x0 + ((split - 1) * U) / 2, -0.37, 0, 0.8); for (let i = 0; i < each; i++) item(K, x0 + Math.floor(i / 10) * U, (i % 10) * U, c % 2 ? BLUE : ORANGE); if (cols > 1) K.lab("m" + c, cols > 7 || tight() ? c + 1 : `${c + 1} min`, x0 + ((split - 1) * U) / 2, -0.85, "plain"); }
        K.w = cols * step; for (let i = 0; i < over; i++) item(K, K.w + 0.5 + Math.floor(i / 10) * U, (i % 10) * U, RED); if (over) { K.lab("o", `${over} over`, K.w + 0.6, K.top + 0.15, "want"); K.w += 1.4; }
        K.lab("t", end ? `${v.m} × ${v.r} = ${v.rest} ${K.nm(0)}` : st > 1 ? `1 minute = ${v.r}` : st ? `${v.T0} ${K.nm(0)} in ${v.n} minutes` : `${v.T0} ${K.nm(0)}`, Math.max(0.8, (K.w - G) / 2), K.top + 0.75, st ? "good" : ""); },
      api: (K) => ({ note: "1 group = 1 minute", intro: `Share the ${K.v.T0} equally, 1 group for each minute.`, ready: () => s.cols > 1, bounds: () => ({ x0: -1.2, x1: Math.max(4, K.w) + 0.3, y0: -1.2, y1: K.top + 1.2 }), controls: (el) => stepper(el, "cols", "Groups", s.cols, (d) => { const q = s.cols + d; if (q < 1) return; if (q > 8) { h.say("Make 1 group for each minute. That is too many.", "soft"); FW.audio.soft(); return; } s.cols = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); K.draw(); h.paint(); }) }) });
  }

  // ---- area of a triangle: the rectangle with the same base and height ----
  function sail(cur, h) {
    const v = cur.rift.v, s = { b: 1, h: 1 }, wide = Math.max(v.b, v.foot), U = Math.min(6.5 / wide, 5.2 / v.h);
    const line = (K, x0, y0, x1, y1, hex, w) => { const o = h.group(K.root, x0, y0, 0.12), L = Math.hypot(x1 - x0, y1 - y0); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); h.box(o, L, w || 0.1, w || 0.1, hex, L / 2, 0, 0, 1); };
    const glass = (p, w, hh, z, op) => { const m = new T.Mesh(pane, new T.MeshBasicMaterial({ color: new T.Color("#7fdcff"), transparent: true, opacity: op, depthWrite: false })); m.scale.set(w, hh, 1); m.position.set(w / 2, hh / 2, z); m.layers.set(1); m.renderOrder = 2; p.add(m); }, edge = (p, w, hh, x, y) => h.box(p, w, hh, 0.04, "#8fe4ff", x, y, 0.33, 1.25);
    return kit(cur, h, s, { draw(K) { const st = K.stage, X = (n) => n * U, B = st ? v.b : s.b, H = st ? v.h : s.h;
        // The sail itself, in thin strips so that any leaning triangle fills cleanly.
        const N = 26; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, x0 = v.foot * t, w = v.b * (1 - t); h.box(K.root, X(w), X(v.h / N) * 1.02, 0.1, ORANGE, X(x0 + w / 2), X(v.h * t), 0, st > 90 ? 1.15 : 0.85); }
        line(K, 0, 0, X(v.b), 0, CREAM); line(K, 0, 0, X(v.foot), X(v.h), CREAM); line(K, X(v.b), 0, X(v.foot), X(v.h), CREAM); for (let i = 0; i < 9; i++) h.box(K.root, 0.09, X(v.h) / 16, 0.05, "#ffffff", X(v.foot), (X(v.h) * (i + 0.4)) / 9, 0.42, 1.4); if (v.out) line(K, X(v.b), 0, X(v.foot), 0, SLATE, 0.05); { const a = Math.min(0.3, U * 0.6), d = v.foot > v.b / 2 ? -a : a; h.box(K.root, 0.05, a, 0.05, TEAL, X(v.foot) + d, a / 2, 0.2, 1.1); h.box(K.root, a, 0.05, 0.05, TEAL, X(v.foot) + d / 2, a, 0.2, 1.1); }
        // The rectangle the player builds: see-through, in front of the triangle, with its own bright grid.
        glass(K.root, X(B), X(H), 0.3, 0.17); for (let x = 0; x <= B; x++) edge(K.root, x === 0 || x === B ? 0.1 : 0.04, X(H) + 0.1, X(x), X(H) / 2); for (let y = 0; y <= H; y++) edge(K.root, X(B) + 0.1, y === 0 || y === H ? 0.1 : 0.04, X(B) / 2, X(y)); if (!st) for (let x = 0; x < Math.min(12, wide + 1); x++) for (let y = 0; y < Math.min(12, v.h + 1); y++) K.tap(X(x + 0.5), X(y + 0.5), U, U, { x, y });
        K.lab("b", `${v.b} m`, X(v.b) / 2, -0.55); K.lab("h", `${v.h} m`, X(v.foot) + (v.out ? 0.65 : 0.55), X(v.h) * (v.out ? 0.5 : 0.3), "", 0.5);
        K.lab("rb", `${B} m`, X(B) / 2, X(H) + (innerHeight < 520 ? 0.6 : 0.42), "blue"); K.lab("rh", `${H} m`, -0.62, X(H) / 2, "blue");      // the rectangle's own sides, in its own colour. The slanting side is only in the words of the question
        if (st > 1) K.lab("t", st > 90 ? `${v.A} × ${v.c} = ${v.A * v.c}` : st > 2 ? `Triangle: ${v.box} ÷ 2 = ${v.A} m²` : `Rectangle: ${v.b} × ${v.h} = ${v.box} m²`, X(wide) / 2, X(v.h) + (innerHeight < 520 ? 2.15 : 1.12), "good"); },
      api: (K) => { const set = (k, d) => { const q = s[k] + d; if (q < 1) return; if (q > 12) { h.say("That is too big. Look at the lengths again.", "soft"); FW.audio.soft(); return; } s[k] = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); K.draw(); h.paint(); }; return { note: "The dotted line goes straight up", intro: "Build a rectangle as wide and as high as the triangle.", tap: (d) => { s.b = d.x + 1; s.h = d.y + 1; FW.audio.place(4); K.draw(); h.paint(); }, ready: () => s.b * s.h > 1, bounds: () => ({ x0: -1.4, x1: Math.max(wide, K.stage ? 0 : s.b) * U + 1.3, y0: -1, y1: Math.max(v.h, K.stage ? 0 : s.h) * U + (innerHeight < 520 ? 2.6 : 1.55) }), controls(el) { stepper(el, "b", "Base (m)", s.b, (d) => set("b", d)); stepper(el, "h", "Height (m)", s.h, (d) => set("h", d)); } }; } });
  }

  // ---- fraction of a fraction: paint some of the equal parts yellow, cut every part into pieces, then paint some of the yellow blue. The colour change says the rest ----
  function field(cur, h) {
    const YELLOW = "#f3c62f", GREEN = "#43b04a", GREY = "#66727d", P = 1.5, G = 0.32, H = 3.3, s = { part: 1, a: 0, c: 0 }, on = new Set(), cut = new Set(); let wet = -1; const v = cur.rift.v;
    const count = () => { s.a = on.size; s.c = cut.size; }, flip = (set, i) => { set.has(i) ? set.delete(i) : set.add(i); }, first = (n, set, want) => Array.from({ length: n }, (_, i) => i).find((i) => set.has(i) === want), last = (set) => Math.max(...set);
    return kit(cur, h, s, { draw(K) {
        const st = K.stage, n = s.part === 1 ? 1 : v.d, e = H / n; for (let x = 0; x < v.b; x++) { const x0 = x * (P + G) + P / 2, y = on.has(x); for (let k = 0; k < n; k++) { const both = y && cut.has(k), y0 = H - (k + 0.5) * e; h.box(K.root, P, e - (n > 1 ? 0.09 : 0), both ? 0.6 : 0.4, both ? (wet === k ? BLUE : GREEN) : y ? YELLOW : GREY, x0, y0, both ? 0.1 : 0, both ? 1 : y ? 0.95 : 0.8); if (st > 3) K.face(v.u, x0, y0, 0.42, Math.min(1.4, e * 1.5), !y); if (!st && (s.part === 1 || y)) K.tap(x0, y0, P, e, { x, k }); } }
        K.w = v.b * (P + G) - G; const mid = K.w / 2, say = s.part === 1 ? `All of it = ${v.T}` : st > 90 ? `${v.got} × ${v.u} = ${v.got * v.u}` : st > 2 ? `${v.got} green pieces out of ${v.cells}` : st > 1 ? `${v.cells} pieces = ${v.T}` : `All of it = ${v.T}`; K.lab("t", say, mid, H + 0.5, st > 90 ? "good" : ""); },
      api: (K) => {
        const paint = (d) => { count(); d > 0 ? FW.audio.place(s.a + s.c) : FW.audio.remove(); K.draw(); h.paint(); }, dip = (k) => { wet = k; h.after(0.4, () => { if (wet === k) { wet = -1; K.draw(); } }); };
        const one = (i) => { if (i === undefined || i < 0) return; const add = !on.has(i); flip(on, i); paint(add ? 1 : -1); }, two = (i) => { if (i === undefined || i < 0) return; const add = !cut.has(i); flip(cut, i); if (add) dip(i); paint(add ? 1 : -1); };
        const o = { note: "", intro: `Here are ${v.b} equal parts. Click them to paint ${v.a}/${v.b} yellow.`, ready: () => (s.part === 1 ? s.a : s.c) > 0, bounds: () => ({ x0: -0.4, x1: K.w + 0.4, y0: -0.3, y1: H + 0.95 }), tap: (d) => (s.part === 1 ? one(d.x) : two(d.k)),
          more() { if (s.part > 1) return false; s.part = 2; on.clear(); for (let i = 0; i < v.a; i++) on.add(i); count(); cur.kit.intro = `Now every part is cut into ${v.d} pieces. Paint ${v.c}/${v.d} of each yellow part blue.`; K.draw(); return true; },
          controls(el) { stepper(el, "a", `${K.nm(0)}: ${v.b} parts`, s.a, (d) => (s.part > 1 ? 0 : one(d > 0 ? first(v.b, on, false) : last(on))), YELLOW); if (s.part > 1) { el.lastChild.classList.add("set"); stepper(el, "c", `${K.nm(1)}: ${v.d} pieces in each`, s.c, (d) => two(d > 0 ? first(v.d, cut, false) : last(cut)), GREEN); } } };
        return o; } });
  }
  Object.assign(FW.kits, { percent, rate, sail, field });
})(window);

/* FRACTURA 3D — anvil puzzles for the families in engine/p5.js. Same shape as kits2.js: build the picture first, then the numbers. */
(function (g) {
  "use strict";
  const FW = g.FW, { stepper } = FW.kits, { kit, brick, cap, ORANGE, TEAL, BLUE, RED, CREAM, SLATE, GOLD } = FW.kitbox;

  const tight = () => innerWidth < 700 || innerHeight < 520;                // a phone: short labels only
  // ---- percentage: the whole is 10 blocks of 10% ----
  function percent(cur, h) {
    const s = { cut: 0 };
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage, keep = 10 - s.cut, gap = st > 2 ? 0.6 : 0; for (let i = 0; i < 10; i++) { const off = i >= keep, x = i + (off ? gap : 0); brick(h, K.root, x, 0, off ? TEAL : null); if (st > 1 || !tight() || !i) K.lab("b" + i, st > 1 ? v.u : "10%", x + 0.5, 0, "mini", 0.6); } const cx = Math.min(tight() ? 8.4 : 9.4, keep + s.cut / 2); if (!st) { K.lab("W", `100% = ${v.W}`, 5, 1.15); if (s.cut) K.lab("c", `${s.cut * 10}%`, keep + s.cut / 2, -0.95, "good"); return; } K.lab("W", `100% = ${v.W}`, 5, 1.15); K.lab("c", st > 2 ? `${v.p}% = ${v.cut} ${K.nm(0)}` : `${v.p}% ${K.nm(0)}`, cx + gap, -0.95, st > 90 ? "" : "good"); if (st > 2) K.lab("k", st > 90 ? `${v.left} ${K.nm(1)}` : K.nm(1), Math.min(keep / 2, tight() ? cx - 5 : 9), -0.95, st > 90 ? "good" : "want"); },
      api: (K, set) => ({ note: "1 block = 10%", intro: `The bar is all ${K.v.W}. Mark the ${K.v.p}%.`, ready: () => s.cut > 0, bounds: () => ({ x0: -0.8, x1: 11.4, y0: -1.5, y1: 1.7 }), controls: (el) => stepper(el, "cut", cap(K.nm(0)) + ", in blocks of 10%", s.cut, (d) => set("cut", d, 9, "That would be everything.")) }) });
  }

  // ---- rate: share the work into minutes ----
  function rate(cur, h) {
    const s = { cols: 1 }, U = 0.62, G = 0.95, item = (K, x, y, hex) => { h.box(K.root, U * 0.86, U * 0.86, 0.5, hex, x, y, 0, 0.92); h.box(K.root, U * 0.88, 0.07, 0.52, CREAM, x, y + U * 0.36, 0, 0.8); };
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage, end = st > 3, cols = end ? v.m : s.cols, each = end ? v.r : Math.floor(v.T0 / s.cols), over = end ? 0 : v.T0 - each * s.cols, split = each > 10 ? Math.ceil(each / 10) : 1, step = split * U + G - U; K.top = (Math.min(10, each) + 0.5) * U;
        for (let c = 0; c < cols; c++) { const x0 = c * step; h.box(K.root, split * U + 0.12, 0.1, 0.8, SLATE, x0 + ((split - 1) * U) / 2, -0.37, 0, 0.8); for (let i = 0; i < each; i++) item(K, x0 + Math.floor(i / 10) * U, (i % 10) * U, c % 2 ? BLUE : ORANGE); if (cols > 1) K.lab("m" + c, cols > 7 || tight() ? c + 1 : `${c + 1} min`, x0 + ((split - 1) * U) / 2, -0.85, "mini"); }
        K.w = cols * step; for (let i = 0; i < over; i++) item(K, K.w + 0.5 + Math.floor(i / 10) * U, (i % 10) * U, RED); if (over) { K.lab("o", `${over} over`, K.w + 0.6, K.top + 0.15, "want"); K.w += 1.4; }
        K.lab("t", end ? `${v.m} × ${v.r} = ${v.rest} ${K.nm(0)}` : st > 1 ? `1 minute = ${v.r}` : st ? `${v.T0} ${K.nm(0)} in ${v.n} minutes` : `${v.T0} ${K.nm(0)}`, Math.max(0.8, (K.w - G) / 2), K.top + 0.75, st ? "good" : ""); },
      api: (K) => ({ note: "1 group = 1 minute", intro: `Share the ${K.v.T0} equally, 1 group for each minute.`, ready: () => s.cols > 1, bounds: () => ({ x0: -1.2, x1: Math.max(4, K.w) + 0.3, y0: -1.2, y1: K.top + 1.2 }), controls: (el) => stepper(el, "cols", "Groups", s.cols, (d) => { const q = s.cols + d; if (q < 1) return; if (q > 8) { h.say("Make 1 group for each minute. That is too many.", "soft"); FW.audio.soft(); return; } s.cols = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); K.draw(); h.paint(); }) }) });
  }

  // ---- area of a triangle: the rectangle with the same base and height ----
  function sail(cur, h) {
    const v = cur.rift.v, s = { b: 1, h: 1 }, wide = Math.max(v.b, v.foot), U = Math.min(6.5 / wide, 5.2 / v.h);
    const line = (K, x0, y0, x1, y1, hex, w) => { const o = h.group(K.root, x0, y0, 0.12), L = Math.hypot(x1 - x0, y1 - y0); o.rotation.z = Math.atan2(y1 - y0, x1 - x0); h.box(o, L, w || 0.1, w || 0.1, hex, L / 2, 0, 0, 1); };
    return kit(cur, h, s, { draw(K) { const st = K.stage, X = (n) => n * U, B = st ? v.b : s.b, H = st ? v.h : s.h;
        for (let x = 0; x < B; x++) for (let y = 0; y < H; y++) h.box(K.root, U * 0.92, U * 0.92, 0.12, st > 1 ? "#1f7f86" : "#39545f", X(x + 0.5), X(y + 0.5), -0.25, st > 1 ? 0.9 : 0.75);
        // The sail itself, in thin strips so that any leaning triangle fills cleanly.
        const N = 26; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, x0 = v.foot * t, w = v.b * (1 - t); h.box(K.root, X(w), X(v.h / N) * 1.02, 0.1, ORANGE, X(x0 + w / 2), X(v.h * t), 0, st > 90 ? 1.15 : 0.85); }
        line(K, 0, 0, X(v.b), 0, CREAM); line(K, 0, 0, X(v.foot), X(v.h), CREAM); line(K, X(v.b), 0, X(v.foot), X(v.h), CREAM); for (let i = 0; i < 9; i++) h.box(K.root, 0.07, X(v.h) / 16, 0.07, TEAL, X(v.foot), (X(v.h) * (i + 0.4)) / 9, 0.2, 1.1); if (v.out) line(K, X(v.b), 0, X(v.foot), 0, SLATE, 0.05); { const a = Math.min(0.3, U * 0.6), d = v.foot > v.b / 2 ? -a : a; h.box(K.root, 0.05, a, 0.05, TEAL, X(v.foot) + d, a / 2, 0.2, 1.1); h.box(K.root, a, 0.05, 0.05, TEAL, X(v.foot) + d / 2, a, 0.2, 1.1); }
        K.lab("b", `${v.b} m`, X(v.b) / 2, -0.55); K.lab("s", `${v.slant} m`, X(v.foot) / 2 - 0.55, X(v.h) / 2 + 0.35); K.lab("h", `${v.h} m`, X(v.foot) + (v.out ? 0.65 : 0.55), X(v.h) * (v.out ? 0.5 : 0.3), v.out ? "" : "mini", 0.4);
        if (st > 1) K.lab("t", st > 90 ? `${v.A} × ${v.c} = ${v.A * v.c}` : st > 2 ? `Half: ${v.A} m²` : `${v.b} × ${v.h} = ${v.box} m²`, X(wide) / 2, X(v.h) + 0.6, "good"); },
      api: (K) => { const set = (k, d) => { const q = s[k] + d; if (q < 1) return; if (q > 12) { h.say("That is too big. Look at the lengths again.", "soft"); FW.audio.soft(); return; } s[k] = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); K.draw(); h.paint(); }; return { note: "The dotted line goes straight up", intro: "Build a rectangle as wide and as high as the triangle.", ready: () => s.b * s.h > 1, bounds: () => ({ x0: -1.4, x1: Math.max(wide, K.stage ? 0 : s.b) * U + 1.3, y0: -1, y1: Math.max(v.h, K.stage ? 0 : s.h) * U + 1.1 }), controls(el) { stepper(el, "b", "Base (m)", s.b, (d) => set("b", d)); stepper(el, "h", "Height (m)", s.h, (d) => set("h", d)); } }; } });
  }

  // ---- fraction of a fraction: columns, then rows, and where they cross ----
  function field(cur, h) {
    const s = { a: 0, c: 0 }, X = 1.35, Y = 0.95;
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage; for (let x = 0; x < v.b; x++) for (let y = 0; y < v.d; y++) { const A = x < s.a, C = y < s.c, both = A && C; h.box(K.root, X * 0.94, Y * 0.92, both ? 0.7 : 0.3, both ? GOLD : A ? v.tint : C ? BLUE : SLATE, (x + 0.5) * X, (v.d - y - 0.5) * Y, both ? 0.2 : 0, both ? 1.05 : A || C ? 0.8 : 0.7); if (st > 3) K.lab(`p${x}${y}`, v.u, (x + 0.5) * X, (v.d - y - 0.5) * Y, "mini", both ? 0.7 : 0.4); }
        if (s.a) { h.box(K.root, s.a * X - 0.1, 0.07, 0.07, CREAM, (s.a * X) / 2, v.d * Y + 0.18, 0.2, 1); K.lab("a", `${K.nm(0)} ${s.a}/${v.b}`, (s.a * X) / 2, v.d * Y + 0.55); } if (s.c) { h.box(K.root, 0.07, s.c * Y - 0.1, 0.07, "#8cc4f5", -0.2, (v.d - s.c / 2) * Y, 0.2, 1); K.lab("c", `${s.c}/${v.d}`, -0.75, (v.d - s.c / 2) * Y); }
        if (st) K.lab("t", st > 90 ? `${v.got} × ${v.u} = ${v.got * v.u}` : st > 2 ? `${v.got} of ${v.cells} pieces: ${K.nm(1)}` : st > 1 ? `${v.cells} pieces = ${v.T}` : `All of it = ${v.T}`, (v.b * X) / 2, -0.5, "good"); },
      api: (K, set) => ({ note: "Gold = in both", intro: "Shade the first part in columns. Then the second part in rows.", ready: () => s.a + s.c > 0, bounds: () => ({ x0: -1.4, x1: K.v.b * X + 0.6, y0: -0.95, y1: K.v.d * Y + 1 }), controls(el) { stepper(el, "a", `${K.nm(0)}: columns (of ${K.v.b})`, s.a, (d) => set("a", d, K.v.b)); stepper(el, "c", `${K.nm(1)}: rows (of ${K.v.d})`, s.c, (d) => set("c", d, K.v.d)); } }) });
  }
  Object.assign(FW.kits, { percent, rate, sail, field });
})(window);

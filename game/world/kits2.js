/* FRACTURA 3D — anvil puzzles for the families in engine/topics.js. Same shape as kits.js: the player first builds the picture
   the words describe, then the numbers are asked for, and the picture shows every step as it is solved. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, cap = (s) => s[0].toUpperCase() + s.slice(1), RAD = Math.PI / 180;
  const ORANGE = "#f0791f", TEAL = "#2fd0c4", BLUE = "#4a90d9", RED = "#d8503a", CREAM = "#fff6df", SLATE = "#4a5560", GOLD = "#d9a441";
  const { stepper } = FW.kits, many = (n, t) => (n === 1 ? t : /x$/.test(t) ? t + "es" : /ch$/.test(t) ? t + "es" : t + "s");
  // One block of a bar model: 1 wide, with a bright top edge.
  const brick = (h, p, x, y, hex, w) => { h.box(p, (w || 1) - 0.06, 0.9, 0.9, hex || ORANGE, x + (w || 1) / 2, y, 0, 0.95); h.box(p, (w || 1) - 0.05, 0.09, 0.92, hex ? "#9ff5ec" : "#ffce6b", x + (w || 1) / 2, y + 0.42, 0, 1.2); };
  const ghost = (h, p, x, y, w) => { [0.42, -0.42].forEach((d) => h.box(p, w - 0.08, 0.05, 0.05, CREAM, x + w / 2, y + d, 0.4, 0.8)); [0.04, w - 0.04].forEach((d) => h.box(p, 0.05, 0.84, 0.05, CREAM, x + d, y, 0.4, 0.8)); };
  const bracket = (h, p, x, y0, y1) => { h.box(p, 0.07, y1 - y0, 0.07, TEAL, x, (y0 + y1) / 2, 0.4, 0.95); [y0, y1].forEach((y) => h.box(p, 0.28, 0.07, 0.07, TEAL, x - 0.12, y, 0.4, 0.95)); };
  const left = () => (innerWidth < 760 ? 3 : 3.4);
  // Most kits redraw themselves from their state; this holds the shared parts.
  function kit(cur, h, s, o) {
    const root = h.group(cur.rig), K = { stage: 0, root, v: cur.rift.v, nm: (i) => (cur.exam ? cur.rift.v.exam : cur.rift.v.names)[i], draw() { root.clear(); K.labs = []; o.draw(K); }, lab: (id, html, x, y, cls, z) => K.labs.push({ id, html: `<b>${html}</b>`, x, y, z, cls: cls || "" }) }; K.labs = [];
    const set = (k, d, max, msg) => { const q = s[k] + d; if (q < 0) return; if (q > max) { h.say(msg || "That is more than you need. Read it again.", "soft"); FW.audio.soft(); return; } s[k] = q; d > 0 ? FW.audio.place(q) : FW.audio.remove(); K.draw(); h.paint(); };
    K.set = set; K.draw();
    return Object.assign({ state: s, go: "That is it", ready: () => true, labels: () => K.labs, begin() { K.stage = 1; K.draw(); }, step(i) { K.stage = i + 2; K.draw(); }, finish() { K.stage = 99; K.draw(); return 1.7; } }, o.api(K, set));
  }

  // ---- grouping: build one set, then see how many there are ----
  function group(cur, h) {
    const s = { a: 0, b: 0 }, fig = (p, x, y, hex, k) => { h.box(p, 0.56 * k, 0.8 * k, 0.4 * k, hex, x, y + 0.4 * k, 0, 0.9); h.box(p, 0.36 * k, 0.34 * k, 0.36 * k, "#e8c49a", x, y + 1.0 * k, 0, 0.9); };
    const set1 = (K, x, y, a, b, k, hot) => { h.box(K.root, Math.max(1, a + b) * 0.8 * k + 0.2, 0.12, 0.9 * k, SLATE, x, y - 0.06, 0, 0.7); for (let i = 0; i < a + b; i++) fig(K.root, x + (i - (a + b - 1) / 2) * 0.8 * k, y, i < a ? RED : BLUE, hot && i >= a ? k * 0.8 : k); };
    const cols = (n) => (innerWidth < innerHeight ? (n > 6 ? 3 : 2) : Math.ceil(Math.sqrt(n * 1.4)));
    return kit(cur, h, s, { draw(K) { const v = K.v; if (K.stage < 3) { set1(K, 0, 0, s.a, s.b, 1.4); K.w = Math.max(4, (s.a + s.b) * 1.12 + 1); K.y1 = 2.4; if (K.stage) K.lab("s", K.stage > 1 ? `1 ${cur.exam ? v.xset : v.set} = ${v.s}` : `1 ${cur.exam ? v.xset : v.set}`, 0, 2.2, "good"); return; } const c = cols(v.n), rows = Math.ceil(v.n / c), k = 0.75, W = v.s * 0.8 * k + 0.7; for (let i = 0; i < v.n; i++) set1(K, ((i % c) - (c - 1) / 2) * W, (rows - 1 - Math.floor(i / c)) * 1.5, v.a, v.b, k, K.stage > 90); K.w = c * W + 0.4; K.y1 = rows * 1.5 + 0.7; K.lab("s", K.stage > 90 ? `${v.n} × ${v.a} = ${v.a * v.n} ${many(2, K.nm(0))}` : `${v.n} sets of ${v.s} = ${v.T}`, 0, K.y1 - 0.3, "good"); },
      api: (K, set) => ({ note: "", intro: `What is in 1 ${cur.exam ? K.v.xset : K.v.set}? Put them in.`, ready: () => s.a + s.b > 0, bounds: () => ({ x0: -K.w / 2, x1: K.w / 2, y0: -0.4, y1: K.y1 }), controls: (el) => ["a", "b"].forEach((k, i) => stepper(el, k, cap(many(2, K.nm(i))), s[k], (d) => set(k, d, 6))) }) });
  }

  // ---- before and after: draw the end, and the part that was lost appears ----
  function change(cur, h) {
    const s = { a: 0, b: 0 }, Y = 1.5; let u = "";
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage; [[s.a, Y], [s.b, 0]].forEach(([n, y]) => { h.box(K.root, 9, 0.1, 1, SLATE, 4.5, y - 0.52, 0, 0.6); for (let i = 0; i < n; i++) { brick(h, K.root, i, y); if (u) K.lab(`u${i}${y}`, u, i + 0.5, y, "mini", 0.6); } }); K.lab("na", K.nm(0), -1.5, Y); K.lab("nb", K.nm(1), -1.5, 0); if (!st) return K.lab("t", "After", 1, Y + 1.05); if (st > 90) { for (let i = 1; i < v.k; i++) { brick(h, K.root, i, Y, TEAL); K.lab(`g${i}`, u, i + 0.5, Y, "mini", 0.6); } K.lab("t", `At first: ${v.x} each`, v.k / 2, Y + 1.05, "good"); return; } ghost(h, K.root, 1, Y, v.k - 1); K.lab("t", `${cur.exam ? "gave away" : "lost"} ${v.g}`, 1 + (v.k - 1) / 2, Y + 1.0, "good"); },
      api: (K, set) => ({ note: "", intro: "Draw the bars AFTER the change.", ready: () => s.a > 0 && s.b > 0, bounds: () => ({ x0: -left(), x1: Math.max(5, s.a, s.b) + 0.5, y0: -0.7, y1: Y + 1.4 }), controls: (el) => ["a", "b"].forEach((k, i) => stepper(el, k, cap(K.nm(i)), s[k], (d) => set(k, d, 9, "Use equal shares, not one block for each. You need far fewer."))), step(i, val) { if (i === 1) u = String(val); K.stage = i + 2; K.draw(); } }) });
  }

  // ---- stacking: equal bars in a pile, with the extra pieces sticking out ----
  function stack(cur, h) {
    const s = { bars: 0, extra: 0 }, H = 0.95, W = 3.4, E = 1.3;
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage; for (let i = 0; i < s.bars; i++) { const y = (s.bars - 1 - i) * H; brick(h, K.root, 0, y, null, W); if (i < s.extra && st < 3) { brick(h, K.root, W + 0.05, y, TEAL, E); if (st) K.lab("e" + i, v.d, W + E / 2, y, "mini", 0.6); } if (st) K.lab("n" + i, K.nm(i < v.m ? 0 : 1), st > 3 ? -1.1 : W / 2, y, st > 3 ? "" : "mini", st > 3 ? 0 : 0.6); if (st > 3) K.lab("p" + i, v.p, W / 2, y, "mini", 0.6); } if (st > 90) { brick(h, K.root, W + 0.05, (s.bars - 1) * H, TEAL, E); K.lab("sum", `${v.p} + ${v.d} = ${v.p + v.d}`, W + E + 1.2, (s.bars - 1) * H, "good"); return; } if (st && s.bars) { const x = W + (st < 3 ? E : 0) + 0.5; bracket(h, K.root, x, -0.45, (s.bars - 1) * H + 0.45); K.lab("T", st < 3 ? v.T : v.T - v.E, x + 0.75, ((s.bars - 1) * H) / 2, "good"); } },
      api: (K, set) => ({ note: `Extra piece = the ${K.v.d} more`, intro: "Stack 1 bar for each thing bought. Add the extra pieces.", ready: () => s.bars > 0, bounds: () => ({ x0: -1.9, x1: W + E + 2, y0: -0.7, y1: Math.max(2, s.bars) * H }), controls(el) { stepper(el, "bars", "Equal bars", s.bars, (d) => { if (d < 0 && s.extra >= s.bars) s.extra = Math.max(0, s.bars - 1); set("bars", d, 7); }); stepper(el, "extra", "Bars with an extra piece", s.extra, (d) => set("extra", d, s.bars, "Lay the equal bars first.")); } }) });
  }

  // ---- repeated identity: the middle bar is measured by one sentence and measures the next ----
  function same(cur, h) {
    const s = { mid: 0, top: 0 }, Y = 1.3; let u = "";
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage; [[s.top, 2 * Y, 0], [s.mid, Y, 1], [1, 0, 2]].forEach(([n, y, i]) => { h.box(K.root, Math.max(10, s.top), 0.1, 1, SLATE, Math.max(10, s.top) / 2, y - 0.52, 0, 0.6); for (let k = 0; k < n; k++) { brick(h, K.root, k, y, i === 1 ? TEAL : null); if (u) K.lab(`u${i}${k}`, u, k + 0.5, y, "mini", 0.6); } if (i === 0 && st) for (let k = v.j; k < n; k += v.j) h.box(K.root, 0.09, 1.15, 1, TEAL, k, y, 0.05, 1.1); K.lab("n" + i, K.nm(i), -1.5, y, i === 1 ? "good" : ""); }); if (st) { const x = v.j * v.k + 0.5; bracket(h, K.root, x, -0.45, 2 * Y + 0.45); K.lab("T", st > 90 ? `${K.nm(0)}: ${v.j * v.k * v.u}` : v.T, st > 90 ? x / 2 : x + 0.75, st > 90 ? 2 * Y + 0.95 : Y, "good"); } },
      api: (K, set) => ({ note: "", intro: `The shortest bar is 1 block. Build ${cur.exam ? "" : "the "}${K.nm(1)} from it, then ${cur.exam ? "" : "the "}${K.nm(0)}.`, ready: () => s.mid > 0 && s.top > 0, bounds: () => ({ x0: -left(), x1: Math.max(5, s.top, s.mid) + 1.7, y0: -0.7, y1: 2 * Y + 1.1 }), controls: (el) => ["mid", "top"].forEach((k, i) => stepper(el, k, cap(K.nm(1 - i)), s[k], (d) => set(k, d, 12))), step(i, val) { if (i === 1) u = String(val); K.stage = i + 2; K.draw(); } }) });
  }

  // ---- working backwards: a row of gates, each with its opposite ----
  // The arrows are drawn over anything that stands in front of them. While the numbers are asked for, one arrow blinks and a spark runs along it: that is the way to go, and the typed answer lands where it points.
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function undo(cur, h) {
    const v = cur.rift.v, s = { back: [null, null, null] }, vals = [v.x, v.y, v.w, v.z], G = 2.9, top = () => Object.assign(h.flat.clone(), { depthFunc: T.AlwaysDepth }), glow = top(), rest = top(), plain = top(); rest.color.setScalar(0.4); let spark = null, from = 0, t = 0, typed = "";
    const arrow = (K, x, m, w) => { const own = (o) => { o.material = m; o.renderOrder = 9; }; own(h.box(K.root, 1.7, w, w, TEAL, x, -1.15, 0.2, 1)); [[-0.7, 0.14, 35], [-0.7, -0.14, -35]].forEach(([a, b, r]) => { const o = h.group(K.root, x + a, -1.15 + b, 0.2); o.rotation.z = r * RAD; own(h.box(o, 0.42, w, w, TEAL, 0, 0, 0, 1)); }); };
    return kit(cur, h, s, { draw(K) {
      const known = K.stage > 90 ? 0 : K.stage < 2 ? 3 : 4 - K.stage, live = K.stage && K.stage < 90 ? known - 1 : -1; spark = null;
      for (let i = 0; i < 4; i++) {
        const on = i >= known; h.box(K.root, 1.35, 1.35, 0.9, on ? GOLD : SLATE, i * G, 0, 0, on ? 0.8 : 0.7); K.lab("v" + i, on ? vals[i] : i === live && typed ? typed : "?", i * G, 0, on ? "" : i === live ? "want blink" : "want", 0.6); if (i === 3) break;
        const x = (i + 0.5) * G; [-0.55, 0.55].forEach((d) => h.box(K.root, 0.2, 1.9, 0.5, "#7a7094", x + d, 0.2, 0, 0.9)); h.box(K.root, 1.5, 0.25, 0.6, "#a892d0", x, 1.25, 0, 0.9); K.lab("o" + i, v.ops[i].join(" "), x, 0.2, "", 0.4); if (!s.back[i]) continue;
        arrow(K, x, i === live ? glow : live >= 0 ? rest : plain, i === live ? 0.13 : 0.08); K.lab("b" + i, s.back[i], x, -1.75, i === live ? "good blink" : live >= 0 ? "good dim" : "good"); if (i === live) { from = x + 0.85; spark = h.box(K.root, 0.24, 0.24, 0.24, CREAM, from, -1.15, 0.4, 1.6); spark.material = plain; spark.renderOrder = 10; spark.visible = !still; }
      } },
      api: (K) => ({ note: "", intro: "What happens if you work backwards?", then: "Follow the blinking arrow.", next: "Yes. Follow the next arrow.", tick(dt) { t += dt; glow.color.setScalar(still ? 1.3 : 1 + 0.65 * Math.sin(t * 6)); if (spark) spark.position.x = from - 1.7 * ((t * 0.8) % 1); }, typing(q) { typed = q; K.draw(); }, ready: () => s.back.every(Boolean), bounds: () => ({ x0: -1.1, x1: 3 * G + 1.1, y0: -2.1, y1: 1.7 }), controls: (el) => v.ops.forEach((o, i) => { const d = document.createElement("div"); d.className = "frow two"; d.innerHTML = `<span>${o.join(" ")} becomes</span>`; [v.back[i], o].map((q) => q.join(" ")).sort((a, b) => (a + i < b + i ? -1 : 1)).forEach((q) => { const b = document.createElement("button"); b.type = "button"; b.dataset.undo = i + " " + q; b.textContent = q; b.className = s.back[i] === q ? "on" : ""; b.onclick = () => { s.back[i] = q; FW.audio.place(3 + i); K.draw(); h.paint(); }; d.appendChild(b); }); el.appendChild(d); }) }) });
  }

  // ---- time: a real clock face ----
  function clock(cur, h) {
    const s = { h: 12, m: 0 }, R = 2.6, v = cur.rift.v; let now = null, arms;
    const hands = (t) => { now = t; arms[0].rotation.z = -((t / 60) % 12) * 30 * RAD; arms[1].rotation.z = -(t % 60) * 6 * RAD; }, sweep = (a, b, sec) => h.tween(sec, (t) => { const e = t * t * (3 - 2 * t); hands(a + (b - a) * e); K0.labs = K0.labs.filter((l) => l.id !== "d"); K0.lab("d", FW_h24(now), 0, -R - 0.95, "good"); }); let K0;
    const FW_h24 = (t) => g.FracturaTrials.h24(Math.floor(Math.round(t) / 60), Math.round(t) % 60);
    return kit(cur, h, s, { draw(K) { K0 = K; for (let i = 0; i < 60; i++) { const a = i * 6 * RAD, big = i % 5 === 0, o = h.group(K.root, Math.sin(a) * R, Math.cos(a) * R, 0); o.rotation.z = -a; h.box(o, big ? 0.14 : 0.06, big ? 0.42 : 0.2, 0.1, big ? GOLD : CREAM, 0, 0, 0, 0.9); } for (let i = 0; i < 36; i++) { const a = i * 10 * RAD, o = h.group(K.root, Math.sin(a) * (R + 0.5), Math.cos(a) * (R + 0.5), -0.1); o.rotation.z = -a; h.box(o, 0.56, 0.3, 0.4, "#6b5a3a", 0, 0, 0, 0.8); } h.box(K.root, 0.3, 0.3, 0.3, GOLD, 0, 0, 0.3, 1); arms = [[1.45, 0.2, TEAL], [2.15, 0.12, ORANGE]].map(([l, w, c], i) => { const o = h.group(K.root, 0, 0, 0.15 + i * 0.12); h.box(o, w, l, 0.1, c, 0, l / 2 - 0.15, 0, 1); return o; }); hands(now === null ? s.h * 60 + s.m : now); [12, 3, 6, 9].forEach((n) => { const a = n * 30 * RAD; K.lab("h" + n, n, Math.sin(a) * (R - 0.72), Math.cos(a) * (R - 0.72), "mini"); }); K.lab("d", FW_h24(now), 0, -R - 0.95, "good"); },
      api: (K) => { const move = (dh, dm) => { s.h = (s.h + dh + 24) % 24; s.m = (s.m + dm + 60) % 60; now = null; FW.audio.tick(); K.draw(); h.paint(); }, t0 = v.h * 60 + v.m, t1 = (v.h + 1) * 60, t2 = v.e * 60 + v.f; return { note: "Teal = hours. Orange = minutes.", intro: "Set the START time.", bounds: () => ({ x0: -R - 0.9, x1: R + 0.9, y0: -R - 1.4, y1: R + 0.8 }), controls(el) { stepper(el, "h", "Hour", String(s.h).padStart(2, "0"), (d) => move(d, 0)); stepper(el, "m", "Minute", String(s.m).padStart(2, "0"), (d) => move(0, d * 5)); }, begin() { now = t0; K.draw(); }, step(i) { if (i === 0) sweep(t0, t1, 1); if (i === 1) sweep(t1, t2, 1.6); }, finish: () => 1.2 }; } });
  }

  // ---- tables and line graphs: pick the two days, then read them ----
  function chart(cur, h) {
    const v = cur.rift.v, s = { sel: [] }, X = 1.7, top = v.table ? 0 : Math.ceil(Math.max(...v.vals) / v.g), Y = 0.86, y = (n) => (n / v.g) * Y, guide = new Set();
    const pickDay = (i) => { if (cur.phase !== "build") return; s.sel = s.sel.includes(i) ? s.sel.filter((k) => k !== i) : s.sel.concat(i).slice(-2); FW.audio.place(3 + s.sel.length); };
    return kit(cur, h, s, { draw(K) { const on = (i) => s.sel.includes(i); if (cur.hits) cur.hits.length = 0;
        if (v.table) v.days.forEach((d, i) => { h.box(K.root, X - 0.1, 0.8, 0.3, on(i) ? "#a8551a" : SLATE, i * X, 1, 0, 0.9); h.box(K.root, X - 0.1, 0.95, 0.3, on(i) ? ORANGE : "#6b7683", i * X, 0, 0, on(i) ? 0.9 : 0.6); K.lab("d" + i, d, i * X, 1, "mini", 0.4); K.lab("c" + i, v.vals[i], i * X, 0, "mini", 0.4); h.hit(h.group(K.root, i * X, 0.4, 0), X, 2, { day: i }); });
        else { for (let n = 0; n <= top; n++) { h.box(K.root, X * 4.6, 0.04, 0.04, n ? "#6b7683" : CREAM, X * 2, n * Y, -0.2, n ? 0.6 : 0.9); K.lab("g" + n, n * v.g, -X * 0.62, n * Y, "mini"); } h.box(K.root, 0.05, top * Y, 0.05, CREAM, -X * 0.3, (top * Y) / 2, -0.2, 0.9); v.days.forEach((d, i) => { const yy = y(v.vals[i]); h.box(K.root, 0.34, 0.34, 0.34, on(i) ? TEAL : GOLD, i * X, yy, 0, on(i) ? 1.2 : 0.95); if (i < 4) { const y2 = y(v.vals[i + 1]), o = h.group(K.root, i * X, yy, -0.05); o.rotation.z = Math.atan2(y2 - yy, X); const L = Math.hypot(X, y2 - yy); h.box(o, L, 0.09, 0.09, ORANGE, L / 2, 0, 0, 0.95); } K.lab("d" + i, d, i * X, -0.55, on(i) ? "mini good" : "mini"); h.hit(h.group(K.root, i * X, (top * Y) / 2 - 0.25, 0), X * 0.95, top * Y + 0.6, { day: i }); if (guide.has(i)) { h.box(K.root, i * X + X * 0.3, 0.05, 0.05, TEAL, (i * X - X * 0.3) / 2, yy, 0.1, 1); h.box(K.root, 0.05, yy, 0.05, TEAL, i * X, yy / 2, 0.1, 1); } }); }
        const ans = K.stage > 90 ? cur.rift.answer : null; if (ans !== null) K.lab("ans", `${v.a} ${v.sum ? "+" : "−"} ${v.b} = ${ans}`, X * 2, v.table ? 1.9 : top * Y + 0.45, "good"); },
      api: (K) => ({ note: v.table ? "" : `Each line = ${v.g}`, intro: "Pick the 2 days in the question.", ready: () => s.sel.length === 2, bounds: () => ({ x0: v.table ? -0.9 : -1.5, x1: 4 * X + 0.9, y0: v.table ? -0.7 : -0.9, y1: v.table ? 2.2 : top * Y + 0.7 }), tap: (d) => { pickDay(d.day); K.draw(); h.paint(); }, controls(el) { const d = document.createElement("div"); d.className = "rules days"; v.days.forEach((n, i) => { const b = document.createElement("button"); b.type = "button"; b.dataset.day = i; b.textContent = n; b.className = s.sel.includes(i) ? "on" : ""; b.onclick = () => { pickDay(i); K.draw(); h.paint(); }; d.appendChild(b); }); el.appendChild(d); }, wrong(i) { if (i < 2) { guide.add(i ? v.j : v.i); K.draw(); } } }) });
  }

  // ---- symmetry: carve the missing half ----
  function mirror(cur, h) {
    const v = cur.rift.v, s = { cells: new Set() }, C = 1.05, N = 2 * v.W, done = new Set(v.on.map(([x, y]) => `${x},${y}`)), at = (x, y) => (v.flat ? [y * C, (N - 1 - x) * C] : [x * C, y * C]), last = {};
    return kit(cur, h, s, { draw(K) { if (cur.hits) cur.hits.length = 0; for (let x = 0; x < N; x++) for (let y = 0; y < v.H; y++) { const id = `${x},${y}`, [px, py] = at(x, y), on = done.has(id), mine = s.cells.has(id); h.box(K.root, C * 0.93, C * 0.93, on || mine ? 0.7 : 0.16, on ? ORANGE : mine ? TEAL : x < v.W ? "#39424b" : SLATE, px, py, on || mine ? 0.2 : 0, on || mine ? 0.9 : 0.7); if (x >= v.W && !K.stage) { const o = h.group(K.root, px, py - 0.25, 0.2); h.hit(o, C, C, { x, y }); } }
        for (let i = 0; i < v.H * 2; i++) { const t = (i + 0.25) * C * 0.5 - C * 0.45, m = (v.W - 0.5) * C; v.flat ? h.box(K.root, 0.34, 0.1, 0.1, CREAM, t + 0.1, (N - 0.5 - v.W) * C, 0.75, 1.3) : h.box(K.root, 0.1, 0.34, 0.1, CREAM, m, t + 0.1, 0.75, 1.3); } if (K.stage > 1) K.lab("n", K.stage > 90 ? `${2 * v.n} × ${v.u} = ${cur.rift.answer} cm²` : `${2 * v.n} squares`, ((v.flat ? v.H : N) - 1) * C / 2, (v.flat ? N : v.H) * C - 0.1, "good"); },
      api: (K) => ({ note: "", intro: `${"Click"} squares to finish the other half.`, ready: () => s.cells.size > 0, bounds: () => ({ x0: -C, x1: (v.flat ? v.H : N) * C, y0: -C, y1: (v.flat ? N : v.H) * C + 0.1 }), tap: (d) => { const id = `${d.x},${d.y}`, now = performance.now(); if (K.stage || now - (last[id] || 0) < 300) return; last[id] = now; if (s.cells.has(id)) { s.cells.delete(id); FW.audio.remove(); } else { s.cells.add(id); FW.audio.place(s.cells.size); } K.draw(); h.paint(); }, controls(el) { const d = document.createElement("div"); d.className = "rules"; const b = document.createElement("button"); b.type = "button"; b.textContent = "Clear"; b.onclick = () => { s.cells.clear(); FW.audio.remove(); K.draw(); h.paint(); }; d.appendChild(b); el.appendChild(d); } }) });
  }

  // ---- money: put the shopping on the counter, watch the bill grow ----
  function shop(cur, h) {
    const s = { a: 0, b: 0 }, small = (p, x) => { h.box(p, 0.55, 0.7, 0.5, RED, x, 0.35, 0, 0.95); h.box(p, 0.24, 0.3, 0.24, CREAM, x, 0.83, 0, 0.8); }, large = (p, x) => { h.box(p, 1.2, 1.1, 0.8, BLUE, x, 0.55, 0, 0.95); h.box(p, 1.24, 0.14, 0.84, GOLD, x, 0.8, 0, 1); }, unit = cur.exam ? "$" : "";
    return kit(cur, h, s, { draw(K) { const v = K.v, st = K.stage; let x = 0.5; for (let i = 0; i < s.a; i++) { small(K.root, x); x += 0.85; } K.lab("p", `${unit}${v.p} each`, s.a ? (s.a * 0.85) / 2 : 0.6, 1.6, s.a ? "" : "dim"); const x1 = Math.max(x + 0.7, 2.6); x = x1; for (let i = 0; i < s.b; i++) { large(K.root, x); x += 1.45; } K.lab("q", `${unit}${v.q}`, s.b ? x1 + (s.b - 1) * 0.72 : x1, 1.6, s.b ? "" : "dim"); K.w = Math.max(6, x + 0.3); h.box(K.root, K.w + 0.4, 0.3, 1.4, "#6b4a2c", K.w / 2, -0.17, 0, 0.8); h.box(K.root, K.w + 0.4, 0.12, 1.5, GOLD, K.w / 2, -0.36, 0, 0.8);
        if (st > 90) { for (let i = 0; i < Math.min(14, v.c); i++) h.box(K.root, 0.42, 0.12, 0.42, "#ffcf4a", K.w / 2 + ((i % 7) - 3) * 0.5, -0.75 - Math.floor(i / 7) * 0.2, 0.9, 1.1); K.lab("r", `${v.pay} − ${v.s} = ${v.c} back`, K.w / 2, 2.4, "good"); } else if (st) K.lab("r", st === 1 ? `Paid with ${unit}${v.pay}` : st === 2 ? `${v.n} × ${v.p} = ${v.a}` : `Cost ${unit}${v.s}, paid ${unit}${v.pay}`, K.w / 2, 2.4, "good"); },
      api: (K, set) => ({ note: "", intro: "Put what was bought on the counter.", ready: () => s.a + s.b > 0, bounds: () => ({ x0: -0.4, x1: K.w + 0.4, y0: -1.1, y1: 2.8 }), controls: (el) => ["a", "b"].forEach((k, i) => stepper(el, k, cap(many(i ? 1 : 2, K.nm(i))), s[k], (d) => set(k, d, i ? 3 : 7))) }) });
  }

  // ---- shapes: cut the L where its step is ----
  function ell(cur, h) {
    const v = cur.rift.v, s = { cut: 0 }, U = 6 / Math.max(v.W, v.H * 1.15), G = 0.45;
    return kit(cur, h, s, { draw(K) { const st = K.stage, gap = st ? G : 0; for (let x = 0; x < v.W; x++) for (let y = 0; y < (x < v.w ? v.H : v.h); y++) h.box(K.root, U * 0.93, U * 0.93, 0.3, st && x >= v.w ? BLUE : ORANGE, (x + 0.5) * U + (x >= v.w ? gap : 0), (y + 0.5) * U, 0, 0.85); K.lab("W", `${v.W} m`, (v.W * U + gap) / 2, -0.5); K.lab("H", `${v.H} m`, -0.65, (v.H * U) / 2); K.lab("w", `${v.w} m`, (v.w * U) / 2, v.H * U + 0.42); K.lab("h", `${v.h} m`, v.W * U + gap + 0.65, (v.h * U) / 2);
        if (!st) { h.box(K.root, 0.09, v.H * U + 0.9, 0.09, "#46e6dc", s.cut * U, (v.H * U) / 2, 0.45, 1.3); h.box(K.root, 0.5, 0.28, 0.2, GOLD, s.cut * U, v.H * U + 0.5, 0.45, 1); } if (st > 1) K.lab("A", `${v.A} m²`, (v.w * U) / 2, (v.H * U) / 2, "mini good", 0.4); if (st > 2) K.lab("x", `${v.x} m`, (v.w + v.x / 2) * U + gap, v.h * U + 0.42, "good"); if (st > 3) K.lab("B", `${v.B} m²`, (v.w + v.x / 2) * U + gap, (v.h * U) / 2, "mini good", 0.4); },
      api: (K, set) => ({ note: "Each square = 1 m²", go: "Cut here", intro: "Make 1 cut to get 2 rectangles.", ready: () => s.cut > 0, bounds: () => ({ x0: -1.3, x1: v.W * U + 1.6, y0: -0.9, y1: v.H * U + 0.9 }), controls: (el) => stepper(el, "cut", "Cut (m from the left)", s.cut, (d) => set("cut", d, v.W - 1, "That is the end of the shape.")) }) });
  }
  FW.kitbox = { kit, brick, cap, ORANGE, TEAL, BLUE, RED, CREAM, SLATE, GOLD };      // for kits3.js
  Object.assign(FW.kits, { group, change, stack, same, undo, clock, chart, mirror, shop, ell });
})(window);

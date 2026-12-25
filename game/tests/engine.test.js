/* Run: node game/tests/engine.test.js */
const path = require("path"), assert = require("assert");
["problems", "comparison", "model", "equation", "trials", "topics", "p5", "p6", "methods", "mastery"].forEach((f) => require(path.join(__dirname, "../engine", f + ".js")));
const P = globalThis.FracturaProblems, C = globalThis.FracturaComparison, V = globalThis.FracturaModel, M = globalThis.FracturaMastery;
const canon = (r) => { const st = { rows: {}, placed: {} }; r.rows.forEach((x) => (st.rows[x.key] = { units: x.units, extra: !!x.extra })); r.knowns.forEach((k) => (st.placed[k.id] = k.target)); return st; };
const shown = (r, ctx) => r.steps.forEach((s) => assert(typeof s.w === "string" && !(r.kind === "measure" ? /undefined|NaN|\.\d\d/ : /undefined|NaN|\.\d/).test(s.w) && new RegExp(`(^|\\D)${s.a}(\\D|$)`).test(s.w), "working line must show the step's answer: " + ctx + s.w));
// Every step that is typed: its own sum is accepted, in either order where order does not matter, and a wrong number, sign or order is not.
const EQ = globalThis.FracturaEquation; let typed = 0;
function sums(r, from, ctx) {
  let known = EQ.digits(from); r.steps.forEach((s) => {
    if (s.options || s.mode) return; typed++; { const o = EQ.only(s), one = (x) => EQ.mark(o, [x], s, []); assert(one(s.a).ok && !one(s.a + 1).ok, "answer alone: " + s.w); (s.traps || []).forEach((t) => assert(t.v === s.a || (!one(t.v).ok && one(t.v).msg), "trap: " + s.w)); } const e = EQ.of(s), v = e.boxes.map((b) => b.v), L = e.lines[e.lines.length - 1], at = ctx + " | " + s.w, met = known.concat(EQ.digits(s.q)), ok = (x) => EQ.mark(e, x, s, met); assert(ok(v).ok, "own working refused: " + at + JSON.stringify(ok(v)));
    const off = v.slice(); off[L.out] += 1; const no = ok(off); assert(!no.ok && no.bad.length, "wrong answer accepted: " + at);
    const [i, j] = L.nums.filter((x) => x !== L.out && typeof x === "number"), g = L.signs.find((x) => typeof x === "number"); if (g === undefined) return known = known.concat(EQ.digits(s.w)); EQ.SIGNS.filter((x) => x !== v[g]).forEach((x) => { const q = v.slice(); q[g] = x; assert(!ok(q).ok, "wrong sign accepted: " + at + x); });
    if (j !== undefined && L.signs.length === 1 && v[i] !== v[j]) { const q = v.slice(); q[i] = v[j]; q[j] = v[i]; assert.strictEqual(ok(q).ok, "+×".includes(v[g]), "order: " + at); } known = known.concat(EQ.digits(s.w)); }); }
let n = 0, traps = 0; const stories = new Set();

for (const v of C.VARIANTS) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 800; i++) {
  const r = C.generate(v, lv); n++;
  const ctx = `${v} L${lv} ${r.word}`;
  assert(V.validateBuilder(r, canon(r)).ok, "canonical model rejected: " + ctx); sums(r, r.word, ctx);
  // Solve independently of the generator: find u from the known tag on the model, then check the story.
  const U = r.rows.map((x) => x.units), k = U[0], N = r.knowns[0].value, d = v === "trio" ? r.rows[2].extra : 0, three = v === "trio" && r.word.match(/^(.+) has (\d+) times as many .+? as (.+?)\. (.+) has (\d+) (more|times as many) .+? \3\. They have (\d+) /);
  if (three) { const [, A, a, , c, x, how, T] = three, got = []; for (let one = 1; one <= T; one++) { const cs = how === "more" ? one + +x : one * x; if (one * a + one + cs === +T) got.push([one * a, cs]); } assert.strictEqual(got.length, 1, "one answer only: " + ctx); const ask = r.word.split(". ").pop(), [big, cs] = got[0]; assert.strictEqual(r.answer, ask.startsWith("How many more") ? big - cs : ask.includes(`does ${A} have`) ? big : (assert(ask.includes(`does ${c} have`), ctx), cs), "boss answer: " + ctx); assert(r.steps.length >= 3 && r.hook.includes(` ${T} `) && (lv || T <= 80), ctx); stories.add(r.cast + ask.replace(/\d+/g, "").split(" ")[2] + how); } else assert(v !== "trio", "boss wording: " + ctx);
  const cover = { total: U.reduce((a, b) => a + b, 0), part: k, diff: k - 1, trio: U.reduce((a, b) => a + b, 0) }[v];
  const u = (N - d) / cover;
  assert(Number.isInteger(u) && u > 0, "unit not whole: " + ctx);
  const q = r.word.split(". ").pop();
  const want = /altogether\?/.test(q) ? (k + 1) * u : /How many more/.test(q) ? (k - 1) * u : k * u;
  if (!three) assert.strictEqual(r.answer, want, "answer does not match the question asked: " + ctx);
  assert.strictEqual(r.steps[r.steps.length - 1].a, r.answer, ctx);
  assert(r.working[r.working.length - 1].endsWith("= " + r.answer), ctx);
  // The step that asks for 1 unit is flagged, unique, and no earlier step shares its answer.
  const ui = r.steps.findIndex((s) => s.unit); assert(ui >= 0 && r.steps.filter((s) => s.unit).length === 1 && r.steps[ui].a === r.unit, ctx);
  r.steps.forEach((s, j) => assert(j === ui || s.a !== r.unit, "another step gives away the value of 1 unit: " + ctx));
  shown(r, ctx);
  for (const s of r.steps) { assert(Number.isInteger(s.a) && s.a > 0 && s.hint, ctx); for (const t of s.traps) { traps++; assert(t.v !== s.a && t.msg, ctx); } }
  // Wrong pictures must be rejected, each with a matching nudge.
  const bad = canon(r); bad.rows.a.units++;
  const mis = canon(r); mis.placed.n = r.knowns[0].target === "total" ? "diff" : "total";
  const dbl = canon(r); Object.values(dbl.rows).forEach((x) => (x.units *= 2));
  assert.strictEqual(V.validateBuilder(r, dbl).scale, 2, ctx); assert.strictEqual(V.validateBuilder(r, bad).scale, 1, ctx);
  for (const b of [bad, mis, dbl]) { const res = V.validateBuilder(r, b); assert(!res.ok && res.nudges.length === res.problems.length && res.nudges.every(Boolean), ctx); }
}
assert(stories.size > 30, "many different boss stories");
{ let skip = []; for (let i = 0; i < 500; i++) { const c = C.generate("trio", i % 4, { skip }).cast; assert(!skip.includes(c), "a story came back too soon"); skip = skip.concat(c).slice(-8); } }
for (const h of P.ORDER) for (let lv = 1; lv <= 3; lv++) for (let i = 0; i < 300; i++) {
  const r = P.generate(h, lv); n++;
  assert(r.hook && r.word && Number.isFinite(r.answer) && r.steps.every((s) => Number.isFinite(s.a) && s.hint), h);
  if (r.mode === "builder") assert(V.validateBuilder(r, canon(r)).ok, h);
}
// The question families that are not bar models: solve each one again from its exam wording and compare.
const TR = globalThis.FracturaTrials, nums = (t) => (t.match(/\d+/g) || []).map(Number);
for (const k of TR.KINDS) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 600; i++) {
  const r = TR.generate(k, lv), v = r.v, w = r.word, ctx = `${k} L${lv} ${w}`; n++; let want;
  if (k === "swap") { const q = nums(w.replace(/\d+-(seat|slice|packs)/g, "")), sols = []; for (let x = 0; x <= q[0]; x++) if (q[1] * (q[0] - x) + q[2] * x === q[3]) sols.push(x); assert.strictEqual(sols.length, 1, ctx); want = sols[0]; }
  if (k === "tank") { const q = nums(w), full = q[0] * q[1] * q[2], in_ = lv === 1 ? q[0] * q[1] * q[3] : (full * q[3]) / q[4], add = q[lv === 1 ? 4 : 5]; want = lv === 0 ? full : v.pour ? (in_ + add) / (q[0] * q[1]) : full - in_; assert(want > 0 && (!v.pour || want < v.H) && !/cubes of water/.test(r.hook), ctx); }
  if (k === "beam") { const q = nums(w); want = v.type === "iso" ? (180 - q[0]) / 2 : ({ corner: 90, turn: 360 }[v.type] || 180) - q.reduce((a, b) => a + b, 0); assert(want > 0, ctx); }
  if (k === "path") { const [a, b, c] = v.first, d1 = b - a, d2 = c - b; want = a; for (let m = 2, d = d1; m <= v.far; m++) { want += d; d += d2 - d1; } }
  if (k === "smash" && !lv) { const q = nums(w); want = (q[0] - (q[0] * q[1]) / q[2]) * q[3]; assert(v.N <= 12 && r.steps[0].mode === "smash", ctx); }
  if (k === "smash" && lv) { const q = nums(w), sols = []; for (let x = 1; x < 400; x++) if (Math.abs(x * (1 - q[0] / q[1]) * (1 - q[2] / q[3]) - q[4]) < 1e-9) sols.push(x); assert.strictEqual(sols.length, 1, ctx); want = sols[0]; assert(v.N <= 15 && r.steps[0].mode === "smash" && r.steps[1].from === v.left, ctx); }
  if (k === "pen" && !lv) { const q = nums(w); want = q[0] * (q[1] / 2 - q[0]); assert(TR.CHECK.pen(r, { x: v.W, z: v.L }).ok && !TR.CHECK.pen(r, { x: v.L, z: v.W + 1 }).ok && !TR.CHECK.pen(r, { x: v.L + 1, z: v.W - 1 }).ok, ctx); }
  if (k === "pen" && lv) { const q = nums(w), sols = []; for (let x = 1; x < 20; x++) for (let y = x; y < 20; y++) if (2 * (x + y) === q[0] && x * y === q[1]) sols.push((x + 2) * (y + 2) - x * y); assert.strictEqual(sols.length, 1, ctx); want = sols[0]; assert(TR.CHECK.pen(r, { x: v.W, z: v.L }).ok && !TR.CHECK.pen(r, { x: v.L, z: v.W + 1 }).ok && !TR.CHECK.pen(r, { x: v.L + 1, z: v.W - 1 }).ok, ctx); }
  // The newer topics, each solved from its exam wording by trying every possible answer.
  const one = (f, max) => { const o = []; for (let x = 1; x < (max || 900); x++) if (f(x)) o.push(x); assert.strictEqual(o.length, 1, ctx + " " + o); return o[0]; }, q1 = nums(w);
  if (k === "group") { const [a, b, T] = q1; want = a * one((g) => g * a + g * b === T); assert(TR.CHECK.group(r, { a, b }).ok && !TR.CHECK.group(r, { a: b, b: a }).ok, ctx); }
  if (k === "change") { const [g, t] = q1; want = one((x) => x > g && t * (x - g) === x); assert(TR.CHECK.change(r, { a: 1, b: t }).ok && TR.CHECK.change(r, { a: 2, b: 2 * t }).free && !TR.CHECK.change(r, { a: t, b: 1 }).ok, ctx); }
  if (k === "stack") { const [d, a, b, T] = q1; want = one((x) => x > d && a * x + b * (x - d) === T); assert(TR.CHECK.stack(r, { bars: a + b, extra: a }).ok && !TR.CHECK.stack(r, { bars: a + b, extra: a + b }).ok, ctx); }
  if (k === "same") { const [a, b, T] = q1; want = one((x) => x % (a * b) === 0 && x / (a * b) + x / b + x === T, 1200); assert(TR.CHECK.same(r, { mid: a, top: a * b }).ok && !TR.CHECK.same(r, { mid: a, top: b }).ok, ctx); }
  if (k === "undo") { const [a, m, b, z] = q1; want = one((x) => x > a && (x - a) * m + (/found/.test(w) ? b : -b) === z); assert(TR.CHECK.undo(r, { back: v.back.map((o) => o.join(" ")) }).ok && !TR.CHECK.undo(r, { back: v.ops.map((o) => o.join(" ")) }).ok, ctx); }
  if (k === "clock") { const t = [...w.matchAll(/(\d+)\.(\d+) (a|p)\.m\./g)].map((m) => ((+m[1] % 12) + (m[3] === "p" ? 12 : 0)) * 60 + +m[2]); want = t[1] - t[0]; assert(want > 0 && want < 300 && r.hook.includes(TR.h24(v.h, v.m)), ctx); }
  if (k === "chart") { const D = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], d = w.match(/(Mon|Tues|Wednes|Thurs|Fri)day/g).map((x) => v.vals[D.indexOf(x)]); want = /altogether/.test(w) ? d[0] + d[1] : d[0] - d[1]; assert(TR.CHECK.chart(r, { sel: [v.j, v.i] }).ok, ctx); }
  if (k === "mirror") { want = q1[0] * 2 * q1[1]; assert.strictEqual(v.on.length, q1[0]); assert(v.on.some(([x]) => x === v.W - 1), "the half touches the line"); const m = new Set(v.on.map(([x, y]) => `${2 * v.W - 1 - x},${y}`)), t = new Set(v.on.map(([x, y]) => `${x + v.W},${y}`)); assert(TR.CHECK.mirror(r, { cells: m }).ok && (JSON.stringify([...m].sort()) === JSON.stringify([...t].sort()) || !TR.CHECK.mirror(r, { cells: t }).ok), ctx); }
  if (k === "shop") { const [a, p, b, pay] = q1; want = pay - a * p - b; }
  if (k === "ell") { const [W, H, a, b] = q1; want = W * H - (W - a) * (H - b); assert(TR.CHECK.ell(r, { cut: a }).ok && !TR.CHECK.ell(r, { cut: a + 1 }).ok, ctx); }
  if (k === "pack") { const [T, c] = q1; want = Math.ceil(T / c); assert(T % c > 0, ctx); }
  if (k === "sums") { const [a, d, x] = q1; want = a + (a - d) - x; }
  // Primary 5, each worked out from the exam wording alone, by another route than the generator's.
  if (k === "percent") { const p = +w.match(/(\d+)%/)[1], W = nums(w).find((x) => x !== p) || p; want = Math.round((W * (100 - p)) / 100); assert(Math.abs(want - W * (1 - p / 100)) < 1e-6 && r.hook.includes(p + "%"), ctx); assert(TR.CHECK.percent(r, { cut: p / 10 }).ok && !TR.CHECK.percent(r, { cut: 10 - p / 10 }).ok && TR.CHECK.percent(r, { cut: 0 }).free, ctx); }
  if (k === "rate") { const [T, m, N, s] = q1; want = one((x) => x * T === (N - s) * m); assert(TR.CHECK.rate(r, { cols: m }).ok && !TR.CHECK.rate(r, { cols: m + 1 }).ok && T % m === 0, ctx); }
  if (k === "sail") { const [b, h, sl, c] = q1, foot = Math.sqrt(sl * sl - h * h); want = 0; for (let t = 0; t < 1000; t++) want += (b * (1 - (t + 0.5) / 1000) * h) / 1000; want = Math.round(want * c * 1e6) / 1e6; assert(Number.isInteger(foot) && foot === v.foot && b !== foot && sl > h && b <= 12 && h <= 12, ctx); assert(TR.CHECK.sail(r, { b, h }).ok && !TR.CHECK.sail(r, { b, h: sl }).ok && !TR.CHECK.sail(r, { b: h, h: b }).ok, ctx); }
  if (k === "field") { const T = q1[0], [[, a, b], [, c, d]] = [...w.matchAll(/(\d)\/(\d)/g)].map((m) => m.map(Number)); let x = 0; for (let t = 0; t < T; t++) if (t % b < a && Math.floor(t / b) % d < c) x++; want = x; assert(T % (b * d) === 0, ctx); assert(TR.CHECK.field(r, { a, c }).ok && !TR.CHECK.field(r, { a: 0, c }).ok && !TR.CHECK.field(r, { a, c: 0 }).ok, ctx); }
  if (k === "order") { const sum = w.match(/of (.+)\.$/)[1]; want = Function("return " + sum.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/"))(); assert(r.hook.includes(sum) && !r.steps.some((s) => s.a <= 0), ctx); }
  if (k === "measure") { const [big, use, e] = w.match(/\d+(\.\d+)?/g).map(Number), per = / m long/.test(w) ? 100 : 1000, all = Math.round(big * per); want = 0; for (let q = all - use; q >= e; q -= e) want++; assert((all - use) % e === 0 && !Number.isInteger(big), ctx); }
  // Primary 6, again from the exam wording alone.
  if (k === "ratio") { const [a, b, N] = q1, x = w.match(/of (.+) to (.+) is/), last = w.match(/How many (.+) are there/)[1], more = w.match(/more (.+) than/); let A = 0, B = 0, c = 0; for (let t = 1; t < 400; t++) if ((more ? Math.abs(a - b) * t : (a + b) * t) === N) { A = a * t; B = b * t; c++; } assert(c === 1 && (!more || (more[1] === x[1]) === a > b), ctx); want = last === x[1] ? A : (assert.strictEqual(last, x[2]), B); assert(TR.CHECK.ratio(r, { a, b }).ok && !TR.CHECK.ratio(r, { a: b, b: a }).ok && TR.CHECK.ratio(r, { a: 2 * a, b: 2 * b }).free, ctx); }
  if (k === "average") { const [n, m, ...L] = q1; assert.strictEqual(L.length, n - 1, ctx); want = one((x) => (L.reduce((s, y) => s + y, 0) + x) / n === m); assert(TR.CHECK.average(r, { n, m }).ok && !TR.CHECK.average(r, { n: n - 1, m }).ok, ctx); }
  if (k === "circle") { const len = +w.match(/(\d+) cm/)[1], rad = /diameter/.test(w) ? len / 2 : len, qu = /three-quarter/.test(w) ? 3 : /quarter/.test(w) ? 1 : /semi/.test(w) ? 2 : 4, area = /area/.test(w), PI = 22 / 7; want = Math.round((area ? (PI * rad * rad * qu) / 4 : (2 * PI * rad * qu) / 4 + (qu === 4 ? 0 : 2 * rad)) * 1e6) / 1e6; assert(Number.isInteger(want) && r.hook.includes(len + " cm"), ctx); assert(TR.CHECK.circle(r, { r: rad / 7, q: qu }).ok && !TR.CHECK.circle(r, { r: rad / 3.5, q: qu }).ok && !TR.CHECK.circle(r, { r: rad / 7, q: qu === 4 ? 2 : qu + 1 }).ok, ctx); }
  if (k === "algebra") { const [a, b, N, m] = q1; want = m * one((x) => a * x + b === N); assert(TR.CHECK.algebra(r, { a, b }).ok && !TR.CHECK.algebra(r, { a: b, b: a }).ok, ctx); }
  if (k === "pie") { const [[, a, b], [, c, d]] = [...w.matchAll(/(\d+)\/(\d+)/g)].map((m) => m.map(Number)), N = +w.match(/There are (\d+)/)[1]; want = Math.round((N - (N * a) / b - (N * c) / d) * 1e6) / 1e6; assert(TR.CHECK.pie(r, { a: (12 * a) / b, b: (12 * c) / d }).ok && !TR.CHECK.pie(r, { a: (12 * c) / d, b: (12 * a) / b }).ok, ctx); }
  if (k === "share") { const [W, a, b, m] = q1; let left = W * b, c = 0; while (left >= a) { left -= a; c++; } assert.strictEqual(left, 0, ctx); want = c - m; assert(r.hook.includes(`${a}/${b}`), ctx); }
  if (k === "markup") { const [p, now] = q1; want = one((x) => x * (100 + (/increased/.test(w) ? p : -p)) === now * 100); }
  sums(r, r.word, ctx);
  if (r.legend.length) r.steps.forEach((s) => [s.hint, ...s.traps.map((t) => t.msg)].forEach((t) => { const x = r.legend.reduce((m, [a, b]) => m.split(a).join(b), t); assert(!/\b[Tt]he (Alex|Ben|Grace|Emma|Olivia|Jack|Lily|Ryan|Sarah|Noah|Zoe)\b|undefined/.test(x), x); }));
  shown(r, ctx); r.steps.forEach((s) => assert(!TR.ON_FOOT.includes(k) || s.mode || s.options, ctx));
  assert.strictEqual(r.answer, want, ctx); assert.strictEqual(r.steps[r.steps.length - 1].a, want, ctx); assert(P.HEURISTICS[r.heuristic] && r.marks && r.hook && r.working.length, ctx);
  r.steps.forEach((s) => { assert(Number.isInteger(s.a) && s.a > 0 && s.hint && !/undefined|NaN/.test(s.q + s.hint), ctx + s.q); s.traps.forEach((t) => { assert(t.v !== s.a && t.msg && !/undefined|NaN/.test(t.msg), ctx); traps++; }); if (s.options) { const o = s.options.map((q) => q.v); assert(o.length === 3 && new Set(o).size === 3 && o.includes(s.a) && s.options.every((q) => q.v === s.a || q.msg), ctx + JSON.stringify(s.options)); } });
  if (k === "tank") { assert(TR.CHECK.tank(r, { L: v.W, W: v.L, h: v.h }).ok, "a turned tank is the same tank"); assert(!TR.CHECK.tank(r, { L: v.L, W: v.W, h: v.blocks ? v.H - 1 : v.H }).ok); assert(v.L <= 8 && v.W <= 8); }
  if (k === "beam") { assert(TR.CHECK.beam(r, { rule: v.rule }).ok); assert(TR.CHECK.beam(r, { rule: null }).free); }
}
// Quick fire: four different answers, one of them right, and every topic comes round.
const QF = globalThis.FracturaQuick, topics = new Set(); for (const grade of [4, 5, 6]) { topics.clear(); for (let i = 0; i < 12000; i++) { const x = QF.next(grade), ctx = JSON.stringify(x); topics.add(x.topic); n++; assert(x.options.length === 4 && new Set(x.options).size === 4 && x.options.includes(x.a) && x.why && !/undefined|NaN|\?/.test(x.options.join() + x.why), ctx); const m = x.q.match(/^(\d+) ([×÷+−]) (\d+)$/); if (m) assert.strictEqual(+x.a, { "×": m[1] * m[3], "÷": m[1] / m[3], "+": +m[1] + +m[3], "−": m[1] - m[3] }[m[2]], ctx);
  if (grade === 5) { const q = nums(x.q), a = parseFloat(x.a.replace(/[$\u00a0]/g, "")), is = (w, e) => assert(Math.abs(a - w) < 1e-6, (e || "") + ctx), f = (t) => { const [w, y] = / /.test(t) ? t.split(" ") : [0, t], [b, c] = y.split("/"); return c ? +w + b / c : +w; }, d = x.q.match(/^[\d.]+/); assert(x.options.every((o) => !/-|^\$?0(\D|$)(?!\.)/.test(o) || /^0\.\d/.test(o)), "odd option " + ctx); const vals = x.options.map((o) => (/\//.test(o) ? f(o) : parseFloat(o.replace(/[$\u00a0]/g, "")))); if (x.id !== "back") assert(new Set(vals.map((y) => y.toFixed(5))).size === 4, "two right answers? " + ctx);
    ({ pct: () => is((q[0] * q[1]) / 100), topct: () => is((q[0] / q[1]) * 100), frompct: () => assert(Math.abs(f(x.a) - q[0] / 100) < 1e-9, ctx), sale: () => is(q[0] * (1 - q[1] / 100)), gst: () => { const p = +x.q.match(/(\d+)%/)[1], W = +x.q.match(/\$(\d+)/)[1]; is((W * p) / 100); }, up: () => is(d[0] * +x.q.split("× ")[1]), down: () => is(d[0] / +x.q.split("÷ ")[1]), km: () => is(d[0] * (/m in cm/.test(x.q) && !/km/.test(x.q) ? 100 : 1000)), back: () => is(d[0] / 1000), cube: () => is(q[0] ** 3), cuboid: () => is(q[0] * q[1] * q[2]), tri: () => is((q[0] * q[1]) / 2),
      fof: () => assert(Math.abs(f(x.a) - (q[0] * q[2]) / (q[1] * q[3])) < 1e-9, ctx), fn: () => is((q[0] / q[1]) * q[2]), mix: () => { const [l, r2] = x.q.split(" + "); assert(Math.abs(f(x.a) - f(l) - f(r2)) < 1e-9, ctx); }, opp: () => is(q[0]), point: () => is(360 - q[0] - q[1]), iso: () => is(180 - 2 * q[0]), para: () => is(180 - q[0]), per: () => is(q[0] / q[1]), fill: () => is(q[0] * q[2]), roundk: () => is(Math.round(+x.q.match(/[\d\u00a0]+/g).find((y) => /\d\u00a0\d/.test(y)).replace(/\u00a0/g, "") / 1000) * 1000), million: () => { const N = x.q.match(/[\d\u00a0]{6,}/)[0].replace(/\u00a0/g, ""), g = x.q.match(/digit (\d)/)[1]; is(+g * 10 ** (N.length - 1 - N.indexOf(g))); },
      first: () => is(eval(x.q.replace(/−/g, "-").replace(/×/g, "*"))), brack: () => is(eval(x.q.replace(/×/g, "*"))), plusx: () => is(eval(x.q.replace(/×/g, "*"))) }[x.id] || (() => assert.fail("no check for " + x.id)))(); }
  if (grade === 6) { const a = parseFloat(x.a.replace(/[$]/g, "")), q = (x.q.match(/\d+(\.\d+)?/g) || []).map(Number), is = (w) => assert(Math.abs(a - w) < 1e-6, ctx + w), fr = (t) => { const [b, c] = t.split("/"); return b / (c || 1); }, F = (x.q.match(/\d+\/\d+/g) || []).map(fr), rat = (t) => { const [b, c] = t.split(" : "); return b / c; }; assert(!/speed/i.test(x.q) && x.options.every((o) => !/^\$?(-|0$)|NaN/.test(o)), ctx);
    if (/^\d/.test(x.a) && !/[/:ay]/.test(x.a)) assert.strictEqual(new Set(x.options.map((o) => parseFloat(o.replace("$", "")))).size, 4, ctx); if (x.id === "simp") x.options.forEach((o) => assert((Math.abs(rat(o) - q[0] / q[1]) < 1e-9) === (o === x.a), ctx)); if (x.id === "fbyw") x.options.forEach((o) => assert((Math.abs(fr(o) - q[0] / q[1] / q[2]) < 1e-9) === (o === x.a), ctx));
    ({ simp: () => {}, fbyw: () => {}, miss: () => is((q[1] * q[2]) / q[0]), part: () => is((q[2] * q[1]) / (q[0] + q[1])), mean: () => is((q[0] + q[1] + q[2]) / 3), total: () => is(q[0] * q[1]), up: () => is(q[0] * (1 + q[1] / 100)), whole: () => is(q[1] / (q[0] / 100)), change: () => is(((q[1] - q[0]) / q[0]) * 100), evalx: () => is(q[1] * q[0] + q[2]), solve: () => is((q[2] - q[1]) / q[0]), like: () => { const c = (t) => +(t.match(/\d+/) || [1])[0], m = x.q.match(/(\d*)a − (\d*)a \+ (\d*)a/).slice(1).map((t) => +(t || 1)); assert.strictEqual(c(x.a), m[0] - m[1] + m[2], ctx); },
      expr: () => { const y = 84, ev = (t) => Function("y", "return " + t.replace(/(\d)y/, "$1*y").replace("−", "-").replace("÷", "/"))(y), g = q[0]; assert.strictEqual(ev(x.a), /more/.test(x.q) ? y + g : /times/.test(x.q) ? y * g : /shared/.test(x.q) ? y / g : y - g, ctx); }, rad: () => is(q[0] / 2), round: () => is((q[0] * 22) / 7), disc: () => is((q[0] * q[0] * 22) / 7), wbyf: () => is(q[0] / F[0]), fbyf: () => is(F[0] / F[1]), edge: () => is(Math.round(Math.cbrt(q[0]))), deep: () => is(q[1] / q[0]), slice: () => is(360 * F[0]), pieall: () => is(q[2] / F[0]), pierest: () => is(100 - q[0] - q[1]) }[x.id] || (() => assert.fail("no check for " + x.id)))(); }
  }
  assert.strictEqual(topics.size, grade === 4 ? 10 : grade === 5 ? 9 : 8); } assert.strictEqual(TR.KINDS.length, 31);
// The list of topics a school level can meet: nothing from Primary 6 in Primary 5, nothing from Primary 5 in Primary 4.
for (const [k, h] of Object.entries(P.HEURISTICS)) assert(!h.grades || h.grades.every((g) => g >= 4 && g <= 6), k);
for (let i = 0; i < 3000; i++) for (const k of TR.KINDS.slice(18, 24)) { const r = TR.generate(k, 1), t = r.hook + r.word; assert(!/ratio|average|\bx\b|circle|radius|speed/i.test(t), t); assert(r.steps.every((s) => String(s.a).length <= 5), t); }
for (let i = 0; i < 3000; i++) for (const k of TR.KINDS.slice(24)) { const r = TR.generate(k, 2), t = r.hook + r.word; assert(!/speed/i.test(t) && t.length < 520, t); assert(r.steps.every((s) => String(s.a).length <= 5), t); }
// Reviews pay double coins, as the map says.
const r = C.generate("total", 1), base = { hints: 0, errors: 0, seconds: 200 };
const one = M.record(r, base), two = M.record(r, Object.assign({ due: true }, base));
assert.strictEqual(two.coins, Math.round(two.xp / 2) * 2); assert(two.coins > one.coins);
// Easy to read: no broken words, no "1 dots", no step a child must read twice, and no last step that only multiplies by 1.
const T9 = globalThis.FracturaTrials, plain = (x) => String(x || "").replace(/<[^>]+>/g, ""), count = (t) => t.split(/\s+/).length;
for (const k of ["model"].concat(T9.KINDS)) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 300; i++) {
  const r = k === "model" ? C.generate(C.VARIANTS[i % 4], lv) : T9.generate(k, lv), texts = [r.hook, r.word, r.intro].concat(r.steps.flatMap((x) => [x.q, x.qx, x.hint, x.w].concat(x.traps.map((t) => t.msg)))).filter(Boolean).map(plain), at = `${k} L${lv} `;
  texts.forEach((t) => { assert(!/undefined|NaN|\[object|  |\.\.|\?\./.test(t), at + t); assert(!/(^|[ (])1 (dots|sticks|slices|units|cubes|blocks|jars|coins)\b/.test(t) || /Figure 1/.test(t) && !/uses 1 dots/.test(t), at + t); });
  assert(count(plain(r.hook)) <= 50 && /[?.]$/.test(plain(r.hook)), at + r.hook); r.steps.forEach((x) => assert(count(plain(x.q)) <= 24 && /[?.]$/.test(plain(x.q)), at + x.q)); assert(!/( × 1|^1 × \d+)$/.test(plain(r.steps[r.steps.length - 1].w).split(" = ")[0]), at + "last step only multiplies by 1: " + r.steps[r.steps.length - 1].w);
}
// The "?": every type has a name and 3 or 4 short steps, and no number in them comes from the question.
const MT = globalThis.FracturaMethods, GENERAL = new Set(["1", "2", "10", "60", "90", "100", "180", "360", "1000"]), called = new Set(); assert.deepStrictEqual(MT.KINDS.slice().sort(), ["model"].concat(T9.KINDS).sort());
for (const k of ["model"].concat(T9.KINDS)) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 200; i++) {
  const r = k === "model" ? C.generate(C.VARIANTS[i % 4], lv) : T9.generate(k, lv), m = MT.of(r), at = `? ${k} L${lv}: `; called.add(m.name); assert(m.name.length <= 30 && m.when && m.steps.length >= 3 && m.steps.length <= 4, at + JSON.stringify(m));
  m.steps.forEach((t) => { assert(/[.?]$/.test(t) && count(t) <= 18 && !/undefined|NaN/.test(t), at + t); (t.match(/\d+/g) || []).forEach((d) => assert(GENERAL.has(d), at + t)); });
  if (k === "path") assert.strictEqual(m.steps.some((t) => /jumps/.test(t)), r.v.first[1] - r.v.first[0] === r.v.first[2] - r.v.first[1], at + r.hook); if (k === "measure") assert(m.steps.some((t) => t.endsWith(`× ${r.v.k}.`)), at); if (k === "tank" && !r.v.blocks) assert.strictEqual(/fraction/.test(m.steps[0]), / full of /.test(r.hook), at + r.hook); if (k === "beam") assert(new RegExp(`${r.v.sum}°`).test(m.steps.join(" ")), at + r.v.type);
}
assert.strictEqual(called.size, 33);
// Primary 4, 5 and 6 are separate climbs: what is earned in one is not there in another, and nothing is lost by going away and back.
{
  const x = M.state(); M.reset(); const S = M.state(); void x; S.isle1 = { top: 5, tide: 4, told: [0, 1, 2, 3, 4], weapon: "gale", grade: 6 }; S.xp = 900; S.coins = 1234; assert.strictEqual(M.school(6), false); assert.strictEqual(M.school(4), true);
  assert.deepStrictEqual([S.xp, S.coins, S.isle1.grade, S.isle1.top, S.isle1.told], [0, 0, 4, undefined, [0]]); M.addCoins(50); M.addXp(60); assert.deepStrictEqual([M.peek(6).coins, M.peek(4).coins, M.peek(5).coins], [1234, 50, undefined]); assert.strictEqual(M.players(6)[0].xp, 900); assert.strictEqual(M.players(4)[0].xp, 60);
  const c0 = S.coins; M.school(5); M.record(C.generate("total", 1), { hints: 0, errors: 0, seconds: 200, school: 4 }); assert(S.coins === 0 && M.peek(4).coins > c0, "practice pays into Primary 4"); M.school(6); assert.deepStrictEqual([S.xp, S.coins, S.isle1.top, S.isle1.weapon], [900, 1234, 5, "gale"]); assert.strictEqual(M.school(7), false);
}
assert(typed > 100000); console.log(`ENGINE_OK ${n} questions, ${traps} mistake traps checked`);

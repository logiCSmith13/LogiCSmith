/* Run: node game/tests/engine.test.js */
const path = require("path"), assert = require("assert");
["problems", "comparison", "model", "trials", "topics", "mastery"].forEach((f) => require(path.join(__dirname, "../engine", f + ".js")));
const P = globalThis.FracturaProblems, C = globalThis.FracturaComparison, V = globalThis.FracturaModel, M = globalThis.FracturaMastery;
const canon = (r) => { const st = { rows: {}, placed: {} }; r.rows.forEach((x) => (st.rows[x.key] = { units: x.units, extra: !!x.extra })); r.knowns.forEach((k) => (st.placed[k.id] = k.target)); return st; };
const shown = (r, ctx) => r.steps.forEach((s) => assert(typeof s.w === "string" && !/undefined|NaN|\.\d/.test(s.w) && new RegExp(`(^|\\D)${s.a}(\\D|$)`).test(s.w), "working line must show the step's answer: " + ctx + s.w));
let n = 0, traps = 0;

for (const v of C.VARIANTS) for (let lv = 0; lv <= 3; lv++) for (let i = 0; i < 800; i++) {
  const r = C.generate(v, lv); n++;
  const ctx = `${v} L${lv} ${r.word}`;
  assert(V.validateBuilder(r, canon(r)).ok, "canonical model rejected: " + ctx);
  // Solve independently of the generator: find u from the known tag on the model, then check the story.
  const U = r.rows.map((x) => x.units), k = U[0], N = r.knowns[0].value, d = v === "trio" ? r.rows[2].extra : 0;
  const cover = { total: U.reduce((a, b) => a + b, 0), part: k, diff: k - 1, trio: U.reduce((a, b) => a + b, 0) }[v];
  const u = (N - d) / cover;
  assert(Number.isInteger(u) && u > 0, "unit not whole: " + ctx);
  const q = r.word.split(". ").pop();
  const want = /altogether\?/.test(q) ? (k + 1) * u : /How many more/.test(q) ? (k - 1) * u : k * u;
  assert.strictEqual(r.answer, want, "answer does not match the question asked: " + ctx);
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
  if (r.legend.length) r.steps.forEach((s) => [s.hint, ...s.traps.map((t) => t.msg)].forEach((t) => { const x = r.legend.reduce((m, [a, b]) => m.split(a).join(b), t); assert(!/\b[Tt]he (Ali|Ben|Devi|Farah|Hui|Kumar|Mei|Raj|Siti|Wei|Zara)\b|undefined/.test(x), x); }));
  shown(r, ctx); r.steps.forEach((s) => assert(!TR.ON_FOOT.includes(k) || s.mode || s.options, ctx));
  assert.strictEqual(r.answer, want, ctx); assert.strictEqual(r.steps[r.steps.length - 1].a, want, ctx); assert(P.HEURISTICS[r.heuristic] && r.marks && r.hook && r.working.length, ctx);
  r.steps.forEach((s) => { assert(Number.isInteger(s.a) && s.a > 0 && s.hint && !/undefined|NaN/.test(s.q + s.hint), ctx + s.q); s.traps.forEach((t) => { assert(t.v !== s.a && t.msg && !/undefined|NaN/.test(t.msg), ctx); traps++; }); if (s.options) { const o = s.options.map((q) => q.v); assert(o.length === 3 && new Set(o).size === 3 && o.includes(s.a) && s.options.every((q) => q.v === s.a || q.msg), ctx + JSON.stringify(s.options)); } });
  if (k === "tank") { assert(TR.CHECK.tank(r, { L: v.W, W: v.L, h: v.h }).ok, "a turned tank is the same tank"); assert(!TR.CHECK.tank(r, { L: v.L, W: v.W, h: v.blocks ? v.H - 1 : v.H }).ok); assert(v.L <= 8 && v.W <= 8); }
  if (k === "beam") { assert(TR.CHECK.beam(r, { rule: v.rule }).ok); assert(TR.CHECK.beam(r, { rule: null }).free); }
}
// Quick fire: four different answers, one of them right, and every topic comes round.
const QF = globalThis.FracturaQuick, topics = new Set(); for (let i = 0; i < 12000; i++) { const x = QF.next(), ctx = JSON.stringify(x); topics.add(x.topic); n++; assert(x.options.length === 4 && new Set(x.options).size === 4 && x.options.includes(x.a) && x.why && !/undefined|NaN|\?/.test(x.options.join() + x.why), ctx); const m = x.q.match(/^(\d+) ([×÷+−]) (\d+)$/); if (m) assert.strictEqual(+x.a, { "×": m[1] * m[3], "÷": m[1] / m[3], "+": +m[1] + +m[3], "−": m[1] - m[3] }[m[2]], ctx); }
assert.strictEqual(topics.size, 10); assert.strictEqual(TR.KINDS.length, 18);
// Reviews pay double coins, as the map says.
const r = C.generate("total", 1), base = { hints: 0, errors: 0, seconds: 200 };
const one = M.record(r, base), two = M.record(r, Object.assign({ due: true }, base));
assert.strictEqual(two.coins, Math.round(two.xp / 2) * 2); assert(two.coins > one.coins);
console.log(`ENGINE_OK ${n} questions, ${traps} mistake traps checked`);

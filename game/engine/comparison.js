/* FRACTURA — Comparison question families (bar models with "times as many").
   Same schema as problems.js, plus:
     variant        total | part | diff | trio   (what the known value measures)
     steps[].traps  [{ v, msg }] a specific wrong answer and what it tells us
     steps[].w      the line of working a student would write for that step
   Level 0 is Primary 4 (small tables, 2 or 3 times as many); levels 1 to 3 climb through Primary 5 and 6.
   The structure stays fixed per variant, the numbers are always new. */
(function (global) {
  "use strict";
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const NAMES = ["Ali", "Ben", "Devi", "Farah", "Hui Ling", "Kumar", "Mei", "Raj", "Siti", "Wei Jie", "Zara"];
  const ITEMS = ["stickers", "marbles", "trading cards", "seashells", "beads", "stamps", "erasers", "paper cranes"];
  const PAIRS = {
    golem: { a: { name: "Ember golem", emoji: "🔥" }, b: { name: "Frost golem", emoji: "❄️" }, thing: "crystals" },
    chest: { a: { name: "Gold chest", emoji: "🟨" }, b: { name: "Silver chest", emoji: "⬜" }, thing: "gems" },
    tower: { a: { name: "Sun tower", emoji: "☀️" }, b: { name: "Moon tower", emoji: "🌙" }, thing: "lanterns" },
  };
  const VARIANTS = ["total", "part", "diff", "trio"];
  const names = (n) => { const pool = NAMES.slice(), out = []; while (out.length < n) out.push(pool.splice(rnd(0, pool.length - 1), 1)[0]); return out; };
  const unitsWord = (n) => `${n} unit${n === 1 ? "" : "s"}`;
  // A trap is only useful if it is a whole number a child could really type, and not the right answer.
  const step = (q, a, hint, traps) => ({ q, a, hint, traps: (traps || []).filter((t) => Number.isInteger(t.v) && t.v !== a) });

  let seq = 0;
  function base(level, marks, variant) {
    return Object.assign({ id: "isle1-" + (++seq) + "-" + Date.now().toString(36), heuristic: "comparison", level, marks, variant, mode: "builder" },
      global.FracturaProblems.HEURISTICS.comparison);
  }

  function generate(variant, level, opts) {
    const lv = level === 0 ? 0 : Math.max(1, Math.min(3, level || 1)), o = opts || {};
    // k starts at 3 for "diff" so the gap is never a trivial single unit.
    const k = lv === 0 ? (variant === "diff" ? 3 : rnd(2, 3)) : lv === 1 ? rnd(variant === "diff" ? 3 : 2, 4) : lv === 2 ? rnd(3, 5) : rnd(4, 6);
    // 1 unit must never equal a block count. If "how many units?" and "what is 1 unit?" shared an
    // answer, solving the first would give away the second.
    let u; do { u = lv <= 1 ? rnd(3, 9) : lv === 2 ? rnd(6, 15) : rnd(11, 25); } while (u >= k - 1 && u <= k + 2);
    return variant === "trio" ? trio(lv, u, Math.min(k, 4), o) : pair(variant, lv, u, k, o);
  }

  function pair(variant, lv, u, k, o) {
    const P = PAIRS[o.pair] || pick(Object.values(PAIRS)), [A, B] = names(2), item = pick(ITEMS), T = P.thing;
    const r = base(lv, lv <= 1 ? 2 : 3, variant);
    const all = (k + 1) * u, gap = (k - 1) * u, big = k * u;
    r.rows = [
      { key: "a", game: P.a.name, exam: A, emoji: P.a.emoji, units: k, extra: 0 },
      { key: "b", game: P.b.name, exam: B, emoji: P.b.emoji, units: 1, extra: 0 },
    ];
    const says = `The ${P.a.name} holds ${k} times as many ${T} as the ${P.b.name}.`;
    const exam = `${A} has ${k} times as many ${item} as ${B}.`;
    let known, count, ask, s1, s2;

    if (variant === "total") {
      known = all; count = k + 1; ask = k > 2 ? pick(["a", "more"]) : "a";     // with k = 2, "how many more" is just 1 unit
      r.knowns = [{ id: "n", label: String(all), value: all, target: "total" }];
      r.hook = `${says} Together they hold ${all} ${T}.`;
      r.word = `${exam} They have ${all} ${item} altogether.`;
      s1 = step(`How many units make ${all}?`, count, `${all} is what both of them hold together. Count every block in both bars.`,
        [{ v: k, msg: `That is only {a}'s bar. ${all} covers both bars.` }]);
      s2 = [{ v: all / k, msg: `You shared ${all} among {a}'s blocks only. {b}'s block is part of ${all} too.` }];
    } else if (variant === "part") {
      known = big; count = k; ask = k > 2 ? pick(["all", "more"]) : "all";
      r.knowns = [{ id: "n", label: String(big), value: big, target: "row:a" }];
      r.hook = `${says} The ${P.a.name} holds ${big} ${T}.`;
      r.word = `${exam} ${A} has ${big} ${item}.`;
      s1 = step(`How many units make ${big}?`, count, `${big} belongs to {a} alone. Count only {a}'s blocks.`,
        [{ v: k + 1, msg: `That counts both bars. ${big} belongs to {a} alone.` }]);
      s2 = [{ v: big / (k + 1), msg: `You shared ${big} among both bars. It belongs to {a} alone.` }];
    } else {
      known = gap; count = k - 1; ask = pick(["a", "all"]);
      r.knowns = [{ id: "n", label: String(gap), value: gap, target: "diff" }];
      r.hook = `${says} That is ${gap} more ${T} than the ${P.b.name}.`;
      r.word = `${exam} ${A} has ${gap} more ${item} than ${B}.`;
      s1 = step(`How many units make ${gap}?`, count, `${gap} is only the part of {a}'s bar that sticks out past {b}'s bar.`,
        [{ v: k, msg: `That is all of {a}'s bar. ${gap} is only the part that sticks out.` }]);
      s2 = [{ v: gap / k, msg: `You shared ${gap} among all of {a}'s blocks. The gap is one block shorter.` },
        { v: gap / (k + 1), msg: `You shared ${gap} among every block. ${gap} is only the gap.` }];
    }
    s1.w = `${unitsWord(count)} = ${known}`;
    const s2step = step(`${unitsWord(count)} make ${known}. What is 1 unit?`, u, `Share ${known} equally: ${known} ÷ ${count}.`, s2);
    s2step.w = `1 unit = ${known} ÷ ${count} = ${u}`; s2step.unit = true;                                                 // this step, and only this one, reveals what a block is worth
    const F = {
      a: { a: big, game: `How many ${T} does the ${P.a.name} hold?`, exam: `How many ${item} does ${A} have?`, w: `${unitsWord(k)} = ${k} × ${u} = ${big}`,
        hint: `{a} has ${unitsWord(k)}. Each one is ${u}.`, traps: [{ v: u, msg: `That is 1 unit, which is {b}'s share. The question asks for {a}.` }, { v: all, msg: `That is both of them. The question asks for {a} only.` }] },
      more: { a: gap, game: `How many more ${T} does the ${P.a.name} hold?`, exam: `How many more ${item} does ${A} have than ${B}?`, w: `${k} − 1 = ${unitsWord(k - 1)} = ${k - 1} × ${u} = ${gap}`,
        hint: `Look at the part of {a}'s bar that sticks out: ${unitsWord(k - 1)}.`, traps: [{ v: big, msg: `That is everything {a} has. The question asks how many MORE than {b}.` }] },
      all: { a: all, game: `How many ${T} do they hold altogether?`, exam: `How many ${item} do they have altogether?`, w: `${k} + 1 = ${unitsWord(k + 1)} = ${k + 1} × ${u} = ${all}`,
        hint: `Count the blocks in both bars: ${k} + 1. Each one is ${u}.`, traps: [{ v: big, msg: `That is {a} alone. Altogether means both bars.` }] },
    }[ask];
    const last = step(F.game, F.a, F.hint, F.traps.concat({ v: u, msg: "That is just 1 unit. Read what the question asks for." }));
    last.qx = F.exam; last.w = F.w;
    r.hook += ` ${F.game}`;
    r.word += ` ${F.exam}`;
    // Scaffold fades with tier: tier 3 no longer asks "how many units?" for you.
    r.steps = lv >= 3 ? [s2step, last] : [s1, s2step, last];
    if (lv >= 3) r.steps[0].q = `${known} is on your model. What is 1 unit?`;
    r.unit = u;
    r.answer = F.a;
    r.working = [`${unitsWord(count)} = ${known}`, `1 unit = ${known} ÷ ${count} = ${u}`, F.w];
    r.legend = [[P.a.name, A], [P.b.name, B], [T, item]];
    return r;
  }

  // Boss question: three bars, one with an extra piece.
  function trio(lv, u, k, o) {
    let d = lv === 0 ? rnd(2, 5) : rnd(4, lv === 1 ? 12 : 30); if (d === u) d++;                 // keep the extra piece visibly different from a unit
    const n = k + 2, total = n * u + d, big = k * u;
    const [A, B, C] = names(3), item = pick(ITEMS);
    const r = base(lv, 4, "trio");
    r.rows = [
      { key: "a", game: "Sun core", exam: A, emoji: "☀️", units: k, extra: 0 },
      { key: "b", game: "Moon core", exam: B, emoji: "🌙", units: 1, extra: 0 },
      { key: "c", game: "Star core", exam: C, emoji: "⭐", units: 1, extra: d },
    ];
    r.knowns = [
      { id: "n", label: String(total), value: total, target: "total" },
      { id: "d", label: `${d} more`, value: d, target: "extra:c" },
    ];
    r.hook = `${o.boss || "The Titan"} feeds on three cores. The Sun core holds ${k} times as many sparks as the Moon core. The Star core holds ${d} more sparks than the Moon core. Together they hold ${total} sparks. How many sparks are in the Sun core?`;
    r.word = `${A} has ${k} times as many ${item} as ${B}. ${C} has ${d} more ${item} than ${B}. They have ${total} ${item} altogether. How many ${item} does ${A} have?`;
    const last = step(`How many sparks are in the Sun core?`, big, `{a} has ${unitsWord(k)}. Each one is ${u}.`,
      [{ v: u, msg: "That is 1 unit, which is {b}. The question asks for {a}." }, { v: u + d, msg: "That is {c}. The question asks for {a}." }]);
    last.qx = `How many ${item} does ${A} have?`;
    r.steps = [
      step(`Break off the extra ${d}. How many are left?`, total - d, `Take the extra piece away from the total: ${total} − ${d}.`,
        [{ v: total + d, msg: `You added the extra ${d}. Take it away so only equal units are left.` }]),
      step(`How many equal units make ${total - d}?`, n, "Count every orange block in all three bars.",
        [{ v: k + 1, msg: "Count again. {c} has a unit too." }, { v: k, msg: "That is only {a}'s bar. Count all three." }]),
      step(`${unitsWord(n)} make ${total - d}. What is 1 unit?`, u, `Share equally: ${total - d} ÷ ${n}.`,
        [{ v: total / n, msg: `You shared ${total}. The extra ${d} is not part of the equal units.` }]),
      last,
    ];
    r.steps[2].unit = true; r.unit = u;
    [`${total} − ${d} = ${total - d}`, `${unitsWord(n)} = ${total - d}`, `1 unit = ${total - d} ÷ ${n} = ${u}`, `${unitsWord(k)} = ${k} × ${u} = ${big}`].forEach((w, i) => (r.steps[i].w = w));
    r.answer = big;
    r.working = [`${unitsWord(n)} + ${d} = ${total}`, `${unitsWord(n)} = ${total} − ${d} = ${total - d}`, `1 unit = ${total - d} ÷ ${n} = ${u}`, `${unitsWord(k)} = ${k} × ${u} = ${big}`];
    r.legend = [["Sun core", A], ["Moon core", B], ["Star core", C], ["sparks", item]];
    return r;
  }

  global.FracturaComparison = { VARIANTS, PAIRS, generate };
})(typeof window !== "undefined" ? window : globalThis);

/* FRACTURA — question families for the 3D game that are not bar models.
     swap   supposition          "pretend they are all ravens"
     tank   volume               layers of 1 m blocks (P4), then water in m³
     path   number patterns      next figures, then a far one
     beam   angles               square corner, straight line, triangle, full turn
     smash  fractions            break a share of the jars (P4), then a share of the remainder
     pen    area and perimeter   walk out a garden (P4), then put a path around it
   Level 0 is Primary 4. Levels 1 to 3 climb through Primary 5 and 6.
   path, smash and pen are answered on foot: each step is stones to stand on, jars to break, or a pen to walk (steps[].mode).
   Same schema as comparison.js (hook, word, steps with traps, answer, working), plus `kind` and `v`,
   the numbers a renderer needs to draw it. steps[].w is the line of working for that step. No drawing code here. */
(function (global) {
  "use strict";
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = (a) => a[Math.floor(Math.random() * a.length)];
  const step = (q, a, hint, traps) => { const seen = new Set([a]); return { q, a, hint, traps: (traps || []).filter((t) => Number.isInteger(t.v) && t.v > 0 && !seen.has(t.v) && seen.add(t.v)) }; };
  const lines = (r, ws) => { r.steps.forEach((s, i) => (s.w = ws[i])); return r; };
  // Three numbers to stand on: the answer and the two most telling mistakes.
  function stones(s, spare) { const o = s.traps.slice(0, 2); let k = 2; while (o.length < 2) { const v = s.a + k++; if (!o.some((t) => t.v === v)) o.push({ v, msg: spare }); } s.options = o.concat([{ v: s.a }]).sort(() => Math.random() - 0.5); return s; }
  let seq = 0;
  const base = (kind, heuristic, level, marks, v) => Object.assign({ id: `trial-${++seq}-${Date.now().toString(36)}`, kind, heuristic, level, marks, v, legend: [] }, global.FracturaProblems.HEURISTICS[heuristic]);

  // ---- supposition ----
  const BEASTS = [["raven", 2, "hound", 4], ["hound", 4, "spider", 8], ["raven", 2, "beetle", 6], ["beetle", 6, "spider", 8]];
  const REAL = { 2: { 4: ["bicycles", "cars", "wheels"], 6: ["benches", "tables", "seats"] }, 4: { 8: ["small boxes", "large boxes", "cakes"] }, 6: { 8: ["small packs", "large packs", "cans"] } };
  function swap(lv) {
    const [lo, a, hi, b] = pick(lv <= 1 ? BEASTS.slice(0, 2) : BEASTS), d = b - a; let n, x;
    do { n = lv === 0 ? rnd(5, 10) : lv === 1 ? rnd(7, 10) : lv === 2 ? rnd(10, 14) : rnd(14, 20); x = rnd(2, n - 2); } while (x === n - x || x === d);
    const all = a * n, total = all + d * x, miss = total - all, [ra, rb, thing] = REAL[a][b], r = base("swap", "guess_check", lv, 4, { lo, hi, a, b, n, x, total });
    r.hook = `The pit holds ${n} beasts. Each ${lo} has ${a} legs and each ${hi} has ${b} legs. There are ${total} legs altogether. How many ${hi}s are there?`;
    r.word = `There are ${n} ${ra} and ${rb} altogether. Each of the ${ra} has ${a} ${thing} and each of the ${rb} has ${b} ${thing}. There are ${total} ${thing} altogether. How many ${rb} are there?`;
    r.steps = [
      step(`Pretend all ${n} are ${lo}s. How many legs is that?`, all, `${n} ${lo}s with ${a} legs each: ${n} × ${a}.`, [{ v: b * n, msg: `That is ${n} ${hi}s. Pretend they are all ${lo}s first.` }, { v: n + a, msg: "Each beast has its own legs, so multiply." }]),
      step(`There are really ${total} legs. How many legs are missing?`, miss, `Take what you have from what there should be: ${total} − ${all}.`, [{ v: total, msg: `That is every leg. You already have ${all} of them.` }, { v: total + all, msg: "You added. Missing means take away." }]),
      step(`Swap 1 ${lo} for 1 ${hi}. How many more legs is that?`, d, `A ${hi} has ${b} legs, but you take away a ${lo} with ${a}.`, [{ v: b, msg: `The ${lo} leaves and takes its ${a} legs with it.` }]),
      step(`How many ${hi}s are there?`, x, `${miss} legs are missing and each swap adds ${d}: ${miss} ÷ ${d}.`, [{ v: n - x, msg: `That is the number of ${lo}s. The question asks for ${hi}s.` }, { v: miss / b, msg: `Each swap adds ${d} legs, not ${b}.` }]),
    ];
    r.answer = x; r.working = [`Suppose all ${n} have ${a}: ${n} × ${a} = ${all}`, `Difference: ${total} − ${all} = ${miss}`, `Each swap adds ${b} − ${a} = ${d}`, `${miss} ÷ ${d} = ${x}`]; r.examNote = `Act it out: ${lo}s stand for the ${ra}, ${hi}s for the ${rb}, legs for ${thing}`; [`Pretend all ${n} are ${ra}. How many ${thing} is that?`, `There are really ${total} ${thing}. How many are missing?`, `Swap one of the ${ra} for one of the ${rb}. How many ${thing} does that add?`, `How many ${rb} are there?`].forEach((q, i) => (r.steps[i].qx = q)); return lines(r, [`${n} × ${a} = ${all} legs`, `${total} − ${all} = ${miss} legs missing`, `${b} − ${a} = ${d} more legs each swap`, `${miss} ÷ ${d} = ${x} ${hi}s`]);
  }

  // ---- volume ----
  const FR = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5]];
  function tank(lv) { return lv === 0 ? pit() : water(lv); }
  // Primary 4: how many 1 m blocks fill a pit. One floor of blocks, then layers.
  function pit() {
    let L, W, H; do { L = rnd(3, 5); W = rnd(2, 4); H = rnd(2, 4); } while (L <= W || L * W === H); const layer = L * W, all = layer * H, r = base("tank", "recipe", 0, 2, { L, W, H, h: H, blocks: true });
    r.hook = `An ice pit is ${L} m long, ${W} m wide and ${H} m deep. Each block of ice is a 1 m cube. How many blocks fill the pit?`;
    r.word = `A box is ${L} cm long, ${W} cm wide and ${H} cm high. How many 1 cm cubes are needed to fill the box?`; r.examNote = "Each block is one 1 cm cube"; r.legend = [[" m ", " cm "], ["pit", "box"]];
    r.steps = [step("How many blocks cover the floor?", layer, `The floor has ${W} rows of ${L} blocks: ${L} × ${W}.`, [{ v: L + W, msg: "You added the sides. The floor has rows of blocks, so multiply." }, { v: all, msg: "That fills the whole pit. Count the bottom layer only." }]),
      step("How many blocks fill the whole pit?", all, `There are ${H} layers with ${layer} blocks in each: ${layer} × ${H}.`, [{ v: layer, msg: `That is one layer. The pit is ${H} layers deep.` }, { v: layer + H, msg: "You added the layers. Every layer is full of blocks, so multiply." }])];
    r.steps[0].qx = "How many cubes cover the bottom of the box?"; r.steps[1].qx = "How many cubes fill the whole box?"; r.answer = all; r.working = [`1 layer = ${L} × ${W} = ${layer}`, `${H} layers = ${layer} × ${H} = ${all}`]; return lines(r, [`1 layer = ${L} × ${W} = ${layer} blocks`, `${H} layers = ${layer} × ${H} = ${all} blocks`]);
  }
  // Primary 5 and 6: water, measured in m³ and never in "cubes".
  function water(lv) {
    let L, W, H, p, q, h; do { L = rnd(4, lv === 1 ? 6 : 8); W = rnd(3, lv === 1 ? 4 : 5); [p, q] = pick(lv === 1 ? FR.slice(0, 5) : FR); H = q * (q < 3 ? rnd(2, 3) : q < 4 ? pick([1, 2]) : 1); h = (H * p) / q; } while (L === W || H < 3 || h === H - h || H - h < 2);
    const layer = L * W, pour = Math.random() < 0.5 && H - h > 1, r = base("tank", "recipe", lv, 3, { L, W, H, h, p, q, pour }), size = `${L} m long, ${W} m wide and ${H} m high`, start = lv === 1 ? `The water is ${h} m deep.` : `It is ${p}/${q} full of water.`;
    const one = step("How much water makes a layer 1 m deep, in m³?", layer, `Length × breadth × 1 m: ${L} × ${W}.`, [{ v: L + W, msg: "You added the sides. Multiply length by breadth." }, { v: L * W * H, msg: "That fills the whole tank. This layer is only 1 m deep." }]);
    if (!pour) {
      const gap = H - h, more = layer * gap; r.hook = `A tank is ${size}. ${start} How much more water will fill the tank, in m³?`; r.word = `A rectangular tank is ${size}. ${start} How many cubic metres of water are needed to fill it completely?`;
      r.steps = [one, step("How many metres of the tank are still empty?", gap, `The tank is ${H} m high and the water is ${h} m deep: ${H} − ${h}.`, [{ v: h, msg: "That is the part with water in it. Find the empty part." }, { v: H, msg: `That is the whole height. The water already fills ${h} m.` }]),
        step("How much more water will fill the tank, in m³?", more, `${gap} m still empty, and each metre holds ${layer} m³.`, [{ v: layer * h, msg: "That is the water already inside. The question asks for the empty part." }, { v: layer * H, msg: "That is the whole tank. Some of it is full already." }])];
      r.answer = more; lines(r, [`1 m deep = ${L} × ${W} = ${layer} m³`, `Empty: ${H} − ${h} = ${gap} m`, `${layer} × ${gap} = ${more} m³`]);
    } else {
      const up = rnd(1, H - h - 1) || 1, V = up * layer, now = h + up; r.v.up = up; r.hook = `A tank is ${size}. ${start} Then ${V} m³ of water is poured in. How deep is the water now?`; r.word = `A rectangular tank is ${size}. ${start} Another ${V} m³ of water is poured in. What is the height of the water now, in metres?`;
      r.steps = [one, step(`${V} m³ is poured in. How many metres does the water rise?`, up, `Every metre of depth takes ${layer} m³: ${V} ÷ ${layer}.`, [{ v: V / L, msg: `You shared by one side only. Each metre takes ${layer} m³.` }, { v: V / W, msg: `You shared by one side only. Each metre takes ${layer} m³.` }]),
        step("How deep is the water now, in metres?", now, `It was ${h} m deep and rose by ${up} m.`, [{ v: up, msg: `That is how far it rose. There was water ${h} m deep already.` }, { v: H, msg: "That would be a full tank. It is not full yet." }])];
      r.answer = now; lines(r, [`1 m deep = ${L} × ${W} = ${layer} m³`, `Rise: ${V} ÷ ${layer} = ${up} m`, `${h} + ${up} = ${now} m`]);
    }
    r.working = (lv === 1 ? [] : [`Water depth = ${p}/${q} × ${H} = ${h} m`]).concat(r.steps.map((x) => x.w)); return r;
  }

  // ---- patterns ----
  const CHAINS = [["triangles", 3], ["squares", 4], ["hexagons", 6]];
  const DOTS = [["triangle", (n) => (n * (n + 1)) / 2], ["square", (n) => n * n], ["rectangle", (n) => n * (n + 1)]];
  function path(lv) {
    const grow = lv > 1 && Math.random() < 0.55; let shape, f, d, far, thing;
    if (grow) { [shape, f] = pick(DOTS); far = pick([8, 9, 10]); thing = "dots"; } else { const [s, k] = pick(lv === 0 ? CHAINS.slice(0, 2) : CHAINS); shape = s; d = k - 1; f = (n) => k + (n - 1) * d; far = lv === 0 ? pick([8, 10]) : lv === 1 ? 10 : pick([15, 20, 25]); thing = "sticks"; }
    const r = base("path", "patterns", lv, 4, { shape, grow, first: [f(1), f(2), f(3)], far, thing, d: d || 0 });
    const start = `Figure 1 uses ${f(1)} ${f(1) === 1 ? "dot" : thing}, Figure 2 uses ${f(2)} and Figure 3 uses ${f(3)}.`;
    r.hook = `${start} How many ${thing} are in Figure ${far}?`; r.word = `A pattern is made of ${thing}. ${start} How many ${thing} are in Figure ${far}?`;
    const near = (n) => { const g1 = f(n) - f(n - 1), g0 = f(n - 1) - f(n - 2); return step(`What is Figure ${n}?`, f(n), grow ? `The jumps grow too: the last was ${g0}, so this one is ${g1}.` : `Every figure adds the same amount: ${f(2)} − ${f(1)} = ${d}.`, [{ v: grow ? f(n - 1) + g0 : f(n) + 1, msg: grow ? `You added ${g0} again. Look at how the jumps change.` : `Check the jump between figures. It is always ${d}.` }, { v: f(n) + (grow ? 2 : d), msg: grow ? "One jump too big. Compare the last two jumps." : "You went one figure too far." }, { v: f(n) - 1, msg: "Very close. Count the jump again." }]); };
    const wrong = grow ? [{ v: f(far - 1), msg: `That is Figure ${far - 1}. One more jump.` }, { v: f(3) * 3, msg: "Figures do not grow by multiplying here. Follow the jumps." }] : [{ v: d * far, msg: `Close! That gives Figure 1 only ${d} ${thing}. It starts with ${f(1)}.` }, { v: f(1) * far, msg: `Joined shapes share sides, so each new one adds only ${d}.` }, { v: f(1) + far * d, msg: `From Figure 1 to Figure ${far} is ${far - 1} jumps, not ${far}.` }];
    const tip = grow ? { triangle: `Add 1 + 2 + 3 and so on, up to ${far}.`, square: `Figure 3 is 3 rows of 3. Figure ${far} is ${far} rows of ${far}.`, rectangle: `Figure 3 is 3 rows of 4. Figure ${far} is ${far} rows of ${far + 1}.` }[shape] : `Start with ${f(1)}, then add ${d} for each of the ${far - 1} jumps: ${f(1)} + ${far - 1} × ${d}.`;
    const nears = lv === 0 ? [4, 5] : [4, 5, 6]; r.v.seen = 3 + nears.length; r.steps = nears.map(near).concat(step(`What is Figure ${far}?`, f(far), tip, wrong));
    r.steps.forEach((s) => stones(s, "Check the jump between figures."));
    lines(r, nears.map((n) => `Figure ${n}: ${f(n - 1)} + ${f(n) - f(n - 1)} = ${f(n)}`).concat(grow ? { triangle: `Figure ${far}: 1 + 2 + … + ${far} = ${f(far)}`, square: `Figure ${far}: ${far} × ${far} = ${f(far)}`, rectangle: `Figure ${far}: ${far} × ${far + 1} = ${f(far)}` }[shape] : `Figure ${far}: ${f(1)} + ${far - 1} × ${d} = ${f(far)}`));
    r.answer = f(far); r.working = grow ? [tip, `Figure ${far} = ${f(far)}`] : [`Each figure adds ${d}`, `Figure ${far} = ${f(1)} + ${far - 1} × ${d} = ${f(far)}`]; return r;
  }

  // ---- angles ----
  const RULES = { corner: { sum: 90, name: "A square corner", text: "90° in total" }, line: { sum: 180, name: "A straight line", text: "180° in total" }, triangle: { sum: 180, name: "A triangle", text: "Its angles make 180°" }, turn: { sum: 360, name: "A full turn", text: "360° around a point" } };
  function beam(lv) {
    const type = pick(lv === 0 ? ["corner", "line"] : lv === 1 ? ["line", "triangle"] : ["line", "triangle", "turn", "iso"]); let known, x, steps, hook, word; const rule = type === "iso" ? "triangle" : type, S = RULES[rule].sum;
    const t10 = (a, b) => (lv <= 1 ? rnd(a / 5, b / 5) * 5 : rnd(a, b));
    if (type === "iso") {
      const x0 = rnd(35, 75); known = [180 - 2 * x0]; x = x0;
      hook = `A mirror is a triangle with two equal sides. Its top angle is ${known[0]}°. How big is each of the other two angles?`; word = `ABC is an isosceles triangle with AB = AC. Angle BAC is ${known[0]}°. Find angle ABC.`;
      steps = [step("What do the two equal angles add up to?", 180 - known[0], `All three make 180°. Take away the top angle: 180 − ${known[0]}.`, [{ v: 360 - known[0], msg: "A triangle has 180°, not 360°." }]), step("How big is one of them?", x, `They are equal, so share ${180 - known[0]} by 2.`, [{ v: 180 - known[0], msg: "That is both of them together. They are equal, so halve it." }])];
    } else {
      do { known = type === "corner" ? [t10(15, 45), t10(15, 45)] : type === "turn" ? [t10(60, 130), t10(60, 120), t10(40, 90)] : [t10(35, 95), t10(25, 80)]; x = S - known.reduce((a, b) => a + b, 0); } while (x < (type === "corner" ? 15 : 25) || x > 150 || known[0] === known[1] || known.includes(x) || x === known.reduce((a, b) => a + b, 0));
      const list = known.slice(0, -1).join("°, ") + "° and " + known[known.length - 1] + "°", sum = known.reduce((a, b) => a + b, 0);
      hook = { corner: `Three angles fit exactly into a square corner. Two of them are ${list}. How big is the third angle?`, line: `Three angles fit exactly on a straight line. Two of them are ${list}. How big is the third angle?`, triangle: `A mirror is a triangle. Two of its angles are ${list}. How big is the third angle?`, turn: `Four angles fit exactly around a point. Three of them are ${list}. How big is the fourth angle?` }[type];
      word = { corner: `A right angle is divided into three angles. Two of them are ${list}. Find the third angle.`, line: `AOB is a straight line. Two of the angles on it are ${list}. Find the remaining angle.`, triangle: `Two angles of a triangle are ${list}. Find the third angle.`, turn: `Four angles meet at a point. Three of them are ${list}. Find the fourth angle.` }[type];
      steps = [step("What do the known angles add up to?", sum, `Add them: ${known.join(" + ")}.`, [{ v: S - known[0], msg: "You took one away already. First add the known angles." }]), step("How big is the last angle?", x, `${S} − ${sum}.`, [{ v: S === 90 ? 180 - sum : 540 - S - sum, msg: S === 90 ? "You used 180°. A square corner is 90°." : S === 180 ? "You used 360°. This shape makes 180°." : "You used 180°. A full turn is 360°." }, { v: sum, msg: "That is the part you know. Take it from the total." }])];
    }
    const r = base("beam", "angles", lv, 2, { type, rule, known, x, sum: S }); r.hook = hook; r.word = word; r.steps = steps; r.answer = x; r.working = type === "iso" ? [`180 − ${known[0]} = ${180 - known[0]}`, `${180 - known[0]} ÷ 2 = ${x}°`] : [`${known.join(" + ")} = ${S - x}`, `${S} − ${S - x} = ${x}°`]; return lines(r, r.working);
  }

  // ---- fraction of a remainder ----
  // [jars, first fraction, second fraction of what is left]. Each jar on the floor stands for 1 unit of the real question.
  const JARS = [[12, 1, 3, 1, 4], [12, 1, 2, 1, 3], [15, 1, 3, 1, 5], [8, 1, 2, 1, 4], [10, 2, 5, 1, 3], [15, 2, 5, 1, 3], [12, 1, 4, 2, 3], [12, 1, 3, 3, 4]];
  // Primary 4: a fraction of a set, then multiply what is left.
  const SETS = [[12, 1, 3], [12, 1, 4], [12, 2, 3], [12, 3, 4], [10, 1, 5], [10, 2, 5], [8, 1, 4], [8, 3, 4], [9, 1, 3], [9, 2, 3]];
  function vault() {
    const [N, a, b] = pick(SETS), one = (N * a) / b, left = N - one; let u; do { u = rnd(3, 9); } while (u === left || u === one); const A = pick(["Alex", "Grace", "Emma", "Jack", "Lily", "Sarah"]), thing = pick(["stickers", "marbles", "stamps", "beads"]), r = base("smash", "remainder", 0, 3, { N, one, left, u, tags: ["", "", `${u} coins`] });
    r.hook = `The king's vault has ${N} jars. ${a}/${b} of the jars get smashed. Each jar left holds ${u} gold coins. How many gold coins are left?`; r.word = `${A} had ${N} boxes of ${thing}. ${A} gave away ${a}/${b} of the boxes. There were ${u} ${thing} in each box. How many ${thing} did ${A} have left?`; r.intro = `Here are the ${N} jars.`;
    r.steps = [Object.assign(step(`Smash ${a}/${b} of the ${N} jars.`, one, `Share ${N} jars into ${b} equal groups: ${N} ÷ ${b} = ${N / b}` + (a > 1 ? `, then × ${a}.` : "."), [{ v: left, msg: `You smashed the part that should stay. Only ${a}/${b} should break.` }, { v: N / b, msg: `That is 1/${b}. You need ${a}/${b}.` }]), { mode: "smash", from: N }),
      stones(step("How many jars are left?", left, `There were ${N} jars and you smashed ${one}: ${N} − ${one}.`, [{ v: one, msg: "That is how many you smashed. Count the jars still standing." }, { v: N, msg: "That is how many there were at first." }]), `Count the jars still standing.`),
      stones(step(`Each jar left holds ${u} coins. How many coins are left?`, left * u, `${left} jars with ${u} coins in each: ${left} × ${u}.`, [{ v: N * u, msg: `That counts the smashed jars too. Only ${left} are left.` }, { v: left + u, msg: "You added. Every jar has its own coins, so multiply." }]), `Multiply ${left} by ${u}.`)];
    r.steps[1].qx = `How many boxes did ${A} have left?`; r.steps[2].qx = `How many ${thing} did ${A} have left?`; r.answer = left * u; lines(r, [`${a}/${b} of ${N} = ${one} jars smashed`, `${N} − ${one} = ${left} jars left`, `${left} × ${u} = ${left * u} coins`]); r.working = r.steps.map((x) => x.w); return r;
  }
  function smash(lv) { if (lv === 0) return vault();
    const [N, a, b, c, d] = pick(lv === 1 ? JARS.slice(0, 4) : JARS), one = (N * a) / b, left = N - one, two = (left * c) / d, R = left - two; let u; do { u = lv === 1 ? rnd(3, 6) : lv === 2 ? rnd(4, 9) : rnd(6, 15); } while (u === R || u === N);
    const [A, B, C] = ["Alex", "Grace", "Emma", "Jack", "Lily", "Sarah"].sort(() => Math.random() - 0.5), thing = pick(["stickers", "marbles", "stamps", "beads"]), part = (n, p, q) => `${n} ÷ ${q} = ${n / q}` + (p > 1 ? `, then × ${p}` : ""), r = base("smash", "remainder", lv, 4, { N, one, two, left, R, u, tags: ["1 unit", "1 unit", "1 unit", String(u)] });
    r.hook = `The king's vault held some jars. ${a}/${b} of them were smashed. Then ${c}/${d} of the remainder were smashed. ${R * u} jars were left. How many jars were there at first?`;
    r.word = `${A} had some ${thing}. ${A} gave ${a}/${b} of them to ${B} and ${c}/${d} of the remainder to ${C}. ${A} had ${R * u} ${thing} left. How many ${thing} did ${A} have at first?`;
    r.intro = `Act it out with ${N} jars. Each jar is 1 unit.`;
    r.steps = [
      Object.assign(step(`These ${N} jars are ${N} units. Smash ${a}/${b} of them.`, one, `Share ${N} jars into ${b} equal groups: ${part(N, a, b)}.`, [{ v: left, msg: `You smashed the part that should stay. Only ${a}/${b} should break.` }, { v: N / b, msg: `That is 1/${b}. You need ${a}/${b}.` }]), { mode: "smash", from: N }),
      Object.assign(step(`Now smash ${c}/${d} of the remainder.`, two, `The remainder is the ${left} jars still standing: ${part(left, c, d)}.`, [{ v: (N * c) / d, msg: `That is ${c}/${d} of all ${N}. The remainder is only the ${left} still standing.` }, { v: R, msg: `That many should stay. Smash ${c}/${d} of the ${left}.` }, { v: left / d, msg: `That is 1/${d}. You need ${c}/${d}.` }]), { mode: "smash", from: left }),
      stones(step(`${R} units are left here. The vault had ${R * u} jars left. What is 1 unit?`, u, `${R} units are ${R * u} jars, so share: ${R * u} ÷ ${R}.`, [{ v: (R * u) / N, msg: `You shared by all ${N} units. Only ${R} units are left.` }, { v: R * u - R, msg: "You took away. Share the jars equally among the units." }, { v: R, msg: "That is how many units are left. How many jars is each one?" }]), `Share ${R * u} among ${R} units.`),
      stones(step("How many jars were in the vault at first?", N * u, `It started as ${N} units: ${N} × ${u}.`, [{ v: left * u, msg: `That is after the first smash. At first there were ${N} units.` }, { v: (N - R) * u, msg: "That is how many were smashed. Count all the units." }]), `It started as ${N} units.`),
    ];
    r.steps[2].qx = `${R} units are left. ${A} had ${R * u} ${thing} left. What is 1 unit?`; r.steps[3].qx = `How many ${thing} did ${A} have at first?`; r.answer = N * u; lines(r, [`${a}/${b} of ${N} units = ${one}, so ${left} left`, `${c}/${d} of ${left} units = ${two}, so ${R} left`, `1 unit = ${R * u} ÷ ${R} = ${u}`, `${N} units = ${N} × ${u} = ${N * u}`]); r.working = r.steps.map((s) => s.w); return r;
  }

  // ---- area and perimeter ----
  // Primary 4: the fence and one side are known. Find the other side, then the area.
  function plot() {
    let L, W; do { L = rnd(4, 7); W = rnd(2, 4); } while (L <= W || 2 * (L + W) === L * W || L * W === L + W); const half = L + W, P = 2 * half, A = L * W, r = base("pen", "recipe", 0, 3, { L, W, P, A });
    r.hook = `The queen's garden is a rectangle. It is ${L} m long. The fence all the way round it is ${P} m. What is the area of the garden?`; r.word = `A rectangular garden is ${L} m long. Its perimeter is ${P} m. Find the area of the garden in square metres.`; r.intro = "Find how wide the garden is first.";
    r.steps = [stones(step(`The whole fence is ${P} m. What do 1 length and 1 breadth add up to?`, half, `The fence is 2 lengths and 2 breadths, so halve it: ${P} ÷ 2.`, [{ v: P, msg: "That is the whole way round. You need half of it." }, { v: P - L, msg: "You took away one length. Halve the fence first." }]), `Halve the ${P} m of fence.`),
      Object.assign(step(`The garden is ${L} m long with ${P} m of fence. How wide is it? Walk it out.`, W, `The two sides add up to ${half} and one is ${L}: ${half} − ${L} = ${W}.`, []), { mode: "pen" }),
      stones(step("What is the area of the garden, in m²?", A, `Area is length × breadth: ${L} × ${W}. You can count the squares too.`, [{ v: P, msg: "That is the fence. Area counts the squares inside." }, { v: half, msg: "You added the sides. Multiply them for area." }]), `Multiply ${L} by ${W}.`)];
    r.answer = A; lines(r, [`${P} ÷ 2 = ${half} m`, `Breadth = ${half} − ${L} = ${W} m`, `Area = ${L} × ${W} = ${A} m²`]); r.working = r.steps.map((x) => x.w); return r;
  }
  function pen(lv) { if (lv === 0) return plot();
    let L, W; do { L = rnd(4, lv === 1 ? 6 : lv === 2 ? 7 : 8); W = rnd(2, lv === 1 ? 4 : 5); } while (L <= W || L + W > 12);
    const half = L + W, P = 2 * half, A = L * W, big = (L + 2) * (W + 2), r = base("pen", "recipe", lv, 4, { L, W, P, A, big });
    r.hook = `The queen's garden is a rectangle. Its fence is ${P} m long and it covers ${A} m². A path 1 m wide goes all the way around the outside. What is the area of the path?`;
    r.word = `A rectangular garden has a perimeter of ${P} m and an area of ${A} m². A path 1 m wide is built all the way around the outside of the garden. Find the area of the path in square metres.`;
    r.intro = "Find the garden first. Then put the path around it.";
    r.steps = [
      stones(step(`The fence is ${P} m all the way round. What do 1 length and 1 breadth add up to?`, half, `Round the garden there are 2 lengths and 2 breadths: ${P} ÷ 2.`, [{ v: P, msg: "That is the whole way round: 2 lengths and 2 breadths. Halve it." }, { v: P / 4, msg: "That works for a square only. Halve the fence." }, { v: A, msg: "That is the area. Use the fence." }]), `Halve the ${P} m of fence.`),
      Object.assign(step(`The fence is ${P} m and the area is ${A} m². How long and how wide is the garden? Walk it out.`, A, `Find two numbers that add up to ${half} and multiply to ${A}.`, []), { mode: "pen" }),
      stones(step("What is the area of the garden and the path together, in m²?", big, `The path adds 1 m at both ends: ${L} + 2 and ${W} + 2.`, [{ v: (L + 1) * (W + 1), msg: "The path is on both sides, so each side grows by 2, not 1." }, { v: A + P, msg: "Close! You missed the four corners of the path." }]), `Multiply ${L + 2} by ${W + 2}.`),
      stones(step("What is the area of the path alone?", big - A, `Take the garden out of the middle: ${big} − ${A}.`, [{ v: P, msg: "Close! That misses the four corners." }, { v: big, msg: "That still has the garden in it. Take the garden away." }]), `${big} − ${A}.`),
    ];
    r.answer = big - A; lines(r, [`1 length + 1 breadth = ${P} ÷ 2 = ${half} m`, `${L} × ${W} = ${A}, so it is ${L} m by ${W} m`, `With the path: ${L + 2} × ${W + 2} = ${big} m²`, `Path: ${big} − ${A} = ${big - A} m²`]); r.working = r.steps.map((s) => s.w); return r;
  }

  const KINDS = { swap, tank, path, beam, smash, pen }, ON_FOOT = ["path", "smash", "pen"];
  // Is the player's picture right? The renderer only passes what was built.
  const CHECK = {
    swap: (r, s) => (s.tried > 0 ? { ok: true } : { ok: false, free: true, msg: `Click one beast first and watch its legs.` }),
    tank: (r, s) => { const v = r.v; if ((s.L === v.L && s.W === v.W) || (s.L === v.W && s.W === v.L)) return s.h === v.h ? { ok: true } : { ok: false, msg: v.blocks ? `The pit is ${v.H} m deep, so stack ${v.H} layers.` : s.h === v.H ? "That fills the tank. How full is it really?" : `The tank is ${v.H} m high. Find ${v.p}/${v.q} of ${v.H}.`, nudge: v.blocks ? "The floor is right. Now check how deep the pit is." : "The floor is right. Check how deep the water is." }; return { ok: false, msg: `The floor is ${v.L} m long and ${v.W} m wide.`, nudge: "Check the floor: how long and how wide?" }; },
    pen: (r, s) => { const v = r.v, x = s.x, z = s.z; if ((x === v.L && z === v.W) || (x === v.W && z === v.L)) return { ok: true }; return { ok: false, msg: x + z !== v.L + v.W ? `${x} m by ${z} m needs ${2 * (x + z)} m of fence. You have ${v.P} m.` : v.big ? `The fence fits! But ${x} × ${z} is ${x * z} m². You need ${v.A} m².` : `The fence fits! But the garden must be ${v.L} m long.` }; },
    beam: (r, s) => (s.rule === r.v.rule ? { ok: true } : s.rule ? { ok: false, msg: `Look at the shape again. It is ${{ corner: "a square corner", line: "a flat floor, so a straight line", triangle: "a triangle", turn: "rays all the way around a point" }[r.v.rule]}.`, nudge: "Look at the shape. Where do its angles sit?" } : { ok: false, free: true, msg: "Pick the rule that fits this shape." }),
  };
  const names = Object.keys(KINDS), add = (kind, make, check, foot) => { KINDS[kind] = make; names.push(kind); if (check) CHECK[kind] = check; if (foot) ON_FOOT.push(kind); };      // topics.js adds the rest
  global.FracturaTrials = { KINDS: names, ON_FOOT, RULES, CHECK, add, kit: { rnd, pick, step, lines, stones, base }, generate: (kind, level) => KINDS[kind](level === 0 ? 0 : Math.max(1, Math.min(3, level || 1))) };
})(typeof window !== "undefined" ? window : globalThis);

/* FRACTURA — the equation a student fills in for a step. steps[].w is the line of working ("1 unit = 24 ÷ 3 = 8"); here it becomes
   boxes to fill. The game asks for the answer alone, and Hint brings up the equation. The Practice page always asks for the equation.
     only(step)                    one box, for the answer
     of(step)                      { lines, boxes }   lines: what to draw, in order   boxes: the blanks, each a number or a sign
     mark(eq, typed, step, known)  { ok } or { ok: false, msg, bad: [blank numbers], v, free }
   Any true equation that reaches the answer with numbers the student has met is accepted, in any order. No drawing code here. */
(function (global) {
  "use strict";
  const SIGNS = ["+", "−", "×", "÷"], CHAIN = /^(?:(.*?):\s+)?((?:\d+(?:\/\d+)?)(?: [+−×÷] \d+(?:\/\d+)?)+)$/, VALUE = /^(\d+)(%|°)?(?:\s+(.*))?$/;
  // Left to right, × and ÷ before + and −. A fraction such as 22/7 counts as one number.
  function work(nums, signs) {
    const n = [nums[0]], s = []; signs.forEach((o, i) => { const b = nums[i + 1]; if (o === "×") n[n.length - 1] *= b; else if (o === "÷") n[n.length - 1] /= b; else { s.push(o); n.push(b); } }); return n.slice(1).reduce((t, b, i) => (s[i] === "+" ? t + b : t - b), n[0]);
  }
  const near = (a, b) => Math.abs(a - b) < 1e-9, tailOf = (t) => (t && t.length < 15 ? t.replace(/^,.*/, "") : "");
  function of(step) {
    const lines = [], boxes = [], seg = String(step.w || "").split(" = "); let lead = "";
    const num = (v) => { boxes.push({ t: "num", v }); return boxes.length - 1; }, sign = (v) => { boxes.push({ t: "sign", v }); return boxes.length - 1; };
    for (let i = 0; i < seg.length; i++) {
      const m = CHAIN.exec(seg[i]), next = m && VALUE.exec(seg[i + 1] || ""); if (!next) { lead = seg[i]; continue; }
      const t = m[2].split(" "), long = t.length > 6, L = { lead: m[1] ? m[1] + ":" : lead ? lead + " =" : "", parts: [], nums: [], signs: [], out: 0, tail: (next[2] || "") + (tailOf(next[3]) && " " + tailOf(next[3])) };
      t.forEach((x, k) => {
        if (k % 2) { if (long) { L.parts.push({ text: x }); L.signs.push(x); } else { const b = sign(x); L.parts.push({ box: b }); L.signs.push(b); } }      // a long sum keeps its signs, so it does not turn into typing practice
        else if (x.includes("/")) { L.parts.push({ text: x }); const [a, b] = x.split("/"); L.nums.push({ v: a / b }); } else { const b = num(+x); L.parts.push({ box: b }); L.nums.push(b); }
      });
      L.parts.push({ text: "=" }); L.out = num(+next[1]); L.parts.push({ box: L.out }); lines.push(L); lead = ""; i++; 
    }
    // Reading a number off the picture: one blank.
    if (!lines.length || boxes[lines[lines.length - 1].out].v !== step.a) { boxes.length = lines.length = 0; const m = /^(\d+)( .*)$/.exec(seg[0]); const own = m && +m[1] === step.a, L = { lead: own ? "" : seg.length > 1 ? seg[0] + " =" : (/^(.*?):/.exec(seg[0]) || ["", ""])[1], parts: [], nums: [], signs: [], tail: own ? m[2] + (seg[1] ? " = " + seg[1] : "") : "" }; if (L.lead && !/[=:]$/.test(L.lead)) L.lead += ":"; L.out = num(step.a); L.parts.push({ box: L.out }); lines.push(L); }
    return { lines, boxes };
  }
  function only(step) { const e = of(step), L = e.lines[e.lines.length - 1]; return { lines: [{ lead: "", parts: [{ box: 0 }], nums: [], signs: [], out: 0, tail: L.tail }], boxes: [{ t: "num", v: step.a }] }; }
  const digits = (t) => (String(t).match(/\d+/g) || []).map(Number);
  function mark(eq, typed, step, known) {
    const val = (x) => (typeof x === "object" ? x.v : typed[x]), idx = (L) => L.nums.concat(L.signs).filter((x) => typeof x === "number"), met = new Set((known || []).concat(eq.boxes.map((b) => b.v).filter(Number.isFinite)));
    for (let k = 0; k < eq.lines.length; k++) {
      const L = eq.lines[k], last = k === eq.lines.length - 1, want = eq.boxes[L.out].v, out = typed[L.out], trap = (v) => last && (step.traps || []).find((t) => t.v === v);
      if (!L.nums.length) { if (out === want) continue; const t = trap(out); return { ok: false, v: out, bad: [L.out], msg: t && t.msg }; }
      const nums = L.nums.map(val), signs = L.signs.map((x) => (typeof x === "number" ? typed[x] : x)), got = work(nums, signs), text = nums.map((n, i) => (i ? signs[i - 1] + " " : "") + (typeof L.nums[i] === "object" ? L.parts[i * 2].text : n)).join(" ");
      const right = near(got, want); if (right && out === want) {
        const same = nums.slice().sort((a, b) => a - b).join() === L.nums.map((x) => (typeof x === "object" ? x.v : eq.boxes[x].v)).sort((a, b) => a - b).join(), idle = nums.includes(want) && (nums.includes(1) || nums.includes(0)), signed = signs.slice().sort().join() === L.signs.map((x) => (typeof x === "number" ? eq.boxes[x].v : x)).sort().join();
        if (same && !signed) return { ok: false, v: out, bad: L.signs.filter((x) => typeof x === "number"), msg: "That gives the right number. But which sign fits the question?" };      // 4 − 2 and 4 ÷ 2
        if (same || (!idle && nums.every((n) => met.has(n)))) continue; return { ok: false, free: true, v: out, bad: idx(L), msg: "That is true. Now write it with the numbers from the question or the picture." };
      }
      if (right) return { ok: false, v: out, bad: [L.out], msg: `${text} is right. Work it out again.` };
      const turned = signs.length === 1 && /[−÷]/.test(signs[0]) && near(work(nums.slice().reverse(), signs), want); if (turned) return { ok: false, v: out, bad: idx(L), msg: `Start with ${nums[1]}. The order matters for ${signs[0]}.` };
      const t = trap(got) || (out !== want && trap(out)); if (t) return { ok: false, v: out, bad: idx(L).concat(near(got, out) ? L.out : []), msg: t.msg };
      if (out === want) return { ok: false, v: out, bad: idx(L), msg: `${text} does not make ${want}. Check the numbers and the sign.` };
      return { ok: false, v: out, bad: idx(L).concat(L.out), msg: near(got, out) || !Number.isInteger(got) ? "" : `${text} is not ${out}. Check the equation first.` };
    }
    return { ok: true };
  }
  global.FracturaEquation = { SIGNS, of, only, mark, work, digits };
})(typeof window !== "undefined" ? window : globalThis);

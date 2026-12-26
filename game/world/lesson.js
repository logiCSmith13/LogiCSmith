/* FRACTURA 3D — the first lesson. One question, solved together, right after the player wakes up: read, build the picture, type the answer.
   Every line comes from what is on the anvil at that moment, so a wrong press is put right and nothing can get stuck.
   It counts for nothing: no coins, no records, no mistakes. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, C = g.FracturaComparison, $ = (id) => document.getElementById(id), coarse = matchMedia("(pointer: coarse)").matches;
  const PARTS = ["Read", "Build the picture", "Type the answer"]; let run = null, shown = "";
  const press = coarse ? "Tap" : "Press";
  // The same small question for everybody: 3 times as many, 24 altogether.
  function question() { let r; for (let i = 0; i < 4000; i++) { r = C.generate("total", 0, { pair: "golem" }); if (r.rows[0].units === 3 && r.unit === 6 && r.answer === 18) return r; } return r; }

  // What to do now: [part, words, the thing to press].
  function now(c) {
    if (c.reading) return [0, `What do you know? What must you find? ${press} the question when you are ready.`, null, true];
    const [A, B] = c.rift.rows, a = c.st.rows.a.units, b = c.st.rows.b.units, key = (k, d) => `#frows [data-row=${k}] [data-d="${d}"]`, n = c.rift.knowns[0].label;
    if (c.phase === "build") {
      if (b < 1) return [1, `Each block is 1 equal share. The ${B.game} has 1 share. ${press} + once.`, key("b", 1)];
      if (b > 1) return [1, `The ${B.game} needs only 1 block. ${press} −.`, key("b", -1)];
      if (a < A.units) return [1, `The ${A.game} has ${A.units} times as many. That is ${A.units} blocks${a ? `: ${A.units - a} more` : ""}.`, key("a", 1)];
      if (a > A.units) return [1, `${A.units} times as many means ${A.units} blocks. ${press} −.`, key("a", -1)];
      if (c.st.placed.n !== "total") return c.sel ? [1, `Together they hold ${n}. ${press} the ? beside both bars.`, '[data-slot="total"]'] : [1, `${press} the number ${n}.`, "#ftags .ntag"];
      return [1, `The picture is ready. ${press} Check.`, "#f-reforge"];
    }
    if (c.phase !== "steps") return null; const full = c.vals.every((v) => v), go = [2, `${press} Submit.`, "#fgo"];
    if (c.step === 0) return full ? go : [2, "Count every block in both bars. Type the number.", "#fpad"];
    if (c.step === 1) return !c.whole ? [2, `Not sure? ${press} Hint. It is always there.`, "#f-hint"] : full ? go : [2, "The yellow words tell you how. Fill in the boxes.", "#feq"];
    return full ? go : [2, "Last one. Try it on your own.", null];
  }

  function begin(o) {
    if (run) return; run = { o, over: false }; FW.player.stop(); o.mode("forge"); const H = FW.realm.HOME;
    FW.forge.begin({ rift: question(), lesson: true, prize: "", at: new T.Vector3(H.x + 5, 2.5, H.z + 0.6), dir: H.dir, breaks: [], onDone: over, onLeave: skip });
  }
  function draw(s) {
    const e = $("coach"), key = s[0] + s[1]; e.hidden = false; if (key === shown) return; shown = key;
    $("l-parts").innerHTML = PARTS.map((p, i) => `<li data-n="${i + 1}" class="${i < s[0] ? "done" : i === s[0] ? "now" : ""}">${p}</li>`).join(""); $("l-say").textContent = s[1]; e.classList.remove("in"); void e.offsetWidth; e.classList.add("in");
  }
  function update() {
    if (!run || run.over) return; const c = FW.forge.cur(); if (!c || !c.open) return; const s = now(c), ring = $("l-ring"), t = s && s[2] && document.querySelector(s[2]); if (s) draw(s);
    const r = t && t.getBoundingClientRect(); ring.hidden = !r || !r.width; if (ring.hidden) return; const p = 5; ring.style.transform = `translate(${r.left - p}px,${r.top - p}px)`; ring.style.width = r.width + p * 2 + "px"; ring.style.height = r.height + p * 2 + "px";
  }
  function clear() { shown = ""; $("coach").hidden = $("l-ring").hidden = true; FW.forge.end(); }
  // Solved: the three steps once more, because they are the same at every gate.
  function over() { run.over = true; clear(); run.o.mode("cut"); $("taught").hidden = false; $("l-go").focus(); }
  function done() { if (!run) return; const r = run; run = null; $("taught").hidden = true; r.o.done(); }
  function skip() { if (!run) return; if (!run.over) clear(); done(); }
  function key(e) { if (!run || !run.over) return false; if (/^(Enter|Space|Escape)$/.test(e.code)) { if (!e.repeat) done(); return true; } return false; }
  $("l-skip").onclick = skip; $("l-go").onclick = done;
  Object.assign(FW, { lesson: { begin, update, skip, done, key, now: () => (run && !run.over && FW.forge.cur() ? now(FW.forge.cur()) : null), on: () => !!run } });
})(window);

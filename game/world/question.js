/* FRACTURA 3D — the question card. A new question stands alone in the middle of the screen for a few seconds, so the words get
   read before anything else asks for attention. Then it moves to the left (to the top on a phone) and stays there, with the
   working written underneath line by line. Used by the anvil, the floor puzzles and the boss. */
(function (g) {
  "use strict";
  const FW = g.FW, $ = (id) => document.getElementById(id), E = $("quest"), TXT = $("q-text"), W = $("work"), narrow = () => innerWidth < 760 && !FW.screen.low;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let q = null, shown = "";
  function fill(rift, exam) {
    method = g.FracturaMethods.of(rift); how(false); const t = (exam ? rift.word : rift.hook).replace(/ : /g, "\u00a0:\u00a0").replace(/(\d) (m|cm|km|kg|g|ml)(?=[²³]?[ .,?])/g, "$1\u00a0$2");          // 3 : 5 and 12 cm never break across two lines
    E.classList.toggle("paper", !!exam); TXT.innerHTML = (exam ? "<small>Exam wording</small>" : "") + (exam ? esc(t) : esc(t).replace(/(\d+(?:\/\d+)?)/g, "<b>$1</b>")).replace(/^(.*[.!?]) ([^.!?]+\?)$/s, "$1 <span>$2</span>"); E.hidden = false;          // the question itself stands on its own line
  }
  // The "?": what this type of question is called and the steps that solve it (engine/methods.js). Free, and never counted as a hint.
  const H = $("how"), B = $("q-how"); let method = null;
  function place() {
    const c = E.getBoundingClientRect(), wide = !narrow() && !q, w = wide ? Math.min(420, innerWidth - c.right - 24) : Math.min(520, innerWidth - 24); H.style.width = w + "px"; const h = H.offsetHeight, fit = (y) => Math.max(8, Math.min(innerHeight - h - 8, y));
    H.style.left = (wide ? c.right + 12 : (innerWidth - w) / 2) + "px"; H.style.top = fit(wide ? c.top : c.bottom + 8) + "px";
  }
  function how(on) {
    if (on === undefined) on = H.hidden; if (on && (!method || E.hidden)) return; if (on === !H.hidden) return; H.hidden = !on; B.setAttribute("aria-expanded", on); FW.audio.tick(); if (!on) return;
    $("how-name").textContent = method.name; $("how-when").textContent = method.when; $("how-steps").innerHTML = method.steps.map((s) => `<li>${esc(s)}</li>`).join(""); H.scrollTop = 0; place();
  }
  B.onclick = (e) => { e.stopPropagation(); if (q && q.away) return; how(); }; $("how-x").onclick = () => how(false); addEventListener("resize", () => H.hidden || place());
  addEventListener("pointerdown", (e) => { if (!H.hidden && !H.contains(e.target) && !B.contains(e.target)) how(false); }, true);
  // Escape puts the steps away before it does anything else.
  const key = (e) => { if (E.hidden || E.style.visibility === "hidden") return false; if (e.key === "?") { if (!e.repeat && !(q && q.away)) how(); return true; } if (e.code === "Escape" && !H.hidden) { how(false); return true; } return false; };
  // Hints and mistakes are written with the names of the game; in exam wording the exam names take their place.
  const tell = (rift, exam, t) => (exam && rift.kind ? (rift.legend || []).reduce((s, [a, b]) => s.split(a).join(b), String(t)) : t);
  const words = (t) => t.split(/\s+/).length;
  function show(rift, exam, done, hold) { fill(rift, exam); q = { t: 0, need: Math.max(5, Math.min(8, words(TXT.textContent) * 0.2)), done, hold }; W.innerHTML = shown = ""; E.classList.add("alone"); document.body.dataset.ask = "alone"; fit(); FW.audio.place(3); }
  function dock() { if (!q || q.away) return; how(false); q.away = 0.5; E.classList.replace("alone", "going"); if (roomy()) E.style.setProperty("--qf", base() + "rem"); delete document.body.dataset.ask; FW.audio.tick(); }      // the steps come out once it has arrived
  // The words are as large as the window allows, and get smaller until all of them, and the working under them, can be seen.
  const roomy = () => innerWidth >= 760 && innerHeight > 520, base = () => Math.max(17, Math.min(23, 7 + innerWidth * 0.0092)) / 16;
  function fit() {
    const big = E.classList.contains("alone"), wide = roomy(); E.style.removeProperty("--qf"); if (E.hidden || (wide ? big : innerWidth >= 760 && !FW.screen.low)) return; const was = E.style.transition; E.style.transition = "none"; if (wide) E.style.setProperty("--qf", base() + "rem");
    for (let f = wide ? base() : big ? 1.2 : 0.96; f > 0.7 && E.scrollHeight > E.clientHeight + 1; f -= 0.03) E.style.setProperty("--qf", f + "rem"); void E.offsetWidth; E.style.transition = was;
  }
  addEventListener("resize", () => fit()); for (const k of ["coach", "rune"]) new MutationObserver(() => fit()).observe($(k), { attributes: true, attributeFilter: ["hidden"] });      // the other boxes take some of the height
  function back(rift, exam) { fill(rift, exam); fit(); }                        // already read: straight to the side
  function hide() { how(false); q = null; E.hidden = true; E.classList.remove("alone", "going"); delete document.body.dataset.ask; W.innerHTML = shown = ""; }
  function work(rift, step, ask, done) {
    const html = rift.steps.map((s, i) => (i < step ? `<li class="done"><small>${ask(s)}</small><b>${s.w}</b></li>` : i === step && !done ? `<li class="now"><small>${ask(s)}</small></li>` : "")).join(""); if (shown !== html) W.innerHTML = shown = html, fit();
  }
  function update(dt) { if (!q) return; if (q.away) { if ((q.away -= dt) <= 0) { const d = q.done; q = null; E.classList.remove("going"); if (d) d(); fit(); } return; } if (!H.hidden) return; q.t += dt; $("q-bar").style.setProperty("--f", Math.min(1, q.t / q.need)); if (q.t >= q.need && !q.hold) dock(); }
  const visible = (on) => (E.style.visibility = on ? "" : "hidden");
  // How much room the card takes: from the left on wide screens, from the top on phones.
  // Worked out from where it will settle, not from where it is, so the camera does not chase it while it slides.
  const side = () => (E.hidden || q || narrow() ? 0 : FW.screen.low ? FW.screen.l + 20 + E.offsetWidth : 16 + Math.max(230, Math.min(460, innerWidth * 0.27))), top = () => (E.hidden || q || !narrow() ? 0 : Math.min(E.offsetHeight + 60, E.getBoundingClientRect().bottom));
  E.addEventListener("click", dock);
  FW.ask = { how, key, tell, show, back, hide, dock, work, update, visible, side, top, reading: () => !!q, esc };
})(window);

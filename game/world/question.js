/* FRACTURA 3D — the question card. A new question stands alone in the middle of the screen for a few seconds, so the words get
   read before anything else asks for attention. Then it moves to the left (to the top on a phone) and stays there, with the
   working written underneath line by line. Used by the anvil, the floor puzzles and the boss. */
(function (g) {
  "use strict";
  const FW = g.FW, $ = (id) => document.getElementById(id), E = $("quest"), TXT = $("q-text"), W = $("work"), narrow = () => innerWidth < 760;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let q = null, shown = "";
  function fill(rift, exam) {
    const t = (exam ? rift.word : rift.hook).replace(/ : /g, "\u00a0:\u00a0").replace(/(\d) (m|cm|km|kg|g|ml)(?=[²³]?[ .,?])/g, "$1\u00a0$2");          // 3 : 5 and 12 cm never break across two lines
    E.classList.toggle("paper", !!exam); TXT.innerHTML = (exam ? "<small>Exam wording</small>" : "") + (exam ? esc(t) : esc(t).replace(/(\d+(?:\/\d+)?)/g, "<b>$1</b>")).replace(/^(.*[.!?]) ([^.!?]+\?)$/s, "$1 <span>$2</span>"); E.hidden = false;          // the question itself stands on its own line
  }
  // Hints and mistakes are written with the names of the game; in exam wording the exam names take their place.
  const tell = (rift, exam, t) => (exam && rift.kind ? (rift.legend || []).reduce((s, [a, b]) => s.split(a).join(b), String(t)) : t);
  const words = (t) => t.split(/\s+/).length;
  function show(rift, exam, done, hold) { fill(rift, exam); q = { t: 0, need: Math.max(5, Math.min(8, words(TXT.textContent) * 0.2)), done, hold }; W.innerHTML = shown = ""; E.classList.add("alone"); document.body.dataset.ask = "alone"; FW.audio.place(3); }
  function dock() { if (!q || q.away) return; q.away = 0.5; E.classList.replace("alone", "going"); delete document.body.dataset.ask; FW.audio.tick(); }      // the steps come out once it has arrived
  function back(rift, exam) { fill(rift, exam); }                        // already read: straight to the side
  function hide() { q = null; E.hidden = true; E.classList.remove("alone", "going"); delete document.body.dataset.ask; W.innerHTML = shown = ""; }
  function work(rift, step, ask, done) {
    const html = rift.steps.map((s, i) => (i < step ? `<li class="done"><small>${ask(s)}</small><b>${s.w}</b></li>` : i === step && !done ? `<li class="now"><small>${ask(s)}</small></li>` : "")).join(""); if (shown !== html) W.innerHTML = shown = html;
  }
  function update(dt) { if (!q) return; if (q.away) { if ((q.away -= dt) <= 0) { const d = q.done; q = null; E.classList.remove("going"); if (d) d(); } return; } q.t += dt; $("q-bar").style.setProperty("--f", Math.min(1, q.t / q.need)); if (q.t >= q.need && !q.hold) dock(); }
  const visible = (on) => (E.style.visibility = on ? "" : "hidden");
  // How much room the card takes: from the left on wide screens, from the top on phones.
  // Worked out from where it will settle, not from where it is, so the camera does not chase it while it slides.
  const side = () => (E.hidden || q || narrow() ? 0 : 16 + Math.max(230, Math.min(330, innerWidth * 0.24))), top = () => (E.hidden || q || !narrow() ? 0 : Math.min(E.offsetHeight + 60, E.getBoundingClientRect().bottom));
  E.addEventListener("click", dock);
  FW.ask = { tell, show, back, hide, dock, work, update, visible, side, top, reading: () => !!q, esc };
})(window);

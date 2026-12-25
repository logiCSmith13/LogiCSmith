/* FRACTURA — Training Grounds: 2D versions of all seven Rift types.
   Screens: map (topics) → rift (question) → decode (solved); plus ledger (for parents).
   The 3D isle in world/ shares the same engine contract (engine/*.js)
   and the same save, so progress in either one shows in the Ledger. */
(function (global) {
  "use strict";
  const P = global.FracturaProblems, M = global.FracturaMastery, V = global.FracturaModel, EQ = global.FracturaEquation;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const button = (label, fn, cls) => { const b = el("button", cls || "btn-primary", label); b.type = "button"; b.onclick = fn; return b; };

  const S = { rift: null, exam: false, due: false, hints: 0, errors: 0, startedAt: 0, step: 0, queue: null, locked: false, build: null, split: null, scan: null, recipe: null, onStep: null };

  // ---------- navigation ----------
  function show(id) {
    document.querySelectorAll(".screen").forEach((s) => (s.hidden = s.id !== "screen-" + id));
    window.scrollTo(0, 0);
    renderHud();
    if (id === "map") renderMap();
    if (id === "ledger") renderLedger();
  }
  function renderHud() {
    const s = M.state(), climb = M.peek(4);      // practice questions are Primary 4 questions, so they pay into that climb only
    $("#hud-level").textContent = "Lv " + M.level(climb.xp || 0);
    $("#hud-xp").style.width = Math.round(M.levelProgress(climb.xp || 0) * 100) + "%";
    $("#hud-coins").textContent = climb.coins || 0;
    $("#hud-streak").textContent = s.streak;
  }

  // Names: game names in scene-first mode, exam names in Blueprint-first mode.
  const nameOf = (row) => (S.exam ? row.exam : row.game);
  function t(str) { let out = String(str); (S.rift.rows || []).forEach((row) => { out = out.split("{" + row.key + "}").join(nameOf(row)); }); return out; }
  const stepQ = (st) => (S.exam && st.qx ? st.qx : st.q);
  const stepHint = (st) => (S.exam && st.hx ? st.hx : st.hint);

  // ---------- map ----------
  function renderMap() {
    const wrap = $("#isles"); wrap.innerHTML = "";
    const s = M.state();
    P.ORDER.forEach((h) => {
      const H = P.HEURISTICS[h], hs = s.h[h] || { p: 0, attempts: 0 };
      const due = M.isDue(h), pct = Math.round(hs.p * 100);
      const card = el("button", "isle" + (due ? " due" : ""));
      card.type = "button";
      card.innerHTML = `<div class="isle-emoji">${H.emoji}</div><div class="isle-body"><div class="isle-name">${esc(H.name)}</div><div class="bar"><div style="width:${pct}%"></div></div><div class="isle-meta">${hs.attempts ? `${hs.attempts} solved` : ""}${due ? " · 2× coins today" : ""}</div></div>`;
      card.onclick = () => { S.queue = null; startRift(h); };
      wrap.appendChild(card);
    });
  }
  function startStorm() {
    const order = M.dueOrder(P.ORDER);
    S.queue = { items: order.slice(0, 5), i: 0 };
    nextInQueue();
  }
  function nextInQueue() {
    if (S.queue && S.queue.i < S.queue.items.length) startRift(S.queue.items[S.queue.i++]);
    else { S.queue = null; show("map"); }
  }

  // ---------- rift ----------
  function startRift(h) {
    const s = M.state(), hs = s.h[h] || { p: 0, attempts: 0 };
    S.due = M.isDue(h);
    S.rift = P.generate(h, M.levelFor(h));
    S.exam = hs.p >= 0.5 && hs.attempts % 3 === 2;   // transfer ladder rung 2
    renderRift();
    show("rift");
  }
  function renderRift() {
    const r = S.rift, H = P.HEURISTICS[r.heuristic];
    Object.assign(S, { locked: false, step: 0, hints: 0, errors: 0, startedAt: Date.now(), onStep: null });
    $("#rift-isle").textContent = `${H.emoji} ${H.name}`;
    $("#rift-gear").textContent = "";
    $("#rift-badge").hidden = !S.exam;
    const brief = $("#rift-brief");
    brief.textContent = S.exam ? r.word : r.hook;
    brief.className = "brief " + (S.exam ? "exam" : "game");
    const area = $("#rift-area"); area.innerHTML = ""; area.className = "forge";
    const fb = $("#feedback"); fb.textContent = ""; fb.className = "feedback";
    $("#steps").innerHTML = ""; $("#steps").hidden = true;
    ({ builder: renderBuilder, split: renderSplit, scanner: renderScanner, rewind: renderRewind, recipe: renderRecipe })[r.mode](area);
  }
  function fail(msg) {
    S.errors++;
    const fb = $("#feedback"); fb.textContent = "Not yet — " + msg; fb.className = "feedback bad";
    const area = $("#rift-area"); area.classList.add("shake"); setTimeout(() => area.classList.remove("shake"), 450);
  }
  function lockAndSteps(msg) {
    S.locked = true;
    $("#rift-area").classList.add("locked");
    const fb = $("#feedback"); fb.textContent = "✨ " + msg; fb.className = "feedback ok";
    renderSteps();
  }

  // Builder: rows of unit blocks + extra pieces + known-value chips.
  function renderBuilder(area) {
    const r = S.rift;
    S.build = { rows: {}, placed: {}, selected: null };
    r.rows.forEach((row) => (S.build.rows[row.key] = { units: 0, extra: false }));
    area.appendChild(el("p", "tip", "Build the bars. Then tap a number and tap where it belongs."));
    const rowsWrap = el("div", "rows"); area.appendChild(rowsWrap);
    const tray = el("div", "tray"); area.appendChild(tray);
    area.appendChild(button("Check", () => {
      if (S.locked) return;
      const res = V.validateBuilder(r, S.build);
      res.ok ? lockAndSteps("The model holds. Now the numbers.") : fail(t(res.problems[0]));
    }));
    const placedLabel = (target) => { const id = Object.keys(S.build.placed).find((k) => S.build.placed[k] === target); return id ? r.knowns.find((k) => k.id === id).label : null; };
    const unplace = (target) => Object.keys(S.build.placed).forEach((id) => { if (S.build.placed[id] === target) delete S.build.placed[id]; });
    const dropOn = (target) => { if (S.locked) return; if (S.build.selected) { unplace(target); S.build.placed[S.build.selected] = target; S.build.selected = null; } else unplace(target); draw(); };
    function draw() {
      rowsWrap.innerHTML = "";
      r.rows.forEach((row) => {
        const st = S.build.rows[row.key];
        const line = el("div", "row");
        line.appendChild(el("div", "row-name", `${row.emoji} ${esc(nameOf(row))}`));
        const bar = el("div", "bar-blocks");
        for (let i = 0; i < st.units; i++) bar.appendChild(el("div", "blk unit", "1 unit"));
        if (st.extra) { const lab = placedLabel("extra:" + row.key); const x = el("div", "blk extra target", lab ? esc(lab) : "extra ?"); x.onclick = () => dropOn("extra:" + row.key); bar.appendChild(x); }
        if (!st.units && !st.extra) bar.appendChild(el("div", "blk ghost", "empty"));
        line.appendChild(bar);
        const ctl = el("div", "row-ctl");
        [["+ block", () => { if (st.units < 12) st.units++; }], ["− block", () => { if (st.units > 0) st.units--; }], [st.extra ? "− extra" : "+ extra", () => { st.extra = !st.extra; if (!st.extra) unplace("extra:" + row.key); }]]
          .forEach(([label, fn]) => ctl.appendChild(button(label, () => { if (S.locked) return; fn(); draw(); }, "btn-mini")));
        line.appendChild(ctl);
        rowsWrap.appendChild(line);
      });
      const tl = placedLabel("total");
      const tot = el("div", "bracket target" + (tl ? " filled" : ""), tl ? `⟵ altogether: ${esc(tl)}` : "⟵ altogether: (tap to place a known value)");
      tot.onclick = () => dropOn("total");
      rowsWrap.appendChild(tot);
      tray.innerHTML = "<span class='tray-title'>Known values:</span>";
      if (!r.knowns.length) tray.appendChild(el("span", "muted small", "Build the BEFORE picture, then press Check"));
      r.knowns.forEach((k) => {
        if (S.build.placed[k.id]) return;
        const chip = button(esc(k.label), () => { if (S.locked) return; S.build.selected = S.build.selected === k.id ? null : k.id; draw(); }, "chip" + (S.build.selected === k.id ? " sel" : ""));
        tray.appendChild(chip);
      });
    }
    draw();
  }

  // Split Chisel: whole → parts → remainder split again.
  function renderSplit(area) {
    const r = S.rift;
    const sp = (S.split = { stage: 0, n: 0, shaded: new Set(), m: 0, sub: new Set() });
    area.appendChild(el("p", "tip", "Split the whole and shade what was spent. Then do the same to what is left."));
    const barWrap = el("div", "split-bar"); area.appendChild(barWrap);
    const ctl = el("div", "split-ctl"); area.appendChild(ctl);
    const numInput = (min, max, onChange) => { const i = el("input"); i.type = "number"; i.min = min; i.max = max; i.placeholder = "?"; i.oninput = () => onChange(parseInt(i.value, 10) || 0); return i; };
    function draw() {
      barWrap.innerHTML = "";
      if (sp.stage === 0) barWrap.appendChild(el("div", "blk whole", "the whole, at first"));
      else for (let i = 0; i < sp.n; i++) {
        const part = el("div", "part" + (sp.shaded.has(i) ? " shaded" : ""));
        if (sp.stage >= 2 && !sp.shaded.has(i)) {
          for (let j = 0; j < sp.m; j++) {
            const key = i + ":" + j, sub = el("div", "sub" + (sp.sub.has(key) ? " shaded" : ""));
            sub.onclick = (e) => { e.stopPropagation(); if (S.locked) return; sp.sub.has(key) ? sp.sub.delete(key) : sp.sub.add(key); draw(); };
            part.appendChild(sub);
          }
        } else part.textContent = sp.shaded.has(i) ? "spent" : "";
        part.onclick = () => { if (S.locked || sp.stage !== 1) return; sp.shaded.has(i) ? sp.shaded.delete(i) : sp.shaded.add(i); draw(); };
        barWrap.appendChild(part);
      }
      ctl.innerHTML = "";
      if (sp.stage === 0) {
        ctl.append(el("span", "", "Split the whole into"), numInput(2, 8, (v) => (sp.n = v)), button("🔪 Split", () => { if (sp.n < 2 || sp.n > 8) return fail("choose 2 to 8 parts."); sp.stage = 1; draw(); }));
      } else if (sp.stage === 1) {
        ctl.append(el("span", "", `${sp.n} parts. Tap the parts that were spent, then`), button("Next: split the remainder ➜", () => {
          if (!sp.shaded.size || sp.shaded.size >= sp.n) return fail("shade the spent parts first (but not all of them).");
          sp.stage = 2; draw();
        }), button("↺ Start over", () => { Object.assign(sp, { stage: 0, n: 0, m: 0 }); sp.shaded.clear(); sp.sub.clear(); draw(); }, "btn-mini"));
      } else {
        ctl.append(el("span", "", "Split EACH remaining part into"), numInput(2, 6, (v) => { sp.m = v; sp.sub.clear(); draw(); }), el("span", "", "then tap the small parts spent, then"),
          button("Check", () => { const res = V.validateSplit(r, sp); res.ok ? lockAndSteps("Correct! Count the small parts.") : fail(res.problems[0]); }),
          button("↺ Start over", () => { Object.assign(sp, { stage: 0, n: 0, m: 0 }); sp.shaded.clear(); sp.sub.clear(); draw(); }, "btn-mini"));
      }
    }
    draw();
  }

  // Echo Scanner: guess & check with a scan log (= the exam's G&C table).
  function renderScanner(area) {
    const r = S.rift, sc = r.scan;
    S.scan = { log: [] };
    area.appendChild(el("p", "tip", `Guess how many ${esc(sc.hiName)}s. Press <b>Scan</b> to test your guess.`));
    const row = el("div", "scan-row");
    const slider = el("input"); slider.type = "range"; slider.min = 0; slider.max = sc.n; slider.value = Math.floor(sc.n / 2);
    const readout = el("div", "readout");
    const table = el("table", "gc-table"); table.innerHTML = `<tr><th>${esc(sc.hiName)}s</th><th>${esc(sc.loName)}s</th><th>Total ${esc(sc.unit)}</th><th>Echo</th></tr>`;
    const lockBtn = button("🔒 Lock in", () => lockAndSteps("Echo locked. One more step."));
    lockBtn.hidden = true;
    const total = () => { const hi = +slider.value; return { hi, lo: sc.n - hi, total: hi * sc.hi + (sc.n - hi) * sc.lo }; };
    const drawReadout = () => { const x = total(); readout.innerHTML = `${x.hi} × ${esc(sc.hiName)} + ${x.lo} × ${esc(sc.loName)} → <b>?</b> (the gate needs ${sc.target} ${esc(sc.unit)})`; };
    slider.oninput = drawReadout;
    const scanBtn = button("📡 Scan", () => {
      if (S.locked) return;
      const x = total();
      const verdict = x.total === sc.target ? "✅ match" : x.total < sc.target ? "⬆️ too low" : "⬇️ too high";
      S.scan.log.push(Object.assign({ verdict }, x));
      const tr = el("tr", "", `<td>${x.hi}</td><td>${x.lo}</td><td>${x.total}</td><td>${verdict}</td>`); table.appendChild(tr);
      readout.innerHTML = `${x.hi} × ${esc(sc.hiName)} + ${x.lo} × ${esc(sc.loName)} → <b>${x.total}</b> ${esc(sc.unit)} · ${verdict}`;
      if (x.total === sc.target) { lockBtn.hidden = false; scanBtn.disabled = true; slider.disabled = true; }
      else if (S.scan.log.length > 4) S.errors++;   // more than 4 scans → counts against Flawless, not against progress
    });
    row.append(slider, scanBtn, lockBtn);
    area.append(readout, row, table);
    drawReadout();
  }

  // Rewind Lens: timeline boxes filled from the end backwards.
  function renderRewind(area) {
    const r = S.rift;
    area.appendChild(el("p", "tip", "You know the END. Undo the last change first."));
    const chain = el("div", "chain"); const boxes = [];
    r.values.forEach((v, i) => {
      const box = el("div", "cbox" + (i === r.values.length - 1 ? " filled" : ""), i === r.values.length - 1 ? String(v) : "?");
      boxes.push(box); chain.appendChild(box);
      if (i < r.chain.length) chain.appendChild(el("div", "cop", "➜ " + esc(S.exam ? r.chain[i].exam : r.chain[i].game) + " ➜"));
    });
    area.appendChild(chain);
    S.onStep = (i) => { const idx = r.values.length - 2 - i; boxes[idx].textContent = r.values[idx]; boxes[idx].classList.add("filled"); };
    lockAndSteps("Now undo it step by step.");
  }

  // Forge Bench: pick the ingredients of a formula.
  function renderRecipe(area) {
    const r = S.rift, rc = r.recipe;
    S.recipe = { slots: [] };
    area.appendChild(el("p", "tip", `Build the formula for <b>${esc(rc.name)}</b>.`));
    const slots = el("div", "slots"); const tiles = el("div", "tiles");
    const craft = button("Check", () => { if (S.locked) return; const res = V.validateRecipe(rc, S.recipe.slots); res.ok ? lockAndSteps(`Correct! ${rc.name} = ${rc.formula}.`) : fail(res.problems[0]); });
    function draw() {
      slots.innerHTML = "";
      for (let i = 0; i < 4; i++) {
        const v = S.recipe.slots[i];
        const sl = el("div", "slot" + (v ? " filled" : ""), v ? esc(v) : "·");
        sl.onclick = () => { if (S.locked || !v) return; S.recipe.slots.splice(i, 1); draw(); };
        slots.appendChild(sl);
        if (i < 3) slots.appendChild(el("span", "muted", "×"));
      }
      slots.appendChild(el("span", "", `&nbsp;= <b>${esc(rc.name)}</b>`));
      tiles.innerHTML = "";
      rc.tiles.forEach((tk) => tiles.appendChild(button(esc(tk), () => { if (S.locked || S.recipe.slots.length >= 4) return; S.recipe.slots.push(tk); draw(); }, "tile")));
    }
    area.append(slots, tiles, craft);
    draw();
  }

  // Numeric steps after the structure holds.
  function renderSteps() {
    const r = S.rift, wrap = $("#steps"); wrap.hidden = false; wrap.innerHTML = "";
    r.steps.forEach((st, i) => {
      const line = el("div", "step" + (i < S.step ? " done" : i === S.step ? " active" : " todo"));
      line.appendChild(el("div", "step-q", esc(t(stepQ(st)))));
      if (i < S.step) line.appendChild(el("div", "step-a", esc(st.w || "= " + st.a)));
      else if (i === S.step) {
        // The equation is filled in, not only its answer: a number box for each number and a list for each sign.
        const eq = EQ.of(st), typed = eq.boxes.map(() => null), known = EQ.digits(S.exam ? r.word : r.hook).concat(r.steps.slice(0, i).flatMap((q) => EQ.digits(q.w).concat(q.a)), EQ.digits(st.q));
        const form = el("form", "step-form");
        eq.lines.forEach((L) => {
          const row = el("div", "eq-row"); if (L.lead) row.append(el("span", "", esc(L.lead)));
          L.parts.forEach((q) => {
            if (q.text) return row.append(el("span", "", esc(q.text)));
            const num = eq.boxes[q.box].t === "num", b = el(num ? "input" : "select"); b.dataset.box = q.box;
            if (num) Object.assign(b, { type: "text", inputMode: "decimal", placeholder: "?", autocomplete: "off" }); else b.innerHTML = `<option value=""></option>` + EQ.SIGNS.map((x) => `<option>${x}</option>`).join("");
            b.setAttribute("aria-label", num ? "Number" : "Sign"); typed[q.box] = b; row.append(b);
          });
          form.append(row);
        });
        const go = el("button", "btn-primary", "OK"); go.type = "submit";
        const hint = el("div", "hint"); hint.hidden = true;
        const hintBtn = button("💡 Hint", () => { if (hint.hidden) S.hints++; hint.hidden = false; hint.textContent = t(stepHint(st)); }, "btn-ghost small");
        form.onsubmit = (e) => {
          e.preventDefault();
          const v = typed.map((b, k) => (eq.boxes[k].t === "num" ? parseFloat(b.value.replace(/[^0-9.\-]/g, "")) : b.value)), gap = v.findIndex((x) => x === "" || Number.isNaN(x));
          if (gap >= 0) return typed[gap].focus();
          const m = EQ.mark(eq, v, st, known), fb = $("#feedback");
          if (m.ok) {
            if (S.onStep) S.onStep(i);
            S.step++;
            fb.textContent = "✔ " + (S.step >= r.steps.length ? "Solved!" : "Correct."); fb.className = "feedback ok";
            S.step >= r.steps.length ? finishRift() : renderSteps();
          } else {
            if (!m.free) S.errors++; typed.forEach((b, k) => b.classList.toggle("bad", (m.bad || []).includes(k))); const at = typed[(m.bad || [0])[0]]; at.focus(); if (at.select) at.select();
            fb.className = "feedback bad"; fb.textContent = m.msg ? t(m.msg) : S.errors >= 2 ? "Not yet. " + t(stepHint(st)) : "Not yet. Look at the picture.";
          }
        };
        form.append(go, hintBtn); line.append(form, hint);
        setTimeout(() => { if (!form.contains(document.activeElement)) typed[0].focus(); }, 30);
      }
      wrap.appendChild(line);
    });
  }

  // ---------- decode ----------
  function finishRift() {
    const r = S.rift, secs = Math.round((Date.now() - S.startedAt) / 1000);
    const res = M.record(r, { hints: S.hints, errors: S.errors, seconds: secs, exam: S.exam, due: S.due, school: 4 });
    const legend = (r.legend || []).map(([g, x]) => `<span>${esc(g)} = ${esc(x)}</span>`).join("");
    $("#decode-game").innerHTML = `<p>${esc(r.hook)}</p><div class="legend">${legend}</div>`;
    $("#decode-exam").innerHTML = `<p><b>${esc(r.word)}</b></p><ol class="working">${r.working.map((w) => `<li>${esc(w)}</li>`).join("")}</ol><p><b>Answer: ${r.answer}</b></p>`;
    const mp = (x) => Math.round(x * 100);
    $("#decode-reward").innerHTML = `+${res.coins} 🪙 · Mastery ${mp(res.before)}% ➜ ${mp(res.after)}%`;
    $("#btn-next").textContent = S.queue ? `Next (${S.queue.i} of ${S.queue.items.length} done) ➜` : "Next ➜";
    show("decode");
  }

  // ---------- progress report, for parents ----------
  function renderLedger() {
    const s = M.state(), wrap = $("#ledger"), total = s.history.length, clean = s.history.filter((e) => e.q === 1).length;
    const act = M.activity(14), max = Math.max(1, ...act.map((a) => a.n)), pts = act.map((a, i) => `${(i / 13) * 100},${60 - (a.n / max) * 55}`).join(" ");
    const tried = P.LEDGER.filter((h) => s.h[h] && s.h[h].attempts), grade = +((s.isle1 || {}).grade) || 4, rest = P.LEDGER.filter((h) => !tried.includes(h) && (P.HEURISTICS[h].grades || [grade]).includes(grade)), pc = (x) => Math.round(x * 100) + "%";
    const rows = tried.map((h) => { const H = P.HEURISTICS[h], x = s.h[h]; return `<tr><td>${H.emoji} <b>${esc(H.name)}</b></td><td><div class="bar"><div style="width:${pc(x.p)}"></div></div>${pc(x.p)}</td><td>${x.attempts}</td><td>${pc(x.clean / x.attempts)}</td></tr>`; }).join("");
    wrap.innerHTML = `
      <div class="ledger-grid">
        <div class="stat"><div class="v">${total}</div><div class="l">Question${total === 1 ? "" : "s"} solved</div></div>
        <div class="stat"><div class="v">${total ? pc(clean / total) : "—"}</div><div class="l">Solved without help</div></div>
        <div class="stat"><div class="v">${s.examSolves ? `${s.examClean} of ${s.examSolves}` : "—"}</div><div class="l">Exam questions right first time</div></div>
        <div class="stat"><div class="v">${s.streak}</div><div class="l">Day${s.streak === 1 ? "" : "s"} in a row</div></div>
      </div>
      <div class="stat"><div class="l">Questions per day, last 14 days</div><svg class="spark" viewBox="0 0 100 64" preserveAspectRatio="none"><polyline fill="none" stroke="#00e5d4" stroke-width="1.5" points="${pts}"/></svg></div>
      ${tried.length ? `<table class="ltable"><tr><th>Topic</th><th>Mastery</th><th>Solved</th><th>Without help</th></tr>${rows}</table>` : ""}
      ${rest.length ? `<p class="muted small">Not tried yet: ${rest.map((h) => esc(P.HEURISTICS[h].name.replace(/ \(.*/, ""))).join(", ")}</p>` : ""}
      <p style="margin-top:14px"><button class="btn-ghost small" id="btn-reset">Erase progress</button></p>`;
    $("#btn-reset").onclick = () => { if (confirm("Erase all progress on this device?")) { M.reset(); renderLedger(); renderHud(); } };
  }

  // ---------- boot ----------
  function init() {
    document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => show(b.dataset.go)));
    $("#btn-storm").onclick = startStorm;
    $("#btn-abandon").onclick = () => { S.queue = null; show("map"); };
    $("#btn-next").onclick = () => (S.queue ? nextInQueue() : startRift(S.rift.heuristic));
    const want = location.hash.slice(1);   // the 3D isle links straight to #ledger or #map
    show(want === "ledger" ? want : "map");
  }
  document.addEventListener("DOMContentLoaded", init);
  global.Fractura = { S, startRift, show };
})(window);

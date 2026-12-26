/* FRACTURA 3D — Forge Mode. The player lays unit blocks on rails above the anvil: that IS the bar model.
   Maths rules live in engine/model.js and engine/comparison.js; this file only draws them. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, V = g.FracturaModel, EQ = g.FracturaEquation;
  const $ = (id) => document.getElementById(id);
  const { esc } = FW.ask;
  const ROW = 1.95, MAX = 12, SC = 0.5, FOV = 45;
  // Bricks and lines ignore the scene's lighting so the model is always readable. Layer 1 keeps them out of the wet-floor mirror.
  const cubes = {}, mats = {};
  function cube(hex, k) { const id = hex + k; if (cubes[id]) return cubes[id]; const b = new T.BoxGeometry(1, 1, 1), c = new T.Color(hex), a = [], sh = [0.62, 0.55, 1.5, 0.35, 1, 0.5]; for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const m = sh[f] * (f === 4 && v > 1 ? 0.78 : 1) * k; a.push(c.r * m, c.g * m, c.b * m); } b.setAttribute("color", new T.Float32BufferAttribute(a, 3)); return (cubes[id] = b); }
  const flat = (mats.v = new T.MeshBasicMaterial({ vertexColors: true }));
  function box(p, w, h, d, hex, x, y, z, k) { const m = new T.Mesh(cube(hex, k || 0.6), flat); m.scale.set(w, h, d); m.position.set(x, y, z); m.layers.set(1); p.add(m); return m; }
  function group(p, x, y, z) { const o = new T.Group(); o.position.set(x || 0, y || 0, z || 0); p.add(o); return o; }
  let cur = null, scene, api, camera;
  const slotEls = {}, nameEls = {}, kitEls = {}; const TR = g.FracturaTrials;

  function init(sc, cm, a) {
    scene = sc; camera = cm; api = a;
    $("fgo").onclick = submit; $("f-reforge").onclick = check; $("f-hint").onclick = hint; $("f-leave").onclick = () => leave();
  }
  const nameOf = (row) => (cur.exam ? row.exam : row.game);
  // "{a}" → "Alex" in exam wording, "the Sun core" in game wording, with a capital at the start of a sentence.
  const fill = (str) => String(str).replace(/(^|[.?!] )?\{(\w)\}/g, (m, start, k) => { const row = cur.rift.rows.find((r) => r.key === k); return (start || "") + (cur.exam ? "" : start === undefined ? "the " : "The ") + nameOf(row); });
  // Numbers on blocks: dark on the block itself, as large as fits, with no box round them. light: cream, for dark things.
  function label(text, light) {
    text = String(text); const id = text + (light ? "~" : ""); if (cur.tex[id]) return cur.tex[id];
    const c = document.createElement("canvas"); c.width = 128; c.height = 80; const x = c.getContext("2d");
    x.fillStyle = light ? "#fff6df" : "#3b1a0c"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "800 70px Rubik, sans-serif"; x.font = `800 ${Math.min(70, Math.floor((70 * 118) / x.measureText(text).width))}px Rubik, sans-serif`; x.fillText(text, 64, 43);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return (cur.tex[id] = new T.MeshBasicMaterial({ map: t, transparent: true }));
  }
  const planeGeo = new T.PlaneGeometry(0.92, 0.58);

  /* o: { rift, exam, at: Vector3 (centre of rails), dir: [x, z] of the gate, due, breaks: [stepIndex], onBreak(i), onDone(result) } */
  function begin(o) {
    end();
    cur = Object.assign({ st: { rows: {}, placed: {} }, sel: null, meshes: {}, phase: "build", step: 0, hints: 0, errors: 0, fails: 0, secs: 0, tex: {}, breaks: [], paid: new Set() }, o);
    cur.rig = group(scene, o.at.x, o.at.y, o.at.z); cur.rig.scale.setScalar(SC); cur.rig.rotation.y = Math.atan2(-o.dir[0], -o.dir[1]); cur.rig.updateMatrixWorld(true); cur.lines = group(cur.rig);
    pose();
    if (o.rift.kind) {                                               // not a bar model: hand the anvil to its kit
      const c = cur; c.hits = []; const hitGeo = new T.BoxGeometry(1, 1, 1), hitMat = new T.MeshBasicMaterial({ visible: false });
      c.kit = FW.kits[o.rift.kind](c, { box, group, cube, flat, say, face: (p, text, x, y, z, w, light) => { const m = new T.Mesh(planeGeo, label(text, light)), k = (w || 0.92) / 0.92; m.scale.set(k, k, 1); m.position.set(x, y, z === undefined ? 0.47 : z); m.layers.set(1); m.renderOrder = 3; p.add(m); return m; }, tween: api.tween, after: (t, f) => api.after(t, () => cur === c && f()), paint: () => cur === c && paint(), pop: (m) => api.tween(0.3, (t) => m.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.3)),
        hit: (p, w, h, data) => { const m = new T.Mesh(hitGeo, hitMat); m.scale.set(w, h, 1); m.position.y = 0.25; m.userData = data; m.layers.set(1); p.add(m); m.updateWorldMatrix(true, false); c.hits.push(m); } });
      return open();
    }
    o.rift.rows.forEach((row, i) => {
      cur.st.rows[row.key] = { units: 0, extra: false }; cur.meshes[row.key] = { units: [], extra: null };
      box(cur.rig, MAX + 0.6, 0.12, 1.1, "#5b6673", MAX / 2, rowY(i) - 0.6, 0, 0.5);
      box(cur.rig, 0.12, 1.15, 1.1, "#d9a441", -0.14, rowY(i), 0, 0.8);
      const hit = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ visible: false })); hit.scale.set(MAX + 0.6, 1.5, 1.2); hit.position.set(MAX / 2, rowY(i), 0); hit.userData.row = row.key; hit.layers.set(1); cur.rig.add(hit); (cur.hits = cur.hits || []).push(hit);
    });
    cur.sel = o.rift.knowns[0].id;
    open();
  }
  const rowY = (i) => (cur.rift.rows.length - 1 - i) * ROW;
  function open() {
    cur.open = true; cur.rig.visible = true; $("forge").hidden = false; const c = cur;
    if (cur.read) FW.ask.back(cur.rift, cur.exam); else { cur.reading = true; FW.ask.show(cur.rift, cur.exam, () => { c.reading = false; c.read = true; if (cur === c && c.open) paint(); }, c.lesson); }
    if (!cur.miss) say(cur.phase === "build" ? (cur.kit ? cur.kit.intro : opener()) : (cur.kit && cur.kit.then) || ""); paint();
  }
  const thing = () => { const l = cur.rift.legend[cur.rift.legend.length - 1]; return l[cur.exam ? 1 : 0].replace(/s$/, ""); };
  function opener() { if (cur.lesson) return ""; const r = cur.rift, one = r.rows.find((x) => x.units === 1); return r.rows.some((x) => cur.st.rows[x.key].units) ? "" : cur.coach ? fill(`Give {${one.key}} 1 block. How many blocks does {a} need?`) : `Draw the bars. Then place the number${r.knowns.length > 1 ? "s" : ""}.`; }
  function close() { cur.open = false; FW.ask.hide(); cur.rig.visible = false; $("forge").hidden = true; hideLabels(); }
  function leave() { if (cur.onLeave) return cur.onLeave(); close(); api.left(); }
  function hideLabels() { [slotEls, nameEls, kitEls].forEach((m) => Object.values(m).forEach((e) => (e.hidden = true))); }
  function end() { if (!cur) return; scene.remove(cur.rig); hideLabels(); $("forge").hidden = true; FW.ask.hide(); cur = null; }

  // ---- building ----
  function setUnits(key, d) {
    if (!cur || cur.phase !== "build" || cur.reading) return;
    const s = cur.st.rows[key], ms = cur.meshes[key], i = cur.rift.rows.findIndex((r) => r.key === key);
    if (d > 0) {
      if (s.units >= MAX) { say(`That is plenty. 1 block is a share, not 1 ${thing()}.`, "soft"); FW.audio.soft(); return; }
      s.units++;
      const m = group(cur.rig, s.units - 0.5, rowY(i) + 4, 0); box(m, 0.94, 1, 1, "#f0791f", 0, 0, 0, 0.95); box(m, 0.95, 0.1, 1.02, "#ffce6b", 0, 0.46, 0, 1.3);
      const p = new T.Mesh(planeGeo, label("1 unit")); p.position.z = 0.53; p.layers.set(1); m.add(p); m.userData.face = p;
      ms.units.push(m); api.tween(0.2, (t) => (m.position.y = rowY(i) + 4 * (1 - t * t))); FW.audio.place(s.units);
    } else { if (!s.units) return; s.units--; cur.rig.remove(ms.units.pop()); FW.audio.remove(); }
    layExtra(key); tidyTags(); if ($("fsay").className === "soft") say(""); paint();
  }
  function toggleExtra(key) {
    if (cur.phase !== "build") return;
    const s = cur.st.rows[key], ms = cur.meshes[key], i = cur.rift.rows.findIndex((r) => r.key === key);
    s.extra = !s.extra;
    if (s.extra) { ms.extra = group(cur.rig, 0, rowY(i), 0); box(ms.extra, 0.62, 0.8, 0.9, "#2fd0c4", 0, -0.08, 0, 0.9); FW.audio.place(3); } else { cur.rig.remove(ms.extra); ms.extra = null; FW.audio.remove(); }
    layExtra(key); tidyTags(); paint();
  }
  function layExtra(key) { const m = cur.meshes[key]; if (m.extra) m.extra.position.x = cur.st.rows[key].units + 0.34; }

  // ---- number tags and the places they can go ----
  function targets() {
    const rows = cur.rift.rows, st = cur.st.rows, out = [];
    if (!rows.every((r) => st[r.key].units > 0)) return out;
    const len = (r) => st[r.key].units + (st[r.key].extra ? 0.68 : 0), longest = Math.max(...rows.map(len));
    out.push({ id: "total", cap: "altogether", x: longest + 1.25, y: ((rows.length - 1) * ROW) / 2 });
    if (cur.rift.variant !== "trio") {
      rows.forEach((r, i) => out.push({ id: "row:" + r.key, cap: "this bar", x: len(r) / 2, y: rowY(i) + 0.92 }));
      const a = st.a.units, b = st.b.units; if (a > b) out.push({ id: "diff", cap: "the gap", x: (a + b) / 2, y: rowY(1) });
    } else rows.forEach((r, i) => { if (st[r.key].extra) out.push({ id: "extra:" + r.key, cap: "extra", x: st[r.key].units + 1.45, y: rowY(i) }); });
    return out;
  }
  function tidyTags() { const ok = new Set(targets().map((t) => t.id)); Object.keys(cur.st.placed).forEach((id) => { if (!ok.has(cur.st.placed[id])) { delete cur.st.placed[id]; cur.sel = cur.sel || id; } }); }
  function drop(target) {
    if (cur.phase !== "build") return;
    const placed = cur.st.placed, here = Object.keys(placed).find((k) => placed[k] === target);
    if (cur.sel) { if (here) delete placed[here]; placed[cur.sel] = target; const next = cur.rift.knowns.find((k) => !placed[k.id]); cur.sel = next ? next.id : null; FW.audio.place(6); }
    else if (here) { delete placed[here]; cur.sel = here; FW.audio.remove(); }
    paint();
  }
  function check() {
    if (cur.phase !== "build") return;
    if (cur.kit) {
      const res = TR.CHECK[cur.rift.kind](cur.rift, cur.kit.state); if (!res.ok) { FW.audio.soft(); if (!res.free) { cur.errors++; cur.fails++; } say(cur.fails > 1 || !res.nudge ? res.msg : res.nudge, "soft"); paint(); return; }
      if (cur.kit.more && cur.kit.more()) { cur.fails = 0; FW.audio.right(); say(cur.kit.intro); paint(); return; }      // some pictures are built in two parts
      cur.phase = "steps"; pose(); FW.audio.right(); say(cur.kit.then || ""); cur.kit.begin(); paint(); if (cur.breaks.includes(0)) { cur.phase = "wait"; api.after(0.9, () => { cur.phase = "steps"; pause(0); }); } return;
    }
    const res = V.validateBuilder(cur.rift, cur.st), rows = cur.rift.rows, st = cur.st.rows;
    // Right ratio in small blocks, like 9 and 3 for 3 times as many: correct thinking, so fuse them and carry on.
    if (res.scale > 1) return fuse(res.scale);
    // Blocks counted out one per gem: explain once, without marking it wrong.
    const real = rows.find((x) => x.units * cur.rift.unit + x.extra === st[x.key].units && st[x.key].units !== x.units);
    if (real && !cur.toldShare) { cur.toldShare = true; FW.audio.soft(); say(fill(`${st[real.key].units} would be the real number of ${thing()}s. A block is an equal share. {${rows.find((x) => x.units === 1).key}} is 1 share, so how many shares is {${rows[0].key}}?`), "hint"); return; }
    if (!res.ok) { cur.errors++; cur.fails++; FW.audio.soft(); say(fill(cur.fails === 1 ? res.nudges[0] : res.problems[0]), "soft"); return; }
    cur.phase = "steps"; pose(); cur.sel = null; FW.audio.right(); say(""); paint();
    if (cur.breaks.includes(0)) { cur.phase = "wait"; api.after(0.8, () => { cur.phase = "steps"; pause(0); }); }
  }
  function fuse(f) {
    const c = cur, was = c.rift.rows.map((x) => c.st.rows[x.key].units); c.phase = "wait"; FW.audio.forge();
    say(`${was.slice(0, 2).join(" and ")} is the right ratio. Every ${f} blocks join into 1.`);
    c.rift.rows.forEach((row) => { const ms = c.meshes[row.key], ex = ms.extra; ms.units.forEach((m, n) => { const x0 = m.position.x, x1 = Math.floor(n / f) + 0.5; api.after(0.5, () => api.tween(0.7, (t) => { m.position.x = x0 + (x1 - x0) * t * t; }, () => { if (n % f) c.rig.remove(m); else api.tween(0.3, (t) => m.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.25)); })); }); void ex; });
    api.after(1.7, () => { if (cur !== c) return; c.rift.rows.forEach((row) => { const ms = c.meshes[row.key]; ms.units = ms.units.filter((_, n) => n % f === 0); c.st.rows[row.key].units = ms.units.length; layExtra(row.key); }); c.phase = "build"; tidyTags(); paint(); if (c.rift.knowns.every((k) => c.st.placed[k.id])) check(); else { const k = c.rift.knowns.find((q) => !c.st.placed[q.id]); c.sel = k.id; say(`Now it reads ${c.rift.rows.map((x) => c.st.rows[x.key].units).slice(0, 2).join(" and ")}. Place the ${k.label} tag.`, "hint"); paint(); } });
  }
  function pause(i) { if (!cur) return; close(); cur.onBreak(i); }

  // ---- numbers: every step asks for its answer only. Hint brings up the equation for that step, with blanks to fill. Then the pad has digits and signs together, so 24 ÷ 3 = 8 can be tapped in one go ----
  const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫"], SAY = { "+": "Plus", "−": "Minus", "×": "Times", "÷": "Divided by", "=": "Equals", "⌫": "Delete" }, KEYS = { "+": "+", "-": "−", "−": "−", "*": "×", x: "×", X: "×", "×": "×", "/": "÷", "÷": "÷" };
  const UNIT = /^\s*(m|cm|m²|cm²|m³|°|%|km|kg|g|ml|units?|minutes|pieces|slices|squares|blocks|layers)$/, boxAt = () => cur.eq.boxes[cur.at], shown = () => cur.rift.steps[Math.min(cur.step, cur.rift.steps.length - 1)];
  function pose(whole) { cur.eq = whole ? EQ.of(shown()) : EQ.only(shown()); cur.whole = !!whole; cur.vals = cur.eq.boxes.map(() => ""); cur.at = 0; cur.bad = new Set(); cur.fresh = false; $("feq").innerHTML = ""; }
  function drawEq() {
    const w = $("feq"), live = cur.phase === "steps"; const kind = !live ? "" : cur.eq.boxes.some((b) => b.t === "sign") ? "eq" : "num";
    if (!w.firstChild) cur.eq.lines.forEach((L) => {
      const d = document.createElement("div"), span = (t, c) => { if (!t) return; const e = document.createElement("span"); e.className = c || ""; e.textContent = t; d.appendChild(e); }; d.className = "eq"; span(tell(L.lead), "lead");
      L.parts.forEach((p) => { if (p.text) return span(p.text); const b = document.createElement("button"); b.type = "button"; b.dataset.box = p.box; b.onclick = () => pick(p.box); d.appendChild(b); }); span(cur.exam && !UNIT.test(L.tail) ? "" : L.tail, "tail"); w.appendChild(d);
    });
    w.querySelectorAll("button").forEach((b) => { const i = +b.dataset.box, x = cur.eq.boxes[i], v = cur.vals[i]; b.textContent = v; b.className = x.t + (live && i === cur.at ? " at" : "") + (cur.bad.has(i) ? " bad" : "") + (v ? "" : " empty") + (cur.phase === "done" ? " done" : ""); b.setAttribute("aria-label", `${x.t === "num" ? "Number" : "Sign"}: ${SAY[v] || v || "empty"}`); });
    const pad = $("fpad"); if (kind && pad.dataset.kind !== kind) { pad.dataset.kind = kind; pad.innerHTML = ""; DIGITS.concat(kind === "eq" ? EQ.SIGNS.concat("=") : []).forEach((k) => { const b = document.createElement("button"); b.type = "button"; b.textContent = k; b.dataset.k = k; if (k === "=" || EQ.SIGNS.includes(k)) b.className = "op"; b.setAttribute("aria-label", SAY[k] || k); b.onclick = () => press(k); pad.appendChild(b); }); }
    // What can come next is bright and the rest is dim: after a number the signs light up, on a sign the digits rest.
    if (kind) { const num = boxAt().t === "num", full = !!cur.vals[cur.at], next = cur.eq.boxes[cur.at + 1], out = cur.eq.lines.some((L) => L.out === cur.at), turn = !num || (full && !out && !!next && next.t === "sign"), eq = num && full && cur.eq.lines.some((L) => L.out === cur.at + 1); pad.querySelectorAll("button").forEach((b) => { const k = b.dataset.k, on = k === "⌫" ? true : k === "=" ? eq : EQ.SIGNS.includes(k) ? turn : num; b.classList.toggle("dim", !on); b.classList.toggle("lit", on && b.classList.contains("op")); }); }
    const left = cur.vals.some((v) => !v), go = $("fgo"); go.textContent = left && cur.vals[cur.at] ? "Next" : "Submit"; go.classList.toggle("wait", !cur.vals[cur.at]);
  }
  const ready = () => cur && cur.open && !cur.reading && cur.phase === "steps";
  function pick(i, quiet) { if (!ready() || !cur.eq.boxes[i]) return; cur.at = i; cur.fresh = !!cur.vals[i]; if (!quiet) FW.audio.tick(); drawEq(); }      // a filled blank that is tapped again starts over with the next digit
  const onward = () => { const n = cur.vals.length; for (let k = 1; k <= n; k++) { const i = (cur.at + k) % n; if (!cur.vals[i]) return pick(i, true); } };
  function put1(v) { cur.vals[cur.at] = v; cur.bad.delete(cur.at); if (cur.kit && cur.kit.typing) { const L = cur.eq.lines[cur.eq.lines.length - 1]; cur.kit.typing(cur.vals[L.out]); } }
  function press(k) {
    if (!ready()) return; let num = boxAt().t === "num"; const v = cur.vals[cur.at], L = cur.eq.lines.find((q) => q.out >= cur.at), off = (t) => { FW.audio.soft(); say(t, "hint"); cur.nag = true; };
    if (k === "=") { if (!v) return off(num ? "Type a number in the box." : "Choose a sign for the box."); if (L) pick(L.out); return; }
    if (EQ.SIGNS.includes(k) && num) { if (!v) return off("Type a number in the box."); const n = cur.eq.boxes[cur.at + 1]; if (n && n.t === "num" && L.out > cur.at + 1) return pick(cur.at + 1); if (L.out === cur.at || !n || n.t !== "sign") return off(L.out === cur.at ? "This box is for the answer." : "The next box is after the =."); cur.at++; num = false; }      // 7 and then −: the sign goes in its own box
    if (/^\d$/.test(k) && !num) { if (!v) return off("Choose a sign for the box."); cur.at++; cur.fresh = !!cur.vals[cur.at]; num = true; return press(k); }
    FW.audio.tick();
    if (k === "⌫") { if (v) put1(num ? v.slice(0, -1) : ""); else if (cur.at) { cur.at--; } cur.fresh = false; }
    else if (num) { if (!/^\d$/.test(k)) return; const t = cur.fresh ? "" : v; cur.fresh = false; if (t.length < 5) put1(t === "0" ? k : t + k); }
    else { if (!EQ.SIGNS.includes(k)) return; put1(k); if (cur.vals.some((x) => !x)) onward(); }
    if (cur.nag) { cur.nag = false; say(""); } drawEq();
  }
  // Submit, or on to the next blank while some are still empty.
  function submit() {
    if (!ready()) return; if (!cur.vals[cur.at]) { FW.audio.soft(); return say(boxAt().t === "num" ? "Type a number in the box." : "Choose a sign for the box.", "hint"); }
    if (cur.vals.some((v) => !v)) { FW.audio.tick(); return onward(); } answer();
  }
  function answer() {
    const st = cur.rift.steps[cur.step], typed = cur.eq.boxes.map((b, i) => (b.t === "num" ? +cur.vals[i] : cur.vals[i])), r = cur.rift, known = EQ.digits(cur.exam ? r.word : r.hook).concat(r.steps.slice(0, cur.step).flatMap((s) => EQ.digits(s.w)), EQ.digits(st.q)), m = EQ.mark(cur.eq, typed, st, known), v = m.ok ? st.a : m.v;
    if (!m.ok) {
      if (!m.free) { cur.errors++; cur.miss = (cur.miss || 0) + 1; } FW.audio.soft(); if (cur.kit && cur.kit.typing) cur.kit.typing(""); if (!m.free && cur.kit && cur.kit.wrong) cur.kit.wrong(cur.step, v); cur.bad = new Set(m.bad); cur.at = m.bad[0]; cur.fresh = true; paint();
      say(fill(tell(m.msg || (cur.miss > 1 ? st.hint : cur.kit ? "Not yet. Look at the picture." : "Not yet. Look at your model."))), m.free ? "hint" : "soft"); return;
    }
    cur.miss = 0; if (cur.kit && cur.kit.typing) cur.kit.typing(""); if (cur.kit) cur.kit.step(cur.step, v); cur.step++; let wait = 0.9; say("");
    if (st.unit) { cur.unitShown = true; Object.values(cur.meshes).forEach((q) => q.units.forEach((b) => { b.userData.face.material = label(String(v)); api.tween(0.3, (t) => b.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.18)); })); }
    if (cur.step >= cur.rift.steps.length) {
      cur.phase = "done"; FW.audio.forge(); if (cur.kit) wait = cur.kit.finish(); paint();
      const res = { rift: cur.rift, exam: cur.exam, due: cur.due, hints: cur.hints, errors: cur.errors, seconds: Math.round(cur.secs) }, c = cur;
      api.after(wait, () => { if (cur !== c) return; close(); c.onDone(res); }); return;
    }
    FW.audio.right(); pose(); paint();
    if (cur.breaks.includes(cur.step)) { cur.phase = "wait"; api.after(0.8, () => { cur.phase = "steps"; pause(cur.step); }); }
  }
  const tell = (t) => FW.ask.tell(cur.rift, cur.exam, t);
  function hint() {
    const id = cur.phase === "build" ? "b" + cur.fails : "s" + cur.step;
    if (!cur.paid.has(id)) { cur.paid.add(id); cur.hints++; paint(); }
    if (cur.phase === "build" && cur.kit) { const res = TR.CHECK[cur.rift.kind](cur.rift, cur.kit.state); say(res.ok ? "That looks right. Press Check." : res.msg, "hint"); }
    else if (cur.phase === "build") { const res = V.validateBuilder(cur.rift, cur.st); say(fill(res.ok ? "That looks right. Press Check." : res.problems[0]), "hint"); }
    else if (cur.phase === "steps") { if (!cur.whole) { pose(true); if (cur.kit && cur.kit.typing) cur.kit.typing(""); paint(); } say(fill(tell(cur.rift.steps[cur.step].hint)), "hint"); }
  }
  const coarse = matchMedia("(pointer: coarse)").matches, hand = (t) => (coarse ? String(t).replace(/\bClick\b/g, "Tap").replace(/\bclick\b/g, "tap") : t); function say(t, cls) { const e = $("fsay"); e.textContent = hand(t); e.className = cls || ""; }

  // ---- painting ----
  function paint() {
    const r = cur.rift, build = cur.phase === "build"; $("fdock").hidden = !!cur.reading; $("f-leave").hidden = !!cur.lesson;
    if ((e => (build ? e !== $("fdock").firstElementChild : e.parentNode !== $("fqn")))($("fsay"))) (build ? $("fdock") : $("fqn")).insertBefore($("fsay"), build ? $("fdock").firstElementChild : $("feq"));      // while a number is being typed, the hint stands right above its boxes
    const help = cur.hints > 0 || cur.errors > 1; $("fboon").textContent = cur.boss ? (help ? "" : cur.prize) : help ? "" : cur.prize; $("fnote").textContent = cur.kit ? hand((cur.exam && r.examNote) || cur.kit.note || "") : cur.coach || cur.lesson ? `1 block = 1 share, not 1 ${thing()}` : ""; $("f-reforge").textContent = "Check"; $("fside").hidden = !!cur.kit;
    $("fbuild").hidden = !build; $("fsteps").hidden = build; FW.ask.work(r, build ? -1 : cur.step, (s) => esc(fill(cur.exam && s.qx ? s.qx : s.q)), cur.phase === "done"); if (cur.reading) return;
    if (build && cur.kit) { $("frows").innerHTML = ""; cur.kit.controls($("frows")); $("f-reforge").classList.toggle("wait", !cur.kit.ready()); return; }
    $("f-reforge").classList.remove("wait");
    if (build) {
      const rows = $("frows"); rows.innerHTML = "";
      r.rows.forEach((row) => {
        const d = document.createElement("div"), n = esc(nameOf(row)); d.className = "frow"; d.dataset.row = row.key;
        d.innerHTML = `<span>${cur.exam ? "" : row.emoji + " "}${n}</span><button type="button" data-d="-1" aria-label="Remove a block from ${n}">−</button><output>${cur.st.rows[row.key].units}</output><button type="button" data-d="1" aria-label="Add a block to ${n}">+</button>` + (r.variant === "trio" ? `<button type="button" class="ex${cur.st.rows[row.key].extra ? " on" : ""}" aria-label="Extra piece on ${n}">+ bit more</button>` : "");
        d.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => setUnits(row.key, +b.dataset.d)));
        const ex = d.querySelector(".ex"); if (ex) ex.onclick = () => toggleExtra(row.key);
        rows.appendChild(d);
      });
      const tags = $("ftags"); tags.innerHTML = "";
      const ready = targets().length > 0;
      r.knowns.forEach((k) => { if (cur.st.placed[k.id]) return; const b = document.createElement("button"); b.type = "button"; b.className = "ntag" + (cur.sel === k.id ? " on" : ""); b.textContent = k.label; b.onclick = () => { cur.sel = cur.sel === k.id ? null : k.id; paint(); }; tags.appendChild(b); });
      $("ftagnote").textContent = r.knowns.every((k) => cur.st.placed[k.id]) ? "" : !ready ? "" : cur.sel ? "Tap the ? where it belongs." : "Tap the number.";
    } else {
      const st = r.steps[Math.min(cur.step, r.steps.length - 1)];
      $("fask").textContent = fill(cur.exam && st.qx ? st.qx : st.q); drawEq();
      $("fdots").innerHTML = r.steps.map((_, i) => `<i class="${i < cur.step ? "on" : ""}"></i>`).join("");
    }
    if (!cur.kit) drawLines();
  }
  function drawLines() {                                             // brackets, drawn as thin boxes
    cur.lines.clear(); const st = cur.st.rows, rows = cur.rift.rows, L = "#fff6df", placed = Object.values(cur.st.placed);
    targets().forEach((t) => {
      if (cur.phase !== "build" && !placed.includes(t.id)) return;
      const c = placed.includes(t.id) ? "#46e6dc" : L;
      if (t.id === "total") { const h = (rows.length - 1) * ROW + 1, x = t.x - 0.6; box(cur.lines, 0.08, h, 0.08, c, x, t.y, 0.5, 0.95); [1, -1].forEach((s) => box(cur.lines, 0.3, 0.08, 0.08, c, x - 0.14, t.y + (s * h) / 2, 0.5, 0.95)); }
      if (t.id === "diff") { const w = st.a.units - st.b.units; [0.42, -0.42].forEach((y) => box(cur.lines, w - 0.1, 0.06, 0.06, c, t.x, t.y + y, 0.5, 0.95)); box(cur.lines, 0.06, 0.84, 0.06, c, t.x + w / 2 - 0.05, t.y, 0.5, 0.95); }
      if (t.id.startsWith("row")) { const w = t.x * 2; box(cur.lines, w - 0.1, 0.07, 0.07, c, t.x, t.y - 0.28, 0.5, 0.95); }
    });
  }
  const v3 = new T.Vector3();
  function put(e, x, y, z, end) { cur.rig.localToWorld(v3.set(x, y, z === undefined ? 0.55 : z)).project(camera); e.hidden = false; e.style.transform = `translate(${end ? "-100%" : "-50%"},-50%) translate(${((v3.x + 1) / 2) * innerWidth}px,${((1 - v3.y) / 2) * innerHeight}px)`; }
  function update(dt) {
    if (!cur || !cur.open) return; if (cur.reading) return hideLabels(); cur.secs += dt;
    if (cur.kit) {
      if (cur.kit.tick) cur.kit.tick(dt); const seen = new Set(); cur.kit.labels().forEach((t) => { const e = kitEls[t.id] || (kitEls[t.id] = document.createElement("div")); if (!e.isConnected) $("labels").appendChild(e); const cls = "klabel " + (/^good$/.test(t.cls) && /[ =]/.test(t.html.slice(3, -4)) ? "cap " : "") + (t.cls || "");      // cap: a finding in words, written large
      if (e._h !== t.html) { e.innerHTML = t.html; e._h = t.html; } if (e.className !== cls) e.className = cls; put(e, t.x, t.y, t.z, / end$|^end$/.test(t.cls || "")); seen.add(t.id); });
      Object.keys(kitEls).forEach((k) => { if (!seen.has(k)) kitEls[k].hidden = true; }); return;
    }
    const seen = new Set(), cap = cur.rift.level === 1 && !cur.exam;
    targets().forEach((t) => {
      const id = Object.keys(cur.st.placed).find((k) => cur.st.placed[k] === t.id); if (cur.phase !== "build" && !id) return;
      const e = slotEls[t.id] || (slotEls[t.id] = Object.assign(document.createElement("button"), { type: "button", className: "slot" }));
      if (!e.isConnected) $("labels").appendChild(e);
      e.onclick = () => drop(t.id); e.dataset.slot = t.id;
      const txt = id ? cur.rift.knowns.find((k) => k.id === id).label : "?", html = `<b>${esc(txt)}</b>${cap && !id ? `<small>${t.cap}</small>` : ""}`;
      if (e._h !== html) { e.innerHTML = html; e._h = html; e.setAttribute("aria-label", (id ? txt + " on " : "Place tag on ") + t.cap); }
      e.classList.toggle("full", !!id); e.classList.toggle("want", !id && !!cur.sel); put(e, t.x, t.y); seen.add(t.id);
    });
    Object.keys(slotEls).forEach((k) => { if (!seen.has(k)) slotEls[k].hidden = true; });
    cur.rift.rows.forEach((row, i) => { const e = nameEls[row.key] || (nameEls[row.key] = Object.assign(document.createElement("div"), { className: "rname" })); if (!e.isConnected) $("labels").appendChild(e); const n = nameOf(row); if (e._h !== n) { e.textContent = n; e._h = n; } put(e, -0.28, rowY(i)); });
    ["c"].forEach((k) => { if (!cur.rift.rows.some((r) => r.key === k) && nameEls[k]) nameEls[k].hidden = true; });
  }
  // Camera: fit the rails between the question card and the dock, whatever the screen shape.
  function view() {
    const left0 = FW.ask.side(), w = innerWidth - left0, h = innerHeight, sideways = -left0 / 2, top = Math.max(8, FW.ask.top()), bot = cur.reading && !FW.screen.low ? innerHeight - 40 : cur.reading ? innerHeight - 150 : ($("coach").hidden || FW.screen.low ? $("fdock") : $("coach")).getBoundingClientRect().top, free = Math.max(80, bot - top), tan = Math.tan((FOV * Math.PI) / 360);
    if (cur.kit) { const b = cur.kit.bounds(), bw = Math.max(5, b.x1 - b.x0) + 1, bh = b.y1 - b.y0 + 0.5, d = Math.max(bw / (2 * tan * (w / h)), (bh * h) / free / (2 * tan)) + 1, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; return { eye: cur.rig.localToWorld(v3a.set(cx, cy + 0.5, d)), look: cur.rig.localToWorld(v3b.set(cx, cy, 0)), shift: h / 2 - (top + bot) / 2, sideways, fov: FOV, focus: d * SC, range: 1.8, dim: 0.72 }; }
    const used = Math.max(5, ...cur.rift.rows.map((r) => cur.st.rows[r.key].units + 1)), left = w < 700 ? 2.3 : 3.4, wide = used + left + 2.2, tall = cur.rift.rows.length * ROW + 0.7;
    const d = Math.max(wide / (2 * tan * (w / h)), (tall * h) / free / (2 * tan)) + 0.6, cx = (used + 2.2 - left) / 2, cy = ((cur.rift.rows.length - 1) * ROW) / 2 + 0.2;
    return { eye: cur.rig.localToWorld(v3a.set(cx, cy + 0.6, d)), look: cur.rig.localToWorld(v3b.set(cx, cy, 0)), shift: h / 2 - (top + bot) / 2, sideways, fov: FOV, focus: d * SC, range: 1.3, dim: 0.72 };
  }
  const v3a = new T.Vector3(), v3b = new T.Vector3(), ray = new T.Raycaster(), nd = new T.Vector2(); ray.layers.enable(1);
  function tap(x, y) { if (!cur || !cur.open) return; if (cur.reading) return FW.ask.dock(); if (cur.phase !== "build") return; nd.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); ray.setFromCamera(nd, camera); const h = ray.intersectObjects(cur.hits)[0]; if (h && cur.kit) { if (cur.kit.tap) cur.kit.tap(h.object.userData); } else if (h) setUnits(h.object.userData.row, 1); }
  function keydown(e) {
    if (!cur || !cur.open) return false;
    if (e.code === "Escape") { leave(); return true; }
    if (cur.reading) { if (e.code === "Enter" || e.code === "Space") { FW.ask.dock(); return true; } return false; } if (cur.phase === "build") return false;
    if (e.key === "Enter") { if (!e.repeat) submit(); return true; } if (!ready() || e.ctrlKey || e.metaKey) return false; const sign = KEYS[e.key], num = boxAt().t === "num", step = (d) => { const i = cur.at + d; if (cur.eq.boxes[i]) pick(i); };
    if (/^\d$/.test(e.key)) { if (!num && cur.vals[cur.at]) step(1); if (boxAt().t === "num") press(e.key); return true; }
    if (sign) { if (num && cur.vals[cur.at] && !cur.eq.lines.some((L) => L.out === cur.at)) { step(1); if (boxAt().t === "num") return true; } if (boxAt().t === "sign") press(sign); return true; }      // a computer can type the whole line: 24/3=8
    if (e.key === "=") { const L = cur.eq.lines.find((q) => q.out >= cur.at); if (L) pick(L.out); return true; } if (e.key === "Backspace") { press("⌫"); return true; } if (e.key === "ArrowRight" || e.key === "ArrowLeft") { step(e.key === "ArrowRight" ? 1 : -1); return true; }
    return false;
  }
  Object.assign(FW, { forge: { init, begin, open, end, update, view, tap, keydown, cur: () => cur } });
})(window);

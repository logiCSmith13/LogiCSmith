/* FRACTURA 3D — questions answered with the whole body instead of a keypad.
     stones  stand on the right number              (patterns, and the last steps of the others)
     smash   break the right number of jars         (fractions)
     pen     walk out a rectangle from a post       (area and perimeter)
   A question is a list of steps from engine/trials.js; steps[].mode says how that step is answered.
   Nothing appears until the question has been read (question.js). */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, R = FW.realm, A = FW.actors, TR = g.FracturaTrials, $ = (id) => document.getElementById(id), { pl } = FW.player, v = new T.Vector3();
  let api, scene, run = null; function init(a) { api = a; scene = a.scene; }

  // ---- pictures of the pattern ----
  function figure(rift, n) {
    const w = rift.v, S = (d, vb) => `<svg viewBox="${vb}" fill="none" stroke="#ffb763" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; let d = "";
    if (w.thing === "dots") { const dot = (x, y) => `<circle cx="${x * 9 + 6}" cy="${y * 9 + 6}" r="3" fill="#ffb763" stroke="none"/>`, W = w.shape === "rectangle" ? n + 1 : n; for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) if (w.shape !== "triangle" || x <= y) d += dot(x, y); return S(d, `0 0 ${W * 9 + 3} ${n * 9 + 3}`); }
    if (w.shape === "squares") { for (let i = 0; i < n; i++) d += `<rect x="${3 + i * 16}" y="3" width="16" height="16"/>`; return S(d, `0 0 ${n * 16 + 6} 22`); }
    if (w.shape === "triangles") { let p = `M3 19 L11 4 L19 19 Z`; for (let i = 1; i < n; i++) { const x = 11 + (i - 1) * 8; p += i % 2 ? ` M${x} 4 L${x + 16} 4 L${x + 8} 19` : ` M${x} 19 L${x + 16} 19 L${x + 8} 4`; } return S(`<path d="${p}"/>`, `0 0 ${14 + n * 8} 22`); }
    for (let i = 0; i < n; i++) { const x = 3 + i * 14; d += `<path d="M${x} 8 L${x + 7} 3 L${x + 14} 8 L${x + 14} 16 L${x + 7} 21 L${x} 16 Z"/>`; } return S(d, `0 0 ${n * 14 + 6} 24`);
  }

  // ---- one question ----
  const step = () => run.Q.rift.steps[run.step], say = (t, c) => { $("r-say").textContent = t; $("r-say").className = c || ""; };
  function places(i, at, n) {                                           // open floor for n things, nearest the middle first
    const I = R.ISLES[i], out = []; for (let gap = 1.5; out.length < n && gap > 0.8; gap -= 0.15) { out.length = 0; const c = []; for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) c.push([I.x + a * gap, I.z + b * gap, Math.hypot(a, b)]); c.sort((p, q) => p[2] - q[2]).forEach(([x, z]) => { if (out.length < n && Math.hypot(x - I.x, z - I.z) < I.r - 1.6 && FW.foes.free(x, z, 0.35) && Math.hypot(x - at.x, z - at.z) > 1.9 && api.clearOf(x, z, 1.1)) out.push([x, z]); }); } return out;
  }
  function begin(Qr, o) {                                               // o: { exam, due, done(res) }
    if (run) return; const i = Qr.i, r = Qr.rift, I = R.ISLES[i]; run = { Q: Qr, o, step: 0, hints: 0, errors: 0, secs: 0, plates: [], jars: [], paid: new Set(), wait: 0.8, hold: 0, reading: true, labels: {} };
    for (let k = 0; k < 3; k++) { const a = A.plate(), e = document.createElement("button"), q = { x: I.x, z: I.z, a, e, off: false, armed: false, y: -0.7 }; e.type = "button"; e.className = "plate"; e.onclick = () => FW.player.walkTo(q.x, q.z); $("labels").appendChild(e); a.o.position.set(q.x, -0.7, q.z); scene.add(a.o); run.plates.push(q); }
    if (r.kind === "smash") { const at = places(i, Qr.at, r.v.N); for (const [x, z] of at) { const o = A.jar(), j = { x, z, live: true, o, by: 0 }; o.position.set(x, 0, z); o.rotation.y = x * 7; scene.add(o); api.tween(0.5 + run.jars.length * 0.05, (t) => o.scale.setScalar(Math.min(1, t * 1.3))); run.jars.push(j); } }
    if (r.kind === "pen") pen(i, Qr);
    const c = run; FW.ask.show(r, o.exam, () => { if (run !== c) return; c.reading = false; c.wait = 0.8; });
    $("r-hint").onclick = () => { if (!run) return; const s = step(); if (!run.paid.has(run.step)) { run.paid.add(run.step); run.hints++; } say(FW.ask.tell(run.Q.rift, run.o.exam, s.hint), "hint"); }; $("r-set").onclick = confirm; set(); if (r.intro) say(r.intro, "");
  }
  const inked = (x, z) => { const p = run.pen; return !!(p && p.ink) && Math.abs(x - p.x - (p.sx * p.w) / 2) < p.w / 2 + 2 && Math.abs(z - p.z - (p.sz * p.d) / 2) < p.d / 2 + 2; };      // no stone on top of the writing, if there is room elsewhere
  // Fresh stones for every step, never under the player: the right one is always a new stone to walk to.
  function scatter() {
    const Q = run.Q, I = R.ISLES[Q.i], put = [], off = FW.hash(run.step, Q.i, 3) * 6.283; for (let gap = 5.5, far = 3; put.length < 3 && gap > 1.6; gap -= 0.4, far = Math.max(2, far - 0.1)) { put.length = 0; for (let t = 0; t < 320 && put.length < 3; t++) { const a = off + FW.hash(t, 3, run.step) * 6.283, d = Math.sqrt(FW.hash(t, 4, run.step)) * (I.r - 2.6), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, me = Math.hypot(x - pl.pos.x, z - pl.pos.z); if (inked(x, z) && gap > 2.6) continue; if (me < far || me > (innerWidth < innerHeight ? 8.5 : 11) || !FW.foes.free(x, z, 0.8) || Math.hypot(x - Q.at.x, z - Q.at.z) < 2 || !api.clearOf(x, z, 1.7) || FW.quests.relics.some((r) => r.live && Math.hypot(r.x - x, r.z - z) < 3.4) || run.jars.some((j) => j.live && Math.hypot(j.x - x, j.z - z) < 1.3) || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < gap)) continue; if (!R.path(pl.pos.x, pl.pos.z, x, z).length) continue; put.push([x, z]); } }
    run.plates.forEach((p, k) => { if (!put[k]) return; p.x = put[k][0]; p.z = put[k][1]; p.y = -0.7; p.a.o.position.set(p.x, -0.7, p.z); });
  }
  const asks = (s) => (run && run.o.exam && s.qx ? s.qx : s.q);
  const touch = matchMedia("(pointer: coarse)").matches, HOW = { smash: (touch ? "Tap" : "Click") + " a jar to smash it. Press Done when you have finished.", pen: "Walk to stretch the garden. Then press Check.", stones: "Walk to the stone with your answer." };
  function set() {
    const r = run.Q.rift, s = step(), n = r.steps.length, last = run.step === n - 1, mode = s.mode || "stones"; run.wait = Math.max(run.wait, 0.7); run.smashed = 0; if (mode === "stones") scatter();
    run.plates.forEach((p, k) => { p.used = mode === "stones"; p.n = p.used ? s.options[k].v : null; p.off = p.armed = false; p.a.glow.visible = true; p.a.dead.visible = false; p.e.textContent = p.used ? p.n : ""; p.e.className = "plate"; });
    $("r-step").textContent = r.kind === "path" ? (last ? `Step ${n} of ${n}` : `Step ${run.step + 1} of ${n}`) : `Step ${run.step + 1} of ${n}`; $("r-ask").textContent = asks(s); $("r-set").hidden = mode === "stones"; $("r-set").textContent = mode === "pen" ? "Check" : "Done"; if (run.pen) run.pen.live = mode === "pen";
    if (r.kind === "path") { const a = last ? [r.v.seen - 1, r.v.seen] : [run.step + 1, run.step + 2, run.step + 3], f = (k) => (k < 4 ? r.v.first[k - 1] : r.steps[k - 4].a); $("r-figs").innerHTML = a.map((k) => `<figure>${figure(r, k)}<figcaption>Figure ${k}: <b>${f(k)}</b></figcaption></figure>`).join(""); } else $("r-figs").innerHTML = "";
    say(FW.pad.on && (mode === "pen" || (run.how === mode && mode === "stones")) ? "" : HOW[mode], "");          // on a phone, told once is enough: the room is for the floor
    FW.ask.work(r, run.step, (q) => FW.ask.esc(asks(q))); run.how = mode; status();
  }
  function status() { if (run.how === "smash") $("r-figs").innerHTML = `<span>Jars smashed: <b>${run.smashed}</b></span>`; if (run.how === "pen") $("r-figs").innerHTML = `<span>Your garden: <b>${run.pen.w} m</b> by <b>${run.pen.d} m</b></span>`; }
  function slip(msg) { run.errors++; FW.audio.soft(); api.shake(0.12); say(msg, "soft"); }
  function solved(x, z) {
    FW.audio.right(); api.burst(v.set(x, 0.4, z), "#46e6dc", 34, 6); const r = run.Q.rift, k = run.step++; run.jars.forEach((j) => { if (!j.live) j.by = -1; });
    if (r.kind === "pen" && k === 1) { lock(); if (r.v.big) write("in", ["Garden", `${r.v.A} m²`]); } if (r.kind === "pen" && k === 2 && r.v.big) write("out", [`Total ${r.v.big} m²`]);
    if (run.step < r.steps.length) { run.wait = 0.9; set(); if (r.v.big === undefined && k === 1 && r.kind === "pen") say("Each square inside is 1 m²."); else if (run.step === r.steps.length - 1 && r.kind === "path") say("Now a big leap. Find a rule, not every figure."); return; }
    FW.ask.work(r, run.step, (q) => FW.ask.esc(asks(q)), true); const c = run; run = null; $("rune").hidden = true; Object.values(c.labels).forEach((e) => e.remove()); c.plates.forEach((q) => { q.e.remove(); api.tween(0.8, (t) => (q.a.o.position.y = 0.12 - t), () => scene.remove(q.a.o)); }); c.jars.forEach((j) => { if (j.live) { api.burst(v.set(j.x, 0.6, j.z), "#5fe3d8", 8, 4); scene.remove(j.o); } }); if (c.pen) api.after(2, () => scene.remove(c.pen.o)); api.after(2.6, () => run || FW.ask.hide()); c.o.done({ rift: r, exam: c.o.exam, due: c.o.due, hints: c.hints, errors: c.errors, seconds: Math.round(c.secs) });
  }
  function choose(p) {
    const s = step(); if (s.mode === "smash") { const n = run.smashed; run.wait = 0.4; if (n === s.a) return solved(p.x, p.z); const t = s.traps.find((q) => q.v === n); slip(n === 0 ? "Nothing is smashed yet. " + HOW.smash : (t ? t.msg : `You smashed ${n}. ${n < s.a ? "Not enough" : "Too many"}. ${s.hint.split(":")[0]}.`) + " The jars are back."); if (n === 0) run.errors--; run.jars.forEach((j) => { if (!j.live && j.by === run.step) { j.live = true; j.o.visible = true; api.burst(v.set(j.x, 0.6, j.z), "#5fe3d8", 6, 3); } }); run.smashed = 0; status(); return; }
    if (p.n !== s.a) { p.off = true; p.a.glow.visible = false; p.a.dead.visible = true; p.e.className = "plate off"; const t = s.options.find((q) => q.v === p.n); slip(FW.ask.tell(run.Q.rift, run.o.exam, (t && t.msg) || s.hint)); return; } solved(p.x, p.z);
  }
  // One blow breaks one jar, whatever weapon is in hand, so the count is always the player's own.
  function hit(x, z) { if (!run || run.reading || run.how !== "smash") return false; const t = pl.target && pl.target.jar, j = t && t.live ? t : run.jars.filter((q) => q.live).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!j || Math.hypot(j.x - pl.pos.x, j.z - pl.pos.z) > 2.3) return false; j.live = false; j.by = run.step; j.o.visible = false; run.smashed++; api.burst(v.set(j.x, 0.6, j.z), "#e6e0cf", 22, 6); FW.audio.mine(); status(); return true; }

  // ---- the pen ----
  const GRID = "uniform vec2 uD; uniform vec3 uC; uniform float uIn; void main(){ vec2 p=vUv*uD, f=abs(fract(p+.5)-.5), e=min(p,uD-p); float g=smoothstep(.07,.02,min(f.x,f.y))*.55, b=smoothstep(.14,.05,min(e.x,e.y)); vec2 q=min(e,uD-e); float hole=uIn>0.&&min(q.x,q.y)>uIn?0.:1.; gl_FragColor=vec4(uC*(.16+g+b*1.6)*hole,1.); }";
  const sheet = (c) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), FW.gfx.fxMat(GRID, { uD: { value: new T.Vector2(1, 1) }, uC: { value: new T.Color(...c) }, uIn: { value: 0 } })); m.layers.set(1); return m; };
  function pen(i, Qr) {
    const I = R.ISLES[i], { L, W: B } = Qr.rift.v; let best = null, score = -1; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const x = I.x + a, z = I.z + b; if (!FW.foes.free(x, z, 0.4) || Math.hypot(x - Qr.at.x, z - Qr.at.z) < 1.8 || !api.clearOf(x, z, 1.2)) continue; let n = 0; [[L, B], [B, L]].forEach(([p, q]) => [1, -1].forEach((s) => [1, -1].forEach((t) => { if (FW.foes.free(x + p * s, z + q * t, 0.15)) n++; }))); if (n > score) { score = n; best = [x, z]; } }
    const o = new T.Group(), [x, z] = best || [I.x, I.z]; A.part(o, 0.15, (q) => q.box(-1, 0, -1, 1, 9, 1, 0x7a5a36).box(-2, 10, -2, 2, 11, 2, 0xd9a441).box(-1, 12, -1, 1, 13, 1, 0x5fe3d8, { glow: 0.8 })).position.set(x, 0, z); const inner = sheet([0.35, 1.6, 1.4]), outer = sheet([1.8, 0.75, 0.15]); outer.visible = false; o.add(inner, outer); scene.add(o); run.pen = { x, z, o, inner, outer, w: 1, d: 1, sx: 1, sz: 1, live: false };
  }
  function stretch() {
    const p = run.pen; if (!p.live) return; const dx = pl.pos.x - p.x, dz = pl.pos.z - p.z, w = Math.max(1, Math.min(9, Math.round(Math.abs(dx)))), d = Math.max(1, Math.min(9, Math.round(Math.abs(dz)))), sx = dx < 0 ? -1 : 1, sz = dz < 0 ? -1 : 1; if (w !== p.w || d !== p.d) { FW.audio.tick(); p.w = w; p.d = d; status(); } p.sx = sx; p.sz = sz; lay(p.inner, 0);
  }
  function lay(m, k) { const p = run.pen; m.scale.set(p.w + 2 * k, 1, p.d + 2 * k); m.position.set(p.x + (p.sx * p.w) / 2, 0.09 + k * 0.02, p.z + (p.sz * p.d) / 2); m.material.uniforms.uD.value.set(p.w + 2 * k, p.d + 2 * k); m.material.uniforms.uIn.value = k; }
  function lock() { const p = run.pen; p.live = false; lay(p.inner, 0); if (run.Q.rift.v.big) { lay(p.outer, 1); p.outer.visible = true; } api.burst(v.set(p.x, 1.4, p.z), "#ffb04a", 30, 6); }
  // What is already worked out is written on the ground: the garden in the middle, and the total on the path. The last step takes one from the other.
  function write(id, rows) {
    const c = document.createElement("canvas"), x = c.getContext("2d"), font = (n) => `800 ${n}px "Rubik", system-ui, sans-serif`, S = rows.map((_, i) => (rows.length > 1 && !i ? 62 : 110)); x.font = font(110); c.width = 24 + Math.ceil(Math.max(...rows.map((t, i) => ((x.font = font(S[i])), x.measureText(t).width)))); c.height = 20 + S.reduce((a, b) => a + b, 0);
    let y = 10; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; rows.forEach((t, i) => { x.font = font(S[i]); x.lineWidth = 16; x.strokeStyle = "#10131a"; x.strokeText(t, c.width / 2, y + S[i] / 2 + 4); x.fillStyle = id === "in" ? "#ffffff" : "#ffe08a"; x.fillText(t, c.width / 2, y + S[i] / 2 + 4); y += S[i]; });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: new T.Color(1.25, 1.25, 1.25) })); m.rotation.order = "YXZ"; m.rotation.x = -Math.PI / 2; m.layers.set(1); m.renderOrder = 3; run.pen.o.add(m); run.pen.ink = Object.assign(run.pen.ink || {}, { [id]: { m, ratio: c.width / c.height } }); turnInk();
  }
  function turnInk() {                                                  // the words always face the player, a quarter turn at a time
    const p = run.pen, q = Math.round(FW.player.cam.yaw / (Math.PI / 2)), a = q * Math.PI / 2, side = q & 1, long = side ? p.d : p.w, deep = side ? p.w : p.d, x = p.x + (p.sx * p.w) / 2, z = p.z + (p.sz * p.d) / 2;
    const put = (k, w, h, out) => { const i = p.ink[k]; if (!i) return; const H = Math.min(h, w / i.ratio); i.m.scale.set(H * i.ratio, H, 1); i.m.position.set(x + Math.sin(a) * out, 0.16, z + Math.cos(a) * out); i.m.rotation.y = a; }; put("in", long * 0.86, Math.min(2, deep * 0.8), 0); put("out", long + 1.6, 0.92, deep / 2 + 0.5);
  }
  function confirm() { if (!run || run.reading || run.wait > 0) return; if (run.how === "smash") return choose({ x: pl.pos.x, z: pl.pos.z }); if (run.how !== "pen") return; const p = run.pen, res = TR.CHECK.pen(run.Q.rift, { x: p.w, z: p.d }); if (res.ok) return solved(pl.pos.x, pl.pos.z); slip(res.msg); }

  // ---- every frame ----
  function pinned(id, show, x, y, z, text) { let e = run.labels[id]; if (!e) { e = run.labels[id] = document.createElement("div"); e.className = "klabel"; $("labels").appendChild(e); } if (e._t !== text) e.textContent = e._t = text; e.hidden = !show || !api.pin(e, x, y, z, "-50%"); }
  function update(dt, active) {
    if (!run) { $("rune").hidden = true; return; } const reading = run.reading; FW.ask.visible(active); $("rune").hidden = !active || reading; if (reading) { run.plates.forEach((p) => (p.e.hidden = true)); return; }
    const y0 = FW.ask.top(); $("rune").style.top = y0 ? y0 + (innerWidth < 760 && !FW.screen.low ? 0 : 6) + "px" : ""; const topY = active ? $("rune").getBoundingClientRect().bottom + 24 : 0;
    run.plates.forEach((p) => { p.y += ((p.used ? 0.12 : -0.7) - p.y) * Math.min(1, dt * 5); p.a.o.position.y = p.y; p.e.hidden = !active || !p.used; });
    // Two stones past the same edge would stack their labels, so the later ones step aside.
    if (active) { const at = [], cards = (FW.pad.on ? [...(FW.screen.low ? ["quest"] : []), "stick", "b-hit", "b-roll"] : []).map((k) => $(k).getBoundingClientRect()).filter((r) => r.width), low = FW.pad.on && innerWidth < innerHeight ? $("stick").getBoundingClientRect().top : innerHeight; run.plates.forEach((p) => { if (!p.used) return; const half = 14 + 8 * String(p.n).length, q = api.pinIn(p.e, p.x, 1.1, p.z, topY, FW.ask.side(), half), hits = () => cards.some((r) => q[0] + half > r.left - 2 && q[0] - half < r.right + 2 && q[1] + 22 > r.top && q[1] - 22 < r.bottom) || at.some((o) => Math.abs(o[0] - q[0]) < Math.max(70, o[2] + half) && Math.abs(o[1] - q[1]) < 48), up = q[1] > (topY + low) / 2 ? -1 : 1, [x0, y0] = q, inn = x0 > innerWidth / 2 ? -1 : 1; let n = 0; if (hits() || y0 > innerHeight - 26) seek: for (const dx of [0, 84, 168]) for (n = 0; n < 40; n++) for (const d of [up, -up]) { q[0] = x0 + inn * dx; q[1] = y0 + d * n * 6; if (q[1] >= topY && q[1] <= innerHeight - 26 && !hits()) { n = 1; break seek; } } if (n === 40) [q[0], q[1]] = [x0, y0]; if (q[0] !== x0 || q[1] !== y0) p.e.style.transform = `translate(-50%,-50%) translate(${q[0]}px,${q[1]}px)`; q[2] = half; at.push(q); }); }
    const tag = run.Q.rift.v.tags ? run.Q.rift.v.tags[run.step] || "" : "", gold = FW.pad.on && / coins$/.test(tag);          // on a phone a drawn coin stands for the word, or the jars' labels cover the answers
    run.jars.forEach((j, k) => { pinned("j" + k, active && j.live && !!tag, j.x, 1.35, j.z, gold ? tag.replace(" coins", "") : tag); run.labels["j" + k].classList.toggle("gold", gold); run.labels["j" + k].classList.add("jar"); });
    if (run.pen) { stretch(); if (run.pen.ink) turnInk(); const p = run.pen, k = run.step > 1 && run.Q.rift.v.big ? 1 : 0, on = active && run.step > 0; pinned("w", on, p.x + (p.sx * p.w) / 2, 0.2, p.z + p.sz * (p.d + k + 0.5), k ? `${p.w} + 2 m` : `${p.w} m`); pinned("d", on, p.x + p.sx * (p.w + k + 0.5), 0.2, p.z + (p.sz * p.d) / 2, k ? `${p.d} + 2 m` : `${p.d} m`); p.inner.visible = run.step > 0; }
    if (!active) return; run.secs += dt; run.wait -= dt; let on = null;
    run.plates.forEach((p) => { if (!p.used) return; const d = Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z); if (d > 1.35) p.armed = true; else if (d < 1 && !p.off && p.armed) on = p; }); if (!on || run.wait > 0 || Math.hypot(pl.vel.x, pl.vel.z) > 1.6) { run.hold = 0; return; } if ((run.hold += dt) < 0.22) return; run.hold = 0; choose(on);
  }
  const jars = () => (run && !run.reading && run.how === "smash" ? run.jars.filter((j) => j.live) : []);
  Object.assign(FW, { onfoot: { init, begin, update, hit, jars, confirm, run: () => run } });
})(window);

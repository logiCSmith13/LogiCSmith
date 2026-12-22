/* FRACTURA 3D — what you DO in a court before its question opens, plus relics and the rune crossing.
     mine   break crystals for embers            horde  survive the waves
     relay  light every beacon before one dies   storm  stay inside a moving circle until it is charged
   api: { scene, rift(i), stage(), power(i), burst, say, tween, after, shake, hud, coins, lit(i), ember, spots, ... } */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, R = FW.realm, A = FW.actors, F = () => FW.foes, $ = (id) => document.getElementById(id), { pl } = FW.player;
  const Q = [], relics = []; let api, scene; const v = new T.Vector3(), rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const NAMES = { mine: "Light the anvil", horde: "Survive the pack", relay: "Light the beacons", storm: "Hold the circle" };
  const ring = (r, hex, k) => { const m = new T.Mesh(new T.RingGeometry(r - 0.12, r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k || 2), transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })); m.layers.set(1); m.position.y = 0.07; return m; };
  function init(a) { api = a; scene = a.scene; }
  const far = (i) => { const I = R.ISLES[i]; let best = null, bd = -1; for (let k = 0; k < 10; k++) { const a = Math.random() * 6.283, d = 2 + Math.random() * (I.r - 4), p = R.nearest(I.x + Math.cos(a) * d, I.z + Math.sin(a) * d, 5); if (!p) continue; const q = Math.min(7, Math.hypot(p[0] - pl.pos.x, p[1] - pl.pos.z)) + Math.random(); if (q > bd) { bd = q; best = p; } } return best; };
  const summon = (i, kind) => { const p = far(i); if (p) F().spawn(kind, p[0], p[1], i, api.power(i)); };

  function add(i, kind) {
    const q = { i, kind, state: "idle", f: 0, t: 0, items: [], wave: 0 }; Q[i] = q;
    if (kind === "relay") for (let n = 0; n < 3; n++) { const I = R.ISLES[i]; let p = null; for (let k = 0; k < 40 && !p; k++) { const a = n * 2.094 + 0.5 + i + (k % 8) * 0.09 * (k % 2 ? 1 : -1), d = I.r - 2.4 - (k >> 3) * 0.5, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (api.roomy(x, z)) p = [x, z]; } p = p || api.spot(i, 60 + n * 7, 4) || api.spot(i, 90 + n, 2.4); if (!p) continue; const b = A.beacon(); b.o.position.set(p[0], 0, p[1]); scene.add(b.o); R.block(p[0], p[1], 0.35); q.items.push({ x: p[0], z: p[1], b, on: false }); }
    if (kind === "storm") { q.rad = 2.7; q.g = new T.Group(); const wall = new T.Mesh(new T.CylinderGeometry(q.rad, q.rad, 2.2, 40, 1, true), FW.gfx.fxMat("uniform float uK; void main(){ float a=pow(1.-vUv.y,2.)*(.55+.45*sin(vUv.x*60.+uTime*4.)); gl_FragColor=vec4(mix(vec3(.1,.8,.75),vec3(1.4,.6,.12),uK)*a*.5,1.); }", { uK: { value: 0 } })); wall.position.y = 1.1; wall.layers.set(1); q.wall = wall; q.g.add(ring(q.rad, "#5fe3d8"), wall); q.g.visible = false; scene.add(q.g); const I = R.ISLES[i]; q.x = I.x; q.z = I.z; }
    return q;
  }
  function relic(i, x, z) { const r = A.relic(); r.o.position.set(x, 0, z); scene.add(r.o); R.block(x, z, 0.3); relics.push({ i, x, z, r, live: true, t: 0 }); }

  // ---- running a court's activity ----
  const WAVES = (p) => [["zero", "zero", "zero"], ["zero", "zero", "seven", "seven"], ["eight", "seven"].concat(Array(Math.min(3, Math.floor(p / 2))).fill("zero"))];
  const START = { horde: ["The pack is coming", "Strike them down. Roll when they rear back."], relay: ["Beacon run", "Light all three before the first burns out. Three laps."], storm: ["Hold the circle", "Stand in the light until it is full. It moves!"] };
  function start(q) {
    if (q.state !== "idle") return; q.state = "run"; q.t = 0; const p = api.power(q.i); q.quota = q.kind === "mine" ? 0 : q.kind === "storm" ? 3 + (p > 3 ? 1 : 0) : q.kind === "relay" ? 2 + (p > 3 ? 1 : 0) : 0; q.back = 2.5;
    if (START[q.kind]) { api.banner(...START[q.kind]); FW.audio.warn(); } if (q.kind === "relay") { let d = 0, a = [pl.pos.x, pl.pos.z]; q.items.forEach((o, n) => { if (n) d += Math.hypot(o.x - a[0], o.z - a[1]); a = [o.x, o.z]; }); q.lap = 1; q.run = d; q.limit = d / 3.2 + 5; } if (q.kind === "storm") { q.g.visible = true; q.g.position.set(q.x, 0, q.z); q.move = 7; } api.hud();
  }
  function win(q) { q.state = "done"; q.f = 1; F().scatter(q.i); if (q.g) q.g.visible = false; api.lit(q.i); api.hud(); }
  function reset(q) { if (!q || q.state !== "run") return; F().scatter(q.i); q.back = 3; if (q.kind === "horde") { q.wave = Math.max(0, q.wave - 1); q.left = 0; q.t = 1.5; } if (q.kind === "storm") q.f = Math.max(0, q.f - 0.3); if (q.kind === "relay") douse(q); }
  function douse(q) { q.clock = 0; q.items.forEach((o) => { if (o.on) api.burst(v.set(o.x, 1.8, o.z), "#6f7d88", 12, 3); o.on = false; o.b.lit.visible = false; }); }
  function light(q, o) { if (o.on || q.resting || q.state !== "run") return; o.on = true; o.b.lit.visible = true; FW.audio.place(4 + q.items.filter((x) => x.on).length * 2); api.burst(v.set(o.x, 1.9, o.z), "#ff9a3d", 26, 5); if (!q.clock) q.clock = q.limit; if (q.items.every((x) => x.on)) {
      FW.audio.clang(); api.shake(0.2); if (q.lap === 3) return win(q); q.lap++; q.limit = q.run / (3.2 + q.lap * 0.4) + 5 - q.lap; q.clock = 0; q.resting = true; api.banner(`Lap ${q.lap} of 3`, "They go out. Light them again, faster!", 1.8);
      api.after(0.9, () => { q.resting = false; if (q.state === "run") { douse(q); summon(q.i, "seven"); } });
    } api.hud(); }
  const target = (q) => { if (!q || q.state !== "run") return null; if (q.kind === "relay") { let b = null, d = 1e9; q.items.forEach((o) => { if (o.on) return; const k = Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z); if (k < d) { d = k; b = o; } }); return b && { x: b.x, z: b.z, h: 3.2 }; } if (q.kind === "storm") return Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) > q.rad ? { x: q.x, z: q.z, h: 2 } : null; return null; };
  function text(q, embers, need) {
    if (q.kind === "mine") return [NAMES.mine, `Break glowing crystals: ${embers} of ${need} embers`, embers / need]; if (q.state === "idle") return [NAMES[q.kind], "Walk in", null];
    if (q.kind === "horde") return [NAMES.horde, q.wave ? `Wave ${q.wave} of 3: ${F().count(q.i)} left` : "They are coming", q.wave ? (q.wave - 1 + (q.left ? 1 - F().count(q.i) / q.left : 0)) / 3 : 0]; if (q.kind === "relay") { const n = q.items.filter((o) => o.on).length; return [NAMES.relay, `Lap ${q.lap} of 3. ` + (n && q.clock ? `${n} lit, ${Math.ceil(q.clock)} seconds left` : "Touch any beacon to begin"), n ? q.clock / q.limit : 0]; }
    return [NAMES.storm, `Charged ${Math.floor(q.f * 100)}%`, q.f];
  }
  let hudT = 0;
  function update(dt, active, court) {
    relics.forEach((r) => { if (!r.live) return; r.t += dt; r.r.gem.rotation.y += dt * 1.6; r.r.gem.position.y = 1.75 + Math.sin(r.t * 2) * 0.14; const d = Math.hypot(r.x - pl.pos.x, r.z - pl.pos.z); if (active && d < 13 && (r.ping = (r.ping || 1) - dt) <= 0) { r.ping = 1.6 + d * 0.22; FW.audio.chime(); } if (active && d < 1.25) take(r); });
    runeStep(dt, active); const s = api.stage(), q = Q[s]; if (!q || !active) return;
    if (q.state === "idle" && court === s && !api.started(s)) { const I = R.ISLES[s]; if (q.kind === "mine" || Math.hypot(pl.pos.x - I.x, pl.pos.z - I.z) < I.r - 1.6) start(q); return; } if (q.state !== "run") return;
    if (q.kind === "horde") { if (q.t > 0) q.t -= dt; else if (F().count(s) === 0) { if (q.wave && !q.gap) { q.gap = 1.6; if (q.wave < 3) api.say(`Wave ${q.wave} down!`, 1.6); } if (!q.gap || (q.gap -= dt) <= 0) { q.gap = 0; if (q.wave === 3) return win(q); const w = WAVES(api.power(s))[q.wave++]; q.left = w.length; w.forEach((k) => summon(s, k)); if (q.wave === 3) { api.banner("The Eight", "Its slam has a red circle. Get out of it!", 2.6); FW.audio.roar(); } api.hud(); } } }
    if (q.quota && F().count(s) < q.quota && (q.back -= dt) <= 0) { q.back = Math.max(3, 6 - api.power(s) * 0.4); summon(s, Math.random() < 0.18 + api.power(s) * 0.05 ? "seven" : "zero"); }      // they keep coming until the job is done
    if (q.kind === "relay" && q.clock > 0 && (q.clock -= dt) <= 0) { douse(q); FW.audio.soft(); api.say("They burned out. Plan the shortest way round, then try again.", 3.5); }
    if (q.kind === "storm") { const inside = Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z) < q.rad; q.f = Math.max(0, Math.min(1, q.f + dt * (inside ? 1 / 17 : -0.02))); q.wall.material.uniforms.uK.value = inside ? 1 : 0; if ((q.move -= dt) <= 0) { q.move = 6.5; let p = null; for (let k = 0; k < 20 && !(p && Math.hypot(p[0] - q.x, p[1] - q.z) > 3); k++) p = far(s); if (p) { const x = q.x, z = q.z; FW.audio.pulse(); api.tween(1.3, (t) => { const e = t * t * (3 - 2 * t); q.x = x + (p[0] - x) * e; q.z = z + (p[1] - z) * e; q.g.position.set(q.x, 0, q.z); }); } } if (q.f >= 1) win(q); }
    if ((hudT -= dt) <= 0) { hudT = 0.2; api.hud(); }
  }
  function take(r) { if (!r.live) return; r.live = false; R.unblock(r.x, r.z, 0.3); R.settle(); FW.audio.forge(); api.burst(v.set(r.x, 1.6, r.z), "#46e6dc", 60, 7); const m = r.r.o; api.tween(1.1, (t) => { r.r.gem.position.y = 1.75 + t * 3; r.r.gem.rotation.y = t * 14; m.scale.setScalar(1 - t * t * t); }, () => scene.remove(m)); api.found(r.i); }

  // ---- the rune crossing: number patterns answered on foot ----
  let run = null;
  function figure(rift, n) {
    const w = rift.v, S = (d, vb) => `<svg viewBox="${vb}" fill="none" stroke="#ffb763" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; let d = "";
    if (w.thing === "dots") { const dot = (x, y) => `<circle cx="${x * 9 + 6}" cy="${y * 9 + 6}" r="3" fill="#ffb763" stroke="none"/>`, W = w.shape === "rectangle" ? n + 1 : n; for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) if (w.shape !== "triangle" || x <= y) d += dot(x, y); return S(d, `0 0 ${W * 9 + 3} ${n * 9 + 3}`); }
    if (w.shape === "squares") { for (let i = 0; i < n; i++) d += `<rect x="${3 + i * 16}" y="3" width="16" height="16"/>`; return S(d, `0 0 ${n * 16 + 6} 22`); }
    if (w.shape === "triangles") { let p = `M3 19 L11 4 L19 19 Z`; for (let i = 1; i < n; i++) { const x = 11 + (i - 1) * 8; p += i % 2 ? ` M${x} 4 L${x + 16} 4 L${x + 8} 19` : ` M${x} 19 L${x + 16} 19 L${x + 8} 4`; } return S(`<path d="${p}"/>`, `0 0 ${14 + n * 8} 22`); }
    for (let i = 0; i < n; i++) { const x = 3 + i * 14; d += `<path d="M${x} 8 L${x + 7} 3 L${x + 14} 8 L${x + 14} 16 L${x + 7} 21 L${x} 16 Z"/>`; } return S(d, `0 0 ${n * 14 + 6} 24`);
  }
  function runes(Qr, o) {                                               // o: { exam, due, done(res) }
    if (run) return; const i = Qr.i; run = { Q: Qr, o, step: 0, hints: 0, errors: 0, secs: 0, plates: [], paid: new Set(), wait: 0.8, hold: 0 };
    const I = R.ISLES[i], put = []; for (let gap = 4.6; put.length < 3 && gap > 1.4; gap -= 0.4) { put.length = 0; for (let t = 0; t < 260 && put.length < 3; t++) { const a = FW.hash(t, 3, i) * 6.283, d = Math.sqrt(FW.hash(t, 4, i)) * (I.r - 2), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (F().free(x, z, 0.8) && Math.hypot(x - Qr.at.x, z - Qr.at.z) > 2 && relics.every((r) => !r.live || Math.hypot(r.x - x, r.z - z) > 1.9) && put.every((p) => Math.hypot(p[0] - x, p[1] - z) > gap)) put.push([x, z]); } }
    for (const p of put) { const a = A.plate(), e = document.createElement("button"); e.type = "button"; e.className = "plate"; e.onclick = () => FW.player.walkTo(p[0], p[1]); $("labels").appendChild(e); a.o.position.set(p[0], -0.6, p[1]); scene.add(a.o); api.tween(0.8, (t) => (a.o.position.y = -0.6 + t * 0.72)); run.plates.push({ x: p[0], z: p[1], a, e, off: false, armed: false }); }
    $("rune").hidden = false; $("rune").className = o.exam ? "paper" : ""; $("r-hint").onclick = () => { if (!run) return; const s = step(); if (!run.paid.has(run.step)) { run.paid.add(run.step); run.hints++; } say(s.hint, "hint"); }; say("Walk to a stone and stand on your answer.", ""); set();
  }
  const step = () => run.Q.rift.steps[run.step]; const say = (t, c) => { $("r-say").textContent = t; $("r-say").className = c || ""; };
  function set() { const r = run.Q.rift, s = step(), last = run.step === 3; run.plates.forEach((p, n) => { p.n = s.options[n].v; p.off = p.armed = false; p.a.glow.visible = true; p.a.dead.visible = false; p.e.textContent = p.n; p.e.className = "plate"; }); $("r-word").textContent = run.o.exam ? r.word : r.hook.replace(" Step on the right number for each figure to cross.", ""); $("r-ask").textContent = s.q; const a = last ? [5, 6] : [run.step + 1, run.step + 2, run.step + 3], f = (n) => (n < 4 ? r.v.first[n - 1] : r.steps[n - 4].a); $("r-figs").innerHTML = a.map((n) => `<figure>${figure(r, n)}<figcaption>Figure ${n}: <b>${f(n)}</b></figcaption></figure>`).join(""); }
  function runeStep(dt, active) {
    $("rune").hidden = !run || !active; if (!run) return; run.plates.forEach((p) => { p.e.hidden = !active; if (active) api.pinIn(p.e, p.x, 1.1, p.z, $("rune").getBoundingClientRect().bottom + 24); }); if (!active) return; run.secs += dt; run.wait -= dt; let on = null;
    run.plates.forEach((p) => { const d = Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z); if (d > 1.35) p.armed = true; else if (d < 1 && !p.off && p.armed) on = p; }); if (!on || run.wait > 0 || Math.hypot(pl.vel.x, pl.vel.z) > 1.6) { run.hold = 0; return; } if ((run.hold += dt) < 0.22) return; run.hold = 0; choose(on);
  }
  function choose(p) {
    const s = step(); if (p.n !== s.a) { p.off = true; p.a.glow.visible = false; p.a.dead.visible = true; p.e.className = "plate off"; run.errors++; FW.audio.soft(); api.shake(0.12); const t = s.traps.find((q) => q.v === p.n) || s.options.find((q) => q.v === p.n); say(t.msg || s.hint, "soft"); return; }
    FW.audio.right(); api.burst(v.set(p.x, 0.4, p.z), "#46e6dc", 34, 6); run.step++; if (run.step < 4) { say(run.step === 3 ? `Yes, ${p.n}! Now a big leap. Find a rule, not every figure.` : `Yes, ${p.n}!`, "good"); run.wait = 0.7; set(); return; }
    const c = run; run = null; $("rune").hidden = true; c.plates.forEach((q) => { q.e.remove(); api.tween(0.8, (t) => (q.a.o.position.y = 0.12 - t), () => scene.remove(q.a.o)); }); c.o.done({ rift: c.Q.rift, exam: c.o.exam, due: c.o.due, hints: c.hints, errors: c.errors, seconds: Math.round(c.secs) });
  }
  Object.assign(FW, { quests: { Q, relics, init, add, relic, start, reset, update, light, target, text, runes, win, run: () => run } }); void rnd;
})(window);

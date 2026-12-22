/* FRACTURA 3D — the game loop: isle progress, ore, Nullings, bridges, Decode, menus. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, M = g.FracturaMastery, C = g.FracturaComparison, { ISLES } = FW.terrain, { pl, cam } = FW.player;
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The four bridges. The structure is fixed; numbers and wording are new every time.
  const RIFTS = [
    { kind: "chest", variant: "total", open: "Two chests, one broken bridge. Lay blocks so each bar shows what a chest holds." },
    { kind: "golem", variant: "part", open: "Careful. What does this number count: both golems, or just one?" },
    { kind: "tower", variant: "diff", open: "This number is only the gap between them. Find where it goes." },
    { kind: "golem", variant: null, exam: true, open: "This anvil speaks exam. Same blocks, plain words. You know this." },
  ];
  const sv = M.state(); sv.isle1 = Object.assign({ tide: 1, stage: 0, shards: [], skin: "ember", owned: ["ember"], clean: 0 }, sv.isle1); const save = sv.isle1;
  const S = { mode: "title", bag: 0, time: 0, near: null, resumeBoss: false, pending: null, quality: 2 };
  const tweens = [], timers = [], ores = [], nulls = [], shards = [], rifts = [], tags = [];
  let renderer, scene, camera, sun, hero, wispM, beam, env, shakeV = 0;

  const tween = (dur, fn, done) => tweens.push({ t: 0, dur, fn, done });
  const after = (sec, fn) => timers.push({ t: sec, fn });
  const shake = (v) => { if (!calm) shakeV = Math.max(shakeV, v); };

  // ---- sparks ----
  const SPARKS = 260, sparks = []; let sparkMesh, sparkI = 0;
  function initSparks() {
    sparkMesh = new T.InstancedMesh(FW.terrain.boxGeo, new T.MeshBasicMaterial(), SPARKS); sparkMesh.frustumCulled = false; scene.add(sparkMesh);
    for (let i = 0; i < SPARKS; i++) { sparks.push({ p: new T.Vector3(), v: new T.Vector3(), life: 0, s: 0 }); sparkMesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); sparkMesh.setColorAt(i, new T.Color("#fff")); }
  }
  const col = new T.Color(), m4 = new T.Matrix4();
  function burst(pos, color, n, power) { for (let i = 0; i < n; i++) { const k = sparkI++ % SPARKS, s = sparks[k]; s.p.copy(pos); s.v.set((Math.random() - 0.5) * power, Math.random() * power * 0.9, (Math.random() - 0.5) * power); s.life = 0.5 + Math.random() * 0.5; s.s = 0.09 + Math.random() * 0.14; sparkMesh.setColorAt(k, col.set(i % 3 ? color : "#fff3d0")); } sparkMesh.instanceColor.needsUpdate = true; }
  function updateSparks(dt) { sparks.forEach((s, i) => { if (s.life <= 0) return; s.life -= dt; s.v.y -= 14 * dt; s.p.addScaledVector(s.v, dt); const k = s.life > 0 ? s.s * Math.min(1, s.life * 3) : 0; m4.makeScale(k, k, k); m4.setPosition(s.p); sparkMesh.setMatrixAt(i, m4); }); sparkMesh.instanceMatrix.needsUpdate = true; }

  // ---- talk ----
  let sayT = 0; function say(t, sec) { $("cinder").hidden = false; $("cinder").lastElementChild.textContent = t; sayT = sec || 5; }
  function hud() {
    $("h-bag").textContent = S.bag; $("h-coin").textContent = sv.coins; $("h-shard").textContent = save.shards.length + "/4";
    const s = save.stage; $("goal-k").textContent = s < 4 ? `Bridge ${s + 1} of 4` : "The arena"; $("goal-t").textContent = s >= 4 ? { down: "Hammer the pink core, jump the rings", guard: "Solve the next part at the anvil" }[FW.boss.B.state] || "Walk into the arena" : S.bag < 3 && s === 0 ? "Hammer the glowing ore for blocks" : "Take your blocks to the anvil in the light";
  }

  // ---- world objects ----
  function place(o, x, z, y) { const t = FW.terrain.topAt(x, z); o.position.set(x, y === undefined ? t : y, z); scene.add(o); return o; }
  const block = (x, z, h) => { const k = FW.terrain.key(Math.round(x), Math.round(z)); FW.terrain.cells.set(k, (FW.terrain.cells.get(k) || 0) + h); };
  function populate() {
    ISLES.forEach((I, i) => {
      if (i < 4) {
        const az = I.z - I.r + 2, def = RIFTS[i], anvil = place(FW.models.anvil(), I.x, az), a = place(FW.models.guardian(def.kind, true), I.x - 4, az), b = place(FW.models.guardian(def.kind, false), I.x + 4, az);
        const variant = def.variant || ["total", "part", "diff"][Math.floor(Math.random() * 3)], rift = C.generate(variant, i === 0 && save.tide === 1 ? 1 : Math.max(save.tide, 1), { pair: def.kind });
        [[I.x, 1.2], [I.x - 4, 2], [I.x + 4, 1.5]].forEach(([x, h]) => block(x, az, h)); block(I.x - 1, az, 1.2); block(I.x + 1, az, 1.2);
        const R = { i, def, rift, anvil, at: new T.Vector3(I.x, I.y, az), started: false }; rifts.push(R);
        if (!def.exam) { tag(b, def.kind === "tower" ? 3.6 : 2.7, `<b>${rift.rows[1].game}</b>`, i); tag(a, { tower: 5.2, golem: 3.9, chest: 2.3 }[def.kind], `<b>${rift.rows[0].game}</b>${rift.rows[0].units} times as many as the ${rift.rows[1].game}`, i); }
        if (i < save.stage) { layBridge(i); }
      } else { rifts.push({ i, boss: true, anvil: place(FW.models.anvil(), I.x, I.z + I.r - 6), at: new T.Vector3(I.x, I.y, I.z + I.r - 6), rift: C.generate("trio", save.tide) }); block(I.x, I.z + I.r - 6, 1.2); }
      const spots = i === 4 ? [[-6, 6], [6, 6]] : [[-4, 4], [4, 3], [-5, -2], [5, -3]];
      spots.forEach(([x, z]) => { const wx = I.x + x, wz = I.z + z; if (FW.terrain.topAt(wx, wz) < -99) return; ores.push({ o: place(FW.models.ore(), wx, wz), live: true, t: 0 }); });
      if (i > 0 && i < 4) for (let n = 0; n < i + 1; n++) { const x = I.x + (n % 2 ? 3 : -3), z = I.z + 1 - n * 1.5; nulls.push({ o: place(FW.models.nulling(), x, z), home: I, x, z, a: n * 2, live: true, t: n, rest: 0 }); }
      if (I.shard && !save.shards.includes(i)) { const o = FW.models.shard(); o.position.copy(I.shard); scene.add(o); shards.push({ o, i }); }
    });
  }
  function tag(obj, up, html, i) { const e = document.createElement("div"); e.className = "say3d"; e.innerHTML = html; e.hidden = true; $("labels").appendChild(e); tags.push({ e, obj, up, i }); }

  // ---- bridges ----
  const plankMat = () => FW.models.mat("#ffa94a", 0.12);
  function plank(c) { const m = new T.Mesh(FW.terrain.boxGeo, plankMat()); m.position.set(c.x, c.y - 0.25, c.z); m.scale.set(0.96, 0.5, 0.96); m.receiveShadow = true; m.castShadow = true; scene.add(m); return m; }
  function layBridge(i) { const cs = FW.terrain.bridgeCells(i); cs.forEach(plank); FW.terrain.openCells(cs); }
  function flyBridge(i, from, done) {
    const cs = FW.terrain.bridgeCells(i);
    cs.forEach((c, n) => { const m = plank(c), end = m.position.clone(), s = from[n % from.length], mid = s.clone().lerp(end, 0.5); mid.y += 5 + Math.random() * 3; m.position.copy(s); m.scale.setScalar(0.01);
      after(n * 0.045, () => { tween(0.6, (t) => { const u = 1 - t; m.position.set(u * u * s.x + 2 * u * t * mid.x + t * t * end.x, u * u * s.y + 2 * u * t * mid.y + t * t * end.y, u * u * s.z + 2 * u * t * mid.z + t * t * end.z); m.scale.set(0.96 * t, 0.96 - 0.46 * t, 0.96 * t); m.rotation.x = u * 5; }, () => { m.rotation.x = 0; if (n % 3 === 0) FW.audio.place(n / 3); burst(end, "#ffb648", 3, 3); }); }); });
    after(cs.length * 0.045 + 0.9, () => { FW.terrain.openCells(cs); done(); });
  }

  // ---- forge hand-off ----
  const forgeApi = { tween, after, take: () => { if (S.bag <= 0) { S.bag += 4; say("Out of blocks? I kept a few warm for you.", 3); } S.bag--; hud(); }, give: () => { S.bag++; hud(); }, left: () => setMode("play") };
  function openRift(R) {
    setMode("forge");
    const c = FW.forge.cur(); if (R.started && c && c.rift === R.rift) { FW.forge.open(); return; }
    R.started = true; const due = M.isDue("comparison"), exam = !!R.def && !!R.def.exam || (R.boss && save.tide > 1);
    FW.forge.begin({ rift: R.rift, exam, due, at: new T.Vector3(R.at.x - 3, R.at.y + 2.6, R.at.z - (R.boss ? 3.5 : 5)), breaks: R.boss ? [0, 2] : [], onBreak: () => { setMode("play"); S.near = null; S.pending = null; FW.boss.stagger(); }, onDone: (res) => (R.boss ? bossSolved(res) : bridged(R, res)) });
    say(R.boss ? "Three cores, three bars. One of them has a bit more." : R.def.open, 6);
  }
  function bridged(R, res) {
    const from = FW.forge.blocksWorld(); FW.forge.end(); setMode("cut"); const a = R.at, b = ISLES[R.i + 1];
    S.shot = { eye: new T.Vector3(a.x + 13, a.y + 8, a.z + 3), look: new T.Vector3((a.x + b.x) / 2, a.y, (a.z + b.z + b.r) / 2) }; shake(0.3);
    save.stage = R.i + 1; const gain = M.record(res.rift, res); if (gain.perfect) save.clean++; M.save();
    flyBridge(R.i, from, () => decode(res, gain, "Cross the bridge", () => { setMode("play"); if (save.stage === 4) say("The arena. Something big is asleep up there.", 5); }));
  }
  function bossSolved(res) { S.boss = res; FW.forge.end(); setMode("play"); FW.boss.stagger(); }
  function bossWon() {
    const gain = M.record(S.boss.rift, S.boss); M.addCoins(50); gain.coins += 50; if (gain.perfect) save.clean++; hud();
    decode(S.boss, gain, "See the isle", () => { setMode("end"); $("ending").hidden = false; $("e-text").textContent = `You beat a 4-mark question in three parts. The next tide brings bigger numbers and fewer clues.`; $("e-stats").textContent = `Solved without help this tide: ${save.clean} of 5. Shards found: ${save.shards.length} of 4.`; save.tide++; save.stage = 0; save.shards = []; save.clean = 0; M.save(); });
  }
  function decode(res, gain, btn, go) {
    const r = res.rift, e = FW.forge.esc; setMode("decode"); $("decode").hidden = false; FW.audio.coin();
    $("d-lead").textContent = r.variant === "trio" ? `The Titan was one ${r.marks}-mark question, broken into parts. So is every big question.` : res.exam ? "You read the exam wording and built the picture yourself. That is the whole skill." : "Your bridge was a bar model all along.";
    $("d-model").innerHTML = FW.forge.flatModel(r); $("d-legend").textContent = res.exam ? "" : r.legend.map(([a, b]) => `${a} → ${b}`).join(",  ");
    $("d-word").textContent = r.word; $("d-work").innerHTML = r.working.map((w) => `<li>${e(w)}</li>`).join(""); $("d-ans").textContent = "Answer: " + r.answer;
    const help = res.hints + res.errors; $("d-gain").textContent = `+${gain.xp} XP, +${gain.coins} coins. ` + (gain.perfect ? "Solved with no help!" : `${help} hint${help === 1 ? "" : "s"} or retr${help === 1 ? "y" : "ies"}.`);
    $("d-go").textContent = btn; $("d-go").onclick = () => { $("decode").hidden = true; FW.audio.right(); go(); hud(); }; $("d-go").focus({ preventScroll: true }); $("decode").firstElementChild.scrollTop = 0;
  }

  // ---- modes and menus ----
  function setMode(m) { S.mode = m; $("hud").hidden = m !== "play"; Object.keys(FW.player.keys).forEach((k) => (FW.player.keys[k] = false)); if (m !== "play") tags.forEach((t) => (t.e.hidden = true)); document.body.dataset.mode = m; }
  function menu(open) { if (open) { setMode("menu"); skins(); $("m-sound").textContent = "Sound: " + (FW.audio.isOn() ? "on" : "off"); } else setMode("play"); $("menu").hidden = !open; }
  function skins() {
    const w = $("skins"); w.innerHTML = "";
    FW.models.SKINS.forEach((k) => { const own = save.owned.includes(k.id), b = document.createElement("button"); b.type = "button"; b.className = save.skin === k.id ? "on" : ""; b.innerHTML = `<i style="background:linear-gradient(${k.glow} 30%,${k.main} 30%)"></i>${k.name}<small>${save.skin === k.id ? "Wearing" : own ? "Owned" : k.price + " coins"}</small>`;
      b.onclick = () => { if (!own) { if (sv.coins < k.price) { $("skin-note").textContent = `${k.name} needs ${k.price - sv.coins} more coins.`; FW.audio.soft(); return; } M.addCoins(-k.price); save.owned.push(k.id); FW.audio.coin(); } save.skin = k.id; hero.setSkin(k.id); M.save(); skins(); hud(); }; w.appendChild(b); });
  }
  function play() {
    FW.audio.start(); $("title").hidden = true; const I = ISLES[save.stage]; FW.player.teleport(I.x, FW.terrain.topAt(I.x, I.z + I.r - 3), I.z + I.r - 3); cam.yaw = 0; setMode("play"); hud();
    say(save.stage ? "Welcome back! The next anvil is waiting." : save.tide > 1 ? "The tide turned. New numbers, same bridges. Off we go!" : "I'm Cinder! Hammer that glowing ore. We need blocks.", 7); after(26, () => $("keys").classList.add("gone"));
  }

  // ---- interactions ----
  function strike() {
    const fx = pl.pos.x + Math.sin(pl.face) * 1.1, fz = pl.pos.z + Math.cos(pl.face) * 1.1;
    if (FW.boss.strike(pl.pos)) return;
    for (const n of nulls) if (n.live && Math.hypot(n.x - fx, n.z - fz) < 1.7 && Math.abs(n.o.position.y - pl.pos.y) < 2) { n.live = false; scene.remove(n.o); burst(n.o.position.clone().setY(n.o.position.y + 0.6), "#a78bff", 22, 7); FW.audio.hit(); FW.audio.coin(); M.addCoins(2); shake(0.15); hud(); return; }
    for (const o of ores) if (o.live && Math.hypot(o.o.position.x - fx, o.o.position.z - fz) < 1.6 && Math.abs(o.o.position.y - pl.pos.y) < 2) {
      o.live = false; o.t = 14; o.o.visible = false; burst(o.o.position.clone().setY(o.o.position.y + 0.7), "#ff9a3d", 26, 6); FW.audio.hit(); FW.audio.mine(); shake(0.12); const was = S.bag; S.bag = Math.min(24, S.bag + 3); hud();
      if (save.stage === 0 && save.tide === 1) { if (was < 3) say("Three unit blocks! They're all the same size. That matters.", 5); else if (was < 6) say("Plenty. Now take them to the anvil in the light.", 5); } return;
    }
  }
  function act() { if (S.mode === "play" && S.near) { const R = S.near; S.near = null; openRift(R); } }
  function key(e) {
    if (S.mode === "forge") return FW.forge.keydown(e);
    if (e.code === "Escape") { if (S.mode === "menu") { menu(false); return true; } if (S.mode === "play") { menu(true); return true; } }
    return false;
  }

  function tickWorld(dt) {
    ores.forEach((o) => { if (!o.live && (o.t -= dt) <= 0 && Math.hypot(pl.pos.x - o.o.position.x, pl.pos.z - o.o.position.z) > 2) { o.live = true; o.o.visible = true; tween(0.35, (t) => o.o.scale.setScalar(t)); } });
    nulls.forEach((n) => {
      if (!n.live) return; n.t += dt; const dx = pl.pos.x - n.x, dz = pl.pos.z - n.z, d = Math.hypot(dx, dz), safe = pl.shield > 0 || pl.pos.z > n.home.z + n.home.r - 5, hunt = d < 6.5 && !safe && !(n.rest > 0) && Math.abs(pl.pos.y - n.o.position.y) < 2.5; let sp = 1.1; n.rest -= dt;
      if (hunt) { n.a = Math.atan2(dx, dz); sp = 3; } else if (n.rest > 0 && d < 8) { n.a = Math.atan2(-dx, -dz); sp = 2.4; } else if (Math.sin(n.t * 0.9) > 0.97) n.a += dt * 9;
      if (S.mode === "play" || !hunt) { const nx = n.x + Math.sin(n.a) * sp * dt, nz = n.z + Math.cos(n.a) * sp * dt, t = FW.terrain.topAt(nx, nz), h = FW.terrain.topAt(n.x, n.z); if (Math.abs(t - h) <= 1 && Math.hypot(nx - n.home.x, nz - n.home.z) < n.home.r - 1) { n.x = nx; n.z = nz; } else n.a += 2.2; }
      const y = FW.terrain.topAt(n.x, n.z); n.o.position.set(n.x, y + Math.abs(Math.sin(n.t * 5)) * 0.25, n.z); n.o.rotation.y = n.a;
      if (S.mode === "play" && d < 0.95 && Math.abs(pl.pos.y - y) < 1.1 && FW.player.knock(n.x, n.z, 4.5)) { n.rest = 3; say("Nullings only shove. Bonk it back!", 2.5); }
    });
    for (let i = shards.length - 1; i >= 0; i--) { const s = shards[i]; s.o.rotation.y += dt * 2; if (S.mode === "play" && s.o.position.distanceTo(hero.o.position) < 1.7) { scene.remove(s.o); shards.splice(i, 1); save.shards.push(s.i); M.addCoins(15); FW.audio.forge(); burst(s.o.position, "#5ff0d8", 40, 6); say("A hidden shard! Fifteen coins.", 3); hud(); } }
    if (save.stage === 4 && S.mode === "play" && pl.pos.z < ISLES[4].z + ISLES[4].r - 2) { FW.boss.wake(); document.body.classList.add("bossing"); }
    FW.boss.update(dt, pl);
    // What can I use right now?
    S.near = null; const R = rifts[save.stage];
    if (S.mode === "play" && R && Math.hypot(pl.pos.x - R.at.x, pl.pos.z - R.at.z) < 3.2 && (!R.boss || FW.boss.B.state === "guard")) S.near = R;
    const a = $("act"); a.hidden = !S.near; if (S.near) a.textContent = S.near.started ? "Back to the forge" : "Use the anvil";
    const on = R && (!R.boss || ["guard", "rise", "asleep"].includes(FW.boss.B.state)) && S.mode !== "forge"; beam.visible = !!on; if (on) { beam.position.set(R.at.x, R.at.y + 20, R.at.z); beam.material.opacity = 0.2 + Math.sin(S.time * 2.4) * 0.06; }
    wispM.position.lerp(tmp.set(pl.pos.x + Math.cos(cam.yaw) * 0.9, pl.viewY + 1.9 + Math.sin(S.time * 3) * 0.12, pl.pos.z - Math.sin(cam.yaw) * 0.9), Math.min(1, dt * 4)); wispM.rotation.y = cam.yaw;
    env.clouds.position.x = Math.sin(S.time * 0.012) * 30; env.dome.position.copy(camera.position);
  }
  const tmp = new T.Vector3(), cEye = new T.Vector3(18, 13, 26), cLook = new T.Vector3(0, 2, -12); let cShift = 0;
  function moveCamera(dt) {
    let v, k = 5;
    if (S.mode === "title") { const a = S.time * 0.05; v = { eye: tmp.set(15 * Math.cos(a), 9.5, 21 + 3 * Math.sin(a)), look: new T.Vector3(-5, 1.5, -14) }; k = 1.5; }
    else if (S.mode === "forge") v = FW.forge.view(); else if (S.mode === "cut" || S.mode === "decode" && S.shot) { v = S.shot; k = 3; } else { v = FW.player.follow(); k = S.mode === "play" ? 13 : 4; S.shot = null; }
    const f = 1 - Math.exp(-dt * k); cEye.lerp(v.eye, f); cLook.lerp(v.look, f); cShift += ((v.shift || 0) - cShift) * f;
    camera.position.copy(cEye); if (shakeV > 0) { shakeV = Math.max(0, shakeV - dt * 1.4); camera.position.x += (Math.random() - 0.5) * shakeV * 0.5; camera.position.y += (Math.random() - 0.5) * shakeV * 0.5; }
    camera.lookAt(cLook); if (Math.abs(cShift) > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, cShift, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); camera.updateMatrixWorld();
    const fx = S.mode === "forge" || S.mode === "cut" ? cLook : pl.pos; sun.position.set(fx.x - 14, fx.y + 26, fx.z + 12); sun.target.position.copy(fx); sun.target.updateMatrixWorld();
  }
  function moveTags() {
    if (S.mode !== "play") return;
    tags.forEach((t) => { const p = t.obj.position, d = Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z); tmp.set(p.x, p.y + t.up, p.z).project(camera); const show = t.i === save.stage && d < 9.5 && tmp.z < 1; t.e.hidden = !show; if (show) t.e.style.transform = `translate(-50%,-100%) translate(${((tmp.x + 1) / 2) * innerWidth}px,${((1 - tmp.y) / 2) * innerHeight}px)`; });
  }
  function tick(dt) {
    S.time += dt;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    for (let i = timers.length - 1; i >= 0; i--) { const w = timers[i]; if ((w.t -= dt) <= 0) { timers.splice(i, 1); w.fn(); } }
    if (sayT > 0 && S.mode !== "menu" && (sayT -= dt) <= 0) $("cinder").hidden = true;
    $("cinder").style.visibility = S.mode === "forge" || S.mode === "play" ? "" : "hidden"; if (S.mode === "forge") $("cinder").style.visibility = "hidden";
    if (S.mode !== "menu") { FW.player.update(dt, hero, S.mode === "play"); tickWorld(dt); }
    updateSparks(dt); moveCamera(dt); FW.forge.update(dt); moveTags();
  }
  // Slow device? Drop pixel density, then shadows.
  let slow = 0; function watch(ms) { if (S.mode !== "play" || document.hidden) return; slow = ms > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70 && S.quality > 0) { slow = 0; S.quality--; if (S.quality === 1) renderer.setPixelRatio(1); else { sun.castShadow = false; renderer.setPixelRatio(0.75); } resize(); } }
  function resize() { camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 68 : 55; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); }

  function boot() {
    try { renderer = new T.WebGLRenderer({ canvas: $("view"), antialias: true, powerPreference: "high-performance" }); } catch (e) { $("title").hidden = true; $("nogl").hidden = false; return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.fog = new T.Fog("#bfe0dc", 45, 170); camera = new T.PerspectiveCamera(55, 1, 0.1, 600);
    scene.add(new T.HemisphereLight("#dff4ff", "#c98a6a", 1.75)); sun = new T.DirectionalLight("#fff0d2", 2.5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); const sc = sun.shadow.camera; sc.left = sc.bottom = -24; sc.right = sc.top = 24; sc.far = 80; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
    env = FW.terrain.build(scene); initSparks(); populate();
    hero = FW.models.forgeling(); scene.add(hero.o); hero.setSkin(save.skin); wispM = FW.models.wisp(); scene.add(wispM);
    beam = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 40, 12, 1, true), new T.MeshBasicMaterial({ color: "#ffe9a8", transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, fog: false })); scene.add(beam);
    FW.boss.init(scene, { tween, after, shake, burst, say, won: bossWon, ready: hud }); FW.forge.init(scene, camera, forgeApi);
    FW.player.bindInput($("view"), { key, act, strike, playing: () => S.mode === "play", fell: () => say("Got you! The sky gives everyone another go.", 3), tap: (e) => { if (S.mode === "forge") FW.forge.tap(e); else if (S.mode === "play" && e.pointerType === "mouse") FW.player.swing(); } });
    addEventListener("resize", resize); resize();
    $("go").onclick = play; $("act").onclick = act; $("b-menu").onclick = () => menu(true); $("m-close").onclick = () => menu(false); $("m-sound").onclick = () => { $("m-sound").textContent = "Sound: " + (FW.audio.toggle() ? "on" : "off"); }; $("e-go").onclick = () => { try { sessionStorage.setItem("fractura.go", "1"); } catch (e) { /* fine */ } location.reload(); };
    if (save.stage || save.tide > 1) $("go").textContent = "Continue";
    let last = performance.now(); const loop = (now) => { if (!g.FW.manual) { const ms = now - last; tick(Math.min(0.05, ms / 1000)); watch(ms); renderer.render(scene, camera); } last = now; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    FW.test = { S, save, rifts, ores, nulls, shards, tick, render: () => renderer.render(scene, camera), info: () => renderer.info.render };      // used by tests/play.js
    let go = null; try { go = sessionStorage.getItem("fractura.go"); sessionStorage.removeItem("fractura.go"); } catch (e) { /* fine */ } if (go) play();
  }
  boot();
})(window);

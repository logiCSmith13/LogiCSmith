/* FRACTURA 3D — the game loop: courts, embers, gates, rewards, the boss, levels, menus.
   One page load is one floor of the castle (themes.js). save.tide is that floor: 1 at the bottom, FW.THEMES.length at the top. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, M = g.FracturaMastery, C = g.FracturaComparison, R = FW.realm, A = FW.actors, G = FW.gfx, { ISLES } = R, { pl, cam } = FW.player;
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = matchMedia("(pointer: coarse)").matches;

  const TH = FW.theme, FLOORS = FW.THEMES, LV = FW.level, GRADE = 0;      // GRADE 0: every question at Primary 4. 1 to 3 climb through Primary 5 and 6.
  // Powers from the gates. They last for this level only. Each one must be big enough to feel, and must show on screen while it works.
  const BOONS = [
    { id: "wave", name: "Ember Wave", text: "Your swings burst outward and hit everything around you.", sign: "✹", tip: "Swing: it now hits everything around you." }, { id: "step", name: "Stormstep", text: "Roll twice as far and twice as often, in a flash of lightning.", sign: "↯", tip: "Roll now: it goes twice as far." },
    { id: "ward", name: "Aegis", text: "A golden shield takes one hit for you, then comes back after 8 seconds.", sign: "⛨", tip: "The golden shield will take the next hit." }, { id: "gold", name: "Golden Touch", text: "Every coin you earn on this level is doubled.", sign: "❂", tip: "Coins now count double." },
    { id: "swift", name: "Swift Boots", text: "Run 45% faster.", sign: "➶", tip: "You now run 45% faster." }, { id: "heart", name: "Ember Heart", text: "Every enemy you beat gives you back half a heart.", sign: "♥", tip: "Beat enemies to heal." },
  ], SHIELD = 8;
  // Higher levels pay more, so climbing always beats repeating an easy level.
  const PAY = [1, 1.5, 2, 3, 4], RATE = PAY[FW.level - 1] || 1;
  const NEED = 3, FEET = g.FracturaTrials.ON_FOOT, MV = FW.moves, OF = FW.onfoot;
  const sv = M.state(); sv.isle1 = Object.assign({ tide: 1, stage: 0, shards: [], skin: "ember", owned: ["ember"], clean: 0, boons: [], streak: 0, moves: [], weapon: "hammer", weapons: ["hammer"], armour: "cloth", armours: ["cloth"] }, sv.isle1); const save = sv.isle1;
  save.shards = save.shards || []; if (save.relics === undefined) save.relics = save.shards.length + (save.tide - 1) * 4;      // older saves keep every relic they could have found
  if (!save.top) Object.assign(save, { top: 1, tide: 1, stage: 0, shards: [], boons: [], clean: 0 });      // saves from before the castle start at the bottom, with all their gear
  save.clock = save.clock || 0; save.slips = save.slips || 0; save.runs = save.runs || {};
  // Every relic can be taken once, ever: save.found lists the courts done on each level. Older saves are worked out from the relics they earned.
  if (!save.found) {
    const OLD = { sweep: 3, fire: 8, chain: 14, swords: 20 }, F = (save.found = {}), all = Math.min(20, save.relics + save.moves.reduce((t, m) => t + (OLD[m] || 0), 0)); let left = all; for (let n = 1; n <= FLOORS.length; n++) { F[n] = ((n === save.tide ? save.shards : (save.runs[n] || {}).shards) || []).slice(); left -= F[n].length; }
    for (let n = 1; n < save.top; n++) for (let c = 0; c < 4; c++) if (left > 0 && !F[n].includes(c)) { F[n].push(c); left--; } save.relics = Math.max(0, all - save.moves.reduce((t, m) => t + (FW.moves.SKILLS.find((k) => k.id === m) || { relics: 0 }).relics, 0));
  }
  delete save.shards; save.tide = LV; save.boons = save.boons.map((b) => (b === "luck" ? "heart" : b)); const FOUND = (save.found[LV] = save.found[LV] || []);
  
  // Four gates and a boss. Each court pairs something to DO with something to WORK OUT. The plan is drawn once per visit and saved, so a reload never changes it.
  if (!save.plan || save.plan.length !== 4) { save.plan = FW.draw(save, LV); M.save(); }
  const COURTS = [{ kind: "chest" }, { kind: "golem" }, { kind: "tower" }, { kind: "golem", exam: true }].map((c, k) => Object.assign(c, { name: TH.courts[k], act: save.plan[k][0], ask: save.plan[k][1] })).concat({ name: TH.boss.name, boss: true, ask: TH.boss.ask || "model" });
  const HEARTS = () => MV.hearts(), S = { mode: "title", hold: 0, embers: 0, time: 0, ward: 0, court: -1, hp: 5, heal: 0, combo: 0, lastHit: -9, freeze: 0, ready: false }, TR = g.FracturaTrials, FO = FW.foes, QU = FW.quests, RU = FW.rush;
  const tweens = [], timers = [], ores = [], urns = [], rifts = [], tags = [];
  let renderer, scene, camera, hero, beam, marker, shakeV = 0;
  const tween = (dur, fn, done) => tweens.push({ t: 0, dur, fn, done }), after = (t, fn) => timers.push({ t, fn }), shake = (v) => { if (!calm) shakeV = Math.max(shakeV, v); }, boon = (id) => save.boons.includes(id);
  const coins = (n) => { n = Math.round(n * RATE * (boon("gold") ? 2 : 1)); M.addCoins(n); gained(n); return n; };
  // Coins just earned pop up beside the purse, with ×2 while Golden Touch is on.
  let gain = 0, gainT = 0; function gained(n) { gain = gainT > 0 ? gain + n : n; gainT = 1.6; const e = $("h-gain"); e.hidden = false; e.textContent = `+${gain}${boon("gold") ? " (×2)" : ""}`; }

  // ---- sparks ----
  const SPARKS = 320, sparks = []; let sparkMesh, sparkI = 0; const col = new T.Color(), m4 = new T.Matrix4();
  function initSparks() { sparkMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), SPARKS); sparkMesh.frustumCulled = false; scene.add(sparkMesh); for (let i = 0; i < SPARKS; i++) { sparks.push({ p: new T.Vector3(), v: new T.Vector3(), life: 0, s: 0 }); sparkMesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); sparkMesh.setColorAt(i, col.set("#fff")); } }
  function burst(pos, color, n, power) { for (let i = 0; i < n; i++) { const k = sparkI++ % SPARKS, s = sparks[k]; s.p.copy(pos); s.v.set((Math.random() - 0.5) * power, Math.random() * power * 0.9, (Math.random() - 0.5) * power); s.life = 0.5 + Math.random() * 0.6; s.s = 0.05 + Math.random() * 0.1; sparkMesh.setColorAt(k, col.set(i % 3 ? color : "#fff3d0").multiplyScalar(2.2)); } sparkMesh.instanceColor.needsUpdate = true; }
  function updateSparks(dt) { sparks.forEach((s, i) => { if (s.life <= 0) return; s.life -= dt; s.v.y -= 13 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < 0.05) { s.p.y = 0.05; s.v.y *= -0.35; } const k = s.life > 0 ? s.s * Math.min(1, s.life * 3) : 0; m4.makeScale(k, k, k); m4.setPosition(s.p); sparkMesh.setMatrixAt(i, m4); }); sparkMesh.instanceMatrix.needsUpdate = true; }

  // ---- experience: every fight and every question counts ----
  function levelUp() { const n = M.level(sv.xp); S.hp = HEARTS(); const c = coins(20); banner(`Experience level ${n}`, `+3% damage, +${c} coins, full health`, 3); FW.audio.level(); for (let i = 0; i < 3; i++) burst(v.copy(pl.pos).setY(0.5 + i * 0.7), "#ffd27a", 30, 7); hud(); }
  const xp = (n) => { if (M.addXp(n)) levelUp(); else hud(); };
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  // ---- words on screen ----
  let sayT = 0, banT = 0; function say(t, sec) { $("tip").hidden = false; $("tip").textContent = t; sayT = sec || 4; }
  function banner(big, small, sec) { $("banner").hidden = false; $("banner").innerHTML = `<b>${big}</b><span>${small || ""}</span>`; $("banner").classList.remove("in"); void $("banner").offsetWidth; $("banner").classList.add("in"); banT = sec || 3.2; }
  function goal() {
    const s = save.stage, b = FW.boss.B; if (RU.away()) return ["Treasure room", RU.left() ? `Crack open ${RU.left()} more` : "Step into the golden light to go back"]; if (S.safe) return ["Safe zone", s ? "Your health refills here" : "Get ready, then cross the bridge"]; if (s < 4) return !S.ready ? QU.text(QU.Q[s], S.embers, NEED) : ["Open the gate", FEET.includes(rifts[s].kind) ? ({ smash: "Smash the right jars", pen: "Walk out the garden" }[rifts[s].kind] || "Stand on the right stones") : rifts[s].started ? "Finish the question at the anvil" : "Solve the question at the anvil"];
    const left = FO.count(4), ask = FW.boss.ASK[b.part]; return { asleep: [TH.boss.name, "Walk in"], waking: [TH.boss.name, "It is waking"], hold: ["Get ready", "The wave is coming back"], wave: [`Wave ${b.part + 1} of 3`, left ? `${left} minion${left > 1 ? "s" : ""} left, then the question` : "They are coming", b.left ? 1 - left / b.left : 0], ask: [`Part ${b.part + 1} of 3`, `${ask} at the anvil`], blow: ["Watch!", ""], dead: [`${TH.boss.name} is beaten`, ""] }[b.state];
  }
  function hud() { $("h-coin").textContent = sv.coins; $("h-shard").textContent = save.relics; $("h-lv").textContent = `Lv ${M.level(sv.xp)}`; $("h-xp").style.setProperty("--f", M.levelProgress(sv.xp).toFixed(3)); { const n = MV.nextMove(); $("b-menu").classList.toggle("ready", !!n && save.relics >= n.relics); } const [a, b, f] = goal(); $("goal-k").textContent = a; $("goal-t").textContent = b; $("goal-bar").hidden = f === undefined || f === null; $("goal-bar").style.setProperty("--f", f || 0); if (S.hpShown !== S.hp) { S.hpShown = S.hp; $("hearts").innerHTML = Array.from({ length: HEARTS() }, (_, i) => `<i style="--h:${Math.round(Math.max(0, Math.min(1, S.hp - i)) * 100)}%"></i>`).join(""); $("hearts").setAttribute("aria-label", `Health ${Math.round(S.hp * 10) / 10} of ${HEARTS()}`); } $("h-boons").innerHTML = save.boons.map((id) => { const x = BOONS.find((q) => q.id === id); return x ? `<span data-boon="${id}" title="${x.name}: ${x.text}"><i>${x.sign}</i><small>${x.name}</small></span>` : ""; }).join(""); S.wardShown = null; $("h-streak").textContent = save.streak > 1 ? `No-help streak ${save.streak}` : ""; }

  // ---- filling the courts ----
  const put = (o, x, z, face) => { o.position.set(x, 0, z); if (face !== undefined) o.rotation.y = face; scene.add(o); return o; };
  function tag(obj, up, html, i, rel) { const e = document.createElement("div"); e.className = "say3d" + (rel ? " relic" : ""); e.innerHTML = html; e.hidden = true; $("labels").appendChild(e); tags.push({ e, obj, up, i, rel }); }
  const spots = [], power = (i) => Math.min(16, i + (LV - 1) * 2);
  function spot(i, n, gap, rMax) { const I = ISLES[i]; for (let t = 0; t < 400; t++) { const a = FW.hash(t, n, I.x + I.z) * 6.283, d = 1.8 + FW.hash(t, n + 50, I.z) * (rMax || I.r - 3.6), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (R.canWalk(x, z) && R.canWalk(x + 0.9, z) && R.canWalk(x - 0.9, z) && R.canWalk(x, z + 0.9) && R.canWalk(x, z - 0.9) && spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > Math.max(gap, s[2])) && [...ores, ...urns].every((o) => !o.live || Math.hypot(o.x - x, o.z - z) > 1.5)) { spots.push([x, z, Math.min(gap, 1.9)]); return [x, z]; } } return null; }
  const roomy = (x, z) => { if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => R.canWalk(x + a, z + b)) || !spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > s[2])) return false; spots.push([x, z, 1.9]); return true; };
  function populate() {
    R.settle();
    ISLES.forEach((I, i) => {
      const D = COURTS[i], [dx, dz] = I.dir, k = D.boss ? -9 : 3.4, at = new T.Vector3(I.x + dx * k, 0, I.z + dz * k), face = Math.atan2(-dx, -dz), an = A.anvil(); put(an.o, at.x, at.z, face); R.block(at.x, at.z, 0.9); an.lit.visible = !!D.boss;
      const kind = D.ask === "model" ? null : D.ask, rift = kind ? TR.generate(kind, GRADE) : C.generate(D.boss ? "trio" : TH.ask, GRADE, { pair: D.kind, boss: TH.boss.name });
      rifts.push({ i, D, kind, rift, an, at, dir: I.dir, started: false, boss: !!D.boss }); spots.push([at.x, at.z, 2.8]);
      if (!D.boss) [1, -1].forEach((s, n) => { const x = I.x + dx * 6 - dz * s * -5, z = I.z + dz * 6 + dx * s * -5, o = put(A.keeper(D.kind, !n), x, z, face); R.block(x, z, 0.8); spots.push([x, z, 1.9]); if (!D.exam && !kind) { const r = rift.rows; tag(o, { tower: n ? 3.2 : 4.6, golem: n ? 2.8 : 3.7, chest: 2.1 }[D.kind], n ? `<b>${r[1].game}</b>` : `<b>${r[0].game}</b>${r[0].units} times as many ${rift.legend[2][0]}`, i); } });
    });
    R.settle();
    ISLES.forEach((I, i) => {
      if (i === 4) return; const D = COURTS[i]; if (i < save.stage) { R.openCauseway(i, scene); R.portals[i].open = 1; }
      if (!FOUND.includes(i)) { const p = spot(i, 5, 3.4) || spot(i, 6, 2.2); if (p) QU.relic(i, p[0], p[1]); } if (i < save.stage) return;
      QU.add(i, D.act); for (let n = 0; n < (D.act === "mine" ? 4 : 1); n++) { const p = spot(i, n, 1.9); if (p) { ores.push({ i, o: put(A.ore(), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.35); } }
      for (let n = 0; n < 2; n++) { const p = spot(i, n + 20, 1.6); if (p) { urns.push({ i, o: put(A.urn(n), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.3); } }
    }); R.settle(); QU.relics.forEach((r) => tag({ position: { x: r.x, z: r.z } }, 3.2, "Lost relic", r.i, r)); { const [x, z] = R.HOME.stall; tag({ position: { x, z } }, 4, "Shop", -1); }
  }

  // ---- things the player can click ----
  function usable() {
    const out = [], near = (x, z) => Math.hypot(x - pl.pos.x, z - pl.pos.z) < 34; const thing = (o, reach, up, big) => out.push({ x: o.x, y: up, z: o.z, big, attack: true, reach, pos: () => (o.live ? o : null) });
    FO.list.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.35 + o.K.body, o.K.up, o.kind === "eight" ? 1.6 : 1.15)); QU.relics.forEach((o) => o.live && near(o.x, o.z) && out.push({ x: o.x, y: 1.5, z: o.z, reach: 1.2, big: 1.4, pos: () => (o.live ? o : null), use: () => {} })); { const q = QU.Q[save.stage]; if (q && q.kind === "relay" && q.state === "run") q.items.forEach((o) => !o.on && out.push({ x: o.x, y: 1.4, z: o.z, reach: 1.5, big: 1.3, beacon: true, pos: () => (o.on ? null : o), use: () => QU.light(q, o) })); } OF.jars().forEach((o) => out.push({ x: o.x, y: 0.5, z: o.z, big: 0.9, attack: true, jar: o, reach: 1.4, pos: () => (o.live && OF.jars().includes(o) ? o : null) })); ores.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.6, 0.7)); urns.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.5, 0.5));
    { const [x, z] = R.HOME.stall, at = { x, z }; if (near(x, z)) out.push({ x, y: 1.4, z, reach: 2.4, big: 1.8, pos: () => at, use: () => menu(true) }); }
    RU.targets(thing, out); const Q = rifts[save.stage]; if (Q && !(S.ready && FEET.includes(Q.kind)) && near(Q.at.x, Q.at.z)) out.push({ x: Q.at.x, y: 1, z: Q.at.z, reach: 2.3, anvil: true, pos: () => Q.at, use: () => useAnvil(Q) });
    return out;
  }
  const v = new T.Vector3(), ray = new T.Raycaster(), nd = new T.Vector2(), floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const ground = (x, y) => { nd.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); ray.setFromCamera(nd, camera); return ray.ray.intersectPlane(floorPlane, v) || v.copy(pl.pos); };
  function pick(x, y, touch) { let best = null, bd = 1; usable().forEach((u) => { v.set(u.x, u.y, u.z).project(camera); if (v.z > 1) return; const px = innerHeight / cam.dist * 1.9 * (u.big || 1), d = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y) / Math.max(px, touch ? 34 : 20); if (d < bd) { bd = d; best = u; } }); return best; }
  // The button went down. Things you can hit or use react at once; true means this press is spent.
  function press(x, y, type) { if (S.mode === "forge") { FW.forge.tap(x, y); return true; } if (S.mode !== "play") return false; const u = pick(x, y, type !== "mouse"); if (!u) return false; S.moved = true; FW.player.engage(u); mark(u.x, u.z, true); return true; }
  function tap(x, y) { if (S.mode !== "play") return; S.moved = true; const p = ground(x, y).clone(); if (FW.player.walkTo(p.x, p.z)) { const e = pl.path[pl.path.length - 1]; mark(e[0], e[1]); } }
  // Right click: walk up and land a heavy blow, or swing where you point.
  function heavy(x, y, type) { if (S.mode !== "play") return false; const u = pick(x, y, type !== "mouse"); if (u && u.attack) { u.heavy = !u.jar; FW.player.engage(u); mark(u.x, u.z, true); return true; } const p = ground(x, y); pl.face = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z); FW.player.stop(); MV.use("heavy"); return true; }
  // A button or key: aim at whatever is closest.
  function skill(id) { if (S.mode !== "play") return; if (id === "heavy") { const n = FO.list.filter((q) => q.live).map((q) => [Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z), q]).sort((a, b) => a[0] - b[0])[0]; if (n && n[0] < 5) pl.face = Math.atan2(n[1].x - pl.pos.x, n[1].z - pl.pos.z); } MV.use(id); }
  let markT = 0; function mark(x, z, hot) { marker.position.set(x, 0.06, z); marker.material.color.set(hot ? 0xff9a3d : 0x9fe8e0).multiplyScalar(hot ? 3 : 1.8); markT = 1; }
  function useAnvil(Q) {
    if (S.mode !== "play") return; if (Q.boss ? FW.boss.B.state !== "ask" : !S.ready) { say(Q.boss ? "Clear the wave first." : `The anvil is cold. ${{ mine: `It needs ${NEED} embers from the glowing crystals.`, horde: "Beat the pack to light it.", relay: "Light all three beacons to wake it.", storm: "Fill the circle of light to wake it." }[Q.D.act]}`); return; } if (FEET.includes(Q.kind)) { say("No anvil needed here. The question is on the floor."); return; }
    openRift(Q);
  }
  function openRift(Q) {
    FW.player.stop(); setMode("forge"); const c = FW.forge.cur(); if (Q.started && c && c.rift === Q.rift) { FW.forge.open(); return; }
    Q.started = true; const exam = !!Q.D.exam;
    FW.forge.begin({ rift: Q.rift, exam, due: M.isDue(Q.rift.heuristic), boss: !!Q.boss, coach: save.stage === 0 && LV === 1, prize: Q.boss ? "No hints: bonus coins when it falls." : "No hints: choose from 3 powers, and earn bonus coins.", at: new T.Vector3(Q.at.x - Q.dir[1] * -1.6, 2.5, Q.at.z + Q.dir[0] * -1.6), dir: Q.dir, breaks: Q.boss ? [0, 2] : [], onBreak: () => { save.falls = 0; setMode("cut"); FW.boss.blow(); }, onDone: (res) => (Q.boss ? bossSolved(res) : opened(Q, res)) });
  }
  // A solved question: the gate opens, the causeway rises, and good work without help earns a power.
  const noHelp = (res) => res.hints === 0 && res.errors <= 1;
  function reward(res) { const was = M.level(sv.xp), gain = M.record(res.rift, res), good = noHelp(res); save.slips += res.hints + res.errors; if (M.level(sv.xp) > was) after(3.7, levelUp); if (gain.perfect) save.clean++; save.streak = good ? save.streak + 1 : 0; M.addCoins(-gain.coins); const all = coins(gain.coins) + (good ? coins(10 * Math.min(save.streak, 5)) : 0); M.save(); hud(); return { good, coins: all }; }
  function opened(Q, res) {
    FW.forge.end(); setMode("cut"); const I = ISLES[Q.i], [dx, dz] = I.dir, N = ISLES[Q.i + 1], P = R.portals[Q.i], w = reward(res); save.stage = Q.i + 1; S.embers = 0; S.ready = false; S.hp = HEARTS(); save.falls = 0; const lucky = RU.roll(Q.i); M.save(); shake(0.3);
    S.shot = { eye: new T.Vector3(I.x - dx * 11 - dz * 6, 11, I.z - dz * 11 + dx * 6), look: new T.Vector3(I.x + dx * (I.r + 3), 1.6, I.z + dz * (I.r + 3)), fov: 40 };
    banner("The gate opens", `+${w.coins} coins` + (w.good && save.streak > 1 ? ` · no-help streak ${save.streak}` : ""), 3.6); FW.audio.forge(); tween(2.4, (t) => (P.open = t)); void N;
    after(0.5, () => R.openCauseway(Q.i, scene, { after, tween, burst, shake }, () => { chooseBoon(w.good); if (lucky) { const t = () => (S.mode === "play" ? RU.appear(Q.i) : after(0.3, t)); after(0.9, t); } }));
  }
  // Every gate gives a power. Solving it alone widens the choice.
  function chooseBoon(good) {
    const pool = BOONS.filter((b) => !boon(b.id)); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } if (!pool.length) { setMode("play"); return; }
    setMode("boon"); $("boons").hidden = false; $("b-head").textContent = good ? "Solved without help" : "The gate is open"; $("b-lead").textContent = (good ? "Choose one of three powers." : "Choose one of two powers. Solve without hints to choose from three.") + " It works until this level ends."; const w = $("b-list"); w.innerHTML = ""; pool.slice(0, good ? 3 : 2).forEach((b) => { const e = document.createElement("button"); e.type = "button"; e.innerHTML = `<i>${b.sign}</i><b>${b.name}</b><span>${b.text}</span>`; e.onclick = () => { save.boons.push(b.id); M.save(); $("boons").hidden = true; FW.audio.right(); burst(v.copy(pl.pos).setY(1), "#ffb04a", 40, 6); setMode("play"); hud(); say(`${b.name}! ${b.tip}`, 5); }; w.appendChild(e); });
  }
  function bossSolved(res) { S.boss = res; FW.forge.end(); setMode("cut"); FW.boss.blow(); }
  const SKILL = { model: "bar models", swap: "supposition", tank: "volume with blocks", path: "number patterns", beam: "angles", smash: "fractions", pen: "area and perimeter", group: "grouping", change: "before and after", stack: "stacking models", same: "repeated identity", undo: "working backwards", clock: "time", chart: "tables and graphs", mirror: "symmetry", shop: "money", ell: "shapes", pack: "dividing with leftovers", sums: "adding and taking away" };
  // The floor is cleared: time, leaderboard, and the way up.
  const HELP = 10;                                                        // seconds added for each hint or slip
  function ranks(list, me) { return `<ol class="ranks">${list.slice(0, 5).map((x) => `<li${x.n === me ? ' class="me"' : ""}><span>${FW.ask.esc(x.n)}</span><b>${clock(x.s)}</b></li>`).join("")}</ol>`; }
  function bossWon() {
    const w = reward(S.boss), extra = coins(50), last = LV === FLOORS.length, total = Math.round(save.clock) + save.slips * HELP, r = M.addTime(LV, total); M.addXp(50); setMode("end"); $("ending").hidden = false; FW.audio.forge(); $("e-head").textContent = last ? "The Necromancer is defeated" : `Level ${LV} cleared`;
    $("e-text").textContent = (last ? "You climbed the whole castle. " : "") + `You used ${COURTS.slice(0, 4).map((c) => SKILL[c.ask]).join(", ")}, and ${COURTS[4].ask === "model" ? "a bar model" : SKILL[COURTS[4].ask]} to beat ${TH.boss.name}.`;
    $("e-time").innerHTML = `<b>${clock(total)}</b><span>${clock(save.clock)} of play${save.slips ? `, plus ${HELP} seconds for each of ${save.slips} hint${save.slips > 1 ? "s" : ""} or slip${save.slips > 1 ? "s" : ""}` : ", no hints or slips"}. The clock stops while you think.${r.best ? " New best!" : ""}</span>`; $("e-board").innerHTML = `<h3>Fastest on this level</h3>` + ranks(r.list, r.name) + (r.rank > 5 ? `<p class="lead">You are number ${r.rank}.</p>` : ""); $("e-stats").textContent = `+${w.coins + extra} coins. Experience level ${M.level(sv.xp)}. Relics here: ${FOUND.length} of 4.`; $("e-go").innerHTML = last ? "Castle map<small>Choose any level</small>" : `Climb to ${FLOORS[LV].name}<small>${cap(rate(LV + 1))}</small>`; $("e-map").hidden = last;
    $("e-again").innerHTML = `Play this level again<small>New questions, ${rate(LV)}</small>`; $("e-pay").textContent = "Your powers stay behind with this level." + (FOUND.length < 4 ? " The relics you missed will still be here." : " You have every relic here.");
    delete save.runs[LV]; const next = last ? 1 : LV + 1; Object.assign(save, { top: Math.min(FLOORS.length, Math.max(save.top, LV + 1)), won: save.won || last, tide: next }, FRESH(), save.runs[next] || {}); M.save();
  }
  const cap = (t) => t[0].toUpperCase() + t.slice(1), rate = (n) => (PAY[n - 1] === 1 ? "normal coins" : `${PAY[n - 1]} times the coins`);
  const FRESH = () => ({ stage: 0, clean: 0, boons: [], clock: 0, slips: 0, plan: null, falls: 0 });
  // ---- the castle map: pick a floor. A floor you leave half done waits for you. ----
  const again = (go) => { M.put("fractura.go", go ? "1" : ""); location.reload(); };
  function goFloor(n) { if (n === LV) return play(); stash(LV); Object.assign(save, FRESH(), save.runs[n] || {}, { tide: n }); M.save(); again(true); }
  function stash(n) { const { stage, clean, boons, clock: c, slips, plan } = save; save.runs[n] = { stage, clean, boons, clock: c, slips, plan }; }
  // The same level once more: new questions, no powers, a new clock. Relics already found stay found.
  function replay() { if (save.tide !== LV && save.stage) stash(save.tide); delete save.runs[LV]; Object.assign(save, FRESH(), { tide: LV }); M.save(); again(true); }
  const opened1 = () => (/^test(er)?$/i.test(M.user()) ? FLOORS.length : save.top);      // the name Test opens every floor, for trying the game out
  function castle() {
    const w = $("floors"); w.innerHTML = ""; FLOORS.map((f, k) => [f, k + 1]).reverse().forEach(([f, n]) => { const b = document.createElement("button"), open = n <= opened1(), mine = M.board(n).find((x) => x.n === (M.user() || "Guest")); b.type = "button"; b.dataset.floor = n; b.disabled = !open; b.className = n === LV ? "on" : ""; b.innerHTML = `<i>${n}</i><span><b>${f.name}</b><small>${!open ? "Locked" : mine ? "Best time " + clock(mine.s) : n === LV && save.stage ? `Gate ${save.stage + 1}` : "Not cleared yet"}${open ? `. ${cap(rate(n))}` : ""}</small></span>`; b.onclick = () => enter(n); w.appendChild(b); });
    $("names").innerHTML = ""; M.users().filter((n) => n !== M.user()).slice(-4).forEach((n) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = () => { if (M.setUser(n)) { M.save = () => {}; again(false); } }; $("names").appendChild(b); }); $("name").value = M.user();
  }
  function enter(n) { if (M.setUser($("name").value)) { M.save = () => {}; return again(!n); } if (n) goFloor(n); else play(); }      // a new name has its own save, so load it fresh

  // ---- modes and menus ----
  function setMode(m) { S.mode = m; $("hud").hidden = m !== "play"; Object.keys(FW.player.keys).forEach((k) => (FW.player.keys[k] = false)); if (m !== "play") { tags.forEach((t) => (t.e.hidden = true)); $("aim").hidden = $("aim2").hidden = true; } if (m === "forge") $("banner").hidden = $("tip").hidden = true; document.body.dataset.mode = m; if (m !== "forge" && !OF.run()) FW.ask.hide(); }
  function menu(open, tab) { if (open) { FW.player.stop(); setMode("menu"); camp(tab || (MV.nextMove() && save.relics >= MV.nextMove().relics ? "moves" : shop)); $("m-sound").textContent = "Sound: " + (FW.audio.isOn() ? "on" : "off"); remeasure(); } else { setMode("play"); hud(); } $("menu").hidden = !open; }
  function remeasure() { G.probe(16); $("m-fps").textContent = "Measuring this screen…"; after0(speedNote); }
  // After a fresh measurement of the screen: say honestly whether the limit is the game or the device.
  const after0 = (fn) => setTimeout(fn, 1500);
  function speedNote() {
    const cap = Math.round(1000 / G.clock.period), now = Math.min(cap, Math.round(G.clock.median ? 1000 / G.clock.median : fps)), [w, h] = G.size(), gpu = G.clock.gpu; let t = `Drawing ${w} × ${h} at ${now} frames per second.`;
    if (cap < 50) t += ` This device limits every app here to ${cap}. On a phone, turn off Low Power Mode, and open the game in the browser itself.`;
    else if (/swiftshader|llvmpipe|basic render|software/i.test(gpu)) t += " Your browser is not using the graphics card. Turn on hardware acceleration in its settings, then restart it.";
    else if (now < 57) t += G.quality.mode === "auto" ? " Still tuning: play for a few seconds and look again." : " Choose Auto or a smaller size for smoother play."; $("m-fps").textContent = t + (gpu && !/swiftshader/i.test(gpu) ? ` Graphics: ${gpu}.` : "");
  }
  function dress() { if (hero) scene.remove(hero.o); hero = A.smith(save.skin, save); scene.add(hero.o); }
  // ---- Camp: weapons and armour for coins, moves for relics, cloaks for looks ----
  let shop = "weapons"; const HEAD = { weapons: "Coins buy weapons. Percentages are against the Smith's Hammer.", armour: "Coins buy armour. It softens hits; wrong answers never hurt.", moves: "Relics unlock moves. Each court hides one, so look around.", cloaks: "Cloaks are only for looks.", settings: "" }, hex = (n) => "#" + n.toString(16).padStart(6, "0"), TINT = { hammer: "#8d96a3", saber: "#6fb8ff", flame: "#ff7a22", storm: "#6fe0ff", night: "#9a5cff", cloth: "#6b5340", leather: "#8a6a42", chain: "#6b9aa6", plate: "#b9bec6", titan: "#d8cdb0" };
  function camp(tab) {
    shop = tab; document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab)); $("settings").hidden = tab !== "settings"; const w = $("shop"); w.hidden = tab === "settings"; w.className = tab; w.innerHTML = ""; $("purse2").innerHTML = `<i class="ic coin"></i>${sv.coins} <i class="ic shard"></i>${save.relics}`; note(HEAD[tab]);
    const card = (o) => { const b = document.createElement("button"); b.type = "button"; b.dataset.id = o.id; b.className = o.on ? "on" : o.own ? "own" : o.can ? "can" : ""; b.innerHTML = `${o.pic}<span><b>${o.name}</b>${o.text ? `<em>${o.text}</em>` : ""}<small>${o.on ? o.using : o.own ? o.ready : o.cost}</small></span>`; b.onclick = o.act; w.appendChild(b); };
    const gear = (list, own, key, word) => list.forEach((k) => { const mine = save[own].includes(k.id); card({ id: k.id, name: k.name, text: k.text, pic: `<i style="background:${k.pic || TINT[k.id]}"></i>`, on: save[key] === k.id, own: mine, can: sv.coins >= k.price, using: word, ready: "Owned. Click to use", cost: `${k.price} coins`, act: () => { if (!take(k, own, key)) return note(`${k.name} needs ${k.price - sv.coins} more coins.`); camp(tab); if (!mine) note(`${k.name} is yours.`); } }); });
    if (tab === "weapons") gear(MV.WEAPONS, "weapons", "weapon", "In hand"); if (tab === "armour") gear(MV.ARMOUR, "armours", "armour", "Wearing"); if (tab === "cloaks") gear(A.SKINS.map((k) => Object.assign({ pic: `linear-gradient(${hex(k.glow)} 22%,${hex(k.cloak)} 22%)` }, k)), "owned", "skin", "Wearing");
    if (tab === "moves") MV.SKILLS.forEach((k) => { const mine = MV.has(k.id), next = MV.nextMove(); card({ id: k.id, name: k.name, text: k.text, pic: MV.icon(k.id), own: mine, can: next === k && save.relics >= k.relics, ready: coarse ? "Use its button in a fight" : k.say || `Press ${k.key}`, cost: `${k.relics} relics`, act: () => { if (mine) return note(`${k.name}: ${k.text}`); if (next !== k) { FW.audio.soft(); return note(`Unlock ${next.name} first.`); } if (save.relics < k.relics) { FW.audio.soft(); return note(`${k.name} needs ${k.relics - save.relics} more relics.`); } save.relics -= k.relics; save.moves.push(k.id); M.save(); FW.audio.forge(); MV.buttons(); camp(tab); hud(); note(`${k.name} unlocked!` + (coarse ? "" : ` Press ${k.key} in a fight.`)); } }); });
  }
  // Buys the thing if it is not owned yet, then puts it on. False when the purse is too light.
  function take(k, own, key) { const mine = save[own].includes(k.id); if (!mine) { if (sv.coins < k.price) { FW.audio.soft(); return false; } M.addCoins(-k.price); save[own].push(k.id); FW.audio.forge(); } else FW.audio.place(5); save[key] = k.id; save.falls = 0; S.hp = Math.min(HEARTS(), Math.max(S.hp, mine ? 0 : HEARTS())); S.hpShown = -1; dress(); M.save(); hud(); return true; }
  // Three knockdowns in a row: say plainly what would help, and offer it on the spot.
  function advise() {
    save.falls = 0; const list = MV.upgrades(), any = list.some((u) => u.mine || sv.coins >= u.item.price), w = $("u-list"); if (!list.length) return; FW.player.stop(); setMode("menu"); $("upgrade").hidden = false; w.innerHTML = "";
    $("u-text").textContent = MV.bite() < 1 ? `Your ${MV.weapon().name} is too weak for level ${LV}. You need the ${MV.need().name} or better.` : "The Hollow here hit hard. Better gear will turn this fight.";
    list.forEach((u) => { const k = u.item, can = u.mine || sv.coins >= k.price, b = document.createElement("button"); b.type = "button"; b.dataset.id = k.id; b.className = can ? "can" : ""; b.disabled = !can; b.innerHTML = `<i style="background:${TINT[k.id]}"></i><span><b>${k.name}</b><em>${k.text}</em><small>${u.mine ? "Yours. Put it on" : can ? `Buy for ${k.price} coins` : `${k.price} coins. You need ${k.price - sv.coins} more`}</small></span>`; b.onclick = () => { if (take(k, u.own, u.key)) { banner(k.name, "Now try again", 2.4); advised(); } }; w.appendChild(b); });
    $("u-how").textContent = any ? `You have ${sv.coins} coins.` : `You have ${sv.coins} coins. Crowned Hollow, jars and quick-fire rounds pay the most, and every level can be played again. This one will wait for you.`; $("u-map").hidden = list[0].mine || sv.coins >= list[0].item.price; M.save();
  }
  function advised() { $("upgrade").hidden = true; setMode("play"); hud(); }
  // The first time something new appears, one line on how to beat it.
  const MEET = { one: "New: the 1 throws from far away. Roll through its bolts and get close.", four: `New: the 4 hides behind a shield. ${coarse ? "Use Heavy strike" : "Right click"} to break it, or get behind it.`, nine: "New: the 9 steps behind you. When it vanishes, roll.", r1: "An iron crown means tougher, and worth twice the coins.", r2: "A golden crown! Hard to beat, and worth four times the coins.", r3: "A cursed crown. The hardest of all, worth six times the coins." };
  function meet(kind, rank) { save.met = save.met || {}; const k = MEET[kind] && !save.met[kind] ? kind : rank && !save.met["r" + rank] ? "r" + rank : null; if (!k || S.mode === "title") return; save.met[k] = 1; after(0.8, () => say(MEET[k], 5)); }
  const note = (t) => ($("shop-note").textContent = t);
  function pictures() { const w = $("m-pic"); w.innerHTML = ""; [["auto", "Auto"], ["720", "720p"], ["1080", "1080p"], ["1440", "1440p"], ["2160", "4K"]].forEach(([id, t]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.dataset.pic = id; b.className = G.quality.mode === id ? "on" : ""; b.onclick = () => { G.setMode(id); pictures(); remeasure(); }; w.appendChild(b); }); }
  function play() {
    FW.audio.start(); $("title").hidden = true; G.probe(12); const I = ISLES[save.stage], home = !save.stage, at = start(); S.safe = pl.safe = home; FW.player.teleport(at[0], at[1]); pl.face = Math.atan2(I.dir[0], I.dir[1]); cam.yaw = FW.player.gateYaw(); setMode("play"); S.court = home ? -1 : save.stage; S.seen = home ? {} : { [save.stage]: true }; S.hold = S.time + 2.6; hud(); banner(`Level ${LV}`, `<b>${TH.name}</b>${TH.line}`, 3.4);
    if (home && MV.bite() < 1) say(`The Hollow of level ${LV} wear armour. You need the ${MV.need().name} or better: ${sv.coins >= MV.need().price ? "buy it at the Shop here." : "earn coins on the levels below."}`, 12); else if (home) say((LV === 1 ? (coarse ? "Tap the ground to walk. " : "Click the ground to walk. ") : "") + "You are safe here and the clock waits. Cross the bridge when you are ready.", 9); after(30, () => $("keys").classList.add("gone"));
  }

  // ---- hammer ----
  function strike(kind, id) {
    if (kind === "cast") return MV.cast(id); const spin = kind === "sweep", big = kind === "heavy", burst0 = boon("wave"), wide = burst0 || spin, R0 = spin ? (burst0 ? 4.6 : 3.4) : wide ? 3.4 : big ? 1.9 : 1.5, off = wide ? 0 : 0.9, fx = pl.pos.x + Math.sin(pl.face) * off, fz = pl.pos.z + Math.cos(pl.face) * off, hit = (o) => o.live && Math.hypot(o.x - fx, o.z - fz) < R0; let any = false;
    if (OF.hit(fx, fz)) { shake(0.12); return; } if (wide) burst(v.set(fx, 0.3, fz), "#ff9a3d", 18, 7); if (burst0) shock(fx, fz, R0 + 0.4);
    const gone = (o, color) => { o.live = false; any = true; scene.remove(o.o); burst(v.set(o.x, 0.8, o.z), color, 24, 6); };
    // Every third swing in a row lands heavy, and sets off the weapon's own trick.
    let foe = false; S.combo = S.time - S.lastHit < 1.4 ? S.combo : 0; const third = kind === "light" && S.combo % 3 === 2, dmg = MV.dmg() * (big ? 2.4 : spin ? 1.3 : third ? 1.6 : 1); FO.list.slice().forEach((n) => { if (Math.hypot(n.x - fx, n.z - fz) < R0 + n.K.body * 0.5 && FO.hurt(n, dmg, pl.pos.x, pl.pos.z, big || spin || third)) { foe = any = true; burst(v.set(n.x, 1.1, n.z), big || third ? "#ffb04a" : "#fff3d0", big || third ? 22 : 9, big || third ? 8 : 5); } });
    if (foe && MV.bite() < 1 && S.time > (S.glance || 0)) { S.glance = S.time + 14; say(`Your ${MV.weapon().name} barely scratches them. Level ${LV} needs the ${MV.need().name} or better.`, 5); }
    if (foe) { if (kind === "light") S.combo++; S.lastHit = S.time; S.freeze = big ? 0.09 : third ? 0.075 : 0.04; if (big || third) { FW.audio.clang(); shake(big ? 0.4 : 0.28); } if (third) MV.special(); }
    ores.forEach((o) => { if (!hit(o)) return; gone(o, "#ff9a3d"); FW.audio.mine(); R.unblock(o.x, o.z, 0.35); R.settle(); if (QU.Q[o.i] && QU.Q[o.i].kind === "mine") ember(o); else coins(4); });
    urns.forEach((o) => { if (!hit(o)) return; gone(o, "#b98a5a"); R.unblock(o.x, o.z, 0.3); R.settle(); coins(3); FW.audio.coin(); if (S.hp < HEARTS()) { S.hp = Math.min(HEARTS(), S.hp + 1); burst(v.set(o.x, 1, o.z), "#ff5a6a", 16, 4); } });
    if (RU.away() && RU.hit(hit, big || third)) any = true;
    if (any) { FW.audio.hit(); shake(0.12); if (!foe) M.save(); hud(); }
  }
  // Health is only ever about the fight. Nothing owned is lost, and wrong answers never touch it.
  function shock(x, z, r) { const m = new T.Mesh(new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(4, 1.5, 0.35), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, 0.25, z); m.layers.set(1); scene.add(m); tween(0.32, (t) => { m.scale.setScalar(0.4 + (r - 0.4) * Math.sqrt(t)); m.material.opacity = 1 - t * t; }, () => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
  function hurt(d) { if (S.safe) return; S.heal = 5; S.combo = 0; if (S.hp <= 0) return; S.hp -= d * (1 - MV.armour().def); if (S.hp < 0.05) S.hp = 0; $("hurt").style.opacity = 1; S.red = 1; shake(0.25); hud(); if (S.hp <= 0) fallen(); else if (!save.stage && S.hp <= 2 && !S.told) { S.told = true; say("Badly hurt? Go back over the bridge. The safe zone heals you.", 5); } }
  function fallen() {
    save.falls = (save.falls || 0) + 1; pl.down = true; FW.player.stop(); setMode("cut"); const p = pl.pos.clone(); S.shot = { eye: new T.Vector3(p.x + 5, 7, p.z + 7), look: new T.Vector3(p.x, 0.8, p.z), fov: 34 }; banner("Knocked down", "You keep everything. Get up!", 2); FW.audio.slam(); QU.reset(QU.Q[save.stage]); if (save.stage === 4) FW.boss.reset();
    after(1.9, () => { const a = start(); FW.player.teleport(a[0], a[1]); pl.down = false; pl.shield = 2.5; S.hp = HEARTS(); burst(v.copy(pl.pos).setY(1), "#ffb04a", 40, 6); if (S.mode === "cut") setMode("play"); hud(); if (save.falls >= 3) advise(); });
  }
  const entrance = (i) => { const I = ISLES[i], p = i ? ISLES[i - 1].dir : [1, 0]; return R.nearest(I.x - p[0] * (I.r - 3), I.z - p[1] * (I.r - 3), 8); };
  const start = () => (save.stage ? entrance(save.stage) : R.nearest(R.HOME.x + 0.6, 0.4, 5));      // a new level begins in the safe zone
  function lit(i) { const Q = rifts[i]; S.ready = true; if (FEET.includes(Q.kind)) { $("tip").hidden = true; sayT = 0; after(0.6, () => { Q.started = true; OF.begin(Q, { exam: !!Q.D.exam, due: M.isDue(Q.rift.heuristic), done: (res) => opened(Q, res) }); }); } else { Q.an.lit.visible = true; burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 40, 6); say("The anvil is lit. Click it to open the question.", 5); } FW.audio.clang(); shake(0.2); hud(); }
  function ember(o) {
    if (o.i !== save.stage || rifts[o.i].started || S.embers >= NEED) return; const n = ++S.embers, Q = rifts[o.i], m = new T.Mesh(sparkMesh.geometry, new T.MeshBasicMaterial({ color: new T.Color(6, 2.2, 0.4) })), x = o.x, z = o.z; scene.add(m); m.scale.setScalar(0.24);
    tween(0.9, (t) => { m.position.set(x + (Q.at.x - x) * t, 0.8 + Math.sin(t * Math.PI) * 2.4 + t * 0.5, z + (Q.at.z - z) * t); m.rotation.set(t * 7, t * 5, 0); }, () => { scene.remove(m); burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 14, 4); if (n === NEED) QU.win(QU.Q[o.i]); }); if (n === 2 && FO.count(o.i) === 0) after(0.8, () => { if (S.ready || save.stage !== o.i) return; for (let k = 0; k <= Math.min(2, power(o.i) >> 1); k++) { const p = R.nearest(x + 1 + k, z + 1, 5); if (p) FO.spawn(k === 2 ? "seven" : "zero", p[0], p[1], o.i, power(o.i)); } if (LV === 1) say("A Hollow! Click it to strike. Press Roll when it rears back.", 5); });
  }
  function key(e) {
    if (S.mode === "rush") return RU.key(e);     if (S.mode === "forge") return FW.forge.keydown(e); if (e.code === "Escape" || (e.code === "KeyB" && S.mode === "menu")) { if (S.mode === "menu") { menu(false); return true; } if (S.mode === "play") { menu(true); return true; } }
    if (FW.ask.reading() && (e.code === "Enter" || e.code === "Space")) { if (!e.repeat) FW.ask.dock(); return true; } if (S.mode === "play" && !e.repeat) { if (e.code === "KeyF") { const u = usable().filter((q) => q.attack).map((q) => [Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z), q]).sort((a, b) => a[0] - b[0])[0]; if (u && u[0] < 4) FW.player.engage(u[1]); else FW.player.swing(); return true; } if (e.code === "KeyB") { menu(true); return true; } const k = MV.SKILLS.find((q) => e.code === "Key" + q.key); if (k) { skill(k.id); return true; } if (e.code === "KeyE") { if (S.safe && Math.hypot(R.HOME.stall[0] - pl.pos.x, R.HOME.stall[1] - pl.pos.z) < 4) { menu(true); return true; } if (OF.run()) { OF.confirm(); return true; } const Q = rifts[save.stage]; if (Q && Math.hypot(Q.at.x - pl.pos.x, Q.at.z - pl.pos.z) < 4) useAnvil(Q); return true; } } return false;
  }

  // ---- every frame ----
  let wardUp = null; const bubble = () => { const m = new T.Mesh(new T.SphereGeometry(1.3, 32, 24), G.fxMat("uniform vec3 uMid; void main(){ vec3 n=normalize(vWp-uMid), e3=normalize(cameraPosition-vWp); if(dot(n,e3)<0.) discard; float e=pow(1.-dot(n,e3),3.); gl_FragColor=vec4(vec3(1.5,1.,.3)*(.02+.75*e),1.); }", { uMid: { value: new T.Vector3() } })); m.layers.set(1); scene.add(m); return m; };
  // The safe zone, and the powers that show on the smith.
  function haven(dt) {
    const safe = R.safe(pl.pos.x, pl.pos.z) || RU.away(); if (safe !== S.safe && RU.away()) { S.safe = pl.safe = true; } else if (safe !== S.safe) { S.safe = pl.safe = safe; hud(); if (safe) say("Safe zone. Nothing can hurt you here, and your health refills.", 3.5); else if (!save.stage && LV === 1 && !S.ready && !S.embers) say(coarse ? "Tap a glowing crystal to break it." : "Click a glowing crystal to break it.", 8); }
    if (safe && S.hp < HEARTS() && (S.mend = (S.mend || 0) - dt) <= 0) { S.mend = 0.25; S.hp = Math.min(HEARTS(), S.hp + 0.5); burst(v.copy(pl.pos).setY(0.4), "#4dffb0", 8, 4); hud(); }
    if (gainT > 0 && (gainT -= dt) <= 0) $("h-gain").hidden = true;
    const on = boon("ward"), up = on && S.ward <= 0; if (on || wardUp) { wardUp = wardUp || bubble(); wardUp.visible = up; wardUp.position.set(pl.pos.x, 1.05, pl.pos.z); wardUp.material.uniforms.uMid.value.copy(wardUp.position); const n = up || !on ? 0 : Math.ceil(S.ward); if (S.wardShown !== n) { S.wardShown = n; const e = document.querySelector('[data-boon="ward"]'); if (e) { e.classList.toggle("wait", n > 0); e.querySelector("i").textContent = n || "⛨"; } } }
    if (boon("swift") && Math.hypot(pl.vel.x, pl.vel.z) > 7 && pl.roll <= 0 && Math.random() < dt * 24) burst(v.copy(pl.pos).setY(0.12), "#ffb04a", 2, 2);
  }
  function world(dt) {
    ores.forEach((o) => { if (o.live) o.o.rotation.y += dt * 0.15; }); S.ward -= dt; if (S.mode === "play") haven(dt); if (S.mode === "play" && !OF.run() && !S.safe) { save.clock += dt; const c = clock(save.clock); if (c !== S.clockShown) $("h-time").textContent = S.clockShown = c; } const b = FW.boss.B.state; FW.audio.mood(["waking", "hold", "wave", "ask", "blow"].includes(b) ? "boss" : FO.list.some((n) => n.seen) ? "fight" : "calm", S.mode === "forge" || !!OF.run()); FO.update(dt, pl, S.mode === "play");
    if (S.red > 0) { S.red = Math.max(0, S.red - dt * 1.8); $("hurt").style.opacity = S.red.toFixed(2); } if (S.mode === "play" && S.hp < HEARTS() && (S.heal -= dt) <= 0) { S.heal = 2.5; S.hp = Math.min(HEARTS(), S.hp + 1); hud(); } MV.update(dt);
    const court = R.isleAt(pl.pos.x, pl.pos.z); if (S.mode === "play" && court >= 0 && court !== S.court) { S.court = court; if (!S.seen) S.seen = {}; if (!S.seen[court]) { S.seen[court] = true; cam.auto = 3; }     /* the view turns to face a gate once, never again on its own */ if (court < save.stage || court === 4 || COURTS[court].act === "mine") banner(COURTS[court].name, court < 4 ? `Gate ${court + 1} of 4` : "", 2.8); } QU.update(dt, S.mode === "play", court);
    if (save.stage === 4 && S.mode === "play" && court === 4 && S.time > S.hold && pl.pos.z < ISLES[4].z + ISLES[4].r - 2.5) FW.boss.wake(); FW.boss.update(dt, pl);
    const Q = rifts[save.stage], on = Q && (S.mode === "play" || S.mode === "title") && (Q.boss ? FW.boss.B.state === "ask" : S.ready && !FEET.includes(Q.kind)); beam.visible = !!on; if (on) { beam.position.set(Q.at.x, 9, Q.at.z); }
    if (markT > 0) { markT -= dt * 1.6; marker.visible = markT > 0; const k = 0.55 + (1 - markT) * 0.35; marker.scale.set(k, 1, k); marker.material.opacity = Math.max(0, markT); }
  }
  const cEye = new T.Vector3(-18, 8, 11), cLook = new T.Vector3(8, 3, -1), cv = { shift: 0, side: 0, fov: 38, focus: 29, range: 12, dim: 0 }; let camFov = 0;
  function moveCamera(dt) {
    let q, k = 5; if (S.mode === "title") { const a = S.time * 0.07; q = { eye: new T.Vector3(-18 + Math.sin(a) * 1.5, 8 + Math.sin(a * 0.7) * 0.6, 9 + Math.cos(a) * 2), look: new T.Vector3(8, 3, -1), fov: 38, range: 12 }; k = 1.6; } else if (S.mode === "forge") q = FW.forge.view(); else if ((S.mode === "cut" || S.mode === "boon" || S.mode === "end" || S.mode === "rush") && S.shot) { q = S.shot; k = 2.6; } else { q = FW.player.follow(dt); k = S.back > 0 ? 5 : 40; const run = QU.run(); q.shift = run ? -Math.min(innerHeight * 0.17, ($("rune").offsetHeight + FW.ask.top()) / 2) : 0; q.sideways = run ? -FW.ask.side() / 2 : 0; }
    if (S.mode === "forge" || S.mode === "cut" || S.mode === "boon" || S.mode === "end" || S.mode === "title" || S.mode === "rush") S.back = 0.9; else S.back -= dt;
    const f = 1 - Math.exp(-dt * k), tall = innerWidth < innerHeight; cEye.lerp(q.eye, f); cLook.lerp(q.look, f); const F = q.fov ? (tall && S.mode !== "forge" ? q.fov * 1.35 : q.fov) : 28, d = q.focus || q.eye.distanceTo(q.look); cv.shift += ((q.shift || 0) - cv.shift) * f; cv.side += ((q.sideways || 0) - cv.side) * f; cv.fov += (F - cv.fov) * f; cv.focus += (d - cv.focus) * f; cv.range += ((q.range || Math.max(9, d * 0.5)) - cv.range) * f; cv.dim += ((q.dim || 0) - cv.dim) * f;
    camera.position.copy(cEye); if (shakeV > 0) { shakeV = Math.max(0, shakeV - dt * 1.4); camera.position.x += (Math.random() - 0.5) * shakeV * 0.4; camera.position.y += (Math.random() - 0.5) * shakeV * 0.4; } if (Math.abs(camFov - cv.fov) > 0.01) { camera.fov = camFov = cv.fov; camera.updateProjectionMatrix(); }
    // During play, anything that stands between the lens and the nearest visible floor is only in the way: start drawing behind it.
    const half = (camera.fov * Math.PI) / 360 * (1 + 2 * Math.abs(cv.shift) / innerHeight), near = S.mode === "play" && S.time > S.hold - 1.4 ? Math.max(0.6, 0.86 * cv.focus * Math.sin(cam.pitch) / Math.sin(cam.pitch + half) * Math.cos(half)) : 0.6; if (Math.abs(near - camera.near) > 0.05) { camera.near += (near - camera.near) * (near < camera.near ? 1 : 0.2); camera.updateProjectionMatrix(); }
    camera.lookAt(cLook); if (Math.abs(cv.shift) > 0.5 || Math.abs(cv.side) > 0.5) camera.setViewOffset(innerWidth, innerHeight, cv.side, cv.shift, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); camera.updateMatrixWorld();
    G.U.uHero.value.copy(S.mode === "play" || S.mode === "menu" ? pl.pos : cLook).setY(S.mode === "forge" ? cLook.y - 1 : 0); G.U.uFade.value = S.mode === "play" || S.mode === "menu" || S.mode === "forge" ? 1 : 0;
  }
  const pin = (e, x, y, z, base) => { v.set(x, y, z).project(camera); e.style.transform = `translate(-50%,${base}) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`; return v.z < 1; };
  // Like pin, but the label stops at the screen edge, so an answer is never hidden.
  const pinIn = (e, x, y, z, top, left) => { v.set(x, y, z).project(camera); const px = Math.max(34 + (left || 0), Math.min(innerWidth - 34, ((v.x + 1) / 2) * innerWidth)), py = Math.max(top, Math.min(innerHeight - (px > innerWidth - 190 ? 128 : 26), ((1 - v.y) / 2) * innerHeight)); e.style.transform = `translate(-50%,-50%) translate(${px}px,${py}px)`; return [px, py]; };
  function moveTags() {
    if (S.mode !== "play") return; tags.forEach((t) => { const p = t.obj.position, near = t.rel ? t.rel.live && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 14 : Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 8.5 && (t.i === save.stage || t.i < 0); t.e.hidden = !near; if (near) pin(t.e, p.x, t.up, p.z, "-100%"); });
    // One arrow always points at the next thing to do.
    const Q = rifts[save.stage], b = FW.boss.B.state; let a = null, h = 2.4; if (RU.away()) { if (!RU.left()) { a = RU.exit(); h = 4; } } else if (Q && Q.boss) { if (b === "ask" || b === "asleep") a = Q.at; else if (b === "wave") { const n = FO.list.map((n) => [Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z), n]).sort((p, q) => p[0] - q[0])[0]; if (n && n[0] > 9) { a = n[1]; h = n[1].K.tall + 0.6; } } } else if (Q) { if (S.ready) a = FEET.includes(Q.kind) ? null : Q.at; else if (Q.D.act !== "mine") { a = S.court === save.stage ? QU.target(QU.Q[save.stage]) : { x: ISLES[save.stage].x, z: ISLES[save.stage].z }; if (a && a.h) h = a.h; } else { let bd = 1e9; ores.forEach((o) => { if (o.live && o.i === save.stage) { const d = Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z); if (d < bd) { bd = d; a = o; } } }); h = 2; } }
    // A teal pointer always knows where this court's relic is.
    const L = !RU.away() && QU.relics.find((r) => r.live && r.i === Math.max(0, S.court)), t = $("aim2"); t.hidden = !L; if (L) { v.set(L.x, 2, L.z).project(camera); const x = ((v.x + 1) / 2) * innerWidth, y = ((1 - v.y) / 2) * innerHeight, out = x < 24 || x > innerWidth - 24 || y < 100 || y > innerHeight - 90; t.hidden = !out; if (out) t.style.transform = `translate(-50%,-50%) translate(${Math.max(26, Math.min(innerWidth - 26, x))}px,${Math.max(112, Math.min(innerHeight - 100, y))}px) scale(${1 + Math.sin(S.time * 4) * 0.15})`; }
    const e = $("aim"); e.hidden = !a; if (a) { v.set(a.x, h, a.z).project(camera); const m = 34, x = Math.max(m, Math.min(innerWidth - m, ((v.x + 1) / 2) * innerWidth)), y = Math.max(110, Math.min(innerHeight - 90, ((1 - v.y) / 2) * innerHeight)); e.style.transform = `translate(-50%,-100%) translate(${x}px,${y + Math.sin(S.time * 4) * 4}px)`; }
  }
  let hoverT = 0; function cursor(dt) { if (S.mode !== "play" || (hoverT -= dt) > 0) return; hoverT = 0.12; const h = FW.player.hover(); if (h && h[2] === "mouse") document.body.classList.toggle("hot", !!pick(h[0], h[1])); }
  const realmApi = { caw: () => FW.audio.caw(), thunder: () => after(1.2, () => FW.audio.thunder()) };
  function tick(dt) {
    if (S.freeze > 0) { S.freeze -= dt; dt *= 0.12; }      // a beat of stillness when the hammer lands
    S.time += dt; G.U.uTime.value = S.time;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    for (let i = timers.length - 1; i >= 0; i--) { const w = timers[i]; if ((w.t -= dt) <= 0) { timers.splice(i, 1); w.fn(); } }
    if (sayT > 0 && S.mode === "play" && (sayT -= dt) <= 0) $("tip").hidden = true; $("tip").style.visibility = S.mode === "play" ? "" : "hidden"; if (banT > 0 && (banT -= dt) <= 0) $("banner").hidden = true;
    if (S.mode !== "menu") { FW.player.update(dt, hero, S.mode === "play"); world(dt); RU.update(dt); } updateSparks(dt); moveCamera(dt); R.update(dt, S.time, S.mode === "title" ? v.set(4, 0, 0).clone() : pl.pos, camera, realmApi); FW.ask.update(dt); FW.forge.update(dt); moveTags(); cursor(dt);
  }
  const render = () => G.render(cv.focus, cv.range, cv.dim);
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); G.fit(); }

  let fps = 60;
  function boot() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(28, 1, 0.6, 700);
    try { renderer = G.init($("view"), scene, camera); } catch (e) { console.warn(e.message); $("title").hidden = true; $("nogl").hidden = false; return; }
    R.build(scene); initSparks(); QU.init({ scene, spot, roomy, power, burst, say, banner, tween, after, shake, hud, lit, ready: () => S.time > S.hold, anvil: (i) => ({ x: rifts[i].at.x, z: rifts[i].at.z, face: Math.atan2(-ISLES[i].dir[0], -ISLES[i].dir[1]) }), pin, pinIn, clearOf: (x, z, d) => [...ores, ...urns, ...QU.relics].every((o) => !o.live || Math.hypot(o.x - x, o.z - z) > d), stage: () => save.stage, started: (i) => rifts[i].started, found: (i) => { FOUND.push(i); save.relics++; const n = coins(15), k = MV.nextMove(); xp(5); M.save(); say(`Lost relic! +${n} coins. ` + (!k ? "" : save.relics >= k.relics ? `You can unlock ${k.name} in Camp${coarse ? "" : " (press B)"}.` : `${k.relics - save.relics} more to unlock ${k.name}.`), 4.5); } }); populate(); dress();
    beam = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 18, 16, 1, true), G.fxMat("void main(){ float a=pow(1.-vUv.y,2.2)*(.7+.3*sin(uTime*2.5+vUv.x*18.)); gl_FragColor=vec4(vec3(1.3,.55,.14)*a*.13,1.); }")); beam.layers.set(1); scene.add(beam);
    marker = new T.Mesh(new T.RingGeometry(0.62, 0.72, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); marker.layers.set(1); marker.visible = false; scene.add(marker);
    FW.boss.init(scene, { tide: LV, power: power(4), tween, after, shake, burst, banner, hud, playing: () => S.mode === "play", won: bossWon, dodged: () => { burst(v.copy(pl.pos).setY(1), "#46e6dc", 14, 5); FW.audio.tick(); },
      cine: (sec) => { FW.player.stop(); setMode("cut"); const h = FW.boss.home(); S.shot = { eye: new T.Vector3(h.x - 8, 4.5, h.z + 27 + (TH.boss.far || 0)), look: new T.Vector3(h.x, 5.5 + (TH.boss.far || 0) * 0.25, h.z), fov: 40 }; after(sec, () => { if (S.mode === "cut") setMode("play"); }); }, resume: () => { if (S.mode === "play") openRift(rifts[4]); },
      shot: (e, l, fov) => { setMode("cut"); S.shot = { eye: new T.Vector3(...e), look: new T.Vector3(...l), fov, range: 40 }; }, free: () => { if (S.mode === "cut") setMode("play"); S.hp = HEARTS(); pl.shield = 2; hud(); }, size: (k) => hero.o.scale.setScalar(k), pose: (sec) => { FW.player.act("cast", sec); }, blow: (sec) => FW.player.act("heavy", sec) });
    FO.init(scene, camera, { level: LV, met: meet, burst, sound: (k) => FW.audio[k](), slam: (n) => { FW.audio.slam(); shake(0.4); burst(v.set(n.x, 0.2, n.z), "#ff5a4a", 34, 8); }, died: (n) => { FW.audio.coin(); coins(n.coins); if (n.rank > 1) say(`${n.Rk.name} Hollow beaten: ${n.Rk.pay} times the coins!`, 2.4); if (boon("heart") && S.hp > 0 && S.hp < HEARTS()) { S.hp = Math.min(HEARTS(), S.hp + 0.5); burst(v.copy(pl.pos).setY(1.2), "#ff4a5e", 16, 4); } xp(n.xp); } });
    FW.forge.init(scene, camera, { tween, after, left: () => setMode("play") });
    MV.init({ scene, save, level: LV, coins: () => sv.coins, burst, shake, say, use: skill }); RU.init({ scene, save, coarse, roomy, burst, say, banner, tween, after, shake, hud, coins, keep: () => M.save(), mode: setMode, shot: (e, l, fov) => (S.shot = { eye: new T.Vector3(...e), look: new T.Vector3(...l), fov, range: 40 }), playing: () => S.mode === "play" }); $("qf-start").onclick = RU.begin; MV.buttons(); S.hp = HEARTS(); FW.player.bindInput($("view"), { key, press, tap, heavy, heavyNow: () => MV.use("heavy"), speed: () => MV.weapon().speed, fighting: () => S.time - S.lastHit < 0.8 || pl.swing > 0, ground, strike, boon, hurt, trail: () => burst(v.copy(pl.pos).setY(0.4 + Math.random() * 0.9), "#7fd6ff", 6, 2.4), playing: () => S.mode === "play", step: () => { FW.audio.step(); burst(v.copy(pl.pos).setY(0.06), "#4a6a78", 2, 1.6); }, ward: () => { if (!boon("ward") || S.ward > 0) return false; S.ward = SHIELD; burst(v.copy(pl.pos).setY(1), "#ffd98a", 30, 6); FW.audio.clang(); return true; } });
    addEventListener("resize", resize); resize();
    $("go").onclick = () => enter(); $("name").onkeydown = (e) => { if (e.key === "Enter") enter(); }; castle(); $("b-menu").onclick = () => menu(true); document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => camp(b.dataset.tab))); pictures(); $("m-close").onclick = () => menu(false); $("u-go").onclick = advised; $("u-map").onclick = () => { M.save(); again(false); }; $("m-map").onclick = () => { M.save(); again(false); }; $("m-sound").onclick = () => { $("m-sound").textContent = "Sound: " + (FW.audio.toggle() ? "on" : "off"); }; $("e-go").onclick = () => again(LV < FLOORS.length); $("e-again").onclick = replay; $("e-map").onclick = () => again(false); addEventListener("pagehide", () => S.mode !== "title" && S.mode !== "end" && M.save());
    $("go").textContent = save.stage || LV > 1 ? "Continue" : "Enter"; document.body.dataset.mode = "title"; document.body.dataset.theme = TH.id;
    G.compile(); G.probe(18); let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const ms = now - last; last = now; if (FW.manual) return; if (G.probed(ms)) return; if (ms > 0 && ms < 500) fps += (1000 / ms - fps) * 0.05; tick(Math.min(0.05, ms / 1000)); if (!document.hidden && S.time > 1) G.pace(ms); render(); }; requestAnimationFrame(loop);
    FW.test = { S, save, rifts, ores, foes: FO, quests: QU, urns, COURTS, LV, tick, render, camera, scene, info: () => G.info(), openRift, strike, bossWon: (res) => { S.boss = res; bossWon(); } };       // used by tests/play.js
    if (M.get("fractura.go")) { M.put("fractura.go", ""); play(); }
  }
  boot();
})(window);

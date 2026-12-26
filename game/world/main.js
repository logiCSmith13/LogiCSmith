/* FRACTURA 3D — the game loop: courts, embers, gates, rewards, the boss, levels, menus.
   One page load is one floor of the castle (themes.js). save.tide is that floor: 1 at the bottom, FW.THEMES.length at the top. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, M = g.FracturaMastery, C = g.FracturaComparison, R = FW.realm, A = FW.actors, G = FW.gfx, { ISLES } = R, { pl, cam } = FW.player;
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = matchMedia("(pointer: coarse)").matches;

  const TH = FW.theme, FLOORS = FW.THEMES, LV = FW.level, GRADE = FW.GRADES[FW.grade].lv, BOARD = (n, g) => ((g || FW.grade) === 4 ? n : `p${g || FW.grade}-${n}`);      // each school level has its own topics, number sizes and best times
  // Powers from the gates. They last for this level only. Each one must be big enough to feel, and must show on screen while it works.
  const BOONS = [
    { id: "wave", name: "Ember Wave", text: "Every swing hits all enemies around you.", sign: "✹" }, { id: "step", name: "Stormstep", text: "Roll 2× as far and 2× as often.", sign: "↯" },
    { id: "ward", name: "Aegis", text: "Blocks 1 hit. Ready again in 8 seconds.", sign: "⛨" }, { id: "gold", name: "Golden Touch", text: "Earn 2× coins.", sign: "❂" },
    { id: "swift", name: "Swift Boots", text: "Run 45% faster.", sign: "➶" }, { id: "heart", name: "Ember Heart", text: "Every enemy you beat heals you a little.", sign: "♥" },
  ], SHIELD = 8;
  // Higher levels pay more, so climbing always beats repeating an easy level.
  const PAY = [1, 1.5, 2].concat(Array.from({ length: 16 }, (_, k) => k + 3));
  const NEED = 3, FEET = g.FracturaTrials.ON_FOOT, MV = FW.moves, OF = FW.onfoot;
  const sv = M.state(); sv.isle1 = Object.assign({ tide: 1, stage: 0, shards: [], skin: "ember", owned: ["ember"], frame: "f-iron", frames: ["f-iron"], clean: 0, boons: [], streak: 0, moves: [], weapon: "hammer", weapons: ["hammer"], armour: "cloth", armours: ["cloth"] }, sv.isle1); const save = sv.isle1;
  // A save from another version may name gear this one does not have. Swap it for the starter piece so the game always opens.
  [[FW.moves.WEAPONS, "weapon", "weapons", "hammer"], [FW.moves.ARMOUR, "armour", "armours", "cloth"], [FW.actors.SKINS, "skin", "owned", "ember"], [FW.me.FRAMES, "frame", "frames", "f-iron"]].forEach(([list, now, own, first]) => { const known = (id) => list.some((k) => k.id === id); save[own] = [...new Set(Array.isArray(save[own]) ? save[own] : [])].filter(known); if (!save[own].includes(first)) save[own].unshift(first); if (!known(save[now])) save[now] = first; });
  save.shards = save.shards || []; if (save.relics === undefined) save.relics = save.shards.length + (save.tide - 1) * 4;      // older saves keep every relic they could have found
  if (!save.top) Object.assign(save, { top: 1, tide: 1, stage: 0, shards: [], boons: [], clean: 0 });      // saves from before the castle start at the bottom, with all their gear
  save.told = save.told || []; save.clock = save.clock || 0; save.slips = save.slips || 0; save.runs = save.runs || {};
  // The bounty: one cleared level, more often a high one, pays better than the highest one, until it is played. So going back is worth it, and nobody repeats the same level all day.
  const cleared = (c) => ((c || save).told || []).filter((n) => Number.isInteger(n) && n > 0 && n <= FLOORS.length), payOf = (n, c) => (n === (c || save).bounty && cleared(c).includes(n) ? Math.max(...cleared(c).map((k) => PAY[k - 1])) * 1.5 : PAY[n - 1]), RATE = payOf(LV) || 1;
  // Every relic can be taken once, ever: save.found lists the courts done on each level. Older saves are worked out from the relics they earned.
  if (!save.found) {
    const OLD = { sweep: 3, fire: 8, chain: 14, swords: 20 }, F = (save.found = {}), all = Math.min(20, save.relics + save.moves.reduce((t, m) => t + (OLD[m] || 0), 0)); let left = all; for (let n = 1; n <= FLOORS.length; n++) { F[n] = ((n === save.tide ? save.shards : (save.runs[n] || {}).shards) || []).slice(); left -= F[n].length; }
    for (let n = 1; n < save.top; n++) for (let c = 0; c < 4; c++) if (left > 0 && !F[n].includes(c)) { F[n].push(c); left--; } save.relics = Math.max(0, all - save.moves.reduce((t, m) => t + (FW.moves.SKILLS.find((k) => k.id === m) || { relics: 0 }).relics, 0));
  }
  // A floor that opens after somebody has already finished the castle is waiting for them, not locked again.
  save.top = Math.min(FLOORS.length, Math.max(save.top, ...save.told.filter((n) => Number.isInteger(n)).map((n) => n + 1)));
  delete save.shards; save.tide = LV; save.boons = [...new Set(save.boons.map((b) => (b === "luck" ? "heart" : b)))]; const FOUND = (save.found[LV] = save.found[LV] || []);
  
  // Four gates and a boss. Each court pairs something to DO with something to WORK OUT. The plan is drawn once per visit and saved, so a reload never changes it.
  if (!Array.isArray(save.plan) || save.plan.length !== 4 || !save.plan.every((q) => Array.isArray(q) && FW.kinds.includes(q[1]))) { save.plan = FW.draw(save, LV); M.save(); }
  if (FW.guards(99).includes(save.guard)) TH.boss.ask = save.guard;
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
  function levelUp() { const n = M.level(sv.xp); S.hp = HEARTS(); const c = coins(20); banner(`★ ${n}`, `+2 Power, +${c} coins, full health`, 3); FW.audio.level(); for (let i = 0; i < 3; i++) burst(v.copy(pl.pos).setY(0.5 + i * 0.7), "#ffd27a", 30, 7); hud(); }
  const xp = (n) => { if (M.addXp(n)) levelUp(); else hud(); };
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  // ---- words on screen ----
  let sayT = 0, banT = 0; function say(t, sec) { $("tip").hidden = false; $("tip").textContent = t; sayT = sec || 4; }
  function banner(big, small, sec) { $("banner").hidden = false; $("banner").innerHTML = `<b>${big}</b><span>${small || ""}</span>`; $("banner").classList.remove("in"); void $("banner").offsetWidth; $("banner").classList.add("in"); banT = sec || 3.2; }
  function goal() {
    const s = save.stage, b = FW.boss.B; if (S.mode === "end") return ["", ""]; if (RU.away()) return ["Treasure room", RU.left() ? `Crack open ${RU.left()} more` : "Step into the light to leave"]; if (S.safe) return ["Safe zone", s ? "Your health refills here" : "Cross the bridge"]; if (s < 4) return !S.ready ? (QU.Q[s] ? QU.text(QU.Q[s], S.embers, NEED) : ["", ""]) : ["Open the gate", FEET.includes(rifts[s].kind) ? ({ smash: "Smash the right jars", pen: "Walk out the garden" }[rifts[s].kind] || "Stand on the right stones") : "Solve the question at the anvil"];
    const left = FO.count(4), ask = FW.boss.ASK[b.part]; return { asleep: [TH.boss.name, "Walk in"], waking: [TH.boss.name, ""], hold: b.outside ? ["Go back to the arena", `Wave ${b.part + 1} starts again`] : ["Get ready", ""], wave: [`Wave ${b.part + 1} of 3`, left ? `${left} left` : "", b.left ? 1 - left / b.left : 0], ask: [`Part ${b.part + 1} of 3`, ask], blow: ["", ""], dying: ["", ""], dead: [`${TH.boss.name} is beaten`, ""] }[b.state];
  }
  function hud() { $("h-coin").textContent = sv.coins; $("h-shard").textContent = save.relics; $("b-menu").classList.toggle("ready", MV.canSpend()); const [a, b, f] = goal(); $("goal-k").textContent = a; $("goal-t").textContent = b; $("goal-bar").hidden = f === undefined || f === null; $("goal-bar").style.setProperty("--f", f || 0); FW.me.show(S.hp, HEARTS(), sv.xp); $("h-boons").innerHTML = save.boons.map((id) => { const x = BOONS.find((q) => q.id === id); return x ? `<span data-boon="${id}" title="${x.name}: ${x.text}"><i>${x.sign}</i><small>${x.name}</small></span>` : ""; }).join(""); S.wardShown = null; }

  // ---- filling the courts ----
  const put = (o, x, z, face) => { o.position.set(x, 0, z); if (face !== undefined) o.rotation.y = face; scene.add(o); return o; };
  function tag(obj, up, html, i, rel) { const e = document.createElement("div"); e.className = "say3d" + (rel ? " relic" : ""); e.innerHTML = html; e.hidden = true; $("labels").appendChild(e); tags.push({ e, obj, up, i, rel }); }
  const spots = [], power = (i) => Math.min(16, i + (LV - 1) * 2);
  function spot(i, n, gap, rMax) { const I = ISLES[i]; for (let t = 0; t < 400; t++) { const a = FW.hash(t, n, I.x + I.z) * 6.283, d = 1.8 + FW.hash(t, n + 50, I.z) * (rMax || I.r - 3.6), x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (R.canWalk(x, z) && R.canWalk(x + 0.9, z) && R.canWalk(x - 0.9, z) && R.canWalk(x, z + 0.9) && R.canWalk(x, z - 0.9) && spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > Math.max(gap, s[2])) && [...ores, ...urns].every((o) => !o.live || Math.hypot(o.x - x, o.z - z) > 1.5)) { spots.push([x, z, Math.min(gap, 1.9)]); return [x, z]; } } return null; }
  const roomy = (x, z) => { if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => R.canWalk(x + a, z + b)) || !spots.every((s) => Math.hypot(s[0] - x, s[1] - z) > s[2])) return false; spots.push([x, z, 1.9]); return true; };
  // Numbers grow with the castle: of three questions, levels 1 and 2 ask the one with the smallest numbers, 3 and 4 the middle one, later levels the largest.
  const load = (r) => (r.working.join(" ").match(/\d+/g) || []).reduce((s, n) => s + +n, 0), fit = (make) => [make(), make(), make()].sort((a, b) => load(a) - load(b))[LV < 3 ? 0 : LV < 5 ? 1 : 2];
  function populate() {
    R.settle();
    ISLES.forEach((I, i) => {
      const D = COURTS[i], [dx, dz] = I.dir, k = D.boss ? -9 : 3.4, at = new T.Vector3(I.x + dx * k, 0, I.z + dz * k), face = Math.atan2(-dx, -dz), an = A.anvil(); put(an.o, at.x, at.z, face); R.block(at.x, at.z, 0.9); an.lit.visible = !!D.boss;
      const kind = D.ask === "model" ? null : D.ask, rift = fit(() => (kind ? TR.generate(kind, GRADE(kind)) : C.generate(D.boss ? "trio" : TH.ask, GRADE("model"), { pair: D.kind, boss: TH.boss.name, skip: save.casts }))); if (rift.cast) save.casts = (save.casts || []).concat(rift.cast).slice(-8);
      rifts.push({ i, D, kind, rift, an, at, dir: I.dir, started: false, boss: !!D.boss }); spots.push([at.x, at.z, 2.8]);
      if (!D.boss) [1, -1].forEach((s, n) => { const x = I.x + dx * 6 - dz * s * -5, z = I.z + dz * 6 + dx * s * -5, o = put(A.keeper(D.kind, !n), x, z, face); R.block(x, z, 0.8); spots.push([x, z, 1.9]); if (!D.exam && !kind) { const r = rift.rows; tag(o, { tower: n ? 3.2 : 4.6, golem: n ? 2.8 : 3.7, chest: 2.1 }[D.kind], n ? `<b>${r[1].game}</b>` : `<b>${r[0].game}</b>`, i); } });
    });
    R.settle();
    ISLES.forEach((I, i) => {
      if (i === 4) return; const D = COURTS[i]; if (i < save.stage) { R.openCauseway(i, scene); R.portals[i].open = 1; }
      if (!FOUND.includes(i)) { const p = spot(i, 5, 3.4) || spot(i, 6, 2.2); if (p) QU.relic(i, p[0], p[1]); } if (i < save.stage) return;
      QU.add(i, D.act); for (let n = 0; n < (D.act === "mine" ? 4 : 1); n++) { const p = spot(i, n, 1.9); if (p) { ores.push({ i, o: put(A.ore(), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.35); } }
      for (let n = 0; n < 2; n++) { const p = spot(i, n + 20, 1.6); if (p) { urns.push({ i, o: put(A.urn(n), p[0], p[1], n), x: p[0], z: p[1], live: true }); R.block(p[0], p[1], 0.3); } }
    }); R.settle(); QU.relics.forEach((r) => tag({ position: { x: r.x, z: r.z } }, 3.2, "Relic", r.i, r)); { const [x, z] = R.HOME.stall; tag({ position: { x, z } }, 4, "Shop", -1); }
  }

  // ---- things the player can click ----
  function usable() {
    const out = [], near = (x, z) => Math.hypot(x - pl.pos.x, z - pl.pos.z) < 34; const thing = (o, reach, up, big) => out.push({ x: o.x, y: up, z: o.z, big, foe: !!o.K, attack: true, reach, pos: () => (o.live ? o : null) });
    FO.list.forEach((o) => o.live && o.st !== "blink" && near(o.x, o.z) && thing(o, 1.35 + o.K.body, o.K.up, o.kind === "eight" ? 1.6 : 1.15)); QU.relics.forEach((o) => o.live && near(o.x, o.z) && out.push({ x: o.x, y: 1.5, z: o.z, reach: 1.2, big: 1.4, pos: () => (o.live ? o : null), use: () => {} })); { const q = QU.Q[save.stage]; if (q && q.kind === "relay" && q.state === "run") q.items.forEach((o) => !o.on && out.push({ x: o.x, y: 1.4, z: o.z, reach: 1.5, big: 1.3, beacon: true, pos: () => (o.on ? null : o), use: () => QU.light(q, o) })); } OF.jars().forEach((o) => out.push({ x: o.x, y: 0.5, z: o.z, big: 0.9, attack: true, jar: o, reach: 1.4, pos: () => (o.live && OF.jars().includes(o) ? o : null) })); ores.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.6, 0.7)); urns.forEach((o) => o.live && near(o.x, o.z) && thing(o, 1.5, 0.5));
    { const [x, z] = R.HOME.stall, at = { x, z }; if (near(x, z)) out.push({ x, y: 1.4, z, reach: 2.4, big: 1.8, shop: true, pos: () => at, use: () => menu(true) }); }
    RU.targets(thing, out); const Q = rifts[save.stage]; if (Q && !(S.ready && FEET.includes(Q.kind)) && near(Q.at.x, Q.at.z)) out.push({ x: Q.at.x, y: 1, z: Q.at.z, reach: 2.3, anvil: true, pos: () => Q.at, use: () => useAnvil(Q) });
    return out;
  }
  const v = new T.Vector3(), ray = new T.Raycaster(), nd = new T.Vector2(), floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const ground = (x, y) => { nd.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); ray.setFromCamera(nd, camera); return ray.ray.intersectPlane(floorPlane, v) || v.copy(pl.pos); };
  function pick(x, y, touch) { let best = null, bd = 1; usable().forEach((u) => { v.set(u.x, u.y, u.z).project(camera); if (v.z > 1) return; const px = innerHeight / cam.dist * 1.9 * (u.big || 1), d = Math.hypot(((v.x + 1) / 2) * innerWidth - x, ((1 - v.y) / 2) * innerHeight - y) / Math.max(px, touch ? 34 : 20); if (d < bd) { bd = d; best = u; } }); return best; }
  // A pot beside a number stone must never steal the click that was meant for the answer.
  const onPad = (x, y) => { const q = OF.run(), p = q && !q.reading && ground(x, y); return !!p && q.plates.some((k) => k.used && !k.off && Math.hypot(k.x - p.x, k.z - p.z) < 1.15); };
  // The button went down. Things you can hit or use react at once; true means this press is spent.
  function press(x, y, type) { if (S.mode === "forge") { FW.forge.tap(x, y); return true; } if (S.mode !== "play") return false; const u = pick(x, y, type !== "mouse"); if (!u || (!u.foe && onPad(x, y))) return false; S.moved = true; FW.player.engage(u); mark(u.x, u.z, true); return true; }
  function tap(x, y) { if (S.mode !== "play") return; S.moved = true; const p = ground(x, y).clone(); if (FW.player.walkTo(p.x, p.z)) { const e = pl.path[pl.path.length - 1]; mark(e[0], e[1]); } }
  // Right click: walk up and land a heavy blow, or swing where you point.
  function heavy(x, y, type) { if (S.mode !== "play") return false; const u = pick(x, y, type !== "mouse"); if (u && u.attack) { u.heavy = !u.jar; FW.player.engage(u); mark(u.x, u.z, true); return true; } const p = ground(x, y); pl.face = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z); FW.player.stop(); MV.use("heavy"); return true; }
  // A button or key: aim at whatever is closest.
  function skill(id) { if (S.mode !== "play") return; if (id === "heavy") { const n = FO.list.filter((q) => q.live).map((q) => [Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z), q]).sort((a, b) => a[0] - b[0])[0]; if (n && n[0] < 5) pl.face = Math.atan2(n[1].x - pl.pos.x, n[1].z - pl.pos.z); } MV.use(id); }
  // The big button on a phone. One press is one blow, at an enemy first and then at a crystal or a pot. It walks the last few steps unless the stick is in use.
  const gap = (u) => Math.hypot(u.x - pl.pos.x, u.z - pl.pos.z) - (u.reach || 1.4), closest = (l, far) => l.map((u) => [gap(u), u]).filter((q) => q[0] < far).sort((a, b) => a[0] - b[0]).map((q) => q[1])[0];
  // What the big button would open right now, if anything: the lit anvil, the Shop, a beacon or the golden door.
  function handy() { if (S.mode !== "play") return null; const l = usable(); if (closest(l.filter((u) => u.foe), 0.8)) return null;          // only an enemy close enough to hit comes first
     const u = closest(l.filter((q) => (q.anvil && S.ready) || q.beacon || q.shop || (q.door && !closest(l.filter((k) => k.attack), 0.3))), 0.9); return u ? { u, name: u.door ? u.door : u.anvil ? "Open" : u.shop ? "Shop" : "Light" } : null; }
  function attack() {
    if (S.mode !== "play") return; const h = handy(), st = FW.pad.stick, still = !st.x && !st.y; S.moved = true; if (h) { FW.player.stop(); return h.u.use(); } const l = usable().filter((u) => u.attack), u = closest(l.filter((q) => q.foe), still ? 3.4 : 1.4) || closest(l.filter((q) => !q.foe), still ? 1.6 : 0.5);
    if (u && still && gap(u) > 0) { u.once = true; return FW.player.engage(u); } if (u) pl.face = Math.atan2(u.x - pl.pos.x, u.z - pl.pos.z); if (still) FW.player.stop(); FW.player.swing();
  }
  // Where the smith is going: four blades that close in on the spot.
  const spotGeo = () => { const s = []; for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2, at = (r, w) => new T.Vector2(Math.cos(a) * r - Math.sin(a) * w, Math.sin(a) * r + Math.cos(a) * w), h = new T.Shape(); h.moveTo(...at(0.26, 0).toArray()); [[0.8, 0.2], [0.68, 0], [0.8, -0.2]].forEach(([r, w]) => h.lineTo(...at(r, w).toArray())); h.closePath(); s.push(h); } return new T.ShapeGeometry(s).rotateX(-Math.PI / 2); };
  let markT = 0; function mark(x, z, hot) { marker.position.set(x, 0.06, z); marker.material.color.set(hot ? 0xff9a3d : 0x9fe8e0).multiplyScalar(hot ? 3 : 1.8); markT = 1; }
  function useAnvil(Q) {
    if (S.mode !== "play") return; if (Q.boss ? FW.boss.B.state !== "ask" : !S.ready) { say(Q.boss ? "Beat the wave first." : QU.Q[Q.i] && QU.Q[Q.i].clear ? "Beat the enemies first." : `Not ready. ${{ mine: `Break ${NEED} glowing crystals first.`, horde: "Beat the enemies first.", relay: "Light the beacons first.", storm: "Fill the light circle first." }[Q.D.act]}`); return; } if (FEET.includes(Q.kind)) { say("This question is on the floor."); return; }
    openRift(Q);
  }
  function openRift(Q) {
    FW.player.stop(); setMode("forge"); const c = FW.forge.cur(); if (Q.started && c && c.rift === Q.rift) { FW.forge.open(); return; }
    Q.started = true; const exam = !!Q.D.exam;
    FW.forge.begin({ rift: Q.rift, exam, due: M.isDue(Q.rift.heuristic), boss: !!Q.boss, coach: save.stage === 0 && LV === 1, prize: Q.boss ? "No hints = bonus coins" : "No hints = 3 powers to pick from", at: new T.Vector3(Q.at.x - Q.dir[1] * -1.6, 2.5, Q.at.z + Q.dir[0] * -1.6), dir: Q.dir, breaks: Q.boss ? [0, 2] : [], onBreak: () => { save.falls = 0; setMode("cut"); FW.boss.blow(); }, onDone: (res) => (Q.boss ? bossSolved(res) : opened(Q, res)) });
  }
  // A solved question: the gate opens, the causeway rises, and good work without help earns a power.
  const noHelp = (res) => res.hints === 0 && res.errors <= 1;
  function reward(res) { const was = M.level(sv.xp), gain = M.record(res.rift, res), good = noHelp(res); save.slips += res.hints + res.errors; if (M.level(sv.xp) > was) after(3.7, levelUp); if (gain.perfect) save.clean++; save.streak = good ? save.streak + 1 : 0; M.addCoins(-gain.coins); const all = coins(gain.coins) + (good ? coins(10 * Math.min(save.streak, 5)) : 0); M.save(); hud(); return { good, coins: all }; }
  function opened(Q, res) {
    FW.forge.end(); setMode("cut"); const I = ISLES[Q.i], [dx, dz] = I.dir, N = ISLES[Q.i + 1], P = R.portals[Q.i], w = reward(res); save.stage = Q.i + 1; S.embers = 0; S.ready = false; S.hp = HEARTS(); save.falls = 0; const lucky = RU.roll(Q.i); M.save(); shake(0.3);
    S.shot = { eye: new T.Vector3(I.x - dx * 11 - dz * 6, 11, I.z - dz * 11 + dx * 6), look: new T.Vector3(I.x + dx * (I.r + 3), 1.6, I.z + dz * (I.r + 3)), fov: 40 };
    banner("The gate opens", `+${w.coins} coins`, 3.6); FW.audio.forge(); tween(2.4, (t) => (P.open = t)); void N;
    after(0.5, () => R.openCauseway(Q.i, scene, { after, tween, burst, shake }, () => { chooseBoon(w.good); if (lucky) { const t = () => (S.mode === "play" ? RU.appear(Q.i) : after(0.3, t)); after(0.9, t); } }));
  }
  // Every gate gives a power. Solving it alone widens the choice.
  function chooseBoon(good) {
    const pool = BOONS.filter((b) => !boon(b.id)); for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } if (!pool.length) { setMode("play"); return; }
    setMode("boon"); $("boons").hidden = false; $("b-head").textContent = "Pick a power"; $("b-lead").textContent = good ? "It lasts for this level." : "It lasts for this level. Use no hints to see 3 powers."; const w = $("b-list"); w.innerHTML = ""; pool.slice(0, good ? 3 : 2).forEach((b) => { const e = document.createElement("button"); e.type = "button"; e.innerHTML = `<i>${b.sign}</i><b>${b.name}</b><span>${b.text}</span>`; e.onclick = () => { save.boons.push(b.id); M.save(); $("boons").hidden = true; FW.audio.right(); burst(v.copy(pl.pos).setY(1), "#ffb04a", 40, 6); setMode("play"); hud(); }; w.appendChild(e); });
  }
  function bossSolved(res) { S.boss = res; FW.forge.end(); setMode("cut"); FW.boss.blow(); }
  // The floor is cleared: time, leaderboard, and the way up.
  const HELP = 10;                                                        // seconds added for each hint or slip
  function ranks(list, me, n) { return `<ol class="ranks">${list.slice(0, n || 5).map((x) => `<li${x.n === me ? ' class="me"' : ""}><span>${FW.ask.esc(x.n)}</span><b>${x.level ? "★ " + x.level : clock(x.s)}</b></li>`).join("")}</ol>`; }
  // The leaderboard on the starting screen: player levels, then the best times of every level.
  function board(tab) {
    const me = M.user() || "Guest", list = tab ? M.board(BOARD(tab, level)) : M.players(level), t = $("lb-tabs"); $("lb").hidden = false; t.innerHTML = ""; [0].concat(FLOORS.map((_, k) => k + 1)).forEach((n) => { const b = document.createElement("button"); b.type = "button"; b.dataset.board = n; b.textContent = n ? n : "Players"; b.setAttribute("aria-label", n ? `Level ${n} times` : "Player levels"); b.setAttribute("aria-pressed", n === tab); b.onclick = () => board(n); t.appendChild(b); });
    $("lb-head").textContent = `${FW.GRADES[level].name}. ${tab ? `Level ${tab}: fastest times` : "Player levels"}`; $("lb-list").innerHTML = list.length ? ranks(list, me, 10) : `<p class="lead">No times yet.</p>`;
  }
  function bossWon(quiet) {
    const w = reward(S.boss), extra = coins(50), last = LV === FLOORS.length, total = Math.round(save.clock) + save.slips * HELP, r = M.addTime(BOARD(LV), total); M.addXp(50); $("e-head").textContent = `Level ${LV} cleared!`;
    $("e-time").innerHTML = `<b>${clock(total)}</b><span>${r.best ? "<em>New best!</em> " : ""}${save.slips ? `${HELP} s added for each hint or mistake (${save.slips})` : "No hints, no mistakes!"}</span>`; $("e-board").innerHTML = `<div><h3>Fastest times</h3>${ranks(r.list, r.name)}${r.rank > 5 ? `<p class="lead">You are number ${r.rank}.</p>` : ""}</div><div><h3>Player levels</h3>${ranks(M.players(), r.name)}</div>`; $("e-stats").textContent = `+${w.coins + extra} coins. Relics found: ${FOUND.length} of 4.${last ? " More floors are on the way." : ""}`; $("e-go").innerHTML = last ? "Castle map<small>Play any level</small>" : `Next level<small>${cap(rate(LV + 1))}</small>`; $("e-map").hidden = last;
    delete save.runs[LV]; const next = last ? 1 : LV + 1; Object.assign(save, { top: Math.min(FLOORS.length, Math.max(save.top, LV + 1)), won: save.won || last, tide: next }, FRESH(), save.runs[next] || {}); const told = save.told.includes(LV); if (!told) save.told.push(LV); { const pool = cleared().filter((n) => n !== LV).flatMap((n) => Array(n).fill(n)); if (save.bounty === LV || !pool.includes(save.bounty)) save.bounty = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null; } M.save(); outlook();      // saved before the story plays, so closing the game now loses nothing
    const end = () => { setMode("end"); $("ending").hidden = false; FW.audio.forge(); }; if (quiet || (told && !tester())) { FW.boss.openGate(); end(); } else FW.story.reveal(scene, end);
  }
  // After a level: how close the next one is, and what the coins can buy right now.
  function outlook() {
    const n = LV + 1, more = n <= FLOORS.length, short = more && MV.lack(n) > 0, p = MV.power(), want = MV.needOf(n), b = save.bounty; $("e-power").hidden = !more; $("e-power").innerHTML = `<span>Level ${n} needs <b>${want} Power</b></span><span>You have <b>${p}</b></span><i style="--f:${Math.min(1, p / want).toFixed(3)}"></i>`;
    offers($("e-list"), outlook); $("e-go").classList.toggle("dull", short); $("e-again").classList.toggle("hot", short); if (more) $("e-go").innerHTML = `Next level<small>${short ? `Needs ${want} Power` : cap(rate(n))}</small>`;
    $("e-shop").classList.toggle("ready", MV.canSpend()); $("e-shop").innerHTML = `Shop<small>${save.relics} relics</small>`; $("e-bounty").hidden = !b; if (b) $("e-bounty").innerHTML = `Replay level ${b}<small>Bonus: ${rate(b)}</small>`; $("e-again").innerHTML = `Play again<small>New questions</small>`;
  }
  const cap = (t) => t[0].toUpperCase() + t.slice(1), rate = (n, c) => `${payOf(n, c)}× coins`;
  const FRESH = () => ({ stage: 0, clean: 0, boons: [], clock: 0, slips: 0, plan: null, falls: 0 });
  // ---- the castle map: pick a floor. A floor you leave half done waits for you. ----
  const again = (go) => { M.put("fractura.go", go ? "1" : ""); location.reload(); };
  function goFloor(n) { if (n === LV) return play(); stash(LV); Object.assign(save, FRESH(), save.runs[n] || {}, { tide: n }); M.save(); again(true); }
  function stash(n, to) { to = to || save; const { stage, clean, boons, clock: c, slips, plan, guard } = to; (to.runs = to.runs || {})[n] = { stage, clean, boons, clock: c, slips, plan, guard }; }
  // The same level once more: new questions, no powers, a new clock. Relics already found stay found.
  function replay() { if (save.tide !== LV && save.stage) stash(save.tide); delete save.runs[LV]; Object.assign(save, FRESH(), { tide: LV }); M.save(); again(true); }
  // From the end screen straight to the bounty. The next level keeps its place if it was left half done.
  function hunt() { const n = save.bounty; if (save.tide !== LV && save.stage) stash(save.tide); Object.assign(save, FRESH(), save.runs[n] || {}, { tide: n }); M.save(); again(true); }
  const tester = () => /^test(er)?$/i.test(M.user()), opened1 = (c) => (tester() ? FLOORS.length : Math.max(1, c.top || 1, ...cleared(c).map((n) => n + 1)));      // the name Test opens every floor and always shows the story, for trying the game out
  let level = FW.grade, chose = false;                                    // the school level picked on the starting screen. It takes effect on Play.
  function castle() {
    $("grade").innerHTML = ""; Object.entries(FW.GRADES).forEach(([n, x]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.grade = n; b.textContent = x.name; b.setAttribute("aria-pressed", +n === level); b.onclick = () => { level = +n; chose = true; castle(); }; $("grade").appendChild(b); }); const typed = chose ? $("name").value : M.user();
    const here = level === FW.grade, D = here ? { xp: sv.xp, isle1: save } : M.peek(level), c = (D.isle1 = D.isle1 || {}), at = here ? LV : c.tide || 1, power = MV.powerOf(D), got = c.told || [];      // the map shows the climb of the school level that is picked
    const w = $("floors"); w.innerHTML = `<p id="pow">${FW.GRADES[level].name} Power <b>${power}</b></p>`; if (FLOORS.length < 19) { const b = document.createElement("button"); b.type = "button"; b.disabled = true; b.className = "soon"; b.innerHTML = `<i>${FLOORS.length + 1}</i><span><b>Coming soon</b></span>`; w.appendChild(b); }
    FLOORS.map((f, k) => [f, k + 1]).reverse().forEach(([f, n]) => { const b = document.createElement("button"), open = n <= opened1(c), mine = M.board(BOARD(n, level)).find((x) => x.n === (M.user() || "Guest")); b.type = "button"; b.dataset.floor = n; b.disabled = !open; b.className = n === at ? "on" : ""; b.innerHTML = `<i>${n}</i><span><b>${f.name}</b><small>${!open ? "Locked" : n > 1 && n === c.top && !got.includes(n) && n !== at && !tester() ? "New! " : mine ? "Best time " + clock(mine.s) : n === at && c.stage ? `Gate ${c.stage + 1}` : ""}${open ? `${mine || (n === at && c.stage) ? ". " : ""}${n === c.bounty ? `<em>Bonus: ${rate(n, c)}</em>` : cap(rate(n, c))}` : ""}</small></span>${open && power < MV.needOf(n) ? `<u>Needs<b>${MV.needOf(n)}</b></u>` : ""}`; b.onclick = () => enter(n); w.appendChild(b); }); { const o = w.querySelector(".on"); if (o && w.scrollHeight > w.clientHeight) w.scrollTop += o.getBoundingClientRect().top - w.getBoundingClientRect().top - (w.clientHeight - o.offsetHeight) / 2; }      // a tall castle scrolls, and opens at the level being played
   
    $("go").textContent = c.stage || at > 1 ? "Continue" : "Play"; $("names").innerHTML = ""; M.users().filter((n) => n !== M.user()).slice(-4).forEach((n) => { const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.onclick = () => { if (M.setUser(n)) { M.save = () => {}; again(false); } }; $("names").appendChild(b); }); $("name").value = typed;
  }
  function enter(n) {
    if (FW.release.word($("name").value)) { $("name").value = "Tester"; if (!FW.release.lab) { M.setUser("Tester"); return again(true); } }          // the tester word works in the name box too, for a game opened from the home screen
    $("name").value = $("name").value.slice(0, 14); const old = M.users().map((q) => q.toLowerCase()), move = M.setUser($("name").value), fresh = move && !old.includes(M.get("fractura.user").toLowerCase());
    if (fresh || chose) M.put("fractura.grade", String(level));           // a new player starts at the level shown. A known one keeps theirs unless it was changed here.
    if (move) { M.save = () => {}; return again(!n); } M.put("fractura.grade", "");
    if (level !== FW.grade) { M.school(level); const c = sv.isle1, at = c.tide || 1; if (n && n !== at) { stash(at, c); Object.assign(c, FRESH(), c.runs[n] || {}, { tide: n }); } M.save(); M.save = () => {}; return again(true); } if (n) goFloor(n); else play();
  }      // a new name has its own save, so load it fresh

  // ---- modes and menus ----
  function setMode(m) { S.mode = m; $("hud").hidden = m !== "play"; Object.keys(FW.player.keys).forEach((k) => (FW.player.keys[k] = false)); if (m !== "play") { tags.forEach((t) => (t.e.hidden = true)); $("aim").hidden = $("aim2").hidden = true; } if (m === "forge") $("banner").hidden = $("tip").hidden = true; document.body.dataset.mode = m; if (m !== "forge" && !OF.run()) FW.ask.hide(); }
  // The shop, opened from the end screen: the same shop, and closing it leads back there.
  function shopEnd() { S.late = true; $("ending").hidden = true; $("m-close").textContent = "Back"; $("m-map").hidden = true; $("menu").hidden = false; camp(MV.canSpend() ? "moves" : shop === "settings" ? "weapons" : shop); }
  function learn() { menu(false); FW.lesson.begin({ mode: setMode, done: () => { setMode("play"); hud(); } }); }      // the first lesson again, whenever it is safe
  function menu(open, tab) { if (S.late) { if (open) return; S.late = false; $("menu").hidden = true; $("m-close").textContent = "Play"; $("m-map").hidden = false; $("ending").hidden = false; return outlook(); } if (open) { FW.player.stop(); setMode("menu"); $("m-learn").hidden = !S.safe || !!FW.forge.cur() || !!OF.run() || RU.away(); camp(tab || (MV.canSpend() ? "moves" : shop)); $("m-sound").textContent = "Sound: " + (FW.audio.isOn() ? "on" : "off"); remeasure(); } else { setMode("play"); hud(); } $("menu").hidden = !open; }
  function remeasure() { G.probe(16); $("m-fps").textContent = ""; after0(speedNote); }
  // After a fresh measurement of the screen: say honestly whether the limit is the game or the device.
  const after0 = (fn) => setTimeout(fn, 1500);
  function speedNote() {
    const cap = Math.round(1000 / G.clock.period), now = Math.min(cap, Math.round(G.clock.median ? 1000 / G.clock.median : fps)), [w, h] = G.size(), gpu = G.clock.gpu; void w; void h; let t = "";      // only speak up when something can be done about it
    if (cap < 50) t += "For smoother play, turn off Low Power Mode.";
    else if (/swiftshader|llvmpipe|basic render|software/i.test(gpu)) t += "For smoother play, turn on hardware acceleration in your browser.";
    else if (now < 57) t = G.quality.mode === "auto" ? "" : "For smoother play, choose Auto."; $("m-fps").textContent = t;
  }
  function dress() { if (hero) { scene.remove(hero.o); hero.o.traverse((m) => m.geometry && m.geometry.dispose()); } hero = A.smith(save.skin, save); scene.add(hero.o); FW.me.look(save); } FW.hero = () => hero; FW.twin = () => A.smith(save.skin, save);      // somebody who looks just like you (the end of level 13)
  // ---- Camp: weapons and armour for coins, moves for relics, cloaks for looks ----
  let shop = "weapons"; const HEAD = { moves: "Use relics to unlock moves and make them stronger.", cloaks: "Just for looks.", settings: "" }, hex = (n) => "#" + n.toString(16).padStart(6, "0"), shot = (k) => `<i class="shot" style="background-image:url(${FW.me.thumb(MV.WEAPONS.includes(k) ? "weapon" : "armour", k.id)})"></i>`;
  function camp(tab) {
    shop = tab; document.querySelectorAll("#tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab)); $("settings").hidden = tab !== "settings"; const w = $("shop"); w.hidden = tab === "settings"; w.className = tab; w.innerHTML = ""; $("purse2").innerHTML = `<i class="ic coin"></i>${sv.coins} <i class="ic shard"></i>${save.relics}`; note(HEAD[tab] === undefined ? `Your Power: ${MV.power()}. ${MV.lack() ? `This level needs ${MV.need()}.` : LV < FLOORS.length ? `Level ${LV + 1} needs ${MV.needOf(LV + 1)}.` : ""} Each step: +5.` : HEAD[tab]);
    const card = (o) => { const b = document.createElement("button"); b.type = "button"; b.dataset.id = o.id; b.className = o.on ? "on" : o.own ? "own" : o.can ? "can" : ""; b.innerHTML = `${o.pic}<span><b>${o.name}</b>${o.text ? `<em>${o.text}</em>` : ""}<small>${o.on ? o.using : o.own ? o.ready : o.cost}</small></span>`; b.onclick = o.act; w.appendChild(b); };
    const gear = (list, own, key, word) => list.forEach((k) => { const mine = save[own].includes(k.id); card({ id: k.id, name: k.name, text: k.text, pic: k.card || `<i style="background:${k.pic}"></i>`, on: save[key] === k.id, own: mine, can: sv.coins >= k.price, using: word, ready: coarse ? "Tap to use" : "Click to use", cost: `${k.price} coins`, act: () => { if (!take(k, own, key)) return note(`You need ${k.price - sv.coins} more coins.`); camp(tab); } }); });
    // Weapons and armour: the one in use grows to +3, and then the next one can be bought.
    const ladder = (list, own, key) => list.forEach((k, i) => {
      const mine = save[own].includes(k.id), on = save[key] === k.id, p = MV.plus(k), full = p >= MV.PLUS, prev = list[i - 1], ready = !mine && prev && save[own].includes(prev.id) && MV.plus(prev) >= MV.PLUS, price = mine ? (on && !full ? MV.COST[i * (MV.PLUS + 1) + p + 1] : 0) : k.price, go = on && !full ? { key, own, item: k, plus: p + 1, price } : { key, own, item: k, plus: p, price };
      card({ id: k.id, name: MV.title(k, p), text: MV.about(k, p), pic: shot(k), on, own: mine, can: ready && sv.coins >= price, using: full ? "Using" : `<u class="${sv.coins >= price ? "yes" : ""}">Make it +${p + 1}<br>${price} coins</u>`, ready: coarse ? "Tap to use" : "Click to use", cost: ready || !prev ? `${price} coins` : `After ${prev.name} +${MV.PLUS}`,
        act: () => { if (on && full) return; if (!mine && !ready) { FW.audio.soft(); return note(`First make the ${prev.name} +${MV.PLUS}.`); } if (!improve(go)) return note(`You need ${price - sv.coins} more coins.`); camp(tab); } });
    });
    if (tab === "weapons") ladder(MV.WEAPONS, "weapons", "weapon"); if (tab === "armour") ladder(MV.ARMOUR, "armours", "armour"); if (tab === "cloaks") { const head = (t) => { const h = document.createElement("h3"); h.textContent = t; w.appendChild(h); }; head("Cloaks"); gear(A.SKINS.map((k) => Object.assign({ pic: `linear-gradient(${hex(k.glow)} 22%,${hex(k.cloak)} 22%)` }, k)), "owned", "skin", "Using"); head("Frames for your picture"); gear(FW.me.FRAMES.map((k) => ({ id: k.id, name: k.name, price: k.price, card: FW.me.card(k.id) })), "frames", "frame", "Using"); }
    if (tab === "moves") MV.SKILLS.forEach((k) => {
      const mine = MV.has(k.id), next = MV.nextMove(), p = mine ? MV.up(k.id) : 0, cost = mine ? MV.upCost(k) : k.relics, press = coarse ? "Ready" : k.say || `Press ${k.key}`, soft = (t) => { FW.audio.soft(); note(t); };
      const text = k.text + (p >= MV.TOP ? ` ${k.last}` : "") + (mine && cost ? `<br>Next: ${k.more}.${p === MV.TOP - 1 ? ` ${k.last}` : ""}` : "");
      card({ id: k.id, name: k.name + (p ? ` +${p}` : ""), text, pic: MV.icon(k.id), own: mine, can: (mine ? cost > 0 : next === k) && save.relics >= cost, ready: press + (cost ? `<br><u class="${save.relics >= cost ? "yes" : ""}">Make it +${p + 1}: ${cost} relics</u>` : ""), cost: `${cost} relics`, act: () => {
        if (mine && !cost) return; if (!mine && next !== k) return soft(`Unlock ${next.name} first.`); if (save.relics < cost) return soft(`You need ${cost - save.relics} more relics.`);
        if (mine) MV.raise(k.id); else { save.relics -= k.relics; save.moves.push(k.id); } M.save(); FW.audio.forge(); MV.buttons(); camp(tab); hud(); note(mine ? `${k.name} is now +${p + 1}.` : coarse ? "Unlocked!" : `Unlocked! Press ${k.key} in a fight.`);
      } });
    });
  }
  // Buys the thing if it is not owned yet, then puts it on. False when the purse is too light.
  function take(k, own, key) { const mine = save[own].includes(k.id); if (!mine) { if (sv.coins < k.price) { FW.audio.soft(); return false; } M.addCoins(-k.price); save[own].push(k.id); FW.audio.forge(); } else FW.audio.place(5); save[key] = k.id; save.falls = 0; S.hp = Math.min(HEARTS(), Math.max(S.hp, mine ? 0 : HEARTS())); dress(); M.save(); hud(); return true; }
  // The same for one step of gear: { key, own, item, plus, price }
  function improve(u) { if (sv.coins < u.price) { FW.audio.soft(); return false; } if (u.price) { M.addCoins(-u.price); FW.audio.forge(); } else FW.audio.place(5); const h = HEARTS(); MV.wear(u); save.falls = 0; S.hp = u.price ? HEARTS() : Math.min(HEARTS(), S.hp + Math.max(0, HEARTS() - h)); dress(); M.save(); hud(); return true; }
  // Buttons for the next weapon step and the next armour step.
  function offers(w, then) {
    const list = MV.upgrades(); w.innerHTML = ""; list.forEach((u) => { const can = sv.coins >= u.price, b = document.createElement("button"); b.type = "button"; b.dataset.id = u.item.id; b.className = can ? "can" : ""; b.disabled = !can; b.innerHTML = `${shot(u.item)}<span><b>${MV.title(u.item, u.plus)}</b><em>${MV.about(u.item, u.plus)}</em><small>${u.mine ? "Yours. Put it on" : can ? `Buy for ${u.price} coins` : `${u.price} coins. You need ${u.price - sv.coins} more`}</small></span>`; b.onclick = () => { if (improve(u)) then(u); }; w.appendChild(b); }); return list;
  }
  // Three knockdowns in a row: say plainly what would help, and offer it on the spot.
  function advise() {
    save.falls = 0; if (!MV.upgrades().length) return; FW.player.stop(); setMode("menu"); $("upgrade").hidden = false; const list = offers($("u-list"), (u) => { banner(MV.title(u.item, u.plus), `Power ${MV.power()}`, 1.8); advised(); });
    $("u-text").textContent = MV.lack() ? `Level ${LV} needs ${MV.need()} Power. You have ${MV.power()}.` : "Better gear will help.";
    $("u-how").textContent = `You have ${sv.coins} coins.`; $("u-map").hidden = !MV.lack() && sv.coins >= list[0].price; M.save();
  }
  function advised() { $("upgrade").hidden = true; setMode("play"); hud(); }
  // The first time something new appears, one line on how to beat it.
  const MEET = { one: "The 1 throws from far away. Roll to dodge.", four: `The 4 has a shield. ${coarse ? "Heavy strike" : "Right click"} breaks it.`, nine: "The 9 jumps behind you. When it vanishes, roll.", six: "The 6 spins. Roll away, then hit it when it is dizzy.", three: "The 3 splits in two. Watch both.", five: "The 5 throws snow. Leave the circle, or you slow down.", two: "The 2 makes a copy of itself. Only one is real.", plus: "The + heals its friends. Beat it first.", minus: "The − steals your health. Beat it to get it back.", times: "The × burns a cross on the floor. Stand between the lines.", divide: "The ÷ throws its two dots. They come back.", equals: "The = shines like a mirror. Wait, then hit it.", more: "The > pulls you to its mouth. Run to the side.", r1: "Iron crown: tougher, 2× coins.", r2: "Golden crown: very tough, 4× coins.", r3: "Purple crown: toughest of all, 6× coins." };
  function meet(kind, rank) { save.met = save.met || {}; const k = MEET[kind] && !save.met[kind] ? kind : rank && !save.met["r" + rank] ? "r" + rank : null; if (!k || S.mode === "title") return; save.met[k] = 1; after(0.8, () => say(MEET[k], 5)); }
  const note = (t) => ($("shop-note").textContent = t);
  function pictures() { const w = $("m-pic"); w.innerHTML = ""; [["auto", "Auto"], ["720", "720p"], ["1080", "1080p"], ["1440", "1440p"], ["2160", "4K"]].forEach(([id, t]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.dataset.pic = id; b.className = G.quality.mode === id ? "on" : ""; b.onclick = () => { G.setMode(id); pictures(); remeasure(); }; w.appendChild(b); }); }
  // The very first time, the smith wakes up before the game begins.
  function play() {
    if (LV === 1 && !save.stage && !S.woken && (!save.told.includes(0) || tester())) { S.woken = true; FW.audio.start(); $("title").hidden = true; if (!save.told.includes(0)) save.told.push(0); if (tester() || (!sv.xp && (save.top || 1) === 1)) sv.lesson = 0; M.save(); return FW.story.intro(play); }
    if (LV === 1 && !save.stage && sv.lesson === 0) { FW.audio.start(); $("title").hidden = true; S.safe = pl.safe = true; return FW.lesson.begin({ mode: setMode, done: () => { sv.lesson = 1; M.save(); play(); } }); }      // the first question is solved together
    FW.audio.start(); $("title").hidden = true; G.probe(12); const I = ISLES[save.stage], home = !save.stage, at = start(); S.safe = pl.safe = home; FW.player.teleport(at[0], at[1]); pl.face = Math.atan2(I.dir[0], I.dir[1]); cam.yaw = FW.player.gateYaw(); setMode("play"); S.court = home ? -1 : save.stage; S.seen = home ? {} : { [save.stage]: true }; S.hold = S.time + 2.6; hud(); banner(`Level ${LV}`, `<b>${TH.name}</b>`, 3.4);
    if (home && MV.lack()) say(`This level needs ${MV.need()} Power. You have ${MV.power()}. ${MV.upgrades().some((u) => sv.coins >= u.price) ? "Upgrade at the Shop." : "Play lower levels to earn coins."}`, 8); else if (home && MV.keen() > 1.1) say("You are back with better gear. The enemies here are tougher now.", 6); else if (home && LV === 1) say(coarse ? "Walk with the round stick." : "Click the ground to walk.", 6); if (save.top > 1 || LV > 1) $("keys").classList.add("gone"); else after(20, () => $("keys").classList.add("gone"));
  }

  // ---- hammer ----
  function strike(kind, id) {
    if (kind === "cast") return MV.cast(id); const spin = kind === "sweep", big = kind === "heavy", burst0 = boon("wave"), wide = burst0 || spin, R0 = spin ? (burst0 ? 4.6 : 3.4) : wide ? 3.4 : big ? 1.9 : 1.5, off = wide ? 0 : 0.9, fx = pl.pos.x + Math.sin(pl.face) * off, fz = pl.pos.z + Math.cos(pl.face) * off, hit = (o) => o.live && Math.hypot(o.x - fx, o.z - fz) < R0; let any = false;
    if (OF.hit(fx, fz)) { shake(0.12); return; } if (wide) burst(v.set(fx, 0.3, fz), "#ff9a3d", 18, 7); if (burst0) shock(fx, fz, R0 + 0.4);
    const gone = (o, color) => { o.live = false; any = true; scene.remove(o.o); burst(v.set(o.x, 0.8, o.z), color, 24, 6); };
    // Every third swing in a row lands heavy, and sets off the weapon's own trick.
    let foe = false; S.combo = S.time - S.lastHit < 1.4 ? S.combo : 0; const third = kind === "light" && S.combo % 3 === 2, dmg = MV.dmg() * (big ? 2.4 : spin ? 1.3 * MV.boost("sweep") : third ? 1.6 : 1); FO.list.slice().forEach((n) => { if (Math.hypot(n.x - fx, n.z - fz) < R0 + n.K.body * 0.5 && FO.hurt(n, dmg, pl.pos.x, pl.pos.z, big || spin || third)) { foe = any = true; if (spin) MV.afflict(n, "sweep"); burst(v.set(n.x, 1.1, n.z), big || third ? "#ffb04a" : "#fff3d0", big || third ? 22 : 9, big || third ? 8 : 5); } });
    if (foe && MV.bite() < 0.7 && S.time > (S.glance || 0)) { S.glance = S.time + 14; say(`Too tough for now. You need ${MV.need()} Power.`, 4); }
    if (foe) { if (kind === "light") S.combo++; S.lastHit = S.time; S.freeze = big ? 0.09 : third ? 0.075 : 0.04; if (big || third) { FW.audio.clang(); shake(big ? 0.4 : 0.28); } if (third) MV.special(); }
    ores.forEach((o) => { if (!hit(o)) return; gone(o, "#ff9a3d"); FW.audio.mine(); R.unblock(o.x, o.z, 0.35); R.settle(); if (QU.Q[o.i] && QU.Q[o.i].kind === "mine") ember(o); else coins(4); });
    urns.forEach((o) => { if (!hit(o)) return; gone(o, "#b98a5a"); R.unblock(o.x, o.z, 0.3); R.settle(); coins(3); FW.audio.coin(); if (S.hp < HEARTS()) { S.hp = Math.min(HEARTS(), S.hp + 1); burst(v.set(o.x, 1, o.z), "#ff5a6a", 16, 4); } });
    if (RU.away() && RU.hit(hit, big || third)) any = true;
    if (any) { FW.audio.hit(); shake(0.12); if (!foe) M.save(); hud(); }
  }
  // Health is only ever about the fight. Nothing owned is lost, and wrong answers never touch it.
  function shock(x, z, r) { const m = new T.Mesh(new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(4, 1.5, 0.35), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.position.set(x, 0.25, z); m.layers.set(1); scene.add(m); tween(0.32, (t) => { m.scale.setScalar(0.4 + (r - 0.4) * Math.sqrt(t)); m.material.opacity = 1 - t * t; }, () => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
  function hurt(d) { if (S.safe) return; S.heal = 5; S.combo = 0; if (S.hp <= 0) return; S.hp -= d * MV.harm(); if (S.hp < 0.05) S.hp = 0; $("hurt").style.opacity = 1; S.red = 1; shake(0.25); hud(); if (S.hp <= 0) fallen(); else if (!save.stage && S.hp <= 2 && !S.told) { S.told = true; say("Low health! Go back over the bridge to heal.", 5); } }
  function fallen() {
    save.falls = (save.falls || 0) + 1; MV.fell(); pl.down = true; FW.player.stop(); setMode("cut"); const p = pl.pos.clone(); S.shot = { eye: new T.Vector3(p.x + 5, 7, p.z + 7), look: new T.Vector3(p.x, 0.8, p.z), fov: 34 }; banner("Knocked down", "You keep everything", 2); FW.audio.slam(); QU.reset(QU.Q[save.stage]); if (save.stage === 4) FW.boss.reset();
    after(1.9, () => { if (/dying|dead/.test(FW.boss.B.state)) { pl.down = false; S.hp = HEARTS(); return; } const a = start(); FW.player.teleport(a[0], a[1]); pl.down = false;      // the boss fell in the same moment: its last scene goes on
      pl.shield = 2.5; S.hp = HEARTS(); burst(v.copy(pl.pos).setY(1), "#ffb04a", 40, 6); if (S.mode === "cut") setMode("play"); hud(); if (save.falls >= 3) advise(); });
  }
  const entrance = (i) => { const I = ISLES[i], p = i ? ISLES[i - 1].dir : [1, 0]; return R.nearest(I.x - p[0] * (I.r - 3), I.z - p[1] * (I.r - 3), 8); };
  const start = () => (save.stage ? entrance(save.stage) : R.nearest(R.HOME.x + 0.6, 0.4, 5));      // a new level begins in the safe zone
  function lit(i) { const Q = rifts[i]; S.ready = true; if (FEET.includes(Q.kind)) { $("tip").hidden = true; sayT = 0; after(0.6, () => { Q.started = true; OF.begin(Q, { exam: !!Q.D.exam, due: M.isDue(Q.rift.heuristic), done: (res) => opened(Q, res) }); }); } else { Q.an.lit.visible = true; burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 40, 6); say(coarse ? "Go to the glowing anvil and press Open." : "Click the glowing anvil.", 5); } FW.audio.clang(); shake(0.2); hud(); }
  function ember(o) {
    if (o.i !== save.stage || rifts[o.i].started || S.embers >= NEED) return; const n = ++S.embers, Q = rifts[o.i], m = new T.Mesh(sparkMesh.geometry, new T.MeshBasicMaterial({ color: new T.Color(6, 2.2, 0.4) })), x = o.x, z = o.z; scene.add(m); m.scale.setScalar(0.24);
    tween(0.9, (t) => { m.position.set(x + (Q.at.x - x) * t, 0.8 + Math.sin(t * Math.PI) * 2.4 + t * 0.5, z + (Q.at.z - z) * t); m.rotation.set(t * 7, t * 5, 0); }, () => { scene.remove(m); burst(v.copy(Q.at).setY(1.3), "#ff9a3d", 14, 4); if (n === NEED) QU.finish(QU.Q[o.i]); }); if (n >= 2) QU.Q[o.i].wait = true, after(0.8, () => { QU.Q[o.i].wait = false; if (S.ready || save.stage !== o.i) return; QU.guard(o.i, n - 2, x, z); hud(); if (LV === 1 && n === 2) say(coarse ? "Press Attack to hit the enemy. Press Roll to dodge." : "Click the enemy to hit it. Press Space to dodge.", 5); });
  }
  function key(e) {
    if (FW.story.key(e) || FW.lesson.key(e) || FW.ask.key(e)) return true;
    if (S.late && e.code === "Escape") { menu(false); return true; } if (S.mode === "rush") return RU.key(e);     if (S.mode === "forge") return FW.forge.keydown(e); if (e.code === "Escape" || (e.code === "KeyB" && S.mode === "menu")) { if (S.mode === "menu") { menu(false); return true; } if (S.mode === "play") { menu(true); return true; } }
    if (FW.ask.reading() && (e.code === "Enter" || e.code === "Space")) { if (!e.repeat) FW.ask.dock(); return true; } if (S.mode === "play" && !e.repeat) { if (e.code === "KeyF") { const u = usable().filter((q) => q.attack).map((q) => [Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z), q]).sort((a, b) => a[0] - b[0])[0]; if (u && u[0] < 4) FW.player.engage(u[1]); else FW.player.swing(); return true; } if (e.code === "KeyB") { menu(true); return true; } const k = MV.SKILLS.find((q) => e.code === "Key" + q.key); if (k) { skill(k.id); return true; } if (e.code === "KeyE") { if (S.safe && Math.hypot(R.HOME.stall[0] - pl.pos.x, R.HOME.stall[1] - pl.pos.z) < 4) { menu(true); return true; } if (OF.run()) { OF.confirm(); return true; } const Q = rifts[save.stage]; if (Q && Math.hypot(Q.at.x - pl.pos.x, Q.at.z - pl.pos.z) < 4) useAnvil(Q); return true; } } return false;
  }

  // ---- every frame ----
  let wardUp = null; const bubble = () => { const m = new T.Mesh(new T.SphereGeometry(1.3, 32, 24), G.fxMat("uniform vec3 uMid; void main(){ vec3 n=normalize(vWp-uMid), e3=normalize(cameraPosition-vWp); if(dot(n,e3)<0.) discard; float e=pow(1.-dot(n,e3),3.); gl_FragColor=vec4(vec3(1.5,1.,.3)*(.02+.75*e),1.); }", { uMid: { value: new T.Vector3() } })); m.layers.set(1); scene.add(m); return m; };
  // The safe zone, and the powers that show on the smith.
  function haven(dt) {
    const safe = R.safe(pl.pos.x, pl.pos.z) || RU.away(); if (safe !== S.safe && RU.away()) { S.safe = pl.safe = true; } else if (safe !== S.safe) { S.safe = pl.safe = safe; hud(); if (!safe && !save.stage && LV === 1 && !S.ready && !S.embers) say(coarse ? "Press Attack to break a glowing crystal." : "Click a glowing crystal to break it.", 8); }
    if (safe && !FW.boss.out() && S.hp < HEARTS() && (S.mend = (S.mend || 0) - dt) <= 0) { S.mend = 0.25; S.hp = Math.min(HEARTS(), S.hp + 0.5); burst(v.copy(pl.pos).setY(0.4), "#4dffb0", 8, 4); hud(); }
    if (gainT > 0 && (gainT -= dt) <= 0) $("h-gain").hidden = true;
    const on = boon("ward"), up = on && S.ward <= 0; if (on || wardUp) { wardUp = wardUp || bubble(); wardUp.visible = up; wardUp.position.set(pl.pos.x, 1.05, pl.pos.z); wardUp.material.uniforms.uMid.value.copy(wardUp.position); const n = up || !on ? 0 : Math.ceil(S.ward); if (S.wardShown !== n) { S.wardShown = n; const e = document.querySelector('[data-boon="ward"]'); if (e) { e.classList.toggle("wait", n > 0); e.querySelector("i").textContent = n || "⛨"; } } }
    if (boon("swift") && Math.hypot(pl.vel.x, pl.vel.z) > 7 && pl.roll <= 0 && Math.random() < dt * 24) burst(v.copy(pl.pos).setY(0.12), "#ffb04a", 2, 2);
  }
  function world(dt) {
    ores.forEach((o) => { if (o.live) o.o.rotation.y += dt * 0.15; }); S.ward -= dt; if (S.mode === "play") haven(dt); if (S.mode === "play" && !OF.run() && !S.safe) { save.clock += dt; const c = clock(save.clock); if (c !== S.clockShown) $("h-time").textContent = S.clockShown = c; } const b = FW.boss.B.state; FW.audio.mood(S.mode === "title" ? "home" : ["waking", "hold", "wave", "ask", "blow"].includes(b) ? "boss" : FO.list.some((n) => n.seen) ? "fight" : "calm", S.mode === "forge" || !!OF.run()); FO.update(dt, pl, S.mode === "play");
    if (S.red > 0) { S.red = Math.max(0, S.red - dt * 1.8); $("hurt").style.opacity = S.red.toFixed(2); } if (S.mode === "play" && !FW.boss.out() && S.hp < HEARTS() && (S.heal -= dt) <= 0) { S.heal = 2.5; S.hp = Math.min(HEARTS(), S.hp + 1); hud(); } MV.update(dt);
    const court = R.isleAt(pl.pos.x, pl.pos.z); if (S.mode === "play" && court >= 0 && court !== S.court) { S.court = court; if (!S.seen) S.seen = {}; if (!S.seen[court]) { S.seen[court] = true; cam.auto = 3; }     /* the view turns to face a gate once, never again on its own */ if (court < save.stage || court === 4 || COURTS[court].act === "mine") banner(COURTS[court].name, court < 4 ? `Gate ${court + 1} of 4` : "", 2.8); } QU.update(dt, S.mode === "play", court);
    if (save.stage === 4 && S.mode === "play" && court === 4 && S.time > S.hold && pl.pos.z < ISLES[4].z + ISLES[4].r - 2.5) FW.boss.wake(); FW.boss.update(dt, pl);
    const Q = rifts[save.stage], on = Q && (S.mode === "play" || S.mode === "title") && (Q.boss ? FW.boss.B.state === "ask" : S.ready && !FEET.includes(Q.kind)); beam.visible = !!on; if (on) { beam.position.set(Q.at.x, 9, Q.at.z); }
    if (markT > 0) { markT -= dt * 1.6; marker.visible = markT > 0; const k = 1.15 - (1 - markT) * 0.45; marker.scale.set(k, 1, k); marker.rotation.y = 0.8 * markT; marker.material.opacity = Math.max(0, markT); }
  }
  const cEye = new T.Vector3(-18, 8, 11), cLook = new T.Vector3(8, 3, -1), cv = { shift: 0, side: 0, fov: 38, focus: 29, range: 12, dim: 0 }; let camFov = 0;
  function moveCamera(dt) {
    let q, k = 5; if (S.mode === "title") { const a = S.time * 0.07; q = { eye: new T.Vector3(-18 + Math.sin(a) * 1.5, 8 + Math.sin(a * 0.7) * 0.6, 9 + Math.cos(a) * 2), look: new T.Vector3(8, 3, -1), fov: 38, range: 12 }; k = 1.6; } else if (S.mode === "forge") q = FW.forge.view(); else if ((S.mode === "cut" || S.mode === "boon" || S.mode === "end" || S.mode === "rush") && S.shot) { q = S.shot; k = 2.6; } else { q = FW.player.follow(dt); k = S.back > 0 ? 5 : 40; const run = QU.run(); q.shift = run && FW.pad.on && innerWidth < innerHeight ? innerHeight / 2 - ($("rune").getBoundingClientRect().bottom + $("stick").getBoundingClientRect().top) / 2 : run ? -Math.min(innerHeight * 0.17, ($("rune").offsetHeight + FW.ask.top()) / 2) : FW.pad.on ? innerHeight * (innerWidth < innerHeight ? 0.10 : 0.05) : 0; q.sideways = run && !FW.screen.low ? -FW.ask.side() / 2 : 0; }
    if (S.mode === "forge" || S.mode === "cut" || S.mode === "boon" || S.mode === "end" || S.mode === "title" || S.mode === "rush") S.back = 0.9; else S.back -= dt; hero.o.visible = S.mode !== "forge";          // nobody stands in front of the picture
    const f = q.cut ? 1 : 1 - Math.exp(-dt * k), tall = innerWidth < innerHeight; cEye.lerp(q.eye, f); cLook.lerp(q.look, f); const F = q.fov ? (tall && S.mode !== "forge" ? q.fov * 1.35 : q.fov) : 28, d = q.focus || q.eye.distanceTo(q.look); cv.shift += ((q.shift || 0) - cv.shift) * f; cv.side += ((q.sideways || 0) - cv.side) * f; cv.fov += (F - cv.fov) * f; cv.focus += (d - cv.focus) * f; cv.range += ((q.range || Math.max(9, d * 0.5)) - cv.range) * f; cv.dim += ((q.dim || 0) - cv.dim) * f;
    if (q.cut) q.cut = false; camera.position.copy(cEye); if (shakeV > 0) { shakeV = Math.max(0, shakeV - dt * 1.4); camera.position.x += (Math.random() - 0.5) * shakeV * 0.4; camera.position.y += (Math.random() - 0.5) * shakeV * 0.4; } if (Math.abs(camFov - cv.fov) > 0.01) { camera.fov = camFov = cv.fov; camera.updateProjectionMatrix(); }
    // During play, anything that stands between the lens and the nearest visible floor is only in the way: start drawing behind it.
    const half = (camera.fov * Math.PI) / 360 * (1 + 2 * Math.abs(cv.shift) / innerHeight), near = S.mode === "play" && S.time > S.hold - 1.4 ? Math.max(0.6, 0.86 * cv.focus * Math.sin(cam.pitch) / Math.sin(cam.pitch + half) * Math.cos(half)) : 0.6; if (Math.abs(near - camera.near) > 0.05) { camera.near += (near - camera.near) * (near < camera.near ? 1 : 0.2); camera.updateProjectionMatrix(); }
    camera.lookAt(cLook); if (Math.abs(cv.shift) > 0.5 || Math.abs(cv.side) > 0.5) camera.setViewOffset(innerWidth, innerHeight, cv.side, cv.shift, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); camera.updateMatrixWorld();
    G.U.uHero.value.copy(S.mode === "play" || S.mode === "menu" ? pl.pos : cLook).setY(S.mode === "forge" ? cLook.y - 1 : 0); G.U.uFade.value = S.mode === "play" || S.mode === "menu" || S.mode === "forge" ? 1 : 0;
  }
  const pin = (e, x, y, z, base) => { v.set(x, y, z).project(camera); e.style.transform = `translate(-50%,${base}) translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`; return v.z < 1; };
  // Like pin, but the label stops at the screen edge, so an answer is never hidden.
  // On a phone it also keeps clear of the two thumbs and of the question.
  const clear = (px, py, w) => { const box = (id) => $(id).getBoundingClientRect(), s = box("stick"), h = box("b-hit"), r = box("b-roll"), q = box("quest"); const low = py > Math.min(h.top, s.top) - 26, hit = low && px + w > r.left - 6, held = low && px - w < s.right + 6; if ((hit || held) && r.left - s.right < 2 * w + 14) py = Math.min(h.top, s.top) - 26; else if (hit) px = r.left - 6 - w; else if (held) px = s.right + 6 + w; if (px - w < q.right && py < q.bottom + 26 && FW.screen.low) px = q.right + 8 + w; return [px, py]; };
  const pinIn = (e, x, y, z, top, left, half) => { v.set(x, y, z).project(camera); const w = Math.max(34, half || 0); if (FW.pad.on && FW.screen.low) left = FW.screen.l; let px = Math.max(w + (left || 0), Math.min(innerWidth - w, ((v.x + 1) / 2) * innerWidth)), py = Math.max(top, Math.min(innerHeight - (px > innerWidth - 190 && !FW.pad.on ? 128 : 26), ((1 - v.y) / 2) * innerHeight)); if (FW.pad.on) [px, py] = clear(px, py, w); e.style.transform = `translate(-50%,-50%) translate(${px}px,${py}px)`; return [px, py]; };
  function moveTags() {
    if (S.mode !== "play") return; tags.forEach((t) => { const p = t.obj.position, near = t.rel ? t.rel.live && Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 14 : Math.hypot(p.x - pl.pos.x, p.z - pl.pos.z) < 8.5 && (t.i === save.stage || t.i < 0); t.e.hidden = !near; if (near) { pin(t.e, p.x, t.up, p.z, "-100%"); if (FW.pad.on && !free(((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight - 14, 8)) t.e.hidden = true; } });          // a name never lies over a button
    // One arrow always points at the next thing to do, and a small teal one at this court's relic.
    const Q = rifts[save.stage], b = FW.boss.B.state; let a = null, h = 2.4; if (RU.away()) { if (!RU.left()) { a = RU.exit(); h = 4; } } else if (Q && Q.boss) { if (b === "ask" || b === "asleep" || FW.boss.B.outside || FW.boss.out()) a = b === "ask" || b === "asleep" ? Q.at : { x: ISLES[4].x, z: ISLES[4].z + 8 }; else if (b === "wave") { const n = FO.list.map((n) => [Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z), n]).sort((p, q) => p[0] - q[0])[0]; if (n && n[0] > 9) { a = n[1]; h = n[1].K.tall + 0.6; } } } else if (Q) { if (S.ready) a = FEET.includes(Q.kind) ? null : Q.at; else if (Q.D.act !== "mine" || QU.Q[save.stage].clear) { a = S.court === save.stage ? QU.target(QU.Q[save.stage]) : { x: ISLES[save.stage].x, z: ISLES[save.stage].z }; if (a && a.h) h = a.h; } else { let bd = 1e9; ores.forEach((o) => { if (o.live && o.i === save.stage) { const d = Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z); if (d < bd) { bd = d; a = o; } } }); h = 2; } }
    const L = !RU.away() && !S.safe && QU.relics.find((r) => r.live && r.i === Math.max(0, S.court)); point($("aim2"), L && !(a && Math.hypot(a.x - L.x, a.z - L.z) < 3) ? L : null, 2, true); point($("aim"), a, h);
  }
  // A pointer stands over its target while that can be seen. When it cannot, it goes to the edge of the free part of the screen and turns to point there. It never lies on a button or a bar.
  let walls = [], wallT = -1; const rim = () => { if (S.time - wallT > 0.5 || S.time < wallT) { wallT = S.time; walls = [...document.querySelectorAll("#hud > :not(#keys):not(#skills), #skills button")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.width < innerWidth * 0.9); } return walls; };
  const free = (x, y, m) => x > m && x < innerWidth - m && y > m && y < innerHeight - m && !rim().some((r) => x > r.left - 14 && x < r.right + 14 && y > r.top - 12 && y < r.bottom + 14);
  function point(e, to, h, faint) {
    e.hidden = !to; if (!to) return; v.set(to.x, h, to.z).project(camera); const back = v.z > 1 ? -1 : 1, cx = innerWidth / 2, cy = innerHeight / 2, m = 26 + Math.max(FW.screen.l, FW.screen.r) * 0.6; let x = back * v.x * cx + cx, y = cy - back * v.y * cy, turn = 0;
    if (back > 0 && free(x, y - 14, m * 0.6)) { if (faint) { e.hidden = true; return; } y += Math.sin(S.time * 4) * 4; }
    else { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; let k = Math.min((cx - m) / Math.max(1e-3, Math.abs(ux)), (cy - m) / Math.max(1e-3, Math.abs(uy))); while (k > 40 && !free(cx + ux * k, cy + uy * k, m - 1)) k -= 6; k += Math.sin(S.time * 4) * 4; x = cx + ux * k; y = cy + uy * k; turn = Math.atan2(uy, ux) - Math.PI / 2; }
    e.classList.toggle("off", !!turn); e.style.transform = `translate(-50%,${turn ? "-50%" : "-100%"}) translate(${x}px,${y}px) rotate(${turn}rad)`;
  }
  let hoverT = 0; function cursor(dt) { if (S.mode !== "play" || (hoverT -= dt) > 0) return; hoverT = 0.12; const h = FW.player.hover(); if (h && h[2] === "mouse") { const u = pick(h[0], h[1]); document.body.classList.toggle("hot", !!u); document.body.classList.toggle("foe", !!(u && u.attack)); } }
  const realmApi = { caw: () => FW.audio.caw(), thunder: () => after(1.2, () => FW.audio.thunder()) };
  function tick(dt) {
    if (S.freeze > 0) { S.freeze -= dt; dt *= 0.12; }      // a beat of stillness when the hammer lands
    S.time += dt; G.U.uTime.value = S.time;
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t = Math.min(1, w.t + dt / w.dur); w.fn(w.t); if (w.t >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } }
    for (let i = timers.length - 1; i >= 0; i--) { const w = timers[i]; if ((w.t -= dt) <= 0) { timers.splice(i, 1); w.fn(); } }
    if (sayT > 0 && S.mode === "play" && (sayT -= dt) <= 0) $("tip").hidden = true; $("tip").style.visibility = S.mode === "play" ? "" : "hidden"; if (banT > 0 && (banT -= dt) <= 0) $("banner").hidden = true;
    FW.pad.update(dt, S.mode === "play"); if (S.mode !== "menu") { FW.player.update(dt, hero, S.mode === "play"); world(dt); RU.update(dt); } updateSparks(dt); moveCamera(dt); R.update(dt, S.time, S.mode === "title" ? v.set(4, 0, 0).clone() : pl.pos, camera, realmApi); FW.ask.update(dt); FW.forge.update(dt); FW.lesson.update(); moveTags(); cursor(dt); FW.story.update(dt);
  }
  const render = () => G.render(cv.focus, cv.range, cv.dim);
  function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); G.fit(); }

  let fps = 60;
  function boot() {
    scene = new T.Scene(); camera = new T.PerspectiveCamera(28, 1, 0.6, 700);
    try { renderer = G.init($("view"), scene, camera); } catch (e) { console.warn(e.message); $("title").hidden = true; $("nogl").hidden = false; return; }
    R.build(scene); initSparks(); QU.init({ scene, spot, roomy, power, burst, say, banner, tween, after, shake, hud, lit, ready: () => S.time > S.hold, anvil: (i) => ({ x: rifts[i].at.x, z: rifts[i].at.z, face: Math.atan2(-ISLES[i].dir[0], -ISLES[i].dir[1]) }), pin, pinIn, clearOf: (x, z, d) => [...ores, ...urns, ...QU.relics].every((o) => !o.live || Math.hypot(o.x - x, o.z - z) > d), stage: () => save.stage, started: (i) => rifts[i].started, found: (i) => { FOUND.push(i); save.relics++; const n = coins(15), k = MV.nextMove(); xp(5); M.save(); say(`Relic found! ` + (!k ? `+${n} coins.` : save.relics >= k.relics ? `Unlock ${k.name} in the Shop${coarse ? "" : " (B)"}.` : `${k.relics - save.relics} more to unlock ${k.name}.`), 4.5); } }); populate(); dress();
    beam = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 18, 16, 1, true), G.fxMat("void main(){ float a=pow(1.-vUv.y,2.2)*(.7+.3*sin(uTime*2.5+vUv.x*18.)); gl_FragColor=vec4(vec3(1.3,.55,.14)*a*.13,1.); }")); beam.layers.set(1); scene.add(beam);
    marker = new T.Mesh(spotGeo(), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); marker.layers.set(1); marker.visible = false; scene.add(marker);
    FW.story.init({ tween, after, burst, shake, mode: setMode, shot: (e, l, fov, cut) => (S.shot = { eye: new T.Vector3(...e), look: new T.Vector3(...l), fov, range: 40, cut }) });
    FW.boss.init(scene, { say, tide: LV, power: power(4), tween, after, shake, burst, banner, hud, playing: () => S.mode === "play", won: () => bossWon(), dodged: () => { burst(v.copy(pl.pos).setY(1), "#46e6dc", 14, 5); FW.audio.tick(); },
      cine: (sec) => { FW.player.stop(); setMode("cut"); const h = FW.boss.home(); S.shot = { eye: new T.Vector3(h.x - 8, 4.5, h.z + 27 + (TH.boss.far || 0)), look: new T.Vector3(h.x, 5.5 + (TH.boss.far || 0) * 0.25, h.z), fov: 40 }; after(sec, () => { if (S.mode === "cut") setMode("play"); }); }, resume: () => { if (S.mode === "play") openRift(rifts[4]); },
      shot: (e, l, fov) => { setMode("cut"); S.shot = { eye: new T.Vector3(...e), look: new T.Vector3(...l), fov, range: 40 }; }, free: () => { if (S.mode === "cut") setMode("play"); S.hp = HEARTS(); pl.shield = 2; hud(); }, size: (k) => hero.o.scale.setScalar(k), pose: (sec) => { FW.player.act("cast", sec); }, blow: (sec) => FW.player.act("heavy", sec) });
    FO.init(scene, camera, { level: LV, hp: () => S.hp, met: meet, burst, sound: (k) => FW.audio[k](), slam: (n) => { FW.audio.slam(); shake(0.4); burst(v.set(n.x, 0.2, n.z), "#ff5a4a", 34, 8); }, died: (n) => { FW.audio.coin(); coins(n.coins); if (n.stole > 0 && S.hp > 0) { S.hp = Math.min(HEARTS(), S.hp + n.stole); burst(v.copy(pl.pos).setY(1.2), "#ff5a78", 26, 4); hud(); } if (n.rank > 1) say(`${n.Rk.pay}× coins!`, 2.4); if (boon("heart") && S.hp > 0 && S.hp < HEARTS()) { S.hp = Math.min(HEARTS(), S.hp + 0.5); burst(v.copy(pl.pos).setY(1.2), "#ff4a5e", 16, 4); } xp(n.xp); } });
    FW.forge.init(scene, camera, { tween, after, left: () => setMode("play") });
    MV.init({ scene, save, level: LV, coins: () => sv.coins, burst, shake, say, use: skill }); RU.init({ scene, save, coarse, roomy, burst, say, banner, tween, after, shake, hud, coins, keep: () => M.save(), mode: setMode, shot: (e, l, fov) => (S.shot = { eye: new T.Vector3(...e), look: new T.Vector3(...l), fov, range: 40 }), playing: () => S.mode === "play" }); $("qf-start").onclick = RU.begin; if (tester()) { MV.outfit(LV); MV.SKILLS.forEach((k) => MV.has(k.id) || save.moves.push(k.id)); const want = MV.SKILLS.reduce((t, k) => t + (MV.has(k.id) ? 0 : k.relics) + (k.ups || []).slice(MV.has(k.id) ? MV.up(k.id) : 0).reduce((a, b) => a + b, 0), 0); save.relics = Math.max(save.relics, want); if (sv.coins < 20000) M.addCoins(20000 - sv.coins); } MV.buttons(); S.hp = HEARTS(); FW.pad.init({ attack, use: () => { const h = handy(); return h && h.name; } }); FW.player.bindInput($("view"), { key, press, tap, heavy, heavyNow: () => MV.use("heavy"), heavyUp: () => !(MV.cds.heavy > 0), speed: () => MV.weapon().speed, fighting: () => S.time - S.lastHit < 0.8 || pl.swing > 0, ground, strike, boon, hurt, trail: () => burst(v.copy(pl.pos).setY(0.4 + Math.random() * 0.9), "#7fd6ff", 6, 2.4), playing: () => S.mode === "play", step: () => { FW.audio.step(); burst(v.copy(pl.pos).setY(0.06), "#4a6a78", 2, 1.6); }, ward: () => { if (!boon("ward") || S.ward > 0) return false; S.ward = SHIELD; burst(v.copy(pl.pos).setY(1), "#ffd98a", 30, 6); FW.audio.clang(); return true; } });
    addEventListener("resize", resize); resize();
    $("go").onclick = () => enter(); $("name").onkeydown = (e) => { if (e.key === "Enter") enter(); }; castle(); $("b-menu").onclick = () => menu(true); document.querySelectorAll("#tabs button").forEach((b) => (b.onclick = () => camp(b.dataset.tab))); pictures(); $("m-close").onclick = () => menu(false); $("m-learn").onclick = learn; $("u-go").onclick = advised; $("u-map").onclick = () => { M.save(); again(false); }; $("m-map").onclick = () => { M.save(); again(false); }; $("m-sound").onclick = () => { $("m-sound").textContent = "Sound: " + (FW.audio.toggle() ? "on" : "off"); }; $("e-go").onclick = () => again(LV < FLOORS.length); $("e-again").onclick = replay; $("e-bounty").onclick = hunt; $("e-shop").onclick = shopEnd; $("b-ranks").onclick = () => board(0); $("lb-close").onclick = () => ($("lb").hidden = true); $("e-map").onclick = () => again(false); addEventListener("pagehide", () => S.mode !== "title" && S.mode !== "end" && M.save());
    const sound = () => { $("b-sound").textContent = $("m-sound").textContent = "Sound: " + (FW.audio.isOn() ? "on" : "off"); }; sound(); $("b-sound").onclick = () => { FW.audio.toggle(); sound(); };
    ["pointerdown", "keydown"].forEach((e) => addEventListener(e, () => S.mode === "title" && FW.audio.start(), true));      // a browser plays nothing before the first tap or key
    document.body.dataset.mode = "title"; document.body.dataset.theme = TH.id;
    G.compile(); G.probe(18); let last = performance.now(); const loop = (now) => { requestAnimationFrame(loop); const ms = now - last; last = now; if (FW.manual) return; if (G.probed(ms)) return; if (ms > 0 && ms < 500) fps += (1000 / ms - fps) * 0.05; tick(Math.min(0.05, ms / 1000)); if (!document.hidden && S.time > 1) G.pace(ms); render(); }; requestAnimationFrame(loop);
    FW.test = { S, save, board: () => M.board(BOARD(LV)), rifts, ores, foes: FO, quests: QU, urns, COURTS, LV, tick, render, hud, camera, scene, info: () => G.info(), openRift, strike, bossWon: (res) => { S.boss = res; bossWon(true); } };       // used by tests/play.js
    if (M.get("fractura.go")) { M.put("fractura.go", ""); play(); }
  }
  try { boot(); } finally { $("load").remove(); }
})(window);

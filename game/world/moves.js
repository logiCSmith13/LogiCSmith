/* FRACTURA 3D — what the smith can own and do: weapons and armour (coins), special moves (relics).
   Nothing here touches the maths. Prices are set so a full set takes weeks of short sessions, not one afternoon.
     light  left click      heavy  right click      sweep Q · fire R · chain C · swords V */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, FO = () => FW.foes, G = FW.gfx, { pl } = FW.player;
  const WEAPONS = [
    { id: "hammer", name: "Smith's Hammer", dmg: 1, speed: 1, text: "3rd hit: 60% harder." },
    { id: "saber", name: "Dusk Saber", dmg: 1.25, speed: 1.3, text: "3rd hit: 60% harder." },
    { id: "flame", name: "Flamebrand", dmg: 1.6, speed: 1.1, text: "3rd hit: sets enemies on fire." },
    { id: "storm", name: "Stormfang", dmg: 2, speed: 1.15, text: "3rd hit: lightning hits 3 enemies." },
    { id: "night", name: "Nightfall", dmg: 2.5, speed: 1.05, text: "3rd hit: 3 swords chase enemies." },
    { id: "dawn", name: "Dawnbreaker", dmg: 3.1, speed: 1.15, text: "3rd hit: a ring of fire around you." },
    { id: "comet", name: "Starfall", dmg: 3.8, speed: 1.1, text: "3rd hit: a star falls on your enemy." },
    { id: "prism", name: "Prism Edge", dmg: 4.6, speed: 1.12, text: "3rd hit: 3 rays of light cut through." },
    { id: "halo", name: "Halo Blade", dmg: 5.5, speed: 1.12, text: "3rd hit: a gold ring flies out and back." },
  ];
  const pct = (k) => Math.round((k - 1) * 100); 
  const ARMOUR = [
    { id: "cloth", name: "Smith's Apron", def: 0, hearts: 0, text: "No protection." },
    { id: "leather", name: "Rain Leathers", def: 0.2, hearts: 0, text: "" },
    { id: "chain", name: "Drowned Mail", def: 0.35, hearts: 1, text: "" },
    { id: "plate", name: "Keeper's Plate", def: 0.5, hearts: 1, text: "" },
    { id: "titan", name: "Titanbone", def: 0.6, hearts: 2, text: "" },
    { id: "clock", name: "Clockwork Plate", def: 0.7, hearts: 3, text: "" },
    { id: "thunder", name: "Thunder Plate", def: 0.8, step: 0.015, hearts: 4, text: "" },
    { id: "mirror", name: "Mirror Mail", def: 0.85, step: 0.01, hearts: 5, text: "" },
    { id: "seraph", name: "Seraph Plate", def: 0.89, step: 0.01, hearts: 6, text: "" },
  ];
  // Each unlock hits harder than the one before and takes longer to come back. On one enemy, in light blows: 1.3, 2.8, 3.4, 4.8. tests/powers.js checks it.
  const SKILLS = [
    { id: "heavy", tag: "Heavy", name: "Heavy strike", key: "RMB", say: "Right click", relics: 0, cd: 1.5, text: "2.4× damage. Breaks shields." },
    { id: "sweep", tag: "Whirl", name: "Whirl", key: "Q", relics: 2, cd: 5, text: "Hits every enemy around you.", ups: [2, 3, 4], more: "25% more damage", last: "They bleed." },
    { id: "fire", tag: "Fire", name: "Fire burst", key: "R", relics: 4, cd: 10, text: "Burns every enemy around you.", ups: [3, 4, 5], more: "Wider ring", last: "They keep burning." },
    { id: "chain", tag: "Bolt", name: "Chain lightning", key: "C", relics: 5, cd: 14, text: "Lightning hits up to 5 enemies.", ups: [3, 5, 7], more: "1 extra bolt", last: "They get shocks." },
    { id: "swords", tag: "Swords", name: "Dark swords", key: "V", relics: 7, cd: 18, text: "5 swords chase enemies far away.", ups: [4, 6, 8], more: "20% more damage", last: "They are poisoned." },
  ];
  // Relics also make a move stronger, three times. The third time it leaves something behind: a share of the enemy's full health on every tick, less on big and crowned ones.
  // The castle has 19 levels with 4 relics each. All unlocks (18) and all upgrades (54) cost 72, so 4 may be missed.
  const TOP = 3, AIL = { sweep: { ticks: 3, hex: "#ff3a4a" }, fire: { ticks: 4, hex: "#ff8a2c" }, chain: { ticks: 5, hex: "#8fe0ff" }, swords: { ticks: 6, hex: "#7dff6a" } }, SHARE = 0.05, SHARE_BIG = 0.025, BEAT = 0.8;
  const by = (list, id) => list.find((x) => x.id === id) || list[0], cds = {}, shots = [], fx = []; let api, scene, save;
  // Gear grows in small steps, so nearly every level cleared buys one. Each piece goes to +3, and then the next piece can be bought: 36 steps for weapons, 36 for armour. An armour is never weaker than the one before it, so the steps get smaller near the top.
  // COST is the whole economy: the price of each step. tests/campaign.js plays through it and counts the clears.
  const PLUS = 3, COST = [0, 350, 600, 750, 950, 1150, 1450, 1750, 2050, 2350, 2500, 2750, 3000, 3300, 3600, 3900, 4200, 4500, 4800, 5100, 5400, 5700, 6000, 6300, 6600, 6900, 7200, 7500, 7800, 8100, 8400, 8700, 9000, 9300, 9600, 9900]; [WEAPONS, ARMOUR].forEach((l) => l.forEach((k, i) => (k.price = COST[i * (PLUS + 1)])));
  // POWER is what a level asks for. Every gear step is worth 5 and every experience level 2. Under it, blows glance off and hits hurt more, a little at first and then a lot.
  const STEP = 25, HARD = [1, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2, 2.1, 2.2, 2.3, 2.4], needOf = (n) => STEP * (n - 1);      // the same step up for every level, so every level costs the same 2 to 3 repeats
  // Going back to a level that is already cleared, for a bounty or a better time: its enemies grow with the weapon and armour that are worn right now,
  // so nothing falls to one blow and best times stay fair. FIRST: what a smith deals, and the share of harm the armour stops, on first reaching each level.
  // Better gear still brings its speed, its health and its trick. Gear no better than on the first visit changes nothing. Worked out at every blow, so a change of gear in the middle of a level changes it too.
  const FIRST = [[1, 0], [1.16, 0.03], [1.44, 0.09], [1.69, 0.23], [1.98, 0.29], [2.28, 0.41], [2.76, 0.5], [3.14, 0.59], [3.81, 0.6], [4.1, 0.69], [4.77, 0.73], [5.62, 0.79], [6.43, 0.83], [7.36, 0.85], [8.05, 0.87]], first = () => FIRST[Math.min(api.level, FIRST.length) - 1], back = () => (save.told || []).includes(api.level) && lack() <= 0;
  const keen = () => { if (!back()) return 1; const r = (weapon().dmg * (1 + 0.06 * plus(weapon())) * might()) / first()[0]; return r <= 1 ? 1 : (1 + 0.25 * Math.min(1, (r - 1) / 0.4)) * Math.pow(r, 0.95); }, sharp = () => { if (!back()) return 1; const r = (1 - first()[1]) / (1 - guard(armour(), plus(armour()))); return r <= 1 ? 1 : (1 + 0.15 * Math.min(1, (r - 1) / 0.4)) * Math.pow(r, 0.9); };
  const LV = () => g.FracturaMastery.level(g.FracturaMastery.state().xp), might = () => 1 + 0.03 * (LV() - 1), plus = (k) => save.plus[k.id] || 0, dmg = () => weapon().dmg * (1 + 0.06 * plus(weapon())) * might() * bite() * (1 + 0.1 * help()) / keen();      // every experience level: 3% more damage
  const weapon = () => by(WEAPONS, save.weapon), armour = () => by(ARMOUR, save.armour), guard = (k, p) => k.def + (k.step || 0.03) * p, hearts = () => 5 + armour().hearts, has = (id) => id === "heavy" || save.moves.includes(id);
  const up = (id) => save.up[id] || 0, upCost = (s) => (s.ups && has(s.id) && up(s.id) < TOP ? s.ups[up(s.id)] : 0), boost = (id) => 1 + (id === "sweep" ? 0.25 : id === "swords" ? 0.2 : 0) * up(id), reach = () => 5.2 + 0.9 * up("fire");
  function raise(id) { const s = by(SKILLS, id), c = upCost(s); if (!c || save.relics < c) return false; save.relics -= c; save.up[id] = up(id) + 1; return true; }
  const canSpend = () => { const n = nextMove(); return !!(n && save.relics >= n.relics) || SKILLS.some((s) => { const c = upCost(s); return c > 0 && save.relics >= c; }); };
  const afflict = (n, id) => { if (n.live && !n.fake && up(id) >= TOP) (n.ail = n.ail || {})[id] = { left: AIL[id].ticks, t: BEAT }; };
  const at = (list, k) => list.indexOf(k) * (PLUS + 1) + plus(k), rank = (list, id, p) => { const i = Math.max(0, list.findIndex((k) => k.id === id)); return i * (PLUS + 1) + Math.min(PLUS, Math.max(0, Math.floor(+(p || {})[list[i].id]) || 0)); }, powerOf = (d) => { const c = d.isle1 || {}; return 10 + 5 * (rank(WEAPONS, c.weapon, c.plus) + rank(ARMOUR, c.armour, c.plus)) + 2 * (g.FracturaMastery.level(d.xp || 0) - 1); }, power = () => powerOf({ xp: g.FracturaMastery.state().xp, isle1: save }), need = () => needOf(api.level), lack = (n) => Math.max(0, needOf(n || api.level) - power());
  // No fight is a wall. Each knockdown in the same fight quietly makes the next try easier: 10% more damage dealt and 13% less taken, up to six times. Only for a player with the Power the level asks for.
  let grit = 0; const fell = () => { grit = Math.min(6, grit + 1); }, fresh = () => { grit = 0; }, help = () => (lack() ? 0 : grit);
  const bite = () => Math.max(0.05, 1 - lack() / 50), harm = () => (HARD[Math.min(api.level, HARD.length - 1)] * (1 + lack() / 40) / (1 + 0.15 * help())) * (1 - guard(armour(), plus(armour()))) * sharp();      // damage dealt, damage taken
  const title = (k, p) => k.name + (p ? ` +${p}` : ""), about = (k, p) => (k.def === undefined ? (k.dmg * (1 + 0.06 * p) === 1 ? "Starter weapon. " : `+${pct(k.dmg * (1 + 0.06 * p))}% damage${k.speed > 1 ? `, +${pct(k.speed)}% speed` : ""}. `) + k.text : guard(k, p) ? `${Math.round(guard(k, p) * 100)}% less damage taken.${k.hearts ? ` +${k.hearts * 20}% health.` : ""}` : "No protection.");
  // The next step for one kind of gear: put on something better that is already owned, make what is worn stronger, or buy the next piece. Null when there is nothing left.
  const KINDS = { weapon: [WEAPONS, "weapons"], armour: [ARMOUR, "armours"] };
  function next(key) {
    const [list, own] = KINDS[key], now = by(list, save[key]), i = list.indexOf(now), best = list.filter((k) => save[own].includes(k.id)).pop(), p = plus(now);
    if (list.indexOf(best) > i) return { key, own, item: best, plus: plus(best), price: 0, mine: true }; if (p < PLUS) return { key, own, item: now, plus: p + 1, price: COST[at(list, now) + 1] }; return list[i + 1] ? { key, own, item: list[i + 1], plus: 0, price: list[i + 1].price } : null;
  }
  const upgrades = () => ["weapon", "armour"].map(next).filter(Boolean).sort((a, b) => !!b.mine - !!a.mine || a.price - b.price);
  // Takes the step. The coins are the caller's business.
  function wear(u) { if (!save[u.own].includes(u.item.id)) save[u.own].push(u.item.id); save.plus[u.item.id] = u.plus; save[u.key] = u.item.id; }
  // For the name Test: gear for the level, so every level plays the way it does for a student who has just reached it. Strong gear from a high level is taken off again on a low one. What is bought after that stays until the level changes.
  const STARS = [1, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];      // the experience level tests/campaign.js has on reaching each level
  function outfit(n) { if (save.fit !== n) { save.fit = n; g.FracturaMastery.state().xp = 50 * Math.pow(STARS[Math.min(n, STARS.length) - 1] - 1, 2); Object.assign(save, { weapon: "hammer", weapons: ["hammer"], armour: "cloth", armours: ["cloth"], plus: {} }); } for (let i = 0; i < 90 && lack() > 0; i++) { const u = upgrades()[0]; if (!u) return; wear(u); } }
  function init(a) { api = a; scene = a.scene; save = a.save; const p = save.plus && typeof save.plus === "object" ? save.plus : {}; save.plus = {}; WEAPONS.concat(ARMOUR).forEach((k) => { if (Number.isInteger(p[k.id]) && p[k.id] > 0) save.plus[k.id] = Math.min(PLUS, p[k.id]); }); const q = save.up && typeof save.up === "object" ? save.up : {}; save.up = {}; SKILLS.forEach((k) => { if (k.ups && has(k.id) && Number.isInteger(q[k.id]) && q[k.id] > 0) save.up[k.id] = Math.min(TOP, q[k.id]); }); }

  // ---- effects ----
  const show = (m, dur, fn) => { m.layers.set(1); m.traverse((o) => o.layers.set(1)); scene.add(m); fx.push({ m, t: 0, dur, fn }); };
  const flameGeo = new T.RingGeometry(0.25, 1, 40, 4), boltGeo = new T.BoxGeometry(1, 1, 1);
  function flames(x, z, face, arc, r) {                                  // arc: half-angle in radians, π for a full ring
    const mat = G.fxMat(`uniform float uK, uA, uF; void main(){ vec2 p=vUv*2.-1.; float l=length(p), a=atan(p.x,-p.y)-uF; a=abs(atan(sin(a),cos(a))); float n=vn(p*26.+uTime*vec2(3.,-9.))*.6+vn(p*61.-uTime*vec2(5.,4.))*.4, k=min(uK,1.), e=l+n*.34; float body=(1.-smoothstep(k-.10,k+.04,e))*smoothstep(k-.62,k-.08,e)*(1.-smoothstep(.78,1.,l+n*.16)); float s=body*(1.-smoothstep(uA-.2,uA+.02,a+n*.14))*(1.-k*k)*smoothstep(.25,.6,n+body*.35); gl_FragColor=vec4(mix(vec3(1.5,.16,.015),vec3(1.7,.72,.14),n*body)*s,1.); }`, { uK: { value: 0 }, uA: { value: arc }, uF: { value: face } });
    [0.12, 0.55, 1].forEach((h, i) => { const m = new T.Mesh(flameGeo, mat); m.rotation.x = -Math.PI / 2; m.position.set(x, h, z); m.scale.setScalar(r * (1 - i * 0.12)); show(m, 0.6, (t) => { mat.uniforms.uK.value = Math.min(1, 0.15 + t * 0.85); m.position.y = h + t * 0.5; }); });
    for (let i = 0; i < 14; i++) { const a = face + (Math.random() * 2 - 1) * arc, d = 1 + Math.random() * (r - 1); api.burst(P.set(x + Math.sin(a) * d, 0.4, z + Math.cos(a) * d), "#ff8a2c", 2, 5); }
  }
  const P = new T.Vector3();
  function bolt(a, b) {
    const o = new T.Group(), mat = new T.MeshBasicMaterial({ color: new T.Color(1.6, 3.4, 5), transparent: true, blending: T.AdditiveBlending, depthWrite: false }), n = 7; let p = a.clone();
    for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(new T.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7)); const m = new T.Mesh(boltGeo, mat); m.position.copy(p).lerp(q, 0.5); m.scale.set(0.07, 0.07, p.distanceTo(q)); m.lookAt(q); o.add(m); p = q; }
    show(o, 0.32, (t) => (mat.opacity = 1 - t)); api.burst(b, "#8fd8ff", 10, 5);
  }
  const near = (x, z, r, skip) => FO().list.filter((n) => n.live && n.st !== "blink" && !(skip && skip.has(n)) && Math.hypot(n.x - x, n.z - z) < r + n.K.body).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  const top = (n) => new T.Vector3(n.x, n.K.up, n.z);
  function burn(x, z, face, arc, r, dmg, id) { flames(x, z, face, arc, r); FW.audio.fire(); let any = false; near(x, z, r).forEach((n) => { const d = Math.atan2(n.x - x, n.z - z) - face; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > arc) return; if (FO().hurt(n, dmg, x, z, true)) { any = true; n.burn = 2.4; n.burnBy = dmg * 0.22; if (id) afflict(n, id); } }); return any; }
  function chain(x, y, z, count, dmg, id) {
    const hit = new Set(); let from = new T.Vector3(x, y, z); FW.audio.zap();
    for (let i = 0; i < count; i++) { const n = near(from.x, from.z, i ? 5.5 : 9, hit)[0]; if (!n) break; hit.add(n); const to = top(n); bolt(from, to); FO().hurt(n, dmg * Math.pow(0.88, i), from.x, from.z, true); if (id) afflict(n, id); from = to; }
    if (id && hit.size) for (let i = 0; i < up(id); i++) { const all = near(x, z, 9), n = all[i % Math.max(1, all.length)]; if (!n) break; bolt(new T.Vector3(x + (i - 1) * 0.9, y + 0.7, z), top(n)); FO().hurt(n, dmg * 0.18, x, z, true); afflict(n, id); }      // the extra bolts come straight from the smith
    return hit.size > 0;
  }
  let swordG; function swords(count, dmg, id) {
    if (!swordG) { const v = new FW.Vox(0.075); v.box(0, 0, -9, 0, 0, 7, [0x2b1d4d, 0x3a2768]).box(-1, 0, -7, 1, 0, 3, [0x2b1d4d, 0x3a2768]).box(0, 1, -8, 0, 1, 5, 0x9a5cff, { glow: 0.8 }).box(-3, 0, 4, 3, 0, 4, 0x6b4bb0).box(0, 0, 5, 0, 0, 8, 0x15101f); swordG = v.geometry(-0.5, 0, -0.5); }
    FW.audio.blades(); const used = new Set(); for (let i = 0; i < count; i++) { const a = pl.face + (i - (count - 1) / 2) * 0.5, m = new T.Mesh(swordG, G.solid), n = near(pl.pos.x, pl.pos.z, 13, used)[0] || near(pl.pos.x, pl.pos.z, 13)[0]; if (n) used.add(n); m.position.set(pl.pos.x + Math.sin(a) * 0.9, 1.5, pl.pos.z + Math.cos(a) * 0.9); scene.add(m); shots.push({ m, a, n, dmg, id, t: 0, wait: 0.12 + i * 0.07 }); }
  }
  const rayGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  function rays(x, z, face, dmg) {                                       // light goes into the blade white and comes out in three colours. Each ray goes through everything in its way
    const hit = new Set(), L = 8; FW.audio.chime(); [[-0.42, 4, 0.5, 1.9], [0, 3, 3, 3.4], [0.42, 0.5, 2.6, 4]].forEach(([k, ...c]) => { const a = face + k, sx = Math.sin(a), sz = Math.cos(a), mat = new T.MeshBasicMaterial({ color: new T.Color(...c), transparent: true, opacity: 0, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false }), o = new T.Group(); [0, 1].forEach((r) => { const m = new T.Mesh(rayGeo, mat); m.rotation.z = r * 1.57; o.add(m); }); o.position.set(x + sx * 0.6, 1.1, z + sz * 0.6); o.rotation.y = a; show(o, 0.42, (t) => { mat.opacity = 0.8 * (1 - t * t); o.scale.set(0.34 * (1 - t * 0.7), 0.34 * (1 - t * 0.7), L * Math.min(1, t * 5)); });
      near(x, z, L).forEach((n) => { const dx = n.x - x, dz = n.z - z, u = dx * sx + dz * sz; if (u < -0.3 || Math.abs(dx * sz - dz * sx) > 0.6 + n.K.body || hit.has(n)) return; hit.add(n); api.burst(P.set(n.x, 1.1, n.z), "#ffffff", 10, 5); FO().hurt(n, dmg, x, z, true); }); });
  }
  let hoopG; function hoop(dmg) {                                        // a ring of gold goes out as far as it can and comes home, and cuts on both ways
    if (!hoopG) { const v = new FW.Vox(0.13); for (let a = -9; a <= 9; a++) for (let b = -9; b <= 9; b++) { const e = Math.hypot(a, b), t = Math.atan2(a, b), k = Math.abs(((t / 6.283) * 8 + 8) % 1 - 0.5); if (e > 5.4 && e < 7.4 + (k < 0.16 ? 1.8 : 0)) v.box(a, 0, b, a, 0, b, e < 6.3 ? 0xfff4d0 : [0xffc84a, 0xffd870], { glow: 0.8 }); } hoopG = v.geometry(-0.5, -0.5, -0.5); }
    const m = new T.Mesh(hoopG, G.solid), sx = Math.sin(pl.face), sz = Math.cos(pl.face), x0 = pl.pos.x, z0 = pl.pos.z, met = [new Set(), new Set()]; FW.audio.swing(); FW.audio.chime(); show(m, 0.95, (t) => { const u = Math.sin(t * Math.PI) * 7.5, h = t > 0.5 ? (t - 0.5) * 2 : 0; m.position.set(x0 + (pl.pos.x - x0) * h + sx * u, 1.1, z0 + (pl.pos.z - z0) * h + sz * u); m.rotation.y = t * 30; if (t < 1) api.burst(m.position, "#ffd870", 2, 2); near(m.position.x, m.position.z, 1.5).forEach((n) => { const s = met[t < 0.5 ? 0 : 1]; if (s.has(n)) return; s.add(n); api.burst(P.set(n.x, 1.1, n.z), "#fff0c0", 12, 5); FO().hurt(n, dmg, m.position.x, m.position.z, true); }); });
  }
  let starG; function meteor(dmg) {                                     // a star comes down on the nearest enemy, and on whoever stands beside it
    const n = near(pl.pos.x, pl.pos.z, 9)[0]; if (!n) return; if (!starG) { const v = new FW.Vox(0.13), o = { glow: 0.9 }; for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) { const t = Math.atan2(a, b), e = Math.hypot(a, b), r = 3 + 4 * Math.pow(Math.abs(Math.cos(t * 2.5)), 2.2); if (e <= r) v.box(a, b, e < 3 ? -1 : 0, a, b, e < 3 ? 1 : 0, e < 2.4 ? 0xffffff : [0x9fd8ff, 0xc4e8ff], o); } starG = v.geometry(-0.5, -0.5, -0.5); }
    const m = new T.Mesh(starG, G.solid), k = Math.random() < 0.5 ? 1 : -1; let hit = false; show(m, 0.5, (t) => { const e = t * t; m.position.set(n.x + k * 4 * (1 - e), 1 + 9 * (1 - e), n.z - 3 * (1 - e)); m.rotation.z = t * 9; if (t < 1) api.burst(m.position, "#bfe4ff", 2, 2); else if (!hit) { hit = true; api.burst(m.position, "#dff2ff", 36, 9); FW.audio.slam(); near(m.position.x, m.position.z, 2.3).forEach((q) => FO().hurt(q, dmg, m.position.x, m.position.z, true)); } }); FW.audio.chime();
  }
  function fly(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], p = s.m.position; s.t += dt; if (s.wait > 0) { s.wait -= dt; p.y += dt * 1.6; s.m.rotation.set(0, s.a + Math.PI, 0); continue; } if (!s.n || !s.n.live) s.n = near(p.x, p.z, 9)[0]; const c = s.n ? top(s.n) : null;
      if (c) { const d = Math.atan2(c.x - p.x, c.z - p.z) - s.a; s.a += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * (Math.hypot(c.x - p.x, c.z - p.z) < 3 ? 34 : 9)); p.y += (c.y - p.y) * Math.min(1, dt * 6); } p.x += Math.sin(s.a) * 15 * dt; p.z += Math.cos(s.a) * 15 * dt; s.m.rotation.set(0, s.a + Math.PI, s.t * 9);
      let done = s.t > 2.2; if (c && s.n.st !== "blink" && Math.hypot(c.x - p.x, c.z - p.z) < 0.8) { done = true; FO().hurt(s.n, s.dmg, p.x - Math.sin(s.a), p.z - Math.cos(s.a)); if (s.id) afflict(s.n, s.id); FW.audio.hit(); }
      if (done) { api.burst(p, "#9a5cff", 14, 5); scene.remove(s.m); shots.splice(i, 1); }
    }
  }
  function update(dt) {
    Object.keys(cds).forEach((k) => (cds[k] = Math.max(0, cds[k] - dt))); fly(dt); for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t = Math.min(1, e.t + dt / e.dur); e.fn(e.t); if (e.t >= 1) { scene.remove(e.m); fx.splice(i, 1); } }
    FO().list.slice().forEach((n) => { if (n.ail) Object.keys(n.ail).forEach((id) => { const a = n.ail[id]; if (!a || !n.live || (a.t -= dt) > 0) return; a.t = BEAT; if (--a.left <= 0) delete n.ail[id]; for (let i = 0; i < 3; i++) api.burst(P.set(n.x + (Math.random() - 0.5) * 0.7, 0.8 + i * 0.6, n.z + (Math.random() - 0.5) * 0.7), AIL[id].hex, 5, 2.4); FO().hurt(n, n.max * (n.kind === "eight" || n.rank ? SHARE_BIG : SHARE) * bite(), n.x, n.z, "burn"); }); });
    FO().list.slice().forEach((n) => { if (!(n.burn > 0)) return; n.burn -= dt; if ((n.tick = (n.tick || 0.5) - dt) <= 0) { n.tick = 0.5; api.burst(P.set(n.x, 1, n.z), "#ff8a2c", 5, 3); FO().hurt(n, n.burnBy, n.x, n.z, "burn"); } }); paint();
  }
  // The weapon's own trick, on every third hit in a row.
  function special() { const w = weapon(), x = pl.pos.x, z = pl.pos.z, d = dmg(); if (w.id === "flame") burn(x, z, pl.face, 1.05, 4.6, d * 0.7); if (w.id === "storm") chain(x, 1.4, z, 3, d * 0.8); if (w.id === "night") swords(3, d * 0.8); if (w.id === "dawn") burn(x, z, 0, 3.2, 3.8, d * 0.75); if (w.id === "comet") meteor(d * 0.9); if (w.id === "prism") rays(x, z, pl.face, d * 0.75); if (w.id === "halo") hoop(d * 0.8); }
  function use(id) {                                                    // → true when the move started
    const s = by(SKILLS, id); if (!has(id)) { api.say(`${s.name}: unlock it in the Shop with ${s.relics} relics.`, 2.5); return false; } if (cds[id] > 0) return false;
    if (!FW.player.swing(id === "heavy" ? "heavy" : id === "sweep" ? "sweep" : "cast", id)) return false; cds[id] = s.cd; if (id !== "heavy") { const n = near(pl.pos.x, pl.pos.z, 10)[0]; if (n) pl.face = Math.atan2(n.x - pl.pos.x, n.z - pl.pos.z); } return true;
  }
  function cast(id) { const w = dmg(), x = pl.pos.x, z = pl.pos.z; if (id === "fire") { burn(x, z, 0, 3.2, reach(), 1.5 * w, "fire"); api.shake(0.3); } if (id === "chain" && !chain(x, 1.5, z, 5, 3.4 * w, "chain")) { cds.chain = 0.6; api.say("No enemy close enough.", 1.6); } if (id === "swords") swords(5, 0.95 * boost("swords") * w, "swords"); }

  // ---- buttons on the play screen ----
  const ICON = { heavy: '<path d="M5 19 14 10M11 5l8 8-3 3-8-8z"/>', sweep: '<path d="M20 12a8 8 0 1 1-4-7M16 1v5h5"/>', fire: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-5 4-10 4 2 3 5 5 7 1-1 1-2 1-3 2 2 3 4 3 6 0 4-3 6-7 6z"/>', chain: '<path d="M13 2 5 13h6l-2 9 10-13h-7z"/>', swords: '<path d="M4 20 17 7V3h-4L3 14M14 17l3 3M20 14l-9-9"/>' }, icon = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;
  const LOCK = '<svg class="lock" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4.5" y="11" width="15" height="10" rx="2" fill="currentColor"/></svg>';
  let bar, els = {}; function buttons() { bar = document.getElementById("skills"); bar.innerHTML = ""; els = {}; SKILLS.filter((s) => FW.pad.on || has(s.id)).forEach((s) => { const e = document.createElement("button"); e.type = "button"; e.title = `${s.name}. ${s.text}`; e.dataset.skill = s.id; e.setAttribute("aria-label", s.name); e.innerHTML = icon(s.id) + `<small>${matchMedia("(pointer: coarse)").matches ? s.tag : s.key}</small><i></i>`; e.addEventListener("pointerdown", (q) => { q.preventDefault(); api.use(s.id); }); if (!has(s.id)) { e.classList.add("locked"); e.setAttribute("aria-label", s.name + ", locked"); e.insertAdjacentHTML("beforeend", LOCK); } bar.appendChild(e); els[s.id] = e; }); }
  function paint() { Object.keys(els).forEach((k) => { const f = Math.ceil(((cds[k] || 0) / by(SKILLS, k).cd) * 40) / 40, e = els[k]; if (e._f !== f) { e._f = f; e.style.setProperty("--cd", f); e.classList.toggle("cool", f > 0); } }); }
  const nextMove = () => SKILLS.find((s) => !has(s.id));
  Object.assign(FW, { moves: { WEAPONS, ARMOUR, SKILLS, icon, init, weapon, dmg, armour, hearts, has, use, cast, special, update, buttons, bite, harm, keen, sharp, fell, fresh, power, powerOf, need, needOf, lack, plus, title, about, next, upgrades, wear, outfit, PLUS, COST, nextMove, up, TOP, upCost, raise, canSpend, afflict, boost, reach, cds, shots } });
})(window);

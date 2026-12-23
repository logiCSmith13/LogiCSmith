/* FRACTURA 3D — what the smith can own and do: weapons and armour (coins), special moves (relics).
   Nothing here touches the maths. Prices are set so a full set takes weeks of short sessions, not one afternoon.
     light  left click      heavy  right click      sweep Q · fire R · chain C · swords V */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, FO = () => FW.foes, G = FW.gfx, { pl } = FW.player;
  const WEAPONS = [
    { id: "hammer", name: "Smith's Hammer", price: 0, dmg: 1, speed: 1, text: "Every third hit lands heavy." },
    { id: "saber", name: "Dusk Saber", price: 300, dmg: 1.25, speed: 1.3, text: "Every third hit lands heavy." },
    { id: "flame", name: "Flamebrand", price: 1200, dmg: 1.6, speed: 1.1, text: "Every third hit throws burning flame." },
    { id: "storm", name: "Stormfang", price: 3200, dmg: 2, speed: 1.15, text: "Every third hit arcs lightning through three enemies." },
    { id: "night", name: "Nightfall", price: 7000, dmg: 2.5, speed: 1.05, text: "Every third hit launches three dark swords that hunt." },
  ];
  const pct = (k) => Math.round((k - 1) * 100); WEAPONS.forEach((w) => (w.text = (w.dmg === 1 ? "Normal damage and speed. " : `+${pct(w.dmg)}% damage, +${pct(w.speed)}% speed. `) + w.text));
  const ARMOUR = [
    { id: "cloth", name: "Smith's Apron", price: 0, def: 0, hearts: 0, text: "No protection." },
    { id: "leather", name: "Rain Leathers", price: 250, def: 0.2, hearts: 0, text: "Hits hurt 20% less." },
    { id: "chain", name: "Drowned Mail", price: 900, def: 0.35, hearts: 1, text: "Hits hurt 35% less. One more heart." },
    { id: "plate", name: "Keeper's Plate", price: 2800, def: 0.5, hearts: 1, text: "Hits hurt 50% less. One more heart." },
    { id: "titan", name: "Titanbone", price: 6500, def: 0.6, hearts: 2, text: "Hits hurt 60% less. Two more hearts." },
  ];
  const SKILLS = [
    { id: "heavy", name: "Heavy strike", key: "RMB", say: "Right click", relics: 0, cd: 1.5, text: "Slow, but more than twice the damage. Knocks enemies back." },
    { id: "sweep", name: "Whirl", key: "Q", relics: 2, cd: 5, text: "Spin and hit everything around you." },
    { id: "fire", name: "Fire burst", key: "R", relics: 4, cd: 10, text: "A ring of flame. Enemies keep burning after it." },
    { id: "chain", name: "Chain lightning", key: "C", relics: 5, cd: 12, text: "Leaps from enemy to enemy, up to five." },
    { id: "swords", name: "Dark swords", key: "V", relics: 7, cd: 14, text: "Five swords fly out and hunt from far away." },
  ];
  const by = (list, id) => list.find((x) => x.id === id) || list[0], cds = {}, shots = [], fx = []; let api, scene, save;
  const LV = () => g.FracturaMastery.level(g.FracturaMastery.state().xp), might = () => 1 + 0.03 * (LV() - 1), dmg = () => weapon().dmg * might() * bite();      // every experience level: 3% more damage
  const weapon = () => by(WEAPONS, save.weapon), armour = () => by(ARMOUR, save.armour), hearts = () => 5 + armour().hearts, has = (id) => id === "heavy" || save.moves.includes(id);
  // The castle's armour grows thicker as you climb: level 4 needs the Saber, level 5 needs the Flamebrand. A weaker blade barely scratches.
  const NEED = [0, 0, 0, 0, 1, 2], rank = () => WEAPONS.indexOf(weapon()), need = () => WEAPONS[NEED[api.level]], bite = () => [1, 0.15, 0.06][Math.max(0, NEED[api.level] - rank())];
  // The next thing worth owning, for a smith who keeps falling: [{ list, key, own, item }]
  const upgrades = () => [[WEAPONS, "weapon", "weapons"], [ARMOUR, "armour", "armours"]].map(([list, key, own]) => { const at = list.indexOf(by(list, save[key])), low = Math.max(at + 1, key === "weapon" ? NEED[api.level] : 0), best = list.filter((x, i) => i >= low && save[own].includes(x.id)).pop(), can = list.filter((x, i) => i >= low && x.price <= api.coins()).pop(); return { key, own, item: best || can || list[low], mine: !!best }; }).filter((u) => u.item).sort((a, b) => (bite() < 1 ? 0 : (b.mine - a.mine) || (a.item.price > api.coins()) - (b.item.price > api.coins()) || a.item.price - b.item.price));
  function init(a) { api = a; scene = a.scene; save = a.save; }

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
  const near = (x, z, r, skip) => FO().list.filter((n) => n.live && !(skip && skip.has(n)) && Math.hypot(n.x - x, n.z - z) < r + n.K.body).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  const top = (n) => new T.Vector3(n.x, n.K.up, n.z);
  function burn(x, z, face, arc, r, dmg) { flames(x, z, face, arc, r); FW.audio.fire(); let any = false; near(x, z, r).forEach((n) => { const d = Math.atan2(n.x - x, n.z - z) - face; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > arc) return; if (FO().hurt(n, dmg, x, z, true)) { any = true; n.burn = 2.4; n.burnBy = dmg * 0.22; } }); return any; }
  function chain(x, y, z, count, dmg) {
    const hit = new Set(); let from = new T.Vector3(x, y, z); FW.audio.zap();
    for (let i = 0; i < count; i++) { const n = near(from.x, from.z, i ? 5.5 : 9, hit)[0]; if (!n) break; hit.add(n); const to = top(n); bolt(from, to); FO().hurt(n, dmg * Math.pow(0.88, i), from.x, from.z, true); from = to; } return hit.size > 0;
  }
  let swordG; function swords(count, dmg) {
    if (!swordG) { const v = new FW.Vox(0.075); v.box(0, 0, -9, 0, 0, 7, [0x2b1d4d, 0x3a2768]).box(-1, 0, -7, 1, 0, 3, [0x2b1d4d, 0x3a2768]).box(0, 1, -8, 0, 1, 5, 0x9a5cff, { glow: 0.8 }).box(-3, 0, 4, 3, 0, 4, 0x6b4bb0).box(0, 0, 5, 0, 0, 8, 0x15101f); swordG = v.geometry(-0.5, 0, -0.5); }
    FW.audio.blades(); const used = new Set(); for (let i = 0; i < count; i++) { const a = pl.face + (i - (count - 1) / 2) * 0.5, m = new T.Mesh(swordG, G.solid), n = near(pl.pos.x, pl.pos.z, 13, used)[0] || near(pl.pos.x, pl.pos.z, 13)[0]; if (n) used.add(n); m.position.set(pl.pos.x + Math.sin(a) * 0.9, 1.5, pl.pos.z + Math.cos(a) * 0.9); scene.add(m); shots.push({ m, a, n, dmg, t: 0, wait: 0.12 + i * 0.07 }); }
  }
  function fly(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], p = s.m.position; s.t += dt; if (s.wait > 0) { s.wait -= dt; p.y += dt * 1.6; s.m.rotation.set(0, s.a + Math.PI, 0); continue; } if (!s.n || !s.n.live) s.n = near(p.x, p.z, 9)[0]; const c = s.n ? top(s.n) : null;
      if (c) { const d = Math.atan2(c.x - p.x, c.z - p.z) - s.a; s.a += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 9); p.y += (c.y - p.y) * Math.min(1, dt * 6); } p.x += Math.sin(s.a) * 15 * dt; p.z += Math.cos(s.a) * 15 * dt; s.m.rotation.set(0, s.a + Math.PI, s.t * 9);
      let done = s.t > 2.2; if (c && Math.hypot(c.x - p.x, c.z - p.z) < 0.8) { done = true; FO().hurt(s.n, s.dmg, p.x - Math.sin(s.a), p.z - Math.cos(s.a)); FW.audio.hit(); }
      if (done) { api.burst(p, "#9a5cff", 14, 5); scene.remove(s.m); shots.splice(i, 1); }
    }
  }
  function update(dt) {
    Object.keys(cds).forEach((k) => (cds[k] = Math.max(0, cds[k] - dt))); fly(dt); for (let i = fx.length - 1; i >= 0; i--) { const e = fx[i]; e.t = Math.min(1, e.t + dt / e.dur); e.fn(e.t); if (e.t >= 1) { scene.remove(e.m); fx.splice(i, 1); } }
    FO().list.slice().forEach((n) => { if (!(n.burn > 0)) return; n.burn -= dt; if ((n.tick = (n.tick || 0.5) - dt) <= 0) { n.tick = 0.5; api.burst(P.set(n.x, 1, n.z), "#ff8a2c", 5, 3); FO().hurt(n, n.burnBy, n.x, n.z, "burn"); } }); paint();
  }
  // The weapon's own trick, on every third hit in a row.
  function special() { const w = weapon(), x = pl.pos.x, z = pl.pos.z, d = dmg(); if (w.id === "flame") burn(x, z, pl.face, 1.05, 4.6, d * 0.7); if (w.id === "storm") chain(x, 1.4, z, 3, d * 0.8); if (w.id === "night") swords(3, d * 0.8); }
  function use(id) {                                                    // → true when the move started
    const s = by(SKILLS, id); if (!has(id)) { api.say(`${s.name} is locked. Unlock it in Camp with ${s.relics} relics.`, 2.5); return false; } if (cds[id] > 0) return false;
    if (!FW.player.swing(id === "heavy" ? "heavy" : id === "sweep" ? "sweep" : "cast", id)) return false; cds[id] = s.cd; if (id !== "heavy") { const n = near(pl.pos.x, pl.pos.z, 10)[0]; if (n) pl.face = Math.atan2(n.x - pl.pos.x, n.z - pl.pos.z); } return true;
  }
  function cast(id) { const w = dmg(), x = pl.pos.x, z = pl.pos.z; if (id === "fire") { burn(x, z, 0, 3.2, 5.2, 1.5 * w); api.shake(0.3); } if (id === "chain" && !chain(x, 1.5, z, 5, 1.7 * w)) { cds.chain = 0.6; api.say("Nothing close enough for the lightning.", 1.6); } if (id === "swords") swords(5, 1.1 * w); }

  // ---- buttons on the play screen ----
  const ICON = { heavy: '<path d="M5 19 14 10M11 5l8 8-3 3-8-8z"/>', sweep: '<path d="M20 12a8 8 0 1 1-4-7M16 1v5h5"/>', fire: '<path d="M12 21c-4 0-6-3-6-6 0-4 4-5 4-10 4 2 3 5 5 7 1-1 1-2 1-3 2 2 3 4 3 6 0 4-3 6-7 6z"/>', chain: '<path d="M13 2 5 13h6l-2 9 10-13h-7z"/>', swords: '<path d="M4 20 17 7V3h-4L3 14M14 17l3 3M20 14l-9-9"/>' }, icon = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[id]}</svg>`;
  let bar, els = {}; function buttons() { bar = document.getElementById("skills"); bar.innerHTML = ""; els = {}; SKILLS.filter((s) => has(s.id)).forEach((s) => { const e = document.createElement("button"); e.type = "button"; e.title = `${s.name}. ${s.text}`; e.dataset.skill = s.id; e.setAttribute("aria-label", s.name); e.innerHTML = icon(s.id) + `<small>${s.key}</small><i></i>`; e.addEventListener("pointerdown", (q) => { q.preventDefault(); api.use(s.id); }); bar.appendChild(e); els[s.id] = e; }); }
  function paint() { Object.keys(els).forEach((k) => { const f = Math.ceil(((cds[k] || 0) / by(SKILLS, k).cd) * 40) / 40, e = els[k]; if (e._f !== f) { e._f = f; e.style.setProperty("--cd", f); e.classList.toggle("cool", f > 0); } }); }
  const nextMove = () => SKILLS.find((s) => !has(s.id));
  Object.assign(FW, { moves: { WEAPONS, ARMOUR, SKILLS, icon, init, weapon, dmg, armour, hearts, has, use, cast, special, update, buttons, bite, need, upgrades, nextMove, cds, shots } });
})(window);

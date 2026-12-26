/* FRACTURA 3D — what you DO in a court before its question opens, plus relics.
     mine   break crystals for embers            horde  survive the waves
     relay  light every beacon before one dies   storm  stay inside a moving circle until it is charged
   api: { scene, rift(i), stage(), power(i), burst, say, tween, after, shake, hud, coins, lit(i), ember, spots, ... } */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, R = FW.realm, A = FW.actors, F = () => FW.foes, $ = (id) => document.getElementById(id), { pl } = FW.player;
  const Q = [], relics = []; let api, scene; const v = new T.Vector3();
  const NAMES = { mine: "Light the anvil", horde: "Survive the pack", relay: "Light the beacons", storm: "Hold the circle" };
  const ring = (r, hex, k) => { const m = new T.Mesh(new T.RingGeometry(r - 0.12, r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(k || 2), transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending })); m.layers.set(1); m.position.y = 0.07; return m; };
  function init(a) { api = a; scene = a.scene; FW.onfoot.init(a); }
  const far = (i) => { const I = R.ISLES[i]; let best = null, bd = -1; for (let k = 0; k < 10; k++) { const a = Math.random() * 6.283, d = 2 + Math.random() * (I.r - 4), p = R.nearest(I.x + Math.cos(a) * d, I.z + Math.sin(a) * d, 5); if (!p) continue; const q = Math.min(7, Math.hypot(p[0] - pl.pos.x, p[1] - pl.pos.z)) + Math.random(); if (q > bd) { bd = q; best = p; } } return best; };
  const summon = (i, kind) => { const p = far(i); if (p) { const f = F().spawn(kind.kind || kind, p[0], p[1], i, api.power(i), false, kind.rank, kind.small); if (f) f.seen = true; } };

  function add(i, kind) {
    const q = { i, kind, state: "idle", f: 0, t: 0, items: [], wave: 0 }; Q[i] = q;
    if (kind === "relay") for (let n = 0; n < 3; n++) { const I = R.ISLES[i]; let p = null; for (let k = 0; k < 40 && !p; k++) { const a = n * 2.094 + 0.5 + i + (k % 8) * 0.09 * (k % 2 ? 1 : -1), d = I.r - 2.4 - (k >> 3) * 0.5, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (api.roomy(x, z)) p = [x, z]; } p = p || api.spot(i, 60 + n * 7, 4) || api.spot(i, 90 + n, 2.4); if (!p) continue; const b = A.beacon(); b.o.position.set(p[0], 0, p[1]); scene.add(b.o); R.block(p[0], p[1], 0.35); q.items.push({ x: p[0], z: p[1], b, on: false }); }
    if (kind === "relay") { const at = api.anvil(i), L = A.lamps(); L.o.position.set(at.x, 3.5, at.z); L.o.rotation.y = at.face; scene.add(L.o); q.lamps = L; }
    if (kind === "storm") { q.rad = 3; q.g = new T.Group(); const wall = new T.Mesh(new T.CylinderGeometry(q.rad, q.rad, 2.2, 40, 1, true), FW.gfx.fxMat("uniform float uK; void main(){ float a=pow(1.-vUv.y,2.)*(.55+.45*sin(vUv.x*60.+uTime*4.)); gl_FragColor=vec4(mix(vec3(.1,.8,.75),vec3(1.4,.6,.12),uK)*a*.5,1.); }", { uK: { value: 0 } })); wall.position.y = 1.1; wall.layers.set(1); q.wall = wall; q.g.add(ring(q.rad, "#5fe3d8"), wall); q.g.visible = false; scene.add(q.g); const I = R.ISLES[i]; q.x = I.x; q.z = I.z; }
    return q;
  }
  function relic(i, x, z) { const r = A.relic(); r.o.position.set(x, 0, z); scene.add(r.o); R.block(x, z, 0.3); relics.push({ i, x, z, r, live: true, t: 0 }); }

  // ---- running a court's activity ----
  const many = (k, n) => Array(Math.max(0, Math.min(5, Math.floor(n)))).fill(k), WAVES = (p) => [many("zero", 2 + p / 3), many("zero", 1 + p / 3).concat(many("seven", 1 + p / 4)), ["eight"].concat(many("seven", p / 3), many("zero", p / 2))];
  const START = { horde: ["Enemies!", "Beat 3 waves"], relay: ["Beacon run", "Light all 3 beacons, 3 times"], storm: ["Hold the circle", "Stand in the light. It moves!"] };
  function start(q) {
    if (q.state !== "idle") return; q.state = "run"; q.t = 0; const p = api.power(q.i); q.quota = q.kind === "mine" ? 0 : q.kind === "storm" ? 2 + (p > 3 ? 1 : 0) + (p > 6 ? 1 : 0) : q.kind === "relay" ? 2 + (p > 3 ? 1 : 0) : 0; q.back = 2.5;
    if (START[q.kind]) { api.banner(...START[q.kind]); FW.audio.warn(); } if (q.kind === "relay") { let d = 0, a = [pl.pos.x, pl.pos.z]; q.items.forEach((o, n) => { if (n) d += Math.hypot(o.x - a[0], o.z - a[1]); a = [o.x, o.z]; }); q.lap = 1; q.run = d; q.limit = Math.max(16, d / 2.5 + 8); } if (q.kind === "storm") { q.g.visible = true; q.g.position.set(q.x, 0, q.z); q.move = 7; } api.hud();
  }
  function win(q) { FW.moves.fresh(); q.state = "done"; q.f = 1; F().scatter(q.i); if (q.g) q.g.visible = false; api.lit(q.i); api.hud(); }
  // The job is done, but nothing vanishes in front of the player: whoever is still standing has to be beaten before the anvil lights.
  function finish(q) { if (q.state === "done") return; if (!q.wait && !q.keep && F().count(q.i) === 0) return win(q); q.clear = true; if (q.g) q.g.visible = false; api.say("Now beat the enemies.", 3); api.hud(); }
  const rested = (q) => F().list.filter((n) => n.i === q.i && n.live && !n.fake).map(F().again);
  function reset(q) { if (!q || q.state !== "run") return; if (q.clear || q.kind === "mine") { const k = (q.keep || []).concat(rested(q)); q.keep = k.length ? k : null; q.t = 1.5; F().scatter(q.i); return; } if (q.kind === "horde" && q.wave) { const k = rested(q); q.keep = k.length && FW.moves.bite() >= 0.7 ? k : null; } F().scatter(q.i); q.back = 3; if (q.kind === "horde") { q.wave = Math.max(0, q.wave - 1); q.left = 0; q.t = 1.5; } if (q.kind === "storm") q.f = Math.max(0, q.f - 0.3); if (q.kind === "relay" && !(q.resting && q.lap === 3)) douse(q); }
  function douse(q) { q.clock = 0; q.items.forEach((o) => { if (o.on) api.burst(v.set(o.x, 1.8, o.z), "#6f7d88", 12, 3); o.on = false; o.b.lit.visible = false; }); }
  function light(q, o) { if (o.on || q.resting || q.state !== "run") return; o.on = true; o.b.lit.visible = true; FW.audio.place(4 + q.items.filter((x) => x.on).length * 2); api.burst(v.set(o.x, 1.9, o.z), "#ff9a3d", 26, 5); if (!q.clock) q.clock = q.limit; if (q.items.every((x) => x.on)) {
      FW.audio.clang(); api.shake(0.2); lampOn(q, q.lap - 1, o); const last = q.lap === 3; q.clock = 0; q.resting = true; if (last) { api.after(1, () => finish(q)); return; } api.banner(`Round ${q.lap} of 3 done`, "Light them again", 2.4); q.lap++;
      api.after(0.9, () => { q.resting = false; if (q.state === "run") { douse(q); summon(q.i, "seven"); } });
    } api.hud(); }
  // A spark flies from the last beacon to the next lamp above the anvil.
  function lampOn(q, n, o) { const L = q.lamps, at = L.o.localToWorld(v.set((n - 1) * 1.08, -0.5, 0)).clone(), m = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.3), new T.MeshBasicMaterial({ color: new T.Color(6, 2.6, 0.6) })); scene.add(m); api.tween(0.8, (t) => { m.position.set(o.x + (at.x - o.x) * t, 2 + (at.y - 2) * t + Math.sin(t * Math.PI) * 2.5, o.z + (at.z - o.z) * t); m.rotation.set(t * 8, t * 6, 0); }, () => { scene.remove(m); L.light(n); FW.audio.forge(); api.burst(at, "#ffc24a", 40, 6); }); }
  const target = (q) => { if (!q || q.state !== "run") return null; if (q.clear) { const n = F().list.filter((n) => n.i === q.i && !n.fake).sort((a, b) => Math.hypot(a.x - pl.pos.x, a.z - pl.pos.z) - Math.hypot(b.x - pl.pos.x, b.z - pl.pos.z))[0]; return n && Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z) > 6 ? { x: n.x, z: n.z, h: n.K.tall + 0.6 } : null; } if (q.kind === "relay") { let b = null, d = 1e9; q.items.forEach((o) => { if (o.on) return; const k = Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z); if (k < d) { d = k; b = o; } }); return b && { x: b.x, z: b.z, h: 3.2 }; } if (q.kind === "storm") return Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) > q.rad ? { x: q.x, z: q.z, h: 2 } : null; return null; };
  // Whoever guards the crystals: 3 come at the second one and 2 more at the last. The tougher kinds lead, and past the first level one of them wears a crown. The first gate of the game has 3 in all, and gentle ones.
  function guard(i, part, x, z) {
    const p = api.power(i), first = !p, L = FW.foes.level(), pack = F().mix(first ? many("zero", 2 - part) : part ? ["zero", "seven"] : p < 2 ? ["zero", "seven", "zero"] : ["seven", "zero", "seven"], first ? 0 : 1 - part, i); if (part && L > 1 && !pack[1].rank) pack[1].rank = 1;
    pack.forEach((k, n) => { const a = Math.atan2(R.ISLES[i].x - x, R.ISLES[i].z - z) + (n - (pack.length - 1) / 2) * 0.9, s = R.nearest(x + Math.sin(a) * 3.6, z + Math.cos(a) * 3.6, 5); if (s) F().spawn(k.kind, s[0], s[1], i, p, false, k.rank); });
  }
  function text(q, embers, need) {
    if (q.clear) return [NAMES.mine, `Beat the enemies: ${F().count(q.i) + (q.keep ? q.keep.length : 0)} left`, 1]; if (q.kind === "mine") return [NAMES.mine, `Break crystals: ${embers} of ${need}`, embers / need]; if (q.state === "idle") return [NAMES[q.kind], "Walk in", null];
    if (q.kind === "horde") return [NAMES.horde, q.wave ? `Wave ${q.wave} of 3, ${F().count(q.i)} left` : "", q.wave ? (q.wave - 1 + (q.left ? 1 - F().count(q.i) / q.left : 0)) / 3 : 0]; if (q.kind === "relay") { const n = q.items.filter((o) => o.on).length; return [NAMES.relay, `Round ${q.lap} of 3` + (n && q.clock ? `: ${n} lit, ${Math.ceil(q.clock)} s left` : ""), n ? q.clock / q.limit : 0]; }
    return [NAMES.storm, `${Math.floor(q.f * 100)}% full`, q.f];
  }
  let hudT = 0;
  function update(dt, active, court) {
    Q.forEach((q) => q.lamps && (q.lamps.o.visible = !(FW.forge.cur() && FW.forge.cur().open)));                 // out of the way of the anvil's picture
    relics.forEach((r) => { if (!r.live) return; r.r.o.visible = !(FW.forge.cur() && FW.forge.cur().open); r.t += dt; r.r.gem.rotation.y += dt * 1.6; r.r.gem.position.y = 1.75 + Math.sin(r.t * 2) * 0.14; const d = Math.hypot(r.x - pl.pos.x, r.z - pl.pos.z); if (active && d < 13 && (r.ping = (r.ping || 1) - dt) <= 0) { r.ping = 1.6 + d * 0.22; FW.audio.chime(); } if (active && d < 1.25) take(r); });
    FW.onfoot.update(dt, active); const s = api.stage(), q = Q[s]; if (!q || !active) return;
    if (q.state === "idle" && court === s && !api.started(s)) { const I = R.ISLES[s]; if (api.ready() && (q.kind === "mine" || Math.hypot(pl.pos.x - I.x, pl.pos.z - I.z) < I.r - 1.6)) start(q); return; } if (q.state !== "run" || (pl.safe && q.kind !== "relay")) return;      // back in the safe zone, the court waits
    if (q.kind !== "horde" && q.keep && (q.t -= dt) <= 0) { const k = q.keep; q.keep = null; k.forEach((w) => summon(s, w)); }
    if (q.clear) { if (!q.wait && !q.keep && F().count(s) === 0) win(q); else if ((hudT -= dt) <= 0) { hudT = 0.2; api.hud(); } return; }
    if (q.kind === "horde") { if (q.t > 0) q.t -= dt; else if (F().count(s) === 0) { if (q.wave && !q.gap) { q.gap = 1.6; if (q.wave < 3) api.say(`Wave ${q.wave} down!`, 1.6); } if (!q.gap || (q.gap -= dt) <= 0) { q.gap = 0; if (q.wave === 3) return win(q); const w = q.keep || F().mix(WAVES(api.power(s))[q.wave], q.wave, s); q.keep = null; q.wave++; q.left = w.length; w.forEach((k) => summon(s, k)); if (q.wave === 3) { api.banner("Big enemy!", "Get out of its red circle", 2.6); FW.audio.roar(); } api.hud(); } } }
    if (q.quota && !pl.safe && !(q.resting && q.lap === 3) && F().count(s) < q.quota && (q.back -= dt) <= 0) { q.back = Math.max(2.6, 6.5 - api.power(s) * 0.4); F().mix([Math.random() < 0.18 + api.power(s) * 0.05 ? "seven" : "zero"], 0, s).forEach((w) => summon(s, w)); }      // they keep coming until the job is done
    if (q.kind === "relay") q.items.forEach((o) => { if (!o.on && Math.hypot(o.x - pl.pos.x, o.z - pl.pos.z) < 1.55) light(q, o); });          // walking up to a beacon is enough
    if (q.kind === "relay" && q.clock > 0 && (q.clock -= dt) <= 0) { douse(q); FW.audio.soft(); api.say("Too slow! Find the shortest way round.", 3.5); }
    if (q.kind === "storm") { const inside = Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z) < q.rad; q.f = Math.max(0, Math.min(1, q.f + dt * (inside ? 1 / 17 : -0.02))); q.wall.material.uniforms.uK.value = inside ? 1 : 0; if ((q.move -= dt) <= 0) { q.move = 6.5; let p = null; for (let k = 0; k < 20 && !(p && Math.hypot(p[0] - q.x, p[1] - q.z) > 3); k++) p = far(s); if (p) { const x = q.x, z = q.z; FW.audio.pulse(); api.tween(1.3, (t) => { const e = t * t * (3 - 2 * t); q.x = x + (p[0] - x) * e; q.z = z + (p[1] - z) * e; q.g.position.set(q.x, 0, q.z); }); } } if (q.f >= 1) return finish(q); }
    if ((hudT -= dt) <= 0) { hudT = 0.2; api.hud(); }
  }
  function take(r) { if (!r.live) return; r.live = false; R.unblock(r.x, r.z, 0.3); R.settle(); FW.audio.forge(); api.burst(v.set(r.x, 1.6, r.z), "#46e6dc", 60, 7); const m = r.r.o; api.tween(1.1, (t) => { r.r.gem.position.y = 1.75 + t * 3; r.r.gem.rotation.y = t * 14; m.scale.setScalar(1 - t * t * t); }, () => scene.remove(m)); api.found(r.i); }

  Object.assign(FW, { quests: { Q, relics, init, add, relic, start, reset, update, light, target, text, guard, win, finish, far, run: () => FW.onfoot.run() } });
})(window);

/* FRACTURA 3D — the Hollow: broken numbers that hunt the smith.
     zero   steady hunter, short windup        seven  fast, crouches then lunges       eight  heavy, slams the ground
   Early courts are gentle: few, slow, one or two hits. Health, damage, speed and pace all climb with `power`.
   Everything they do is announced by a windup, so a roll always beats it. They have bodies: they never walk
   through stone, crystals, statues, the player or each other. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, R = FW.realm;
  const KINDS = { zero: { hp: (p) => 1 + p * 0.5, dmg: 0.5, speed: 2.7, body: 0.42, up: 1.3, tall: 2.3, color: "#a78bff", coins: 2 }, seven: { hp: (p) => 1 + p * 0.35, dmg: 0.5, speed: 3.6, body: 0.4, up: 1, tall: 1.9, color: "#ffb04a", coins: 3 }, eight: { hp: (p) => 3.5 + p * 1.1, dmg: 1, speed: 2.3, body: 0.75, up: 1.7, tall: 3.5, color: "#ff5a7a", coins: 8 } };
  const list = [], disk = new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2), plate = new T.PlaneGeometry(1, 1); let scene, api, cam;
  const flat = (hex, o) => new T.MeshBasicMaterial({ color: new T.Color(hex), transparent: true, opacity: o === undefined ? 1 : o, depthWrite: false });
  function init(sc, cm, a) { scene = sc; cam = cm; api = a; }
  // ---- bodies ----
  const RING = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  const free = (x, z, r) => R.canWalk(x, z) && (r <= 0 || RING.every(([c, s]) => R.canWalk(x + c * r, z + s * r)));
  function step(n, dx, dz) {                                            // move, or slide along whatever is in the way
    const r0 = n.K.body * 0.62, r = n.squeeze > 0 || !free(n.x, n.z, r0) ? 0 : r0, I = n.home, ok = (x, z) => free(x, z, r) && Math.hypot(x - I.x, z - I.z) < I.r - 0.2;
    if (ok(n.x + dx, n.z + dz)) { n.x += dx; n.z += dz; return true; } let m = false; if (Math.abs(dx) > 1e-4 && ok(n.x + dx, n.z)) { n.x += dx; m = true; } if (Math.abs(dz) > 1e-4 && ok(n.x, n.z + dz)) { n.z += dz; m = true; } return m;
  }
  function apart(px, pz, pos) {                                         // nobody stands inside anybody else
    for (let i = 0; i < list.length; i++) { const a = list[i]; if (!a.live) continue; for (let j = i + 1; j < list.length; j++) { const b = list[j]; if (!b.live) continue; let x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z); const w = a.K.body + b.K.body + 0.12; if (d >= w) continue; if (d < 0.01) { x = Math.sin(i + 1); z = Math.cos(i + 1); d = 1; } const k = (w - d) / d / 2; step(a, -x * k, -z * k); step(b, x * k, z * k); }
      const x = a.x - px, z = a.z - pz, d = Math.hypot(x, z) || 1, w = a.K.body + 0.38; if (d < w && a.st !== "lunge") { step(a, (x / d) * (w - d), (z / d) * (w - d)); const k = w * 0.8 - Math.hypot(a.x - pos.x, a.z - pos.z); if (k > 0) { const nx = pos.x - (x / d) * k, nz = pos.z - (z / d) * k; if (R.canWalk(nx, nz)) { pos.x = nx; pos.z = nz; } } } }      // cornered: the smith gives way instead
  }
  // ---- life ----
  function spawn(kind, x, z, i, power, quiet) {
    const K = KINDS[kind], at = R.nearest(x, z, 6); if (!at) return null; const mat = FW.gfx.liveMat(), o = FW.actors.hollow(kind, mat), hp = K.hp(power), bar = new T.Group(); [[1.04, 0.17, "#0b0d10", 0], [1, 0.1, K.color, 0.01]].forEach(([w, h, c, dz]) => { const m = new T.Mesh(plate, flat(c)); m.scale.set(w, h, 1); m.position.z = dz; m.layers.set(1); m.renderOrder = 5 + dz; bar.add(m); }); bar.visible = false;
    const n = { kind, K, o, bar, mat, i, home: R.ISLES[i], x: at[0], z: at[1], a: Math.random() * 6.28, kx: 0, kz: 0, hp, max: hp, power, live: true, st: "roam", t: 0, time: Math.random() * 9, rise: quiet ? 1 : 0, path: [], re: 0, stuck: 0, squeeze: 0, side: Math.random() < 0.5 ? 1 : -1, seen: false };
    o.position.set(n.x, quiet ? 0 : -2, n.z); scene.add(o, bar); list.push(n); if (!quiet) api.burst(new T.Vector3(n.x, 0.2, n.z), K.color, 22, 6); return n;
  }
  function gone(n) { n.live = false; scene.remove(n.o, n.bar); if (n.mark) scene.remove(n.mark); n.mark = null; n.mat.dispose(); list.splice(list.indexOf(n), 1); }
  function hurt(n, dmg, x, z, big) {                                    // big: shoves and staggers. "burn": damage only
    if (!n.live || n.rise < 0.6) return false; n.hp -= dmg; n.mat.uniforms.uHit.value = big === "burn" ? 0.4 : 1; n.seen = true; const d = Math.hypot(n.x - x, n.z - z) || 1, k = (n.kind === "eight" ? (big ? 4 : 1.5) : 8) * (big ? 1.4 : 1); if (big !== "burn") { n.kx = ((n.x - x) / d) * k; n.kz = ((n.z - z) / d) * k; }
    if (big !== "burn" && (n.kind !== "eight" || big)) { n.st = "stagger"; n.t = 0.3; if (n.mark) { scene.remove(n.mark); n.mark = null; } } if (n.hp <= 0.02) { api.burst(new T.Vector3(n.x, 1, n.z), n.K.color, n.kind === "eight" ? 60 : 28, 7); gone(n); api.died(n); } return true;
  }
  function scatter(i) { list.slice().forEach((n) => { if (i === undefined || n.i === i) { api.burst(new T.Vector3(n.x, 1, n.z), n.K.color, 18, 5); gone(n); } }); }
  // ---- minds ----
  function chase(n, tx, tz, sp, dt) {
    n.re -= dt; if (n.re <= 0) { n.re = 0.25 + Math.random() * 0.15; if (R.clear(n.x, n.z, tx, tz)) { n.path = [[tx, tz]]; n.for = null; } else if (!n.for || !n.path.length || n.lost || Math.hypot(n.for[0] - tx, n.for[1] - tz) > 1.2) { n.path = R.path(n.x, n.z, tx, tz); n.for = [tx, tz]; n.lost = false; } }     // keep a route until the target really moves
    while (n.path.length > 1) { const w = Math.hypot(n.path[0][0] - n.x, n.path[0][1] - n.z); if (w < 0.08 || (w < 0.4 && R.clear(n.x, n.z, n.path[1][0], n.path[1][1]))) n.path.shift(); else break; } const p = n.path[0] || [tx, tz], dx = p[0] - n.x, dz = p[1] - n.z, d = Math.hypot(dx, dz); if (d < 0.05) return;
    const x0 = n.x, z0 = n.z; step(n, (dx / d) * Math.min(d, sp * dt), (dz / d) * Math.min(d, sp * dt)); if (Math.hypot(n.x - x0, n.z - z0) < sp * dt * 0.3) { if ((n.stuck += dt) > 0.5) { n.squeeze = 0.7; n.stuck = 0; n.re = 0; n.lost = true; } } else n.stuck = 0; turn(n, Math.atan2(dx, dz), dt, 9);
  }
  function turn(n, a, dt, k) { const d = a - n.a; n.a += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * k); }
  function update(dt, pl, active) {
    const px = pl.pos.x, pz = pl.pos.z;
    list.slice().forEach((n) => {
      if (!n.live) return; const K = n.K, p = n.power, dx = px - n.x, dz = pz - n.z, d = Math.hypot(dx, dz) || 1, sp = Math.min(5.4, K.speed * (1 + p * 0.09)), sting = K.dmg * (1 + p * 0.15); if (pl.safe && n.st !== "roam" && n.rise >= 1) { n.st = "roam"; n.t = 0; if (n.mark) { scene.remove(n.mark); n.mark = null; } } if (pl.safe) n.seen = false; n.time += dt; n.squeeze -= dt; n.t -= dt; const hit = n.mat.uniforms.uHit; hit.value = Math.max(0, hit.value - dt * 6); let lean = 0, lift = 0;
      if (n.rise < 1) n.rise = Math.min(1, n.rise + dt * 1.5);
      else if (Math.hypot(n.kx, n.kz) > 0.3) { step(n, n.kx * dt, n.kz * dt); const f = Math.exp(-dt * 7); n.kx *= f; n.kz *= f; }
      if (n.rise >= 1 && active) switch (n.st) {
        case "roam": if (!pl.safe && (n.seen || d < 11 + p)) { n.seen = true; n.st = "hunt"; n.side = -n.side; break; } if (n.t <= 0) { n.t = 1.5 + Math.random() * 2; n.goal = [n.x + (Math.random() - 0.5) * 6, n.z + (Math.random() - 0.5) * 6]; } if (n.goal) chase(n, n.goal[0], n.goal[1], 1, dt); break;
        case "hunt": { const near = K === KINDS.zero ? 1.25 : K === KINDS.seven ? 5 : 2.2; if (pl.down) break; if (d < near && (d < 1.4 || R.clear(n.x, n.z, px, pz))) { n.st = "wind"; n.t = { zero: 0.34, seven: 0.5, eight: 0.85 }[n.kind] + Math.max(0, 0.3 - p * 0.1); n.w = n.t; n.a = Math.atan2(dx, dz); if (n.kind === "eight") { n.mark = new T.Mesh(disk, flat("#ff3b30", 0.3)); n.mark.position.set(n.x, 0.07, n.z); n.mark.layers.set(1); scene.add(n.mark); } if (n.kind !== "zero") api.sound("warn"); break; }
          // From a distance they fan out to come at the smith from both sides.
          const fan = d > 3.5 ? n.side * Math.min(2.4, d * 0.3) : 0; chase(n, px + (dz / d) * fan, pz - (dx / d) * fan, sp, dt); break; }
        case "wind": { const k = 1 - n.t / n.w; lean = -0.45 * k; if (n.kind === "seven") { lift = -0.25 * k; if (k < 0.6) turn(n, Math.atan2(dx, dz), dt, 12); } if (n.kind === "eight") { lift = k * 0.9; if (n.mark) n.mark.scale.setScalar(0.4 + 2.5 * k); } else hit.value = Math.max(hit.value, k * 0.35);
          if (n.t > 0) break; if (n.kind === "seven") { n.st = "lunge"; n.t = 0.4; n.squeeze = 0.45; n.lx = Math.sin(n.a); n.lz = Math.cos(n.a); break; }
          const reach = n.kind === "eight" ? 2.9 : 1.5; if (n.kind === "eight") { api.slam(n); if (n.mark) { scene.remove(n.mark); n.mark = null; } } if (d < reach) FW.player.knock(n.x, n.z, n.kind === "eight" ? 11 : 6.5, false, sting); rest(n); break; }
        case "lunge": lean = 0.7; for (let i = 0; i < 3; i++) if (!step(n, n.lx * 4 * dt, n.lz * 4 * dt)) { n.t = 0; break; } if (Math.hypot(px - n.x, pz - n.z) < 0.95 && FW.player.knock(n.x, n.z, 8, false, sting)) n.t = 0; if (n.t <= 0) rest(n); break;
        case "stagger": lean = -0.3; if (n.t <= 0) n.st = "hunt"; break;
        case "rest": { const a = Math.atan2(-dx, -dz) + n.side * 0.7 * dt * 3, r = Math.max(2.4, Math.min(4, d)); chase(n, px + Math.sin(a) * r, pz + Math.cos(a) * r, sp * 0.55, dt); turn(n, Math.atan2(dx, dz), dt, 9); if (n.t <= 0) n.st = "hunt"; break; }      // circle, never retreat
      }
      const y = n.rise < 1 ? -2 * (1 - n.rise) : 0.1 + lift + Math.sin(n.time * 2.6) * 0.08; n.o.position.set(n.x, y, n.z); n.o.rotation.set(0, n.a, 0); n.o.rotateX(lean); n.o.rotation.z += Math.sin(n.time * 1.8) * 0.05;
      n.bar.visible = n.max > 1 && n.rise >= 1 && (n.hp < n.max || d < 7); if (n.bar.visible) { n.bar.position.set(n.x, K.tall + 0.25 + lift, n.z); n.bar.quaternion.copy(cam.quaternion); const f = Math.max(0, n.hp / n.max), w = n.kind === "eight" ? 1.6 : 1; n.bar.children[0].scale.x = w * 1.05; n.bar.children[1].scale.x = w * f; n.bar.children[1].position.x = (-w * (1 - f)) / 2; }
    });
    apart(px, pz, pl.pos);
  }
  function rest(n) { n.st = "rest"; n.t = Math.max(0.6, { zero: 1.9, seven: 1.7, eight: 1.9 }[n.kind] - n.power * 0.14); }
  Object.assign(FW, { foes: { KINDS, list, init, spawn, hurt, scatter, update, free, count: (i) => list.filter((n) => n.i === i).length } });
})(window);

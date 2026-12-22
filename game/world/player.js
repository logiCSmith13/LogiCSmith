/* FRACTURA 3D — click to walk, drag to turn the camera, scroll or pinch to zoom. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, R = FW.realm;
  const keys = {}, cam = { yaw: -0.62, pitch: 0.62, dist: 27, wantDist: 27, vy: 0, focus: new T.Vector3() };
  const pl = { pos: new T.Vector3(), vel: new T.Vector3(), face: 0, path: [], target: null, swing: 0, didHit: true, roll: 0, rollCd: 0, stun: 0, shield: 0, walk: 0, speed: 6.2, dir: new T.Vector3(), y: 0 };
  let H = {}, hover = null;
  function bindInput(canvas, h) {
    H = h; const pts = new Map(); let moved = 0, pinch = 0;
    addEventListener("keydown", (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (h.key(e)) { e.preventDefault(); return; } if (!h.playing()) return; if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault(); keys[e.code] = true; if (!e.repeat && e.code === "Space") roll(); });
    addEventListener("keyup", (e) => { keys[e.code] = false; }); addEventListener("blur", () => Object.keys(keys).forEach((k) => (keys[k] = false)));
    canvas.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } });
    canvas.addEventListener("pointermove", (e) => {
      hover = [e.clientX, e.clientY, e.pointerType]; const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (!h.playing()) return;
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; moved = 99; return; }
      if (moved > 7) { cam.yaw -= dx * 0.006; cam.auto = 0; cam.vy = -dx * 0.006; cam.pitch = Math.max(0.36, Math.min(1.12, cam.pitch + dy * 0.004)); document.body.classList.add("turning"); }
    });
    const up = (e) => { if (!pts.delete(e.pointerId)) return; pinch = 0; document.body.classList.remove("turning"); if (moved <= 7 && !pts.size && e.type === "pointerup") h.tap(e.clientX, e.clientY, e.pointerType); }; canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); if (h.playing()) zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); }, { passive: false }); canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    document.getElementById("b-roll").addEventListener("pointerdown", (e) => { e.preventDefault(); roll(); });
  }
  const zoom = (k) => (cam.wantDist = Math.max(14, Math.min(48, cam.wantDist * k)));
  function walkTo(x, z) { pl.target = null; pl.path = R.path(pl.pos.x, pl.pos.z, x, z); return pl.path.length > 0; }
  function engage(t) { pl.target = t; repath = 0; }                       // t: { pos(), reach, use(), attack }
  let repath = 0;
  function roll() { if (pl.rollCd > 0 || pl.stun > 0 || !H.playing()) return; let x = pl.vel.x, z = pl.vel.z; if (Math.hypot(x, z) < 1) { if (hover && hover[2] === "mouse") { const p = H.ground(hover[0], hover[1]); x = p.x - pl.pos.x; z = p.z - pl.pos.z; } else { x = Math.sin(pl.face); z = Math.cos(pl.face); } } const l = Math.hypot(x, z) || 1; pl.dir.set(x / l, 0, z / l); pl.roll = 0.36; pl.rollCd = H.boon("step") ? 0.6 : 1.05; pl.face = Math.atan2(x, z); pl.swing = 0; FW.audio.roll(); }
  function swing() { if (pl.swing > 0 || pl.stun > 0 || pl.roll > 0) return; pl.swing = 0.42; pl.didHit = false; FW.audio.swing(); }
  function knock(x, z, power, soft) { if (pl.stun > 0 || pl.shield > 0 || pl.roll > 0) return false; if (H.ward()) { pl.shield = 1; return false; } const a = Math.atan2(pl.pos.x - x, pl.pos.z - z); pl.vel.set(Math.sin(a) * power, 0, Math.cos(a) * power); pl.stun = 0.45; pl.shield = 1.5; pl.path = []; pl.target = null; pl.swing = 0; if (!soft) { FW.audio.hurt(); H.hurt(); } return true; }
  function slide(dx, dz) { const p = pl.pos; if (R.canWalk(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; } let ok = false; if (R.canWalk(p.x + dx, p.z)) { p.x += dx; ok = true; } if (R.canWalk(p.x, p.z + dz)) { p.z += dz; ok = true; } return ok; }
  function update(dt, m, active) {
    pl.rollCd -= dt; pl.shield -= dt; const boot = H.boon("swift") ? 1.28 : 1; let wx = 0, wz = 0, sp = pl.speed * boot;
    if (active && pl.stun <= 0 && pl.roll <= 0) {
      const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
      if (ix || iz) { const l = Math.hypot(ix, iz), s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); wx = (ix * c + iz * s) / l; wz = (-ix * s + iz * c) / l; pl.path = []; pl.target = null; }
      else {
        if (pl.target) { const t = pl.target.pos(); if (!t) pl.target = null; else { const d = Math.hypot(t.x - pl.pos.x, t.z - pl.pos.z); if (d <= pl.target.reach) { pl.path = []; const want = Math.atan2(t.x - pl.pos.x, t.z - pl.pos.z), dd = Math.atan2(Math.sin(want - pl.face), Math.cos(want - pl.face)); pl.face += dd * Math.min(1, dt * 16); if (!pl.target.attack) { const u = pl.target; pl.target = null; u.use(); } else if (Math.abs(dd) < 0.6) swing(); } else if ((repath -= dt) <= 0) { repath = 0.3; pl.path = R.path(pl.pos.x, pl.pos.z, t.x, t.z); if (!pl.path.length) pl.target = null; } } }
        while (pl.path.length) { const p = pl.path[0], dx = p[0] - pl.pos.x, dz = p[1] - pl.pos.z, d = Math.hypot(dx, dz); if (d < 0.14) { pl.path.shift(); continue; } wx = dx / d; wz = dz / d; if (pl.path.length === 1) sp *= Math.min(1, 0.35 + d * 0.9); if (d < sp * dt) sp = d / dt; break; }
        if (pl.swing > 0.12) { wx *= 0.25; wz *= 0.25; }
      }
    }
    if (pl.roll > 0) { pl.roll -= dt; const k = H.boon("step") ? 17 : 13.5; pl.vel.set(pl.dir.x * k, 0, pl.dir.z * k); } else if (pl.stun > 0) { pl.stun -= dt; pl.vel.multiplyScalar(Math.exp(-dt * 5)); } else { const k = pl.path.length ? 1 : 1 - Math.exp(-dt * 16); pl.vel.x += (wx * sp - pl.vel.x) * k; pl.vel.z += (wz * sp - pl.vel.z) * k; }
    if (Math.hypot(pl.vel.x, pl.vel.z) > 0.05 && !slide(pl.vel.x * dt, pl.vel.z * dt) && pl.path.length && pl.roll <= 0) { const e = pl.path[pl.path.length - 1]; pl.path = R.path(pl.pos.x, pl.pos.z, e[0], e[1]); }
    const v = Math.hypot(pl.vel.x, pl.vel.z), going = v > 0.6 && pl.stun <= 0; if (going && pl.swing <= 0) { const d = Math.atan2(pl.vel.x, pl.vel.z) - pl.face; pl.face += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 13); }
    // Pose.
    const was = pl.walk; pl.walk += dt * v * 1.75; if (going && pl.roll <= 0 && Math.floor(was / Math.PI) !== Math.floor(pl.walk / Math.PI)) H.step();
    const w = going ? Math.sin(pl.walk) * Math.min(1, v / 5) * 0.75 : 0, breathe = Math.sin(performance.now() * 0.0022) * 0.02; m.o.position.set(pl.pos.x, 0, pl.pos.z); m.o.rotation.set(0, pl.face + Math.PI, 0);
    m.legL.rotation.x = w; m.legR.rotation.x = -w; m.armL.rotation.x += (-w * 0.9 - m.armL.rotation.x) * Math.min(1, dt * 18); m.body.position.y = 0.74 + Math.abs(Math.cos(pl.walk)) * (going ? 0.05 : 0) + breathe; m.body.rotation.x = going ? -0.13 : 0; m.head.rotation.y = going ? 0 : Math.sin(performance.now() * 0.0007) * 0.3; m.trail.material.opacity = Math.max(0, m.trail.material.opacity - dt * 5);
    if (pl.roll > 0) { const t = 1 - pl.roll / 0.36; m.o.rotation.order = "YXZ"; m.o.rotation.x = -t * Math.PI * 2; m.o.position.y = Math.sin(t * Math.PI) * 0.35 + Math.sin(t * Math.PI) * 0.5; }
    if (pl.swing > 0) { pl.swing -= dt; const t = 1 - Math.max(0, pl.swing) / 0.42; m.armR.rotation.x = t < 0.38 ? 0.5 + 2.5 * (t / 0.38) : 3 - 2.5 * Math.min(1, (t - 0.38) / 0.22); m.body.rotation.y = t < 0.38 ? 0.45 * (t / 0.38) : 0.45 - 0.8 * Math.min(1, (t - 0.38) / 0.25); if (!pl.didHit && t > 0.52) { pl.didHit = true; m.trail.material.opacity = 0.55; H.strike(); } } else { m.armR.rotation.x += (w * 0.5 + 0.42 - m.armR.rotation.x) * Math.min(1, dt * 11); m.body.rotation.y *= Math.exp(-dt * 12); }
    const flow = Math.min(1, v / 6), T0 = performance.now() * 0.001; m.cloak.forEach((c, i) => { const want = -(0.12 + flow * 0.42 + Math.sin(T0 * (2 + flow * 7) - i * 0.9) * (0.05 + flow * 0.1)); c.rotation.x += (want * (i ? 0.55 : 1) - c.rotation.x) * Math.min(1, dt * 9); });
  }
  // Lazy camera: it trails the smith and settles rather than locking on.
  const eye = new T.Vector3(), look = new T.Vector3();
  const gateYaw = () => { const I = R.ISLES[Math.max(0, R.isleAt(pl.pos.x, pl.pos.z))]; return Math.atan2(-I.dir[0], -I.dir[1]) + (I.dir[0] ? 0.52 * I.dir[0] : -0.42); };
  function follow(dt) { const k = 1 - Math.exp(-dt * 3.2); const n = R.isleAt(pl.pos.x, pl.pos.z), D0 = n < 0 ? [0, 0] : R.ISLES[n].dir, b = n === 4 ? 7.5 : 2.4;     // lean toward the gate, or the Titan
    cam.focus.x += (pl.pos.x + pl.vel.x * 0.28 + D0[0] * b - cam.focus.x) * k; cam.focus.z += (pl.pos.z + pl.vel.z * 0.28 + D0[1] * b - cam.focus.z) * k; cam.dist += (cam.wantDist - cam.dist) * (1 - Math.exp(-dt * 7)); if (cam.auto > 0) { cam.auto -= dt; if (n === 4) { cam.pitch += (0.40 - cam.pitch) * Math.min(1, dt * 1.6); cam.wantDist = Math.max(cam.wantDist, 38); } const d = gateYaw() - cam.yaw; cam.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 1.6)); }   // entering a court turns the view toward its gate, once
    const D = cam.dist * (innerWidth < innerHeight ? 1.25 : 1) * (cam.wide = (cam.wide || 1) + ((FW.quests.run() ? 1.22 : 1) - (cam.wide || 1)) * k), h = Math.cos(cam.pitch) * D; look.set(cam.focus.x, 1, cam.focus.z); eye.set(look.x + Math.sin(cam.yaw) * h, look.y + Math.sin(cam.pitch) * D, look.z + Math.cos(cam.yaw) * h); return { eye, look, focus: D, range: Math.max(9, D * 0.42) }; }
  function teleport(x, z) { pl.pos.set(x, 0, z); pl.vel.set(0, 0, 0); pl.path = []; pl.target = null; pl.stun = pl.roll = 0; cam.focus.set(x, 0, z); }
  Object.assign(FW, { player: { pl, cam, keys, bindInput, update, follow, gateYaw, teleport, knock, swing, roll, walkTo, engage, hover: () => hover, stop: () => { pl.path = []; pl.target = null; pl.vel.set(0, 0, 0); } } });
})(window);

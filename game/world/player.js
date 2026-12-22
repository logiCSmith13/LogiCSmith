/* FRACTURA 3D — input (keyboard, mouse, touch), movement and the follow camera. */
(function (g) {
  "use strict";
  const T = g.THREE, FW = g.FW, topAt = FW.terrain.topAt;
  const keys = {}, stick = { x: 0, y: 0 }, cam = { yaw: 0, pitch: 0.42, dist: 8.5, idle: 9 };
  const pl = { pos: new T.Vector3(0, 0, 6), vel: new T.Vector3(), face: Math.PI, onGround: true, safe: new T.Vector3(0, 0, 6), swing: 0, didHit: true, stun: 0, walk: 0, viewY: 0, jumpQ: 0, coyote: 0, shield: 0 };
  const R = 0.3, SPEED = 6.4, GRAV = 26, JUMP = 10.2;
  let handlers = {};

  function bindInput(canvas, h) {
    handlers = h;
    const typing = (e) => /INPUT|TEXTAREA/.test(e.target.tagName);
    addEventListener("keydown", (e) => {
      if (typing(e)) return;
      if (h.key(e)) { e.preventDefault(); return; }
      if (!h.playing()) return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      keys[e.code] = true; if (e.repeat) return;
      if (e.code === "Space") pl.jumpQ = 0.14;
      if (e.code === "KeyF" || e.code === "KeyJ") swing();
      if (e.code === "KeyE" || e.code === "Enter") h.act();
    });
    addEventListener("keyup", (e) => { keys[e.code] = false; });
    addEventListener("blur", () => { Object.keys(keys).forEach((k) => (keys[k] = false)); stick.x = stick.y = 0; });
    // Drag to look, tap or click to swing.
    let drag = null;
    canvas.addEventListener("pointerdown", (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (!h.playing()) return;
      cam.yaw -= dx * 0.0055; cam.pitch = Math.max(0.08, Math.min(1.15, cam.pitch + dy * 0.004)); cam.idle = 0;
    });
    const up = (e) => { if (!drag || drag.id !== e.pointerId) return; if (drag.moved < 8) h.tap(e); drag = null; };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", () => (drag = null));
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    // Virtual stick and buttons for tablets.
    const pad = document.getElementById("stick"), nub = pad.firstElementChild; let sid = null;
    const mv = (e) => { const r = pad.getBoundingClientRect(), m = r.width / 2; let x = (e.clientX - r.left - m) / m, y = (e.clientY - r.top - m) / m; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; nub.style.transform = `translate(${x * m * 0.6}px,${y * m * 0.6}px)`; };
    const end = (e) => { if (e.pointerId !== sid) return; sid = null; stick.x = stick.y = 0; nub.style.transform = ""; };
    pad.addEventListener("pointerdown", (e) => { sid = e.pointerId; try { pad.setPointerCapture(sid); } catch (x) { /* synthetic */ } mv(e); });
    pad.addEventListener("pointermove", (e) => { if (e.pointerId === sid) mv(e); }); pad.addEventListener("pointerup", end); pad.addEventListener("pointercancel", end);
    const press = (id, fn) => document.getElementById(id).addEventListener("pointerdown", (e) => { e.preventDefault(); fn(); });
    press("t-jump", () => (pl.jumpQ = 0.14)); press("t-hit", swing);
  }
  function swing() { if (pl.swing > 0 || pl.stun > 0) return; pl.swing = 0.34; pl.didHit = false; FW.audio.swing(); }
  function knock(fromX, fromZ, power) {
    if (pl.stun > 0 || pl.shield > 0) return false;
    const a = Math.atan2(pl.pos.x - fromX, pl.pos.z - fromZ); pl.vel.set(Math.sin(a) * power, 6, Math.cos(a) * power); pl.stun = 0.45; pl.shield = 1.2; pl.onGround = false; FW.audio.hurt(); return true;
  }
  const highest = (x, z) => Math.max(topAt(x - R, z - R), topAt(x + R, z - R), topAt(x - R, z + R), topAt(x + R, z + R));

  function update(dt, m, active) {
    let ix = 0, iz = 0; pl.shield -= dt;
    if (active && pl.stun <= 0) {
      ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
      iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
      const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; }
    }
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), wx = ix * c + iz * s, wz = -ix * s + iz * c, moving = Math.hypot(wx, wz) > 0.1;
    if (pl.stun > 0) pl.stun -= dt;
    else { const k = 1 - Math.exp(-dt * (pl.onGround ? 14 : 6)); pl.vel.x += (wx * SPEED - pl.vel.x) * k; pl.vel.z += (wz * SPEED - pl.vel.z) * k; }
    // Horizontal, one axis at a time. Single steps are climbed automatically, like auto-jump.
    const step = pl.onGround ? 1.05 : 0.3;
    const nx = pl.pos.x + pl.vel.x * dt; if (highest(nx, pl.pos.z) <= pl.pos.y + step) pl.pos.x = nx; else pl.vel.x = 0;
    const nz = pl.pos.z + pl.vel.z * dt; if (highest(pl.pos.x, nz) <= pl.pos.y + step) pl.pos.z = nz; else pl.vel.z = 0;
    // Vertical.
    pl.jumpQ -= dt; pl.coyote = pl.onGround ? 0.1 : pl.coyote - dt;
    if (pl.jumpQ > 0 && pl.coyote > 0 && active) { pl.vel.y = JUMP; pl.onGround = false; pl.jumpQ = pl.coyote = 0; FW.audio.jump(); }
    const ground = highest(pl.pos.x, pl.pos.z);
    if (pl.onGround && ground >= pl.pos.y - 1.05) { pl.pos.y = ground; pl.vel.y = 0; }
    else { pl.onGround = false; pl.vel.y -= GRAV * dt; pl.pos.y += pl.vel.y * dt; if (pl.vel.y <= 0 && pl.pos.y <= ground && pl.pos.y > ground - 1.5) { pl.pos.y = ground; pl.vel.y = 0; pl.onGround = true; } }
    if (pl.onGround && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => topAt(pl.pos.x + a, pl.pos.z + b) > -99)) pl.safe.copy(pl.pos);
    if (pl.pos.y < -16) { pl.pos.copy(pl.safe); pl.vel.set(0, 0, 0); pl.onGround = true; pl.viewY = pl.pos.y; pl.stun = 0; pl.shield = 2.5; handlers.fell(); }
    // Pose.
    if (moving) { let d = Math.atan2(wx, wz) - pl.face; d = Math.atan2(Math.sin(d), Math.cos(d)); pl.face += d * Math.min(1, dt * 14); }
    pl.viewY += (pl.pos.y - pl.viewY) * Math.min(1, dt * (pl.onGround ? 16 : 40));
    m.o.position.set(pl.pos.x, pl.viewY, pl.pos.z); m.o.rotation.y = pl.face + Math.PI;
    pl.walk += dt * (moving && pl.onGround ? 11 : 0);
    const w = pl.onGround ? (moving ? Math.sin(pl.walk) * 0.8 : 0) : 0.5;
    m.legL.rotation.x = w; m.legR.rotation.x = -w; m.armL.rotation.x = -w * 0.8;
    if (pl.swing > 0) { pl.swing -= dt; const t = 1 - Math.max(0, pl.swing) / 0.34; m.armR.rotation.x = t < 0.35 ? 2.7 * (t / 0.35) : 2.7 - 2.4 * ((t - 0.35) / 0.65); if (!pl.didHit && t > 0.45) { pl.didHit = true; handlers.strike(); } }
    else m.armR.rotation.x += (w * 0.6 + 0.35 - m.armR.rotation.x) * Math.min(1, dt * 12);
    m.body.position.y = 0.5 + (moving && pl.onGround ? Math.abs(Math.sin(pl.walk)) * 0.05 : 0);
    // Camera drifts behind you unless you are steering it.
    cam.idle += dt;
    if (moving && cam.idle > 1.6 && ix) cam.yaw -= ix * dt * 1.1;
  }
  const eye = new T.Vector3(), look = new T.Vector3();
  function follow() {
    look.set(pl.pos.x, pl.viewY + 1.5, pl.pos.z);
    const h = Math.cos(cam.pitch) * cam.dist;
    eye.set(look.x + Math.sin(cam.yaw) * h, look.y + Math.sin(cam.pitch) * cam.dist, look.z + Math.cos(cam.yaw) * h);
    const t = topAt(eye.x, eye.z) + 0.5; if (eye.y < t && t < look.y + 4) eye.y = t;
    return { eye, look };
  }
  function teleport(x, y, z) { pl.pos.set(x, y, z); pl.safe.copy(pl.pos); pl.vel.set(0, 0, 0); pl.viewY = y; pl.onGround = true; pl.stun = 0; }
  Object.assign(FW, { player: { pl, cam, keys, bindInput, update, follow, teleport, knock, swing } });
})(window);

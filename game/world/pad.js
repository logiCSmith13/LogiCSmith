/* FRACTURA 3D — the controls for a phone or a tablet. The left thumb walks with a stick, the right thumb fights.
   The big button hits what is near. When there is nothing to fight and something to open beside the smith, it opens that instead.
   Heavy, Roll and the moves lie on two rings round it (world.css puts them there). Tapping the ground, an enemy or an anvil still works. */
(function (g) {
  "use strict";
  const FW = g.FW, $ = (id) => document.getElementById(id), on = matchMedia("(pointer: coarse)").matches, REACH = 46, DEAD = 0.16;
  const ICON = { hit: '<path d="M4 20 8.5 15.5M6.5 13.5l4 4M9 15 19 5V3h-2L7 13"/><path d="M4 18l2 2"/>', use: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11V4a1.5 1.5 0 0 1 3 0v7V5.5a1.5 1.5 0 0 1 3 0V15c0 4-2.5 6-5.5 6C8.5 21 7.5 19.5 4.5 15a1.5 1.5 0 0 1 2.5-1.7L8 14.5"/>' };
  const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
  const stick = { x: 0, y: 0 }; let api, id = null, hit = null, shown = "", wait = 0;
  // Where the thumb is, as a push from 0 to 1. The knob never leaves the ring.
  function push(e) {
    const r = $("stick").getBoundingClientRect(), k = r.width / 132, dx = (e.clientX - r.x - r.width / 2) / (REACH * k), dy = (e.clientY - r.y - r.height / 2) / (REACH * k), l = Math.hypot(dx, dy), n = Math.max(1, l), x = dx / n, y = dy / n;
    $("nub").style.transform = `translate(${x * REACH}px,${y * REACH}px)`; const on2 = l > DEAD; stick.x = on2 ? x : 0; stick.y = on2 ? y : 0;
  }
  function free() { id = null; stick.x = stick.y = 0; $("stick").classList.remove("on"); $("nub").style.transform = ""; }
  function drop() { hit = null; $("b-hit").classList.remove("on"); }
  function face() { const s = api.use() || ""; if (s === shown && $("b-hit").firstChild) return; shown = s; $("b-hit").innerHTML = svg(s ? "use" : "hit") + `<b>${s || "Attack"}</b>`; $("b-hit").classList.toggle("use", !!s); $("b-hit").setAttribute("aria-label", s || "Attack"); }
  function size() { document.documentElement.style.setProperty("--pad", Math.max(0.78, Math.min(1.15, innerWidth / 390, innerHeight / 370)).toFixed(3)); }
  function init(o) {
    api = o; if (!on) return; document.body.classList.add("pad"); $("stick").hidden = $("b-hit").hidden = false; size(); addEventListener("resize", size); face();
    const s = $("stick"), b = $("b-hit"), hold = (e, q) => { e.preventDefault(); try { q.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } };
    s.addEventListener("pointerdown", (e) => { if (id !== null) return; hold(e, s); id = e.pointerId; s.classList.add("on"); push(e); }); s.addEventListener("pointermove", (e) => { if (e.pointerId === id) push(e); });
    b.addEventListener("pointerdown", (e) => { if (hit !== null) return; hold(e, b); hit = e.pointerId; b.classList.add("on"); wait = 0.28; api.attack(); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((k) => { s.addEventListener(k, (e) => e.pointerId === id && free()); b.addEventListener(k, (e) => e.pointerId === hit && drop()); });
    $("hud").addEventListener("contextmenu", (e) => e.preventDefault()); addEventListener("blur", () => { free(); drop(); });
  }
  // Every frame. Holding the big button keeps on hitting, but it never opens anything twice.
  function update(dt, playing) { if (!on) return; if (!playing) { if (id !== null) free(); if (hit !== null) drop(); return; } face(); if (hit !== null && !shown && (wait -= dt) <= 0) api.attack(); }
  Object.assign(FW, { pad: { on, stick, init, update } });
})(window);

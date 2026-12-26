/* FRACTURA 3D — the screen itself. How much of it can really be seen (a phone browser lays its bars over the page and still reports the
   full height), where the notch is, no accidental zooming, and playing without the browser round it.
   low: a phone held sideways. The question then stands on the left, the picture and the keys on the right (world.css, body.low). */
(function (g) {
  "use strict";
  const FW = g.FW, $ = (id) => document.getElementById(id), D = document, root = D.documentElement, touch = matchMedia("(pointer: coarse)").matches, N = navigator;
  const S = { low: false, l: 0, r: 0, t: 0, b: 0 }, apple = /iP(hone|ad|od)/.test(N.userAgent) || (N.platform === "MacIntel" && N.maxTouchPoints > 1);
  const alone = () => N.standalone === true || matchMedia("(display-mode: standalone)").matches || (matchMedia("(display-mode: fullscreen)").matches && !now());
  function measure() {
    root.style.setProperty("--vh", innerHeight / 100 + "px"); S.low = innerHeight <= 430 && innerWidth > innerHeight; D.body.classList.toggle("low", S.low);
    const c = getComputedStyle(root); ["l", "r", "t", "b"].forEach((k) => (S[k] = parseFloat(c.getPropertyValue("--safe-" + k)) || 0));
  }
  measure(); addEventListener("resize", measure); addEventListener("orientationchange", () => { measure(); setTimeout(() => { measure(); dispatchEvent(new Event("resize")); }, 350); });

  // Two thumbs on the glass look like a pinch, and fast tapping looks like a double tap. Safari zooms the page on both unless it is told not to.
  ["gesturestart", "gesturechange", "gestureend", "dblclick"].forEach((k) => D.addEventListener(k, (e) => e.preventDefault(), { passive: false }));
  D.addEventListener("touchmove", (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  if (g.visualViewport) { const V = g.visualViewport, M = D.querySelector("meta[name=viewport]"), was = M.content; let t = 0; V.addEventListener("resize", () => { if (V.scale < 1.03 || t) return; M.content = was + ", minimum-scale=1, maximum-scale=1"; t = setTimeout(() => { M.content = was; t = 0; }, 400); }); }      // zoomed all the same: ask for the normal size again

  // Full screen. Android can do it from a button and turns the game sideways. An iPhone only allows it for a game opened from the home screen, so there the button explains how.
  const ask = root.requestFullscreen || root.webkitRequestFullscreen, now = () => D.fullscreenElement || D.webkitFullscreenElement, get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
  const can = () => touch && !apple && !!ask; let going = false;
  function enter() { if (!can() || now() || going) return; going = true; Promise.resolve(ask.call(root, { navigationUI: "hide" })).then(() => { const o = g.screen && screen.orientation; if (o && o.lock) return o.lock("landscape"); }).catch(() => 0).then(() => { going = false; }); }
  // A new level is a new page, and a new page starts small again: the next tap makes it big. Leaving full screen by hand is respected.
  let left = false; addEventListener("pagehide", () => (left = true)); ["fullscreenchange", "webkitfullscreenchange"].forEach((k) => D.addEventListener(k, () => { if (!now() && !left && !D.hidden) put("fractura.full", "0"); label(); measure(); }));
  D.addEventListener("click", (e) => { if (can() && !now() && !alone() && get("fractura.full") !== "0" && D.body.dataset.mode !== "title" && !e.target.closest("[data-full]")) enter(); }, true);
  function label() { D.querySelectorAll("[data-full]").forEach((b) => { b.hidden = !touch || alone() || !(can() || apple); b.textContent = now() ? "Leave full screen" : "Full screen"; }); }
  function press() {
    if (now()) { put("fractura.full", "0"); (D.exitFullscreen || D.webkitExitFullscreen).call(D); return; } if (can()) { put("fractura.full", "1"); return enter(); }
    pack(); const m = D.querySelector("link[rel=manifest]"), w = get("fractura.lab"); if (m) m.remove(); if (w && w.length > 1) try { history.replaceState(null, "", "?lab=" + encodeURIComponent(w)); } catch (e) { /* opened from a file */ }          // the home screen then opens this very page, tester link and all
    $("full").hidden = false;
  }
  // The home screen game has a store of its own. The save is left where it may find it. Not every iPhone allows that, so the page does not promise it.
  const shelf = () => (g.caches && /^https?:/.test(location.protocol) ? caches.open("fractura") : Promise.reject());
  function pack() { const all = {}; try { Object.keys(localStorage).filter((k) => /^fractura\./.test(k)).forEach((k) => (all[k] = get(k))); } catch (e) { return Promise.resolve(); } return shelf().then((c) => c.put("carry", new Response(JSON.stringify(all)))).catch(() => 0); }
  function unpack() { if (Object.keys(localStorage).some((k) => /^fractura\.(save|carried)/.test(k))) return Promise.resolve(false); put("fractura.carried", "1"); return shelf().then((c) => c.match("carry")).then((r) => r && r.json()).then((all) => { const ks = all ? Object.keys(all).filter((k) => /^fractura\./.test(k) && typeof all[k] === "string") : []; ks.forEach((k) => put(k, all[k])); return ks.length > 0; }).catch(() => false); }
  if (alone()) try { unpack().then((y) => y && location.reload()); } catch (e) { /* storage blocked */ }
  D.querySelectorAll("[data-full]").forEach((b) => (b.onclick = press)); D.querySelectorAll(".x[data-for]").forEach((b) => (b.onclick = () => $(b.dataset.for).click())); $("full-x").onclick = () => ($("full").hidden = true); label();
  FW.screen = Object.assign(S, { measure, pack, unpack, press, apple });
})(window);

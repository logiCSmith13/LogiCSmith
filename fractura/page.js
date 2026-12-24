/* Fractura introduction page: one question to try, a sample report, and the free download. Nothing here is sent anywhere. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);

  // The gate. Each wrong answer is a slip pupils really make, so each gets its own reply.
  const REPLY = {
    6: "So close. 6 is one block, and that is the Silver chest. How many blocks does the Gold chest have?",
    8: "Not yet. 24 ÷ 3 shares the gems among the Gold chest's blocks only. Count the Silver chest's block too.",
    12: "Not yet. That cuts 24 into two equal halves, but the Gold chest holds 3 times as many.",
    18: "The gate opens! 4 blocks make 24, so 1 block is 6 and 3 blocks are 18. But what was that behind it?",
  };
  $("pick").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const a = b.dataset.a, won = a === "18"; $("reply").textContent = REPLY[a]; b.className = won ? "yes" : "no"; $("door").classList.toggle("open", won); $("bars").querySelectorAll("i").forEach((i) => (i.textContent = won ? "6" : ""));
    if (won) $("pick").querySelectorAll(".no").forEach((n) => (n.className = ""));
  });

  // Sample figures, marked as a sample on the page.
  [["Bar models", 79], ["Money", 71], ["Fractions", 71], ["Angles", 60], ["More than, less than", 48]].forEach(([name, v]) => {
    const r = document.createElement("div"), n = document.createElement("span"), m = document.createElement("meter"), b = document.createElement("b"); r.className = "t"; n.textContent = name; m.min = 0; m.max = 100; m.low = 65; m.high = 66; m.optimum = 100; m.value = v; m.setAttribute("aria-label", name); b.textContent = v + "%"; r.append(n, m, b); $("sheet").append(r);
  });

  // The home theme. A browser plays nothing before the first tap, so it starts there, unless it was turned off before. It gives way to the trailer.
  const music = window.FracturaAnthem.player(), film = document.querySelector("video"), KEY = "fractura.sound", saved = () => { try { return localStorage.getItem(KEY) !== "off"; } catch (e) { return true; } };
  let wanted = saved(), started = false; const play = (on) => { const now = music.on(on) && on; $("music").textContent = "Music: " + (now ? "on" : "off"); $("music").setAttribute("aria-pressed", String(!!now)); };
  $("music").addEventListener("click", (e) => { e.stopPropagation(); started = true; wanted = !music.isOn(); try { localStorage.setItem(KEY, wanted ? "on" : "off"); } catch (x) { /* storage blocked */ } play(wanted); });
  addEventListener("click", (e) => { if (started || !wanted || e.target.closest("video, a")) return; started = true; play(true); });
  film.addEventListener("play", () => { started = true; if (music.isOn()) play(false); }); ["pause", "ended"].forEach((n) => film.addEventListener(n, () => { if (wanted && !music.isOn()) play(true); }));

  // Download. Browsers that can install do it straight away; the others get the three taps that work on that device.
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua), inApp = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Telegram|; wv\)/.test(ua);
  const HOW = ios ? ["Put Fractura on your device", ["Open this page in Safari.", "Tap the Share button. It may be inside the ••• menu.", "Tap “Add to Home Screen”, then “Add”.", "Open Fractura from its new icon."]]
    : android ? ["Put Fractura on your phone", ["Open this page in Chrome.", "Tap the ⋮ menu at the top.", "Tap “Add to Home screen”, then “Install”.", "Open Fractura from its new icon."]]
    : ["Put Fractura on your computer", ["In Chrome or Edge, click the install icon at the right of the address bar.", "In Safari on a Mac, choose File, then “Add to Dock”.", "Open Fractura from its new icon."]];
  let ask = null; addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e; });
  const how = () => { $("how-t").textContent = HOW[0]; const steps = inApp ? ["Open this page in your phone's own browser first. Look for “Open in browser” in the menu.", ...HOW[1].slice(1)] : HOW[1]; $("steps").replaceChildren(...steps.map((t) => { const li = document.createElement("li"); li.textContent = t; return li; })); $("how").showModal(); };
  document.querySelectorAll(".get").forEach((b) => b.addEventListener("click", async () => { if (!ask) return how(); const e = ask; ask = null; e.prompt(); await e.userChoice; }));
  addEventListener("appinstalled", () => document.querySelectorAll(".get").forEach((b) => (b.textContent = "Added. Look for the red hood")));
  $("shut").onclick = () => $("how").close(); $("how").addEventListener("click", (e) => { if (e.target === $("how")) $("how").close(); });
})();

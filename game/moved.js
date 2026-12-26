/* Fractura has moved. Takes the player to the new address with their progress. The part after the # stays on the device. */
(function () {
  "use strict";
  const a = document.getElementById("go"); let to = a.href;
  try {
    const all = {}; Object.keys(localStorage).filter((k) => /^fractura\.(?!carried|go$)/.test(k)).forEach((k) => (all[k] = localStorage.getItem(k)));
    if (all["fractura.save.v1"]) { let s = ""; new TextEncoder().encode(JSON.stringify(all)).forEach((c) => (s += String.fromCharCode(c))); to += location.search + "#save=" + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); } else to += location.search;
  } catch (e) { /* storage blocked */ }
  a.href = to; location.replace(to);
})();

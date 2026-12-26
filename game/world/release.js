/* FRACTURA 3D — what the public can play. Launching an update is a change to this file and nothing else.
     levels    how many floors of the castle are open, counted from the bottom
     schools   which school levels can be picked on the starting screen
     all       true only in a private test build: everything that has been built is open
   A finished floor can sit here for weeks before its turn. Testers open it early on their own device with a tester link,
   index.html?lab=<the word>, and close it again with ?lab=off. The word itself is not written here, only its number. This keeps
   surprises from ordinary players; it is not a lock, because everything a web page runs can be read by anyone who looks. */
(function (g) {
  "use strict";
  const RELEASE = { levels: 5, schools: [4, 5, 6], all: false };
  const FW = g.FW, num = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (Math.imul(h, 31) + t.charCodeAt(i)) >>> 0; return h; }, WORD = 1116912010;
  const get = () => { try { return localStorage.getItem("fractura.lab"); } catch (e) { return null; } }, put = (v) => { try { v ? localStorage.setItem("fractura.lab", v) : localStorage.removeItem("fractura.lab"); } catch (e) { /* storage blocked */ } };
  const ask = (/[?&]lab=([\w-]{1,40})/.exec(location.search) || [])[1];
  if (ask) { if (ask === "off") put(""); else if (num(ask.toLowerCase()) === WORD) put(ask.toLowerCase()); try { history.replaceState(null, "", location.pathname); } catch (e) { /* opened from a file */ } }
  FW.release = Object.assign({}, RELEASE, { lab: RELEASE.all || get() === "1" || num(get() || "") === WORD, word: (t) => { const w = String(t).trim().toLowerCase(), y = num(w) === WORD; if (y) put(w); return y; } });
})(window);

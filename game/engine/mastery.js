/* FRACTURA — mastery, spaced repetition, XP and the parent Ledger numbers.
   Stored in localStorage for the prototype; production keeps this server-side,
   fed only by server-validated solves. */
(function (global) {
  "use strict";
  // Each player name on this device has its own save. No name: the guest save. Nothing leaves the device.
  const BASE = "fractura.save.v1", BOARD = "fractura.board.v1", TAG = "fractura:", STAMP = "fractura.at", LOCAL = !/^http/.test(global.location ? global.location.protocol : "http"),
    // Some phones block storage for a file opened from a chat app. The tab's own name survives a reload, so progress lasts at least until the tab is closed.
    tab = () => { try { return global.name.startsWith(TAG) ? JSON.parse(global.name.slice(TAG.length)) : {}; } catch (e) { return {}; } }, keep = (k, v) => { try { const t = tab(); t[k] = v; global.name = TAG + JSON.stringify(t); return true; } catch (e) { return false; } },
    get = (k) => { try { return localStorage.getItem(k); } catch (e) { return tab()[k] || null; } }, put = (k, v) => { try { localStorage.setItem(k, v); if (LOCAL) { const at = String(Math.max(Date.now(), +(localStorage.getItem(STAMP) || 0) + 1)); localStorage.setItem(STAMP, at); keep(k, v); keep(STAMP, at); } return true; } catch (e) { return keep(k, v); } }, json = (k, d) => { try { return JSON.parse(get(k)) || d; } catch (e) { return d; } };
  // A page opened as a local file can reload before its last save has reached storage. So there every save is also kept in the tab's name with a stamp, and the newer copy wins.
  try { const t = tab(); if (LOCAL && +t[STAMP] > +(localStorage.getItem(STAMP) || 0)) Object.keys(t).forEach((k) => (t[k] === null ? localStorage.removeItem(k) : localStorage.setItem(k, t[k]))); } catch (e) { /* storage blocked: the tab's name already holds everything */ }
  let user = get("fractura.user") || ""; const keyOf = (n) => (n ? BASE + ":" + n.toLowerCase() : BASE); let KEY = keyOf(user);
  const LR = 0.3;   // how fast mastery moves toward the latest solve quality

  const fresh = () => ({ xp: 0, coins: 0, streak: 0, lastDay: null, h: {}, history: [], codex: [], examSolves: 0, examClean: 0, created: Date.now() });
  // A save can be damaged, edited or from another version. Any part of the wrong kind is dropped, so it goes back to its starting value and the game always opens.
  const table = (x) => !!x && typeof x === "object" && !Array.isArray(x), number = (x) => Number.isFinite(x) && x >= 0 && x < 1e9, words = (x) => Array.isArray(x) && x.length < 500 && x.every((y) => typeof y === "string"), counts = (x) => Array.isArray(x) && x.length < 500 && x.every((y) => Number.isInteger(y) && y >= 0), step = (max) => (x) => Number.isInteger(x) && x >= 0 && x <= max;
  const WHOLE = { xp: number, coins: number, streak: number, examSolves: number, examClean: number, h: table, history: (x) => Array.isArray(x) && x.every(table), codex: (x) => Array.isArray(x) && x.every(table), isle1: table, school: table },
    CLIMB = { top: step(99), tide: step(99), stage: step(4), relics: number, clean: number, streak: number, clock: number, slips: number, falls: number, rush: number, door: (x) => x === null || step(4)(x), boons: words, moves: words, weapons: words, armours: words, owned: words, frames: words, bag: words, casts: words, plus: table, bounty: (x) => x === null || step(99)(x), guard: (x) => typeof x === "string", told: counts, shards: counts, grade: (x) => typeof x !== "object", drawn: table, met: table, runs: table, found: table, p5: table, p6: table };
  function mend(x, kinds) { Object.keys(kinds).forEach((k) => { if (x[k] !== undefined && !kinds[k](x[k])) delete x[k]; }); return x; }
  function climb(x) { mend(x, WHOLE); const c = x.isle1; if (c) { mend(c, CLIMB); [[c.runs, table], [c.found, counts]].forEach(([t, ok]) => t && Object.keys(t).forEach((k) => { if (!ok(t[k])) delete t[k]; })); Object.values(c.runs || {}).forEach((r) => mend(r, CLIMB)); } return x; }
  function whole(x) {
    if (!table(x)) return {}; climb(x); if (x.school) Object.keys(x.school).forEach((k) => { if (SCHOOLS.includes(+k) && table(x.school[k])) climb(x.school[k]); else delete x.school[k]; }); if (x.h) Object.keys(x.h).forEach((k) => { if (!table(x.h[k]) || !["p", "attempts", "clean", "last"].every((q) => Number.isFinite(x.h[k][q]))) delete x.h[k]; }); return x;
  }
  // Every school level is its own climb: experience, coins, gear, relics and levels opened. The one being played is xp, coins and isle1; the others wait in s.school.
  // What a player has learned (mastery, streak, history for the parent page) belongs to the player and is shared.
  const SCHOOLS = [4, 5, 6], schoolOf = (d) => { const n = +(table(d.isle1) ? d.isle1.grade : 0); return SCHOOLS.includes(n) ? n : 4; };
  function peek(n, d) { d = d || s; if (n === schoolOf(d)) return d; const t = table(d.school) ? d.school : (d.school = {}); return table(t[n]) ? t[n] : (t[n] = {}); }
  function school(n) {
    const now = schoolOf(s); if (n === now || !SCHOOLS.includes(n)) return false; const old = s.isle1 || {}, to = peek(n); delete s.school[n]; s.school[now] = { xp: s.xp, coins: s.coins, isle1: old };
    s.xp = to.xp || 0; s.coins = to.coins || 0; s.isle1 = Object.assign({ told: (old.told || []).includes(0) ? [0] : [], met: Object.assign({}, old.met) }, to.isle1, { grade: n }); save(); return true;      // a new climb starts at the bottom. Only the opening story and the first-time tips are not shown again
  }
  let s = load();

  function load() {
    try { const raw = get(KEY); if (raw) return Object.assign(fresh(), whole(JSON.parse(raw))); } catch (e) { /* private mode etc. */ }
    return fresh();
  }
  function save() { put(KEY, JSON.stringify(s)); }
  // Local calendar day. UTC would flip the day at 8am in Singapore and break streaks.
  const dayKey = (t) => { const d = new Date(t), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  function touchStreak() {
    const today = dayKey(Date.now());
    if (s.lastDay === today) return;
    const yesterday = dayKey(Date.now() - 864e5);
    s.streak = s.lastDay === yesterday ? s.streak + 1 : 1;
    s.lastDay = today;
  }
  function hs(h) { return s.h[h] || (s.h[h] = { p: 0, attempts: 0, clean: 0, last: 0 }); }

  // Difficulty tier follows mastery, not time played.
  function levelFor(h) { const x = hs(h); return x.p < 0.4 ? 1 : x.p < 0.75 ? 2 : 3; }

  // A Rift is always solved eventually; "quality" measures independence.
  function record(rift, r) {
    const x = hs(rift.heuristic);
    const before = x.p;
    const slips = (r.hints || 0) + (r.errors || 0);
    const clean = slips === 0;
    const quality = clean ? 1 : slips <= 2 ? 0.7 : 0.4;
    x.p = Math.max(0, Math.min(1, x.p + LR * (quality - x.p)));
    x.attempts++; if (clean) x.clean++; x.last = Date.now();
    const xp = Math.round(rift.marks * 10 * quality) + (r.seconds < 90 ? 5 : 0) + (r.exam ? 10 : 0) + (r.due ? 10 : 0);
    const coins = Math.round(xp / 2) * (r.due ? 2 : 1);   // the map promises double coins for reviews
    const to = r.school ? peek(r.school) : s; to.xp = (to.xp || 0) + xp; to.coins = (to.coins || 0) + coins; touchStreak();      // r.school: the practice page asks Primary 4 questions, so it pays into the Primary 4 climb
    if (r.exam) { s.examSolves++; if (clean) s.examClean++; }
    s.history.push({ t: Date.now(), h: rift.heuristic, q: quality, exam: !!r.exam, marks: rift.marks, secs: r.seconds });
    if (s.history.length > 600) s.history.shift();
    s.codex.unshift({ t: Date.now(), h: rift.heuristic, word: rift.word, answer: rift.answer, exam: !!r.exam });
    if (s.codex.length > 40) s.codex.pop();
    save();
    return { xp, coins, before, after: x.p, perfect: clean };
  }

  function level(xp) { return Math.floor(Math.sqrt(xp / 50)) + 1; }
  function levelProgress(xp) { const l = level(xp), lo = (l - 1) * (l - 1) * 50, hi = l * l * 50; return (xp - lo) / (hi - lo); }

  // Spaced repetition: 1 → 3 → 7 days by mastery ("keep the forge hot").
  function isDue(h) {
    const x = s.h[h]; if (!x || !x.attempts) return false;
    const days = (Date.now() - x.last) / 864e5;
    const interval = x.p >= 0.75 ? 7 : x.p >= 0.5 ? 3 : 1;
    return days >= interval;
  }
  function dueOrder(keys) { return keys.slice().sort((a, b) => (isDue(b) - isDue(a)) || (hs(a).p - hs(b).p)); }


  function activity(days) {
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const key = dayKey(Date.now() - i * 864e5);
      out.push({ day: key, n: s.history.filter((e) => dayKey(e.t) === key).length });
    }
    return out;
  }
  function addCoins(n) { s.coins = Math.max(0, s.coins + n); save(); }
  function addXp(n) { const a = level(s.xp); s.xp += n; save(); return level(s.xp) - a; }
  const users = () => { const l = json("fractura.users", []); return Array.isArray(l) ? l.filter((n) => typeof n === "string" && n) : []; }, clean = (n) => String(n || "").replace(/[^\p{L}\p{N} _.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
  // Returns true when the player changed, so the page must reload. The first name on a device takes over the guest's progress.
  function setUser(name) {
    name = clean(name); if (!name || name === user) return false; const list = users(), known = list.find((n) => n.toLowerCase() === name.toLowerCase()); if (known) name = known; if (name === user) return false;
    if (!known) { if (!list.length && !user && get(BASE)) { put(keyOf(name), get(BASE)); try { localStorage.removeItem(BASE); if (LOCAL) keep(BASE, null); } catch (e) { /* fine */ } } if (!put("fractura.users", JSON.stringify(list.concat(name)))) return false; } return put("fractura.user", name);
  }
  // Best time per player for each floor of the castle.
  const times = () => { const all = json(BOARD, {}); if (!table(all)) return {}; Object.keys(all).forEach((k) => (all[k] = Array.isArray(all[k]) ? all[k].filter((r) => table(r) && typeof r.n === "string" && number(r.s)) : [])); return all; }, board = (lv) => times()[lv] || [];
  function addTime(lv, secs) { const all = times(), n = user || "Guest", old = (all[lv] || []).find((r) => r.n === n), best = !old || secs < old.s, list = (all[lv] || []).filter((r) => r.n !== n).concat(best ? { n, s: secs, d: dayKey(Date.now()) } : old).sort((a, b) => a.s - b.s).slice(0, 50); all[lv] = list; put(BOARD, JSON.stringify(all)); return { list, best, rank: list.findIndex((r) => r.n === n) + 1, name: n }; }
  // Everyone who plays on this device, by experience. Read from each player's own save, so it is never out of date.
  const players = (grade) => { const l = users(), me = user || "Guest", at = grade || schoolOf(s), xpOf = (d) => (table(d) ? +peek(at, d).xp || 0 : 0), all = l.map((n) => ({ n, xp: xpOf(n === user ? s : json(keyOf(n), {})) })); if (!l.includes(user)) all.push({ n: me, xp: xpOf(s) }); return all.filter((p) => number(p.xp) && (p.n === me || (p.xp && !/^test(er)?$/i.test(p.n)))).sort((a, b) => b.xp - a.xp).map((p) => ({ n: p.n, xp: p.xp, level: level(p.xp) })); };
  function reset() { s = fresh(); save(); }

  global.FracturaMastery = { state: () => s, school, peek, record, levelFor, level, levelProgress, isDue, dueOrder, activity, reset, save, addCoins, addXp, user: () => user, get, put, users, setUser, board, addTime, players };
})(typeof window !== "undefined" ? window : globalThis);

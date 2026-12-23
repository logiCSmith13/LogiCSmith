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
  let s = load();

  function load() {
    try { const raw = get(KEY); if (raw) return Object.assign(fresh(), JSON.parse(raw)); } catch (e) { /* private mode etc. */ }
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
    s.xp += xp; s.coins += coins; touchStreak();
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

  // Predicted PSLE Achievement Level. PLACEHOLDER: maps mean heuristic mastery straight onto the MOE AL table.
  // Production calibrates this against Paper Bridge exam sims and (with consent) real test scores. Say so in the UI.
  function predictedAL() {
    const H = global.FracturaProblems.HEURISTICS, NEW = ["grouping", "stacking", "repeated", "whole", "money", "time", "data", "symmetry", "shapes"], keys = Object.keys(H).filter((k) => !NEW.includes(k) || (s.h[k] && s.h[k].attempts > 0));      // the newer topics count once they have been tried
    const attempted = keys.filter((k) => s.h[k] && s.h[k].attempts > 0);
    if (attempted.length < 3) return { band: "—", score: null, coverage: attempted.length / keys.length, note: `Play at least 3 different isles to unlock an estimate (${attempted.length}/3).` };
    const mean = keys.reduce((acc, k) => acc + (s.h[k] ? s.h[k].p : 0), 0) / keys.length;   // unplayed isles count as 0 → conservative
    const score = Math.round(mean * 100);
    const band = score >= 90 ? "AL1" : score >= 85 ? "AL2" : score >= 80 ? "AL3" : score >= 75 ? "AL4" : score >= 65 ? "AL5" : score >= 45 ? "AL6" : score >= 20 ? "AL7" : "AL8";
    return { band, score, coverage: attempted.length / keys.length, note: "Uncalibrated estimate from in-game mastery. Unplayed isles count as zero, so this rises as coverage grows." };
  }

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
  const users = () => json("fractura.users", []), clean = (n) => String(n || "").replace(/[^\p{L}\p{N} _.-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
  // Returns true when the player changed, so the page must reload. The first name on a device takes over the guest's progress.
  function setUser(name) {
    name = clean(name); if (!name || name === user) return false; const list = users(), known = list.find((n) => n.toLowerCase() === name.toLowerCase()); if (known) name = known; if (name === user) return false;
    if (!known) { if (!list.length && !user && get(BASE)) { put(keyOf(name), get(BASE)); try { localStorage.removeItem(BASE); if (LOCAL) keep(BASE, null); } catch (e) { /* fine */ } } if (!put("fractura.users", JSON.stringify(list.concat(name)))) return false; } return put("fractura.user", name);
  }
  // Best time per player for each floor of the castle.
  const board = (lv) => (json(BOARD, {})[lv] || []).slice();
  function addTime(lv, secs) { const all = json(BOARD, {}), n = user || "Guest", old = (all[lv] || []).find((r) => r.n === n), best = !old || secs < old.s, list = (all[lv] || []).filter((r) => r.n !== n).concat(best ? { n, s: secs, d: dayKey(Date.now()) } : old).sort((a, b) => a.s - b.s).slice(0, 50); all[lv] = list; put(BOARD, JSON.stringify(all)); return { list, best, rank: list.findIndex((r) => r.n === n) + 1, name: n }; }
  function reset() { s = fresh(); save(); }

  global.FracturaMastery = { state: () => s, record, levelFor, level, levelProgress, isDue, dueOrder, predictedAL, activity, reset, save, addCoins, addXp, user: () => user, get, put, users, setUser, board, addTime };
})(typeof window !== "undefined" ? window : globalThis);

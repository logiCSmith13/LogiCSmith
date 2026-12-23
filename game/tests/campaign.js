/* Plays the climb the way a player lives it: from nothing, clear a level, spend the coins, go back until the next level's Power is reached, climb.
   Counts the clears before each new level falls, so the grind stays a choice we made. Takes about 10 minutes, so it is not part of all.sh.
   Run: node game/tests/campaign.js [Primary 4, 5 or 6] [last level] [SLOPPY=0.5 for a player who misses half the warnings] [FROM=save.json to go on from a saved player] */
const cp = require("child_process"), fs = require("fs"), os = require("os"), path = require("path"), g = process.argv[2] || "4", last = +process.argv[3] || 5, f = path.join(os.tmpdir(), `campaign-${process.pid}.json`), L = { 4: "l", 5: "p", 6: "q" }[g];
let d = { state: { isle1: { top: 1, tide: 1, stage: 0, grade: +g, told: [0] } }, power: 10, need: 0, next: 1 }, n = 0, falls = 0; if (process.env.FROM) { d = JSON.parse(fs.readFileSync(process.env.FROM)); d = { state: d, power: 0, need: 1, next: Math.max(...d.isle1.told) + 1, bounty: d.isle1.bounty }; } const done = {}, all = {};
while (!done[last] && n < 90) {
  const go = d.power >= d.need ? d.next : d.bounty || d.next - 1, s = d.state; Object.assign(s.isle1, { tide: go, stage: 0, plan: null, boons: [], clock: 0, slips: 0, runs: {} }); delete s.isle1.run; let r;
  for (let k = 0; k < 4; k++) { fs.writeFileSync(f, JSON.stringify(s)); r = cp.spawnSync("node", [path.join(__dirname, "play.js")], { env: Object.assign({}, process.env, { ONLY: L + go, CAMPAIGN: f }), encoding: "utf8", timeout: 200000 }); if (r.status === 0) break; console.log(`  level ${go} not finished: ${(r.stderr || "").split("\n")[0].slice(0, 140)}`); }
  if (r.status !== 0) { console.log("FAIL: stuck at level " + go); process.exit(1); } const was = s.coins || 0, down = (r.stdout.match(/knocked down (\d+)/g) || []).reduce((a, x) => a + +x.slice(13), 0); falls += down; d = JSON.parse(fs.readFileSync(f)); n++; all[go] = (all[go] || 0) + 1; void was;
  console.log(`${String(n).padStart(2)}  level ${go}  falls ${down}  power ${d.power}  ★ ${d.level}  ${d.wear.join(" ")}  ${d.state.coins} coins left`); if (!done[go]) { done[go] = n; console.log(`==== Primary ${g}: level ${go} first cleared after ${n - 1} clears`); }
}
fs.unlinkSync(f); console.log(`CAMPAIGN_OK Primary ${g}: ${n} clears, ${falls} falls, ` + JSON.stringify(all));

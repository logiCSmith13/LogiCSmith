// Builds worker.js, the one file you paste into Cloudflare, from worker.src.js and prompt.js.
// Run this after changing either of them:   node build-worker.js
// "node build-worker.js --check" only says whether worker.js is up to date.
const fs = require("fs"), path = require("path"), at = (f) => path.join(__dirname, f), read = (f) => fs.readFileSync(at(f), "utf8");
const out = read("worker.src.js")
  .replace("//__BANNER__", () => "// BUILT FILE. Edit worker.src.js or prompt.js, then run: node build-worker.js\n// Paste this whole file into Cloudflare.\n// ============================================================")
  .replace("//__PROMPT__", () => read("prompt.js").trim());
if (process.argv.includes("--check")) {
  const ok = out === read("worker.js");
  console.log(ok ? "worker.js is up to date" : "worker.js is OLD: run node build-worker.js");
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(at("worker.js"), out);
console.log("worker.js built, " + Math.round(out.length / 1024) + " KB");

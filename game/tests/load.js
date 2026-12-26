/* Loading: every file is asked for together, never one after another, and the loading screen goes away.
   Run: node game/tests/load.js */
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert"), pw = require(path.join(require("child_process").execSync("npm root -g").toString().trim(), "playwright")), root = path.join(__dirname, "../..");
(async () => {
  let at = [], live = 0, most = 0; const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } most = Math.max(most, ++live); setTimeout(() => { live--; r.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }, 120); }); await new Promise((k) => srv.listen(0, "127.0.0.1", k));
  const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), url = `http://127.0.0.1:${srv.address().port}/`;
  for (const f of ["game/index.html", "game/practice.html", "fractura/index.html"]) {
    assert(!/<script src/.test(fs.readFileSync(path.join(root, f), "utf8")), f + ": every script needs defer"); const p = await b.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message)); most = 0; await p.goto(url + f, { waitUntil: "commit" });
    if (/game\/index/.test(f)) { await p.waitForSelector("#load", { state: "visible" }); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + "/load.png" }); await p.waitForFunction(() => window.FW && FW.test, null, { timeout: 60000 }); assert.equal(await p.locator("#load").count(), 0, "the loading screen goes"); assert(await p.isVisible("#go")); assert(most >= 5, "files come together: " + most); } else await p.waitForLoadState("load"); assert.deepEqual(errs, []); await p.close();
  }
  // No 3D on this device: the message shows, not an endless loading screen.
  const p = await b.newPage(); await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await p.goto(url + "game/index.html"); await p.waitForSelector("#nogl", { state: "visible" }); assert.equal(await p.locator("#load").count(), 0); await b.close(); srv.close(); console.log("LOAD_OK");
})().catch((e) => { console.error("FAIL", e.message.slice(0, 500)); process.exit(1); });

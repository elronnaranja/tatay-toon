// Render a sheet page from tools/sheets/ to a PNG:  node tools/sheets/sheet.mjs expressions.html out.png
// Serves the repo root over http (module imports), so it works without file:// flags. Playwright from tools/node_modules.
import http from "http"; import fs from "fs"; import path from "path"; import { fileURLToPath, pathToFileURL } from "url";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "../..");
const { chromium } = await import(pathToFileURL(path.join(root, "tools/node_modules/playwright/index.mjs")).href);
const [, , pageName = "expressions.html", out = "expressions.png"] = process.argv;
const MIME = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html" };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": MIME[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on("listening", r));
let b; try { b = await chromium.launch({ channel: "msedge" }); } catch (e) { b = await chromium.launch(); }
const p = await b.newPage({ viewport: { width: 2200, height: 1600 } }); p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await p.goto(`http://localhost:${srv.address().port}/tools/sheets/${pageName}`);
await p.waitForFunction(() => document.title === "done", null, { timeout: 20000 });
await (await p.$("canvas")).screenshot({ path: path.resolve(out) }); await b.close(); srv.close(); console.log("saved", out);

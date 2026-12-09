// node tools/film/chinfo.mjs <ch> [--lint] [--captions]   (run from the film folder; PW=<playwright index.mjs> or the default below)
// Loads web/index.html?ch=N in a small viewport and prints JSON {ch, f0, total, dissolves, W, H, shots, cuts, lint?, captions?} (--captions: caption ink boxes, used by frame_check.py). render_ch.sh uses it to read DISSOLVES and TOTAL.
import http from 'http'; import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const PW = process.env.PW || (path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'node_modules', 'playwright', 'index.mjs'));
const { chromium } = await import(PW.startsWith('file:') ? PW : pathToFileURL(path.resolve(PW)).href);
const ch = +process.argv[2], lint = process.argv.includes('--lint'), caps = process.argv.includes('--captions');
const root = path.resolve('.'), MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on('listening', r));
let br; try { br = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }); } catch (e) { br = await chromium.launch(); }
const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/web/index.html?w=1080&h=1920&ch=${ch}${process.env.CHPRE ? '&pre=' + process.env.CHPRE : ''}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 300000 });
const err = await pg.evaluate(() => window.err); if (err) { console.error('page error:', err); await br.close(); srv.close(); process.exit(1); }
const out = await pg.evaluate(([l, c]) => ({ ...window.CHAPTER, lint: l ? window.lintChapter() : undefined, captions: c ? window.captionBoxes() : undefined }), [lint, caps]);
console.log(JSON.stringify(out, null, 1)); await br.close(); srv.close();

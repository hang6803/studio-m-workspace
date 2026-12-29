// Builds dist/ for the M app:
//   index.html, app.js, app.css, graph.js — the shell (src/), with the API settings put in
//   manifest.webmanifest, icons/, sw.js — the phone app (add to Home Screen, opens with no connection)
//   backup.html                  — the Backup page + its Google bridge, talking through the shell (window.parent.M.api)
//   xiaom.js                     — 2.5D 小M from hang6803/xiaom-module (vendor/xiaom), used by both the shell and the Backup page
//   festivals.js, festival-theme.js, celebrate.js, sfx.js — festival calendar, particles, 小M greetings, sound (vendor/xiaom)
//   assets/                      — Century Gothic and the Studio M logos, taken out of the Backup page
// The API address comes from config.local.json or env M_API_URL. With none, the app runs on demo data.
// There is no shared API key in the build. M_API_KEY and config.local.json "apiKey" are ignored so a
// leftover key cannot be copied into dist/ or GitHub Pages.
// Usage: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";

const at = p => new URL("../" + p, import.meta.url);
const read = p => readFileSync(at(p), "utf8");
const cfg = existsSync(at("config.local.json")) ? JSON.parse(read("config.local.json")) : {};
const api = { apiUrl: process.env.M_API_URL || cfg.apiUrl || "" };
if (process.env.M_API_KEY || cfg.apiKey) console.warn("WARN: API key is ignored and is not written into the app");
if (!api.apiUrl) console.warn("WARN: no apiUrl (config.local.json or M_API_URL) — building the demo app");
const must = (ok, what) => { if (!ok) throw new Error(what); };

let page = read("vendor/backup/index.html");
let bridge = read("vendor/backup/bridge.html");

// 1) the bridge's one transport line: google.script.run -> the shell's M.api (same sign-in, same server)
const CALL = /const call = \(fn, \.\.\.args\) => new Promise\(\(ok, fail\) =>[\s\S]*?\[fn\]\(\.\.\.args\)\);/;
must(CALL.test(bridge), "bridge: transport line not found");
bridge = bridge.replace(CALL, "const call = (fn, ...args) => window.parent.M.api(fn, args);");
// its Export: in the Mac app the shell saves the file (the window can't download)
const SAVE = "async save({ filename, data }) {\n";
must(bridge.includes(SAVE), "bridge: download not found");
bridge = bridge.replace(SAVE, () => SAVE + `      if (window.parent.__TAURI__) { await window.parent.mSaveFile(data instanceof Blob ? data : new Blob([data]), filename); return { status: "saved" }; }\n`);

// 2) text rewrites (same as the Google page)
const LOGIN = 'login_needed: "Sign in to claude.ai to open this page and see or save records."';
must(page.split(LOGIN).length === 2, "page: login_needed string not found once");
page = page.replace(LOGIN, 'login_needed: "Couldn\'t load the records. Check the internet connection."');

// 3) inside the M app: no year-card calendar (the app's Calendar replaces it) and no "Who are you?" button
//    (the person comes from their PIN); the Backup page reads them from localStorage "me", set by the shell
const M_CSS = `<style>#calBtn, #cal, #meBtn, #camSeat, .search-row .search { display: none !important } .search-row { justify-content: flex-end } #boot { opacity: 0 !important; pointer-events: none !important } body.booting .topbar, body.booting .wrap, body.booting .ver { visibility: visible !important }</style>\n`;
must(page.includes('id="calBtn"') && page.includes('id="meBtn"'), "page: calBtn / meBtn not found");

// 4) bridge goes right before the app's main script (2nd <script>; the 1st is the theme script)
const first = page.indexOf("<script>"), i = page.indexOf("<script>", first + 1);
must(first >= 0 && i >= 0 && page.slice(i, i + 200000).includes("claude.use"), "page: main script not found");
// 小M is one: the Backup page's own 小M is hidden (above) and whatever it does (moods, hops, shrugs) is copied onto the shell's 小M
const M_MIRROR = `<script>
(function () {
  const cam = document.getElementById("cam"), P = window.parent; if (!cam || !P.Pet) return;
  const send = () => { const s = cam.querySelector(".cam-svg"); P.Pet.mirror(s ? [...s.classList] : []); };
  new MutationObserver(send).observe(cam, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
  send();
})();
</script>\n`;
const M_SCENES = `<style>
html:not(.m-scenes) .bd-ov, html:not(.m-scenes) .fx-layer { display: none !important }
</style>\n`;
const M_WRITE = `<script>
// The Workspace's Export: this page's own styled Excel file (the original Studio M_Backup layout) for one year, handed back
// as a file for the Workspace to save
window.mExport = async function (y, shell) {
  await loadXlsx();
  // the Workspace's rows, read the way this page reads the Sheet: this page's own copy can be empty or minutes old
  const own = rows;
  if (shell) rows = JSON.parse(shell).map(function (o) { const r = {}; Object.keys(o).forEach(function (k) { const v = o[k]; if (v === "" || v == null) return;
    if (k === "sec" || k === "ord" || k === "no") r[k] = Number(v); else if ((k === "parts" || k === "history") && typeof v === "string") { try { r[k] = JSON.parse(v); } catch (e) {} }
    else r[k] = k === "backedUp" ? !/^(false|0|no)$/i.test(String(v)) : typeof v === "object" ? v : String(v); }); return r; }).sort(byExcelNo);
  try {
  const wb = new ExcelJS.Workbook(); wb.creator = "Studio M Backup"; wb.created = new Date();
  let n = 0;
  yearSheets(String(y)).forEach(function (s) { s.blocks.forEach(function (b) { n += b.list.length; }); addStyledSheet(wb, s.sheet, s.blocks); });
  return { n: n, name: "Studio M_Backup " + y + ".xlsx", data: await wb.xlsx.writeBuffer() };
  } finally { rows = own; }
};
window.mReady = function () {
  try {
    if (document.body.classList.contains("booting") || typeof openForm !== "function" || typeof rows === "undefined" || !db) return { ready: false };
    return { ready: true, canWrite: typeof canWrite === "undefined" || !!canWrite, me: me || "", cats: catList() };
  } catch (e) { return { ready: false }; }
};
</script>\n`;
const end = page.lastIndexOf("</body>");
must(end > 0, "page: </body> not found");
must(page.includes('id="camSeat"') && page.includes('id="cam"'), "page: 小M seat not found");
const backup = page.slice(0, i) + M_CSS + M_SCENES + bridge + "\n" + page.slice(i, end) + M_MIRROR + M_WRITE + page.slice(end);

// 5) fonts and logos out of the Backup page, for the shell
mkdirSync(at("dist/assets"), { recursive: true });
const fonts = [...page.matchAll(/url\(data:font\/woff;base64,([A-Za-z0-9+/=]+)\) format\("woff"\); font-weight: (\d+)/g)];
must(fonts.length === 2, "page: expected 2 Century Gothic fonts, found " + fonts.length);
fonts.forEach(m => writeFileSync(at(`dist/assets/cg-${m[2]}.woff`), Buffer.from(m[1], "base64")));
for (const v of ["l", "d"]) {
  const m = page.match(new RegExp(`<img class="logo logo-${v}" src="data:image/png;base64,([A-Za-z0-9+/=]+)"`));
  must(m, "page: logo-" + v + " not found");
  writeFileSync(at(`dist/assets/logo-${v}.png`), Buffer.from(m[1], "base64"));
}

// 6) the shell
const shell = read("src/index.html");
must(shell.includes("<!--M_CONFIG-->"), "shell: <!--M_CONFIG--> missing");
writeFileSync(at("dist/index.html"), shell.replace("<!--M_CONFIG-->", `<script>window.M_API = ${JSON.stringify(api)};</script>`));
// the app's own code goes out minified (smaller download, faster first open). Without esbuild (npm install not run) it is copied as is.
let esb = null; try { esb = await import("esbuild"); } catch (e) { console.warn("WARN: esbuild not installed — app files are not minified"); }
const ship = (src, out) => {
  const code = read(src); if (!esb) return writeFileSync(at(out), code);
  writeFileSync(at(out), esb.transformSync(code, { loader: src.endsWith(".css") ? "css" : "js", minify: true, charset: "utf8", legalComments: "none" }).code);
};
for (const f of ["app.js", "app.css", "graph.js", "fx.js", "brain.js", "sched.js", "m-canvas.js", "cele2d-backup.js", "cele2d-people.js", "cele2d-theatre.js", "cele2d.js"]) ship("src/" + f, "dist/" + f);
// 小M and the festival / birthday modules come from hang6803/xiaom-module (vendor/xiaom/SOURCE has the commit)
for (const f of ["xiaom.js", "festivals.js", "festival-theme.js", "celebrate.js", "sfx.js"]) copyFileSync(at("vendor/xiaom/" + f), at("dist/" + f));
// the Backup page (and its scenes layer) follows Settings → Animations too: the shell's motion script goes in its <head>
const MOTION = (read("src/index.html").match(/<script>\n\/\/ Animations "On" in Settings[\s\S]*?<\/script>\n/) || [""])[0];
must(MOTION, "index.html: motion script not found");
writeFileSync(at("dist/backup.html"), backup.replace(/<head>/i, m => m + "\n" + MOTION));

// 7) phone app (PWA): manifest, icons, and the offline shell; its cache name changes whenever any shell file does
mkdirSync(at("dist/icons"), { recursive: true });
for (const f of ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"]) copyFileSync(at("src/icons/" + f), at("dist/icons/" + f));
mkdirSync(at("dist/splash"), { recursive: true });
for (const f of readdirSync(at("src/splash"))) copyFileSync(at("src/splash/" + f), at("dist/splash/" + f));   // iPhone launch screens
copyFileSync(at("src/manifest.webmanifest"), at("dist/manifest.webmanifest"));
const shellHash = createHash("sha256");
for (const f of ["index.html", "app.js", "app.css", "fx.js", "graph.js", "m-canvas.js", "cele2d-backup.js", "cele2d-people.js", "cele2d-theatre.js", "cele2d.js", "xiaom.js", "festivals.js", "festival-theme.js", "celebrate.js", "sfx.js", "backup.html", "manifest.webmanifest"]) shellHash.update(readFileSync(at("dist/" + f)));
const ver = JSON.parse(read("package.json")).version + "-" + shellHash.digest("hex").slice(0, 8);
writeFileSync(at("dist/sw.js"), read("src/sw.js").replace("__M_VER__", ver));
// every file the page loads carries the version in its address (app.js?v=…): the first open after an update takes the new
// index.html from the network, and before this its scripts and styles still came out of the old version's offline copy, so
// for that one open the phone ran a mix of both (old app.css: the cinema bars and the old scene, under the new page)
const SHELL_CODE = ["app.css", "fx.js", "xiaom.js", "m-canvas.js", "cele2d-backup.js", "cele2d-people.js", "cele2d-theatre.js", "cele2d.js", "festivals.js", "festival-theme.js", "celebrate.js", "sfx.js", "graph.js", "brain.js", "sched.js", "app.js"];
let idx = read("dist/index.html");
for (const f of SHELL_CODE) {
  const tag = f.endsWith(".css") ? `href="${f}"` : `src="${f}"`;
  must(idx.includes(tag), "index.html: " + tag + " not found");
  idx = idx.replace(tag, tag.slice(0, -1) + "?v=" + ver + '"');
}
writeFileSync(at("dist/index.html"), idx);
console.log("BUILD_OK", api.apiUrl ? "live" : "demo", Buffer.byteLength(backup));

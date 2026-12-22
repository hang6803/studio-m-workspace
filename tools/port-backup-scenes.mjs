// Ports the Studio M Backup page's flat 2D celebration scenes into M Workspace (src/cele2d-backup.js).
// The Backup page (hang6803/studio-m-backup, claude/index.html) draws its festival and birthday scenes as flat layers on a
// 229×200 stage. This copies its scene builders (festAct, comboAct, bdFestAct, actHtml and their drawings) and the CSS they
// use, unchanged except that: 小M is drawn by the canvas renderer (CAM, passed in by cele2d.js) instead of the Backup page's
// CSS-3D camSVG; the stage class .bd-stage is .c2s and the mascot box .mc is .c2m; every keyframe name gets a c2 prefix so
// nothing collides with the app's own; and the Chinese sound words inside the scenes are English.
// Usage: node tools/port-backup-scenes.mjs <path to studio-m-backup/claude/index.html> [backup commit]
import { readFileSync, writeFileSync } from "node:fs";

const [src, sha = "unknown"] = process.argv.slice(2);
if (!src) throw new Error("usage: node tools/port-backup-scenes.mjs <studio-m-backup/claude/index.html> [commit]");
const page = readFileSync(src, "utf8"), lines = page.split("\n");
const must = (ok, what) => { if (!ok) throw new Error(what); };
const lineOf = (re, from = 0) => { for (let i = from; i < lines.length; i++) if (re.test(lines[i])) return i; throw new Error("not found: " + re); };

// ---------- JS: the drawings and the scene builders ----------
const take = (startRe, endRe) => { const a = lineOf(startRe), b = lineOf(endRe, a + 1); return lines.slice(a, b).join("\n"); };
let js = [
  lines[lineOf(/^\s*const OUTFIT = \{ cny:/)],
  take(/^\s*const BAT = '/, /^\s*const MOON = '/) + "\n" + lines[lineOf(/^\s*const MOON = '/)],
  take(/^\s*const BUNT = '/, /^\s*let bdOpen = null;/),
  take(/^\s*const FNAME = \{/, /^\s*let fsOpen = null;/)
].join("\n");
// festDay() reads the Backup page's own calendar; scenes don't need it
js = js.replace(/\n\s*function festDay\(iso\) \{[\s\S]*?\n  \}\n/, "\n");
must(!/\bfestDay\(/.test(js), "festDay still referenced");
must(/function actHtml\(/.test(js) && /function festAct\(/.test(js) && /const comboAct =/.test(js) && /function bdFestAct\(/.test(js), "scene builders not all found");
const nCam = (js.match(/\bcamSVG\(/g) || []).length;
js = js.replace(/\bcamSVG\(/g, "CAM(").replace(/class="mc /g, 'class="c2m ').replace(/class="mc"/g, 'class="c2m"');
must(!/class="mc[ "]/.test(js) && nCam > 3, "mascot boxes not all renamed");
// the sound words inside the animations are English (his ask, Dec 22): 嘶哈 → Hah! Hot!, 噗 → POOF!
js = js.replace(/>嘶哈！</g, ">Hah! Hot!<").replace(/>噗！</g, ">POOF!<");
const cjk = js.split("\n").filter(l => /[\u4e00-\u9fff]/.test(l.replace(/\/\/.*$/, "")));
must(!cjk.length, "Chinese text left in a scene: " + cjk.join(" | ").slice(0, 300));

// ---------- CSS: every rule of the scene stage, and the keyframes they use ----------
const cssStart = lineOf(/^\.conf \{ position: absolute;/), cssEnd = lineOf(/^\.cm-blush \{/, cssStart);
const keep = [];
let on = false;   // a rule that starts at the line's start decides; its continuation lines (indented, or "}") follow it
for (const l of lines.slice(cssStart, cssEnd)) {
  if (/^\s*$/.test(l)) continue;
  // Dongzhi and Christmas are drawn by cele2d.js itself (its own copy of these two theatres, with the fly-in), so their rules stay out
  if (!/^[ }]/.test(l)) on = /^(\.bd-stage(?!-wrap)|@keyframes |\.conf |@media \(prefers-reduced-motion: reduce\) \{$)/.test(l) &&
    !/^(\.bd-stage \{|\.bd-stage \.(dz-|xm-|th-warm)|@keyframes (dz|xm|thWarm|m[A-Z]))/.test(l);   // .bd-stage { } is the Backup page's card (scale, clip): the app has its own
  if (on) keep.push(l);
}
let css = keep.join("\n");
css = css.replace(/\.bd-stage-wrap[^\n]*\n/g, "").replace(/\.bd-stage\b/g, ".c2s").replace(/\.mc\b(?=[\s.,{:])/g, ".c2m");
// the reduced-motion block at the end of the stage rules: keep only its scene lines
css = css.replace(/@media \(prefers-reduced-motion: reduce\) \{\n[\s\S]*?\n\}/g, m => {
  const inner = m.split("\n").slice(1, -1).filter(l => /\.c2s|\.conf/.test(l)).map(l => l.replace(/\.bd-ov, \.bd-ov \*, /, ""));
  return inner.length ? "@media (prefers-reduced-motion: reduce) {\n" + inner.join("\n") + "\n}" : "";
});
// keyframes the stage uses that the Backup page defines elsewhere (lanterns swinging, stars, steam, bat wings)
const defined = () => new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]));
const used = new Set([...css.matchAll(/animation(?:-name)?\s*:\s*([^;}]+)/g)].flatMap(m => m[1].match(/[A-Za-z][\w-]*/g) || []));
for (const n of used) if (!defined().has(n)) { const i = lines.findIndex(l => l.startsWith("@keyframes " + n + " ")); if (i >= 0 && /\}\s*\}\s*$/.test(lines[i])) css += "\n" + lines[i]; }
css += "\n.c2s .wg { transform-box: fill-box; transform-origin: center; animation: flap .22s linear infinite }";
{ const i = lines.findIndex(l => l.startsWith("@keyframes flap ")); must(i >= 0, "flap keyframes not found"); css += "\n" + lines[i]; }
css = css.replace(/^\.conf \{/m, ".c2-cf {");   // the confetti: its own class name here (the app has none like it, but keep clear)
css = ".c2s { --accent: #f48020; --fg: #f2f2f2; --font-display: \"Century Gothic\", \"CenturyGothic\", system-ui, sans-serif }\n" + css;
const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]);
must(names.length > 40, "too few keyframes: " + names.length);
const set = new Set(names);
css = css.replace(/@keyframes ([\w-]+)/g, (_, n) => "@keyframes c2" + n)
  .replace(/(animation(?:-name)?\s*:\s*)([^;}]+)/g, (_, k, v) => k + v.replace(/[\w-]+/g, w => set.has(w) ? "c2" + w : w));
must(!/\.bd-stage|bd-ov/.test(css), "Backup overlay rules left in the CSS");
must(!/`/.test(css) && !/\$\{/.test(css), "CSS can't go in a template string");

const out = `// GENERATED by tools/port-backup-scenes.mjs from hang6803/studio-m-backup ${sha} claude/index.html. Don't edit by hand:
// change the Backup page (or the tool) and run the tool again. See cele2d.js for how these scenes are played.
window.Cele2DBackup = function (CAM, me) {
  "use strict";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
${js}
  return { OUTFIT, FSHORT, BUNT, BITS, LANT, KETU, MOON, DIYA, BAT, festAct, comboAct, bdFestAct, actHtml };
};
window.Cele2DBackup.CSS = \`
${css}
\`;
`;
writeFileSync(new URL("../src/cele2d-backup.js", import.meta.url), out);
console.log("PORT_OK", names.length, "keyframes,", nCam, "mascots,", Buffer.byteLength(out), "bytes");

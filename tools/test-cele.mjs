// A festival or birthday greeting must be seen: started while the app isn't in front, it waits for you (1.0.4).
// Runs the real code from src/app.js (the AWAY block, celeShow and bioBack) with a stand-in page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const src = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const a = src.indexOf("const AWAY = { on: false };"), b = src.indexOf("// on a wide screen the chat opens on");
assert.ok(a > 0 && b > a, "the AWAY block is where the test expects it");
const block = src.slice(a, b);

function page({ focus = true, hidden = false } = {}) {
  const docL = {}, winL = {}, played = [], cls = new Set();
  const document = {
    hidden, hasFocus: () => focus,
    documentElement: { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: c => cls.has(c), add: c => cls.add(c) } },
    addEventListener: (t, f, o) => (docL[t] = docL[t] || []).push({ f, once: o && o.once })
  };
  const fire = (L, t, e) => { const ls = L[t] || []; L[t] = ls.filter(l => !l.once); ls.forEach(l => l.f(e || { type: t })); };
  const ctx = {
    document, addEventListener: (t, f) => (winL[t] = winL[t] || []).push({ f }),
    space: { away() {} }, graph: null, session: null, PHONE: { matches: true }, $: () => ({ hidden: true }), parse: () => ({}),
    celebrate: c => { played.push(c.key); cls.add("cele-open"); }
  };
  vm.createContext(ctx);
  vm.runInContext(block + "\n;this.api = { AWAY, celeShow, bioBack, awaySync };", ctx);
  return {
    ...ctx.api, played, document,
    set focus(v) { focus = v; },
    win: t => fire(winL, t), doc: (t, e) => fire(docL, t, e)
  };
}
const dongzhi = { key: "2026-12-22:dongzhi" };

test("in front: the greeting plays at once", () => {
  const p = page();
  p.celeShow(dongzhi);
  assert.deepEqual(p.played, ["2026-12-22:dongzhi"]);
});

test("away (no focus): the greeting waits, then plays once when you touch the screen", () => {
  const p = page({ focus: false });
  assert.equal(p.AWAY.on, true);
  p.celeShow(dongzhi);
  assert.deepEqual(p.played, [], "not played into a paused, invisible scene");
  p.win("pointerdown");
  assert.deepEqual(p.played, ["2026-12-22:dongzhi"]);
  p.win("pointerdown");
  assert.equal(p.played.length, 1, "only once");
});

test("fingerprint sign-in: the page never gets its focus back, and the greeting still plays", () => {
  const p = page({ focus: false });   // Android: the fingerprint sheet took the page's focus
  p.bioBack();                          // the finger matched
  p.celeShow(dongzhi);                  // sign-in → festivals
  assert.deepEqual(p.played, ["2026-12-22:dongzhi"]);
});

test("fingerprint sheet still covering the page: back counts once the page shows again", () => {
  const p = page({ focus: false, hidden: true });
  p.bioBack();
  p.celeShow(dongzhi);
  assert.deepEqual(p.played, []);
  p.document.hidden = false; p.doc("visibilitychange");
  assert.deepEqual(p.played, ["2026-12-22:dongzhi"]);
});

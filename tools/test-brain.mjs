import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { CASES, CTX } from "./brain-cases.mjs";
import { JOBS, PRACTICE, HELD, ADD, NOT_ADD } from "./ask-cases.mjs";
const g = {}; vm.runInNewContext(readFileSync(new URL("../src/brain.js", import.meta.url), "utf8"), { globalThis: g });
const B = g.MBrain;
test("M's brain has a few hundred examples", () => { assert.ok(B.size >= 500, `only ${B.size} examples`); });
test("M's brain understands requests it hasn't seen (>= 90%)", () => {
  const wrong = CASES.filter(([q, want]) => B.classify(q, CTX).intent !== want).map(([q, want]) => `${q} → ${B.classify(q, CTX).intent} (want ${want})`);
  const ok = (CASES.length - wrong.length) / CASES.length;
  if (process.env.SHOW) console.log(wrong.join("\n"));
  assert.ok(ok >= .9, `${Math.round(ok * 100)}% right; wrong:\n${wrong.join("\n")}`);
});

const rows = JOBS.map(([name, date, drive, ed, more], id) => ({ id, name, more, date, side: [drive, ed, date.slice(0, 4), date].join(" ") }));
const words = new Set(rows.flatMap(r => r.name.toLowerCase().match(/[a-z][a-z&']{2,}/g) || []));
const ctx = { names: ["Hang", "Mun", "Michael", "Aina"], drives: ["M1 2026", "M2 2026", "M1 2027", "M2 2025"], jobs: words };
const names = r => r.hits.map(x => x.name).sort().join("|");
test("M brings up the right jobs and never answers by itself what is for the AI", () => {
  for (const [what, list] of [["practice", PRACTICE], ["held", HELD]]) {
    const wrong = [], rash = [];
    list.forEach(([q, want, jobs]) => { const r = B.route(q, ctx, rows), got = r.do || r.intent;
      if (want === "lookup" ? (names(r) !== [...jobs].sort().join("|") || (jobs.length ? r.do !== "jobs" : !!r.do)) : want === "open" ? !!r.do : got !== want) wrong.push(`${q} → ${got} ${names(r)}`);
      if (r.do && want !== r.do && !(want === "lookup" && r.do === "jobs")) rash.push(q); });
    assert.ok(wrong.length <= list.length * .05, `${what}: ${wrong.length} of ${list.length} wrong:\n${wrong.join("\n")}`); assert.deepEqual(rash, []);
  }
});
test("adding to the calendar isn't mixed up with looking something up", () => {
  ADD.forEach(q => { const r = B.route(q, ctx, rows); assert.equal(r.do || r.intent, "add", q); });
  NOT_ADD.forEach(([q, want]) => { const r = B.route(q, ctx, rows); assert.equal(r.do || r.intent, want, q); });
});
test("a short follow-up is about what was talked about before", () => {
  ["which drive?", "哪个硬盘", "谁剪的", "who edited it", "备份了吗", "link?"].forEach(q => assert.ok(B.route(q, ctx, rows).bare, q));
  ["avm", "open house", "thanks"].forEach(q => assert.ok(!B.route(q, ctx, rows).bare, q));
});

// src/sched.js: the days, times and years in what people type (English, 中文, Malay and the mix), and schedules over
// two months. Every line here was read wrong once. Run: node --test tools/test-dates.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = {}; vm.createContext(ctx);
vm.runInContext(readFileSync(new URL("../src/sched.js", import.meta.url), "utf8"), ctx);
const S = ctx.MSched, plain = x => JSON.parse(JSON.stringify(x));
const dec30 = new Date(2026, 11, 30, 9), jan1 = new Date(2027, 0, 1, 9);   // a Wednesday, and the Friday after
const read = (q, today) => { const t = S.time(q), d = S.dates(t.rest, today); return { days: plain(d.days).join(","), time: t.time, rest: d.rest }; };
const run = (today, cases) => { const bad = []; for (const [q, days, time] of cases) { const r = read(q, today); if (r.days !== days || (time != null && r.time !== time)) bad.push(`${q} -> ${r.days} ${r.time} (wanted ${days} ${time || ""})`); } assert.deepEqual(bad, []); };

test("words that only look like a month or a weekday are part of the name", () => run(dec30, [
  ["add calendar sunway dinner sat 7pm", "2027-01-02", "7pm"], ["add calendar mont kiara bazaar friday 10am", "2027-01-01", "10am"],
  ["add shoot marathon 6am sunday", "2027-01-03", "6am"], ["maybank dinner", ""], ["Sun Life gala", ""], ["Mazda launch 10am", "", "10am"], ["Friso roadshow", ""], ["10th anniversary dinner", ""], ["24/7 fitness", ""]]));
test("lists, ranges and ranges over New Year", () => run(dec30, [
  ["add shoot 5 & 6 jan wedding at Ipoh", "2027-01-05,2027-01-06"], ["add shoot 30 dec to 2 jan genting", "2026-12-30,2026-12-31,2027-01-01,2027-01-02"], ["12月31日到1月2日 genting", "2026-12-31,2027-01-01,2027-01-02"],
  ["5-7 Jan", "2027-01-05,2027-01-06,2027-01-07"], ["5, 12 and 19 Jan", "2027-01-05,2027-01-12,2027-01-19"], ["jan 5 - 10am mazda", "2027-01-05", "10am"], ["jan 5-7 mazda", "2027-01-05,2027-01-06,2027-01-07"],
  ["1月5-6日", "2027-01-05,2027-01-06"], ["5号和6号", "2027-01-05,2027-01-06"], ["5号到7号", "2027-01-05,2027-01-06,2027-01-07"], ["30号到2号", "2026-12-30,2026-12-31,2027-01-01,2027-01-02"], ["fri to sun", "2027-01-01,2027-01-02,2027-01-03"], ["Sat 9 Jan 3-5pm grab", "2027-01-09", "3pm - 5pm"]]));
test("a typed year counts, and a late December day is still last week's in January", () => { run(dec30, [["5 jan 2028 mazda", "2028-01-05"], ["2028年1月5日", "2028-01-05"], ["明年3月8日", "2027-03-08"], ["5 Jan", "2027-01-05"], ["20 dec", "2026-12-20"], ["2027-02-03", "2027-02-03"], ["5/1", "2027-01-05"], ["5/1/28", "2028-01-05"]]);
  run(jan1, [["Tan wedding on 30 Dec 2026 at Ipoh", "2026-12-30"], ["who is free on 30 Dec", "2026-12-30"], ["31 dec to 2 jan", "2026-12-31,2027-01-01,2027-01-02"], ["8 march", "2027-03-08"], ["15 nov", "2027-11-15"], ["29 feb", "2028-02-29"]]); });
test("today, tomorrow and weekdays in three languages", () => run(dec30, [
  ["who free tmr", "2026-12-31"], ["siapa free esok", "2026-12-31"], ["lusa", "2027-01-01"], ["大后天", "2027-01-02"], ["后天", "2027-01-01"], ["day after tomorrow", "2027-01-01"], ["谁有空 下个星期六", "2027-01-09"], ["next saturday", "2027-01-09"], ["next fri", "2027-01-08"],
  ["加一个shoot 下个星期五 下午3点 klcc", "2027-01-08", "3pm"], ["sabtu depan", "2027-01-09"], ["周六日", "2027-01-02,2027-01-03"], ["周六一个婚礼", "2027-01-02"], ["this weekend", "2027-01-02,2027-01-03"], ["on sun", "2027-01-03"], ["today", "2026-12-30"], ["the 20th", "2027-01-20"]]));
test("times", () => run(dec30, [["9am to 1pm", "", "9am - 1pm"], ["10-1pm", "", "10am - 1pm"], ["9-11pm", "", "9pm - 11pm"], ["2.30pm - 8.30pm", "", "2.30pm - 8.30pm"], ["晚上7点半到9点", "", "7.30pm - 9pm"], ["早上9点", "", "9am"], ["14:00-16:30", "", "2pm - 4.30pm"], ["12.12 sale", "", ""], ["5 people", "", ""]]));
test("the year someone means", () => { for (const [q, y] of [["what wasn't backed up last year", "2026"], ["去年", "2026"], ["前年", "2025"], ["tahun lepas", "2026"], ["in 2024", "2024"], ["2025年", "2025"], ["Mun's jobs", ""], ["new year countdown", ""]]) assert.equal(S.yearIn(q, jan1), y, q); });

test("the weekday beside a date only repeats it; a number or weekday elsewhere is part of the name", () => { const bad = [];
  for (const [q, days, rest] of [
    ["roadshow Fri 1 Jan to Sun 3 Jan", "2027-01-01,2027-01-02,2027-01-03", "roadshow"], ["roadshow Fri 1 Jan - Sun 3 Jan at Ipoh", "2027-01-01,2027-01-02,2027-01-03", "roadshow at Ipoh"],
    ["roadshow Sat 9 Jan and Sun 10 Jan", "2027-01-09,2027-01-10", "roadshow"], ["Sat 9 Jan & Sun 10 Jan Mazda roadshow", "2027-01-09,2027-01-10", "Mazda roadshow"],
    ["Lim engagement 9 jan (Sat)", "2027-01-09", "Lim engagement"], ["Lim engagement (Sat, 9 jan) KL", "2027-01-09", "Lim engagement KL"], ["1月9日（周六）陈家婚礼", "2027-01-09", "陈家婚礼"],
    ["18th Convocation 9 jan", "2027-01-09", "18th Convocation"], ["2nd day AVM 12 jan", "2027-01-12", "2nd day AVM"], ["5th wedding Lim 9 jan", "2027-01-09", "5th wedding Lim"], ["1st Avenue mall tomorrow", "2026-12-31", "1st Avenue mall"], ["9 jan and 10th", "2027-01-09,2027-01-10", ""], ["5th and 7th Lim", "2027-01-05,2027-01-07", "Lim"],
    ["Seri Wed event 9 jan", "2027-01-09", "Seri Wed event"], ["Black Friday sale 9 jan", "2027-01-09", "Black Friday sale"], ["Sunday Times gala 9 jan", "2027-01-09", "Sunday Times gala"], ["星期天咖啡 开幕 1月9号", "2027-01-09", "星期天咖啡 开幕"],
    ["wedding 9/10 jan", "2027-01-09,2027-01-10", "wedding"], ["wedding 9/1", "2027-01-09", "wedding"], ["9/10/11 Jan", "2027-01-09,2027-01-10,2027-01-11", ""]]) {
    const r = read(q, dec30); if (r.days !== days || r.rest !== rest) bad.push(`${q} -> ${r.days} "${r.rest}"`); } assert.deepEqual(bad, []); });
test("a long list of numbers is read at once", () => { const n = Array.from({ length: 1200 }, (_, i) => i % 31 + 1);
  for (const q of [n.join(", "), "please edit clips " + n.slice(0, 40).join(", "), "5th, ".repeat(1000), "1, ".repeat(1600), "5号, ".repeat(1000), "1月" + n.join("、"), n.join(" and "), "1/".repeat(2500), "Sat ".repeat(1200), " ".repeat(5000) + "1", "(".repeat(5000), "9 jan ".repeat(800)]) {
    const t0 = performance.now(); S.dates(q, dec30); S.time(q); S.parse(q, { today: dec30 }); const ms = performance.now() - t0; assert.ok(ms < 700, `${q.slice(0, 20)}: ${Math.round(ms)} ms`); } });

const cards = (q, today) => plain(S.parse(q, { team: ["Hang", "Mun"], today })).map(c => c.dates.join("+") + " " + c.name);
test("a schedule: Maybank isn't May", () => assert.deepEqual(cards("5th - Maybank dinner, 7pm @Hang\n7th - Mazda launch, 10am @Mun\n9th - AVM opening, 2pm", dec30), ["2027-01-05 Maybank dinner", "2027-01-07 Mazda launch", "2027-01-09 AVM opening"]));
test("a schedule over two months, with and without headers", () => {
  const want = ["2027-01-29 Honda shoot", "2027-01-31 Lazada live", "2027-02-02 Grab dinner", "2027-02-03 Digi launch"];
  assert.deepEqual(cards("Jan\n29 - Honda shoot, 10am\n31 - Lazada live, 2pm\nFeb\n2 - Grab dinner, 7pm\n3 - Digi launch, 9am", dec30), want);
  assert.deepEqual(cards("January schedule\n29 - Honda shoot, 10am\n31 - Lazada live, 2pm\n2 - Grab dinner, 7pm\n3 - Digi launch, 9am", dec30), want);
  assert.deepEqual(cards("2月行程\n5 - 林家婚礼\n6 - 陈家婚礼", dec30), ["2027-02-05 林家婚礼", "2027-02-06 陈家婚礼"]);
  assert.deepEqual(cards("December schedule\n30 - Honda shoot\n31 - Lazada live", jan1), ["2026-12-30 Honda shoot", "2026-12-31 Lazada live"]);
});
test("a schedule line with its own date or a range", () => assert.deepEqual(cards("January\n5-7 - Mazda roadshow 10am\n9 Jan (Sat) - Tan wedding\n12/1 Lim dinner\n1月15日（五）陈家婚礼", dec30), ["2027-01-05+2027-01-06+2027-01-07 Mazda roadshow", "2027-01-09 Tan wedding", "2027-01-12 Lim dinner", "2027-01-15 陈家婚礼"]));
test("1) 2) 3) is a list, not three days", () => {
  assert.deepEqual(cards("translate this to malay for client:\n1) Final cut ready by Friday\n2) Please send logo file\n3) Music not approved yet", dec30), []);
  assert.deepEqual(cards("shoots\n1) 5 Jan - Tan wedding\n2) 7 Jan - Lim dinner", dec30), ["2027-01-05 Tan wedding", "2027-01-07 Lim dinner"]);
});

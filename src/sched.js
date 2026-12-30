// M Workspace: shoots in plain text, with no app state, so it can be tested on its own (tools/test-sched.mjs).
//   parse(text, { team, today })  a pasted schedule (WhatsApp style) -> shoot cards
//   nameLike(a, b)                 two shoot names are the same shoot (case, spaces, small differences don't matter)
//   sameIn(shoots, s)              the shoot already saved that is s (a shared day and a name like it)
//   dupsOf(shoots)                 copies: the same shoot saved more than once (the first one saved stays)
//   dates(text, today)             the days in a sentence, English / 中文 / Malay: { days, rest: the text without them, text: the same with a mark where each was }
//   time(text)                     the time in it, "3pm - 5pm": { time, rest }
//   yearIn(text, today)            the year it names ("last year", 去年, 2025), or ""
//   timeOf(s) / notesOf(s) / pack(time, notes)
//                                  a shoot's time lives in its notes as a first line "⏰ 2.30pm – 8.30pm", so it is kept by
//                                  every version of the server (no new column) and still reads fine in the sheet
(function (g) {
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const datesOf = s => (Array.isArray(s.dates) ? s.dates : String(s.dates || "").split(",")).map(x => String(x).trim()).filter(Boolean);

  // ---- time in the notes
  const MARK = "⏰ ";
  function timeOf(s) { if (s && s.time) return String(s.time).trim(); const l = String((s && s.notes) || "").split("\n")[0]; return l.startsWith(MARK) ? l.slice(MARK.length).trim() : ""; }
  function notesOf(s) { const n = String((s && s.notes) || ""); return n.startsWith(MARK) ? n.split("\n").slice(1).join("\n").trim() : n.trim(); }
  const pack = (time, notes) => [time ? MARK + String(time).trim() : "", String(notes || "").trim()].filter(Boolean).join("\n");

  // ---- same shoot
  const normQ = t => String(t || "").toLowerCase().replace(/\d{4}-\d{2}-\d{2}|\d+/g, "#").replace(/[^\p{L}#& ]+/gu, " ").replace(/\s+/g, " ").trim();
  const grams = t => { const s = normQ(t).replace(/ /g, ""), o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  const dice = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; a.forEach(x => { if (b.has(x)) n++; }); return 2 * n / (a.size + b.size); };
  const nameKey = t => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  function nameLike(a, b) { const x = nameKey(a), y = nameKey(b); if (!x || !y) return false;
    return x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))) || dice(grams(a), grams(b)) >= .72; }
  function sameIn(shoots, s, not) { const ds = datesOf(s);
    return (shoots || []).find(x => x !== not && !(not && x.id === not.id) && datesOf(x).some(d => ds.includes(d)) && nameLike(x.name, s.name)); }
  function dupsOf(shoots) {
    const keep = [], extra = [];
    [...(shoots || [])].sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || ""))).forEach(x => {
      if (keep.some(k => datesOf(k).join() === datesOf(x).join() && nameLike(k.name, x.name))) extra.push(x); else keep.push(x); });
    return extra;
  }

  // ---- days and times in plain words (1.0.18: one reader for the chat, the shoot cards and pasted schedules)
  const MNAME = "jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch)?|mac|apr(?:il)?|may|mei|june?|july?|julai|aug(?:ust)?|ogos|sept?(?:ember)?|oct(?:ober)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?|dis(?:ember)?";   // whole words: Maybank isn't May, Marathon isn't March
  const MNUM = { jan: 0, feb: 1, mar: 2, mac: 2, apr: 3, may: 4, mei: 4, jun: 5, jul: 6, aug: 7, ogo: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, dis: 11 }, monthNo = w => MNUM[w.slice(0, 3).toLowerCase()];
  const noon = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
  const at = (y, m, d) => { const x = new Date(y, m, d, 12); return x.getMonth() === ((m % 12) + 12) % 12 && x.getDate() === d ? x : null; };
  const DAY_MS = 864e5;
  function yearIn(q, today) {
    const y = new Date(today || Date.now()).getFullYear(), l = String(q || "").toLowerCase(), m = l.match(/(?:^|\D)(20\d\d)(?!\d)/); if (m) return m[1];
    if (/前年|year before last/.test(l)) return String(y - 2); if (/去年|上一年|last year|tahun (?:lepas|lalu)/.test(l)) return String(y - 1);
    if (/明年|next year(?!'?s? eve)|tahun depan/.test(l)) return String(y + 1); if (/今年|this year|tahun (?:ni|ini)/.test(l)) return String(y); return "";
  }
  // a day and month with no year: the coming one, or one just past (30 days in the same year, two weeks across New Year)
  function near(m, d, t0) { const y = t0.getFullYear(); let last = null;
    for (const yy of [y - 1, y, y + 1, y + 2, y + 3, y + 4]) { const x = at(yy, m, d); if (!x) continue; last = x; if (t0 - x <= (yy < y ? 14 : 30) * DAY_MS + 36e5) return x; } return last; }
  const NUMS = "\\d{1,2}(?:st|nd|rd|th|hb)?(?![\\d\\u6708]|[.:]\\d|\\s*(?:am|pm)\\b)", SEP = "\\s*(?:,(?:\\s*(?:and|&))?|，|、|&|\\+|and|dan|to|until|till|hingga|sampai|-|–|—|~|和|跟|到|至)\\s*", LIST = `${NUMS}(?:${SEP}${NUMS}){0,30}`;   // one way to read each comma, and 31 days at most: a long list of numbers must not hang it
  const ZD = "\\d{1,2}(?:\\s*[日号號])?(?![\\d\\u6708]|[.:]\\d|\\s*(?:am|pm|点)\\b)", ZLIST = `${ZD}(?:${SEP}${ZD}){0,30}`, SLIST = `${NUMS}(?:(?:${SEP}|\\s*/\\s*)${NUMS}){0,30}`;   // SLIST: "9/10 Jan" is the 9th and the 10th
  const BEFORE_MONTH = new RegExp(`^\\s*(?:${MNAME})\\b`, "i");
  const TO = /^\s*(?:to|until|till|hingga|sampai|-|–|—|~|到|至)\s*$/i;
  // "5, 12 and 19", "5-7" -> [[5, 5], [12, 12], [19, 19]], [[5, 7]]
  function spans(l) { const out = []; let last = 0, m; const re = /\d{1,2}/g;
    while ((m = re.exec(l))) { const gap = l.slice(last, m.index).replace(/^\s*(?:st|nd|rd|th|hb|[日号號])/i, ""); if (out.length && TO.test(gap)) out[out.length - 1][1] = +m[0]; else out.push([+m[0], +m[0]]); last = re.lastIndex; } return out; }
  const WK = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, aha: 0, isn: 1, sel: 2, rab: 3, kha: 4, jum: 5, sab: 6, 日: 0, 天: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6 };
  const WNAME = "sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|mon|tues?|wed|weds|thu|thurs?|fri|sat|ahad|isnin|selasa|rabu|khamis|jumaat|sabtu";
  function dates(q, today) {
    const t0 = noon(today || Date.now()), src = String(q || ""), found = []; let t = src;
    const over = (a, b) => a > 20 && b < 12;   // 31 and then 1: the next month
    const plus = n => { const x = new Date(t0); x.setDate(x.getDate() + n); return x; };
    const scan = (re, f) => { t = t.replace(new RegExp(re, "gi"), (...a) => { const i = a.findIndex((x, k) => k && typeof x === "number"), r = f(a.slice(0, i), a[i], a[i] + a[0].length); if (!r) return a[0]; found.push({ i: a[i], e: a[i] + a[0].length, ...r }); return "\u0001".repeat(a[0].length); }); };
    const list = (l, m, y, on) => { const ds = []; let up = 0, was = 0; for (const [a, b] of spans(l)) { if (on && over(was, a)) up++;   // on: the month comes first, so "Jan 30 to 2" ends in February
        const x0 = y ? at(y, m, a) : near(m, up ? 1 : a, t0), x = up && x0 ? at(x0.getFullYear(), m + up, a) : x0; if (on && over(a, b)) up++; const z = x && at(x0.getFullYear(), m + up, b); if (!x || !z || z < x) return null; ds.push([x, z]); was = b; } return { ds, m, y }; };
    const zy = w => w ? +(/^\d/.test(w) ? parseInt(w, 10) : yearIn(w, t0)) : 0, full = y => y ? (+y < 100 ? 2000 + +y : +y) : 0;
    scan("(20\\d\\d)[-/.](\\d{1,2})[-/.](\\d{1,2})(?!\\d)", m => { const x = at(+m[1], m[2] - 1, +m[3]); return x && { ds: [[x, x]] }; });
    scan("\\b(\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d|\\d\\d))?(?![\\d/])", (m, i, e) => { if (+m[2] > +m[1] && BEFORE_MONTH.test(t.slice(e)) || +m[2] > 12 || !+m[2] || !+m[1] || (!m[3] && m[1] === "24" && m[2] === "7")) return null; const x = m[3] ? at(full(m[3]), m[2] - 1, +m[1]) : near(m[2] - 1, +m[1], t0); return x && { ds: [[x, x]] }; });
    scan(`(?:(20\\d\\d\\s*年?|今年|明年|去年|前年)\\s*的?)?(\\d{1,2})月份?\\s*(${ZLIST})`, m => +m[2] >= 1 && +m[2] <= 12 && list(m[3], m[2] - 1, zy(m[1]), true));
    scan(`\\b(${SLIST})\\s*(?:of\\s+)?(${MNAME})\\b\\.?(?:,?\\s*(20\\d\\d)\\b)?`, m => list(m[1], monthNo(m[2]), +m[3] || 0));
    scan(`\\b(${MNAME})\\b\\.?\\s*(${LIST})(?:,?\\s*(20\\d\\d)\\b)?`, m => m[1].toLowerCase() !== "mac" && list(m[2], monthNo(m[1]), +m[3] || 0, true));
    // a day with no month: this month, or the next one when it has passed
    const loose = (l, mw) => { const ds = []; let m0 = t0.getMonth() + (mw ? /下|next|depan/i.test(mw) ? 1 : 0 : spans(l)[0][0] < t0.getDate() ? 1 : 0), was = 0; for (const [a, b] of spans(l)) { if (over(was, a)) m0++; const x = at(t0.getFullYear(), m0, a); if (!x) return null; let z = at(t0.getFullYear(), m0, b); if (z && z < x) z = at(t0.getFullYear(), ++m0, b); if (!z) return null; ds.push([x, z]); was = b; } return { ds }; };
    const MW = "(?:next month|this month|bulan depan|bulan (?:ni|ini))", MWZ = "(?:下个月|下個月|下月|这个月|這個月|本月)";
    scan(`(${MWZ}\\s*的?\\s*|\\b${MW}\\s+)?(\\d{1,2}(?:${SEP}\\d{1,2}(?=[\\s,，、&\\-–~和跟到至]*\\d*\\s*[日号號])|\\s*[日号號](?:${SEP}\\d{1,2}\\s*[日号號])?|${SEP}\\d{1,2}\\s*[日号號])+)(?!厅|廳|楼(?!盘)|樓(?!盤)|仓|倉|店(?!庆)|馆|館|门(?!店)|門(?!店)|线(?![上下])|線(?![上下])|棚)(\\s+${MW}\\b)?`, m => /[日号號]/.test(m[2]) && loose(m[2], m[1] || m[3]));   // 3号厅 is a hall, not the 3rd
    scan("大后天", () => ({ ds: [[plus(3), plus(3)]], rel: 1 })); scan("\\bday after (?:tomorrow|tmr)\\b|后天|後天|\\blusa\\b", () => ({ ds: [[plus(2), plus(2)]], rel: 1 }));
    scan("\\b(?:tomorrow|tomorow|tommorow|tommorrow|tmr|tmrw|tml|tmw|esok|besok)\\b|明天|明日|明早|明晚", m => ({ ds: [[plus(1), plus(1)]], rel: 1 }));
    scan("\\b(?:today|tonight|hari (?:ini|ni))\\b|今天|今日|今晚|今早", () => ({ ds: [[plus(0), plus(0)]], rel: 1 })); scan("\\b(?:yesterday|semalam)\\b|昨天|昨日|昨晚", () => ({ ds: [[plus(-1), plus(-1)]], rel: 1 }));
    scan(`(\\b${MW}\\s+(?:on\\s+)?(?:the\\s+)?)?\\b(\\d{1,2}(?:st|nd|rd|th|hb)(?:${SEP}\\d{1,2}(?:st|nd|rd|th|hb))*)\\b(?!\\s*(?:anniversary|birthday|edition|floor|place|draft|annual|year|month|generation|gen|day|quarter|street|avenue|ave|road|round|batch|session|class|convocation|convo)\\b)(\\s+(?:of\\s+)?${MW}\\b)?`, (m, i) => (!found.length || /\u0001\s*(?:and|&|to|until|till)\s*$/i.test(t.slice(0, i))) && loose(m[2], m[1] || m[3]));   // with a date there already, "2nd" and "18th" belong to the name
    // weekdays: the coming one; "next" / 下 is the one in next week (Monday first)
    const wd = (w, wk) => { const mon = -((t0.getDay() + 6) % 7), idx = (w + 6) % 7; return wk == null ? plus((w - t0.getDay() + 7) % 7) : plus(mon + 7 * wk + idx); };
    const exact = found.length > 0, NEXTTO = "[\\s,，()（）\\u0002]*";
    // "Sat 5 Dec", "5 Dec (Sat)": the weekday only repeats the date beside it. Anywhere else it is part of the name (Sunday Times), as in Black Friday
    // "tomorrow and Friday", 明天到周日: joined to a day word, it is a day of its own
    const joined = i => { const g = t.slice(0, i).match(/\u0001\s*(?:and|&|dan|to|until|till|hingga|sampai|和|跟|到|至|、)\s*$/i); return g && found.some(f => f.rel && f.e === i - g[0].length + 1); };
    const week = (r, i, e) => /\b(?:black|good|cyber|ash|palm|easter)\s+$/i.test(t.slice(0, i)) ? null : !exact || joined(i) ? { ...r, rel: 1 } : new RegExp("^" + NEXTTO + "\u0001").test(t.slice(e)) || new RegExp("\u0001" + NEXTTO + "$").test(t.slice(0, i)) ? { ds: [] } : null;
    scan("(?:(next|this|coming)\\s+)?\\bweekend\\b|(下|这|這|本)?(?:个|個)?周末|\\b(?:hujung minggu)(\\s+depan)?", (m, i, e) => { const n = /next|下|depan/.test(m[0]) ? 1 : 0, a = wd(6, n); return week({ ds: [[a, new Date(+a + DAY_MS)]] }, i, e); });
    const NW = "next week(?:\\s*,|\\s+on)?|this week(?:\\s*,|\\s+on)?|minggu depan";
    scan(`(?:\\b(${NW}|next|this|coming)\\s+)?\\b(${WNAME})\\b(\\s+(?:depan|ni|ini|next week\\b|this week\\b|minggu (?:depan|ni|ini)))?`, (m, i, e) => { const wk = /next|depan/i.test((m[1] || "") + (m[3] || "")) ? 1 : null, x = wd(WK[m[2].slice(0, 3).toLowerCase()], wk); return week({ ds: [[x, x]], wk }, i, e); });
    scan(`(?:\\b(${NW}|next|this|coming|on)\\s+)\\bsun\\b|\\bsun(\\s+next week)?\\b(?=\\s*(?:$|[,.?!)）\\u0001]|\\d|at\\b|@|and\\b|&))`, (m, i, e) => { const wk = /next|depan/i.test((m[1] || "") + (m[2] || "")) ? 1 : null, x = wd(0, wk); return week({ ds: [[x, x]], wk }, i, e); });   // Sun Life isn't a Sunday
    scan("(下下|下|这|這|本|上)?(?:个|個)?(?:周|週|星期|礼拜|禮拜)(六日|六天|[日天一二三四五六])", (m, i, e) => { const k = { 下下: 2, 下: 1, 上: -1 }[m[1]], a = wd(WK[m[2][0]], k == null ? null : k); return week({ ds: [[a, m[2].length > 1 ? new Date(+a + DAY_MS) : a]], wk: k == null ? null : k }, i, e); });
    found.sort((a, b) => a.i - b.i);
    // "next Fri and Sat", 下周六和周日: the second one is after the first
    for (let k = 1; k < found.length; k++) { const p = found[k - 1], f = found[k]; if (!(p.wk > 0) || f.wk !== null || !p.ds.length || !f.ds.length || !new RegExp("^" + SEP + "$", "i").test(src.slice(p.e, f.i))) continue;
      let [a, b] = f.ds[0]; while (a < p.ds[0][0]) { a = new Date(+a + 7 * DAY_MS); b = new Date(+b + 7 * DAY_MS); } f.ds = [[a, b]]; f.wk = p.wk; }
    // the weekday and its date are one piece, brackets included
    for (let k = 1; k < found.length; k++) { const p = found[k - 1], f = found[k], gap = src.slice(p.e, f.i); if (p.ds.length && f.ds.length || !new RegExp("^" + NEXTTO + "$").test(gap)) continue;
      let i = p.i, e = f.e; if (/[(（]/.test(gap)) e += (src.slice(e).match(/^\s*[)）]/) || [""])[0].length; else if (/[)）]/.test(gap)) i -= (src.slice(0, i).match(/[(（]\s*$/) || [""])[0].length;
      found.splice(k - 1, 2, { ...p, ...f, i, e, ds: p.ds.length ? p.ds : f.ds, m: p.m != null ? p.m : f.m }); k--; }
    // "31 Dec to 2 Jan", "Fri to Sun", 12月31日到1月2日: a range between two of them
    const out = []; let rest = "", last = 0;
    found.forEach((f, k) => { const gap = src.slice(last, f.i), p = k && found[k - 1], join = p && TO.test(gap) && p.ds.length && f.ds.length;
      if (join) { const a = out[out.length - 1]; let b = f.ds[0][1]; for (let n = 0; b < a[0] && n < 60; n++) b = f.m != null ? new Date(b.getFullYear() + 1, b.getMonth(), b.getDate(), 12) : new Date(+b + 7 * DAY_MS); a[1] = b; out.push(...f.ds.slice(1)); }
      else { rest += (k && /^\s*(?:,|，|、|&|and|dan|和|跟)\s*$/i.test(gap) ? "" : gap) + "\u0001"; f.ds.forEach(x => out.push(x.slice())); }
      last = f.e; });
    rest += src.slice(last);
    const days = new Set(); out.forEach(([a, b]) => { for (let x = new Date(a), n = 0; x <= b && n < 92; n++, x.setDate(x.getDate() + 1)) days.add(ymd(x)); });
    const text = rest.replace(/[(（]\s*\u0001?\s*[)）]/g, "\u0001"), tidy = x => x.replace(/[ \t]{2,}/g, " ").trim();
    return { days: [...days].sort(), rest: tidy(text.replace(/[\u0001\u0002]/g, " ")), text: tidy(text.replace(/\u0001/g, " \u0001 ")) };   // text: marks where a day was, so two words it kept apart don't run together
  }
  // the time: "3-5pm", "9am to 1pm", 下午3点半, "14:00"
  function time(q) {
    const src = String(q || ""), T = "(\\d{1,2})(?:[.:](\\d{2}))?\\s*(am|pm)?", E = "(\\d{1,2})(?:[.:](\\d{2}))?\\s*(am|pm)\\b", say = (h, m, p) => `${+h}${m && m !== "00" ? "." + m : ""}${p}`;
    const cut = (m, time) => { const by = x => (src.slice(0, m.index) + x + src.slice(m.index + m[0].length)).replace(/[ \t]{2,}/g, " ").trim(); return { time, rest: by(" "), text: by(" \u0002 ") }; };
    let m = src.match(new RegExp(`(?:^|[^\\d.:/])()${T}\\s*(?:-|–|—|~|to|until|till|到|至)\\s*${E}`, "i")), before = m && src.slice(0, m.index + 1);
    if (m && !m[4] && new RegExp(`(?:^|[^\\d\\s]|\\d{3})\\s*(?:\\b(?:${MNAME})\\.?|\\d{1,2}(?:月|/))\\s*$`, "i").test(before + (/^\d/.test(m[0]) ? "" : m[0][0]))) m = null;   // "Jan 5 - 10am": the 5 is the day
    if (m) { const lead = /^\d/.test(m[0]) ? 0 : 1, p2 = m[7].toLowerCase(), p1 = (m[4] || (+m[2] === 12 || +m[2] < +m[5] && +m[5] !== 12 ? p2 : p2 === "pm" ? "am" : "pm")).toLowerCase();
      return cut({ index: m.index + lead, 0: m[0].slice(lead) }, `${say(m[2], m[3], p1)} - ${say(m[5], m[6], p2)}`); }
    m = src.match(new RegExp(`(?:^|[^\\d.:/])${E}`, "i"));
    if (m) { const lead = /^\d/.test(m[0]) ? 0 : 1; return cut({ index: m.index + lead, 0: m[0].slice(lead) }, say(m[1], m[2], m[3].toLowerCase())); }
    const Z = "(上午|早上|早|中午|下午|傍晚|晚上|晚)?\\s*(\\d{1,2})\\s*[点點](?:\\s*(半|\\d{1,2})\\s*分?)?";
    m = src.match(new RegExp(`${Z}(?:\\s*(?:-|–|~|到|至)\\s*${Z})?`));
    if (m && +m[2] < 25) { if (/^[早晚]/.test(m[0]) && /[今明昨后後]$/.test(src.slice(0, m.index))) { m.index++; m[0] = m[0].slice(1); }   // 今晚8点: 今晚 stays, it is the day
      const one = (w, h, x, was) => { h = +h; const pm = h > 12 || (w ? !/早|上午/.test(w) && !(h === 12 && /晚/.test(w)) : was ? was === "pm" || h === 12 : h < 7 || h === 12), hh = h > 12 ? h - 12 : h; return [say(hh, x === "半" ? "30" : x ? pad(x) : "", pm ? "pm" : "am"), pm ? "pm" : "am"]; };
      const a = one(m[1], m[2], m[3]); return cut(m, a[0] + (m[5] ? " - " + one(m[4], m[5], m[6], a[1])[0] : "")); }
    const MY = "(\\d{1,2})(?:[.:](\\d{2}))?\\s*", MW = "(pagi|tengah ?hari|petang|malam)\\b";   // jam 9 pagi, pukul 8 malam, 3 petang ("3 malam" alone is three nights)
    m = src.match(new RegExp(`\\b(?:(?:jam|pukul)\\s*${MY}(?:${MW})?(?![\\d:])|${MY}(pagi|tengah ?hari|petang)\\b)(?:\\s*(?:-|–|~|to|hingga|sampai)\\s*(?:(?:jam|pukul)\\s*)?${MY}${MW})?`, "i"));
    if (m && +(m[1] || m[4]) < 13 && +(m[1] || m[4]) && +(m[7] || 1) < 13) { const f = (h, x, w) => say(h, x, (w ? /pagi/i.test(w) || /malam/i.test(w) && +h === 12 : +h > 6 && +h < 12) ? "am" : "pm"); return cut(m, f(m[1] || m[4], m[2] || m[5], m[3] || m[6]) + (m[7] ? " - " + f(m[7], m[8], m[9]) : "")); }
    m = src.match(/(?:^|[^\d.:/])([01]?\d|2[0-3]):([0-5]\d)(?:\s*(?:-|–|~|to|到|至)\s*([01]?\d|2[0-3]):([0-5]\d))?(?![\d:])/);
    if (m) { const lead = /^\d/.test(m[0]) ? 0 : 1, f = (h, x) => say(h % 12 || 12, x, h > 11 ? "pm" : "am"); return cut({ index: m.index + lead, 0: m[0].slice(lead) }, f(+m[1], m[2]) + (m[3] ? " - " + f(+m[3], m[4]) : "")); }
    return { time: "", rest: src, text: src };
  }

  // ---- a pasted schedule
  // "18 - Livestream test, 11am", or a day on its own line ("20th") with its jobs below, a time line ("2.30pm - 8.30pm")
  // before a name, notes and @mentions under it, "Venue: …" / "Location: …" / "地点：…" for the place.
  // Day numbers without a month are the coming ones (a day more than 3 days past this month is next month).
  const CLOCK = "\\d{1,2}(?:[.:]\\d{2})?\\s*(?:am|pm)(?:\\s*(?:-|–|~|to)\\s*\\d{1,2}(?:[.:]\\d{2})?\\s*(?:am|pm))?";
  const TIME_RE = new RegExp(`\\b(?:${CLOCK}|morning|afternoon|evening|night|full day|half day)\\b|上午|下午|晚上|早上`, "gi");
  const CLOCK_RE = new RegExp(`\\b${CLOCK}\\b`, "gi");
  const PLACE_RE = /^(?:venue|location|place|lokasi|tempat|地点|地點|场地|場地)\s*[:：-]\s*(.+)$/i;
  function parse(q, o) {
    o = o || {}; const team = o.team || [], t0 = new Date(o.today || Date.now()); t0.setHours(12, 0, 0, 0);
    const WD = `(?:[(（]\\s*(?:${WNAME}|sun|(?:周|星期|礼拜)?[日天一二三四五六])\\s*[)）]|(?:${WNAME}|sun)\\b\\.?|(?:周|星期|礼拜)[日天一二三四五六])`;
    const DATE = `(?:20\\d\\d[-/.]\\d{1,2}[-/.]\\d{1,2}(?!\\d)|(?:${LIST})\\s*(?:of\\s+)?(?:${MNAME})\\b\\.?(?:,?\\s*20\\d\\d\\b)?|(?:${MNAME})\\b\\.?\\s*(?:${LIST})(?:,?\\s*20\\d\\d\\b)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?(?![\\d/])|(?:20\\d\\d\\s*年\\s*)?\\d{1,2}月\\s*${ZLIST})`;
    // one date, or several: "30 Dec - 2 Jan", "31 Dec & 1 Jan", 12月31日到1月2日
    const OWN = new RegExp(`^(${DATE}(?:\\s*${WD})?(?:${SEP}(?:${WD}[\\s,，]*)?${DATE}(?:\\s*${WD})?){0,6})\\s*[-–—:：.)]?\\s*(.*)$`, "i");
    // "• 4 Jan", "1. 4 Jan", "Mon 4 Jan", "*4 Jan*", "📅 4 Jan": what stands before the date goes, when a date does follow
    const FRONT = new RegExp(`^${WD}[\\s,，:：-]*(?=\\d|(?:${MNAME})\\b)`, "i"), ONLY = /^\d{1,2}(?:(?:st|nd|rd|th|hb)\b|[日号號])?\s*(?:[-–—:：]\s*\p{L}|$)|^\d{1,2}(?:(?:st|nd|rd|th|hb)\b|[日号號])\s+\p{L}/iu;
    // copied out of WhatsApp: "[30/12/2026, 9:41 AM] Hang: ", "30/12/26, 9:41 am - Hang: " is when it was sent, not a shoot
    const CHAT = /^(?:\[[^\]\n]{0,30}\d[:.]\d\d[^\]\n]{0,20}\]\s*|\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}[:.]\d\d(?:[:.]\d\d)?\s*(?:[ap]m)?\s+-\s+)[^:\n]{1,40}:\s*/i;
    const front = l => { if (/^\d/.test(l) && !/^\d{1,2}\s*[.)]\s*\S/.test(l)) return l;
      const a = l.replace(/^([*_]+)([^*_]+)\1/, "$2").replace(/^[^\p{L}\p{N}@#(（]+/u, ""), n = a.replace(/^\d{1,2}\s*[.)]\s+/, "");
      for (const x of n === a ? [a] : [n]) { const w = x.replace(FRONT, ""); if (w !== l && (OWN.test(w) || (w !== x || x !== n || a !== l && n === a) && ONLY.test(w))) return w; } return l; };
    const lines = String(q).replace(/[⁦-⁩‎‏]/g, "").split(/\r?\n/).map(l => front(l.trim().replace(CHAT, "")));
    // a day: "20th" alone, "18 - text", "21st text"; not "1 Photo" (a count) or "2-3min" (a range)
    const DAY = /^(\d{1,2})(?:(st\b|nd\b|rd\b|th\b|hb\b|[日号號](?![厅廳楼樓仓倉馆館棚]))\s*[-–—:.)]?|\s*[-–—:)]|\s*$)\s*(.*)$/i;
    // the month: a header line ("Feb", "January schedule", 2月行程) counts from there on; before the first one, any month named above the first day
    const HEAD = new RegExp(`(?:\\b(${MNAME})\\b|(?:^|\\D)(\\d{1,2})月(?:份)?(?!\\d))(?:\\s*(20\\d\\d))?|(20\\d\\d)\\s*年?\\s*(\\d{1,2})月(?!\\d)`, "i");
    const head = l => { const m = l.match(HEAD); if (!m) return null; const mo = m[1] ? monthNo(m[1]) : (m[5] || m[2]) - 1; return mo >= 0 && mo < 12 ? { mo, y: +(m[3] || m[4] || (l.match(/20\d\d/) || [])[0]) || 0, bare: !l.replace(m[0], " ").replace(/20\d\d|\b(?:schedules?|shoots?|updates?|list|calendar|jadual|plan|for|the|of|studio|m)\b|拍摄|行程|日程|安排|年|份|的|表/gi, " ").replace(/[^\p{L}\p{N}]+/gu, "") } : null; };
    const firstDay = lines.findIndex(l => DAY.test(l)), top = lines.slice(0, Math.max(0, firstDay)).map(head).find(Boolean) || lines.map(head).find(h => h && h.bare);
    let mo = top || null, prev = 0, lastDay = "";
    const dayOf = d => {
      if (mo) { const nm = t0.getMonth(), back = (nm - mo.mo + 12) % 12 === 1 || (nm === mo.mo), y = mo.y || t0.getFullYear() + (back ? (nm === 0 && mo.mo === 11 ? -1 : 0) : mo.mo < nm ? 1 : 0); const x = at(y, mo.mo, d); return x ? ymd(x) : ""; }
      const x = at(t0.getFullYear(), t0.getMonth() + (d < t0.getDate() - 3 ? 1 : 0), d); return x ? ymd(x) : ""; };
    // numbers that run on past the end of the month with no new header ("30, 31, 2, 3"): the next month
    const step = d => { if (mo && prev && d < prev - 15) mo = { mo: (mo.mo + 1) % 12, y: mo.y ? mo.y + (mo.mo === 11 ? 1 : 0) : 0 }; 
      else if (!mo && prev && d < prev - 15 && lastDay) { const x = new Date(lastDay + "T12:00:00"); mo = { mo: (x.getMonth() + 1) % 12, y: x.getFullYear() + (x.getMonth() === 11 ? 1 : 0) }; }
      prev = d; return lastDay = dayOf(d); };
    // 1) 2) 3) is a list of things, not the 1st, 2nd and 3rd
    const nums = lines.map(l => (l.match(/^(\d{1,2})\s*\)/) || [])[1]).filter(Boolean).map(Number), listed = nums.length > 1 && nums.every((n, i) => n === i + 1);
    const lower = Object.fromEntries(team.map(n => [n.toLowerCase(), n]));
    const crewOfText = t => { const out = new Set(); (t.match(/@\s?([^@\n,，]+?)(?=\s*(?:@|$|,|，|\n))/g) || []).forEach(m => {
        const w = m.replace(/^@\s?/, "").replace(/\(.*?\)/g, "").trim().toLowerCase(); if (!w) return;
        if (/^(all|everyone|team|全部|大家)$/.test(w)) team.filter(n => n !== "M").forEach(n => out.add(n));
        else { const hit = lower[w] || team.find(n => w.includes(n.toLowerCase()) || n.toLowerCase().includes(w)); if (hit) out.add(hit); } }); return [...out]; };
    const run = (a, b) => { const o = []; for (let x = new Date(a + "T12:00:00"), n = 0; ymd(x) <= b && n < 92; n++, x.setDate(x.getDate() + 1)) o.push(ymd(x)); return o; };
    const out = []; let day = "", cur = null;
    const close = () => { if (cur && cur.name) out.push(cur); cur = null; };
    const start = (d, text) => { close(); cur = { day: d, name: "", time: "", place: "", notes: [], raw: [] }; if (text) addLine(text); };
    const addTime = tm => { if (tm) cur.time = [cur.time, tm].filter(Boolean).join(" "); };
    const addLine = l => {
      if (!cur) return; cur.raw.push(l);
      const pl = l.match(PLACE_RE); if (pl) { cur.place = pl[1].trim(); return; }
      if (!cur.name) { const all = x => { const ts = []; let y; while (ts.length < 3 && (y = time(x)).time) { ts.push(y.time); x = y.rest; } return { ts, x }; }, tm = all(l).ts.join(" ") || (l.match(TIME_RE) || []).join(" ");
        const rest = l.replace(new RegExp(`^[^A-Za-z一-鿿]*?(?:(?:${CLOCK}|morning|afternoon|evening|night)\\s*[-–:]\\s*)`, "i"), "");
        const name = all(rest).x.replace(/@\s?\S.*$/, "").replace(CLOCK_RE, " ")
          .replace(/\((?:photo|video|photo\s*&\s*video|both|morning|afternoon|evening|night|full day|half day)\)/ig, " ").replace(/\(\s*\)/g, " ")
          .replace(/[\s,.;:–-]+$/g, "").replace(/^[\s,.;:–-]+/, "").replace(/\s{2,}/g, " ").trim();
        addTime(tm); if (name) cur.name = name; return; }
      cur.notes.push(l);
    };
    lines.forEach(l => {
      if (listed && /^\d{1,2}\s*\)/.test(l)) l = l.replace(/^\d{1,2}\s*\)\s*/, "");
      // a line that starts with its own date: "5 Jan - …", "1月5日 …", "5-7 - …", "5 & 6 Jan (Mon) …"
      const own = l.match(OWN), od = own && dates(own[1], t0).days; if (od && od.length) { close(); day = od; if (own[2]) start(day, own[2]); return; }
      const rg = l.match(/^(\d{1,2})(?:st|nd|rd|th|hb)?\s*(-|–|~|to|&|,|and|到|至|和)\s*(\d{1,2})(?:st|nd|rd|th|hb|[日号])?\s*(?:[-–—:]\s*(.*)|)$/i) || l.match(/^(\d{1,2})\s*[日号號]?\s*(-|–|~|&|,|、|到|至|和)\s*(\d{1,2})\s*[日号號]\s*[-–—:：]?\s*(.*)$/);
      if (rg && +rg[1] && +rg[3] <= 31 && (+rg[3] > +rg[1] || +rg[1] > 25) && !(rg[4] === undefined && false)) { close(); const a = step(+rg[1]), b = step(+rg[3]); if (a && b) { day = TO.test(rg[2]) ? run(a, b) : [a, b]; if (rg[4]) start(day, rg[4]); return; } }
      const hd = !/^\d{1,2}(?!月|\d)/.test(l) && head(l); if (hd && hd.bare) { close(); day = ""; prev = 0; mo = hd; return; }
      const m = l.match(DAY);
      if (m && +m[1] >= 1 && +m[1] <= 31 && !(m[3] && !m[2] && /^\d/.test(m[3])) && !/^\d{1,2}\s*(?:am|pm)\b/i.test(l) && !/^\d{1,2}[.:]\d{2}/.test(l)) { close(); day = step(+m[1]); if (m[3]) start(day, m[3]); return; }
      if (!day) return;
      if (!l) { if (cur && cur.name) close(); return; }
      if (!cur) start(day, l); else addLine(l);
    });
    close();
    return out.filter(e => e.day).map(e => {
      const all = e.raw.join(" "), hasP = /photo|照片|拍照|摄影/i.test(all), hasV = /video|livestream|live stream|视频|录像|摄像/i.test(all);
      return { name: e.name.slice(0, 120), dates: [].concat(e.day), location: e.place.slice(0, 200), type: hasP && !hasV ? "photo" : hasV && !hasP ? "video" : "both",
        crew: crewOfText(all), time: e.time, notes: e.notes.join("\n") };
    });
  }

  g.MSched = { dates, time, yearIn, monthNames: MNAME, parse, nameLike, sameIn, dupsOf, timeOf, notesOf, pack };
})(typeof window !== "undefined" ? window : globalThis);

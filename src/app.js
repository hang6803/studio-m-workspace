// Studio M Workspace: PIN lock -> Home (one sentence + the 3D graph), drive / editor / job pages that link to each other,
// Calendar (shoot days), Settings, and 小M in the corner: tap it and it turns into the chat (ask, find, add a shoot).
// All data goes through M.api(fn, args) to the Apps Script JSON API (api/MApp.gs); the Classic Backup page's bridge uses the
// same M.api through window.parent, so one sign-in covers both. Without an API address the app runs on demo data.
// Nothing in this file writes jobs: the only writes are shoots (Calendar), PIN changes, and what Classic Backup does itself.
"use strict";
const APP_VER = "1.0.18";

// M Workspace 1.0 — the interaction layer that goes with v1.css: light that follows the pointer over cards, buttons that
// lean toward the pointer, a frosted top bar once the page scrolls, the lock-screen clock, numbers that count up, and
// keyboard shortcuts (press ? to see them). Nothing here reads or writes data; app.js calls V1.count / V1.enter.
(function () {
  "use strict";
  const root = document.documentElement;
  root.classList.add("ui1");
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("still");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");

  // ---- light under the pointer (cards, rows, tiles) and buttons that lean toward it
  const LIT = ".v1-tile, .row, .bk-row, .card, .tm, .cal .c";
  let raf = 0, ev = null, mag = null;
  document.addEventListener("pointermove", e => {
    if (!fine.matches) return;
    ev = e; if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0; const t = ev.target; if (!(t instanceof Element)) return;
      const c = t.closest(LIT);
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty("--px", (ev.clientX - r.left) + "px"); c.style.setProperty("--py", (ev.clientY - r.top) + "px"); }
      const b = still() ? null : t.closest(".btn:not(.ghost):not(:disabled), .v1-tile");
      if (mag && mag !== b) { mag.style.translate = ""; mag = null; }
      if (b) {
        const r = b.getBoundingClientRect(), k = b.classList.contains("v1-tile") ? .02 : .12;
        const dx = Math.max(-4, Math.min(4, (ev.clientX - r.left - r.width / 2) * k)), dy = Math.max(-3, Math.min(3, (ev.clientY - r.top - r.height / 2) * k * 1.4));
        b.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`; mag = b;
      }
    });
  }, { passive: true });
  document.addEventListener("pointerleave", () => { if (mag) { mag.style.translate = ""; mag = null; } });

  // ---- the PIN keys flash a ring where they're pressed
  document.addEventListener("pointerdown", e => {
    const k = e.target instanceof Element && e.target.closest(".pad button");
    if (k) { k.classList.remove("v1-hit"); void k.offsetWidth; k.classList.add("v1-hit"); }
  }, { passive: true });

  // ---- frosted top bar once the page scrolls under it
  document.addEventListener("scroll", e => {
    const v = e.target; if (!(v instanceof Element) || !v.matches("#views, #main")) return;
    document.body.classList.toggle("v1-scrolled", v.scrollTop > 8);
  }, { capture: true, passive: true });
  addEventListener("hashchange", () => document.body.classList.remove("v1-scrolled"));

  // ---- lock-screen clock
  function clock() {
    const lock = document.getElementById("lock"); if (!lock) return;
    let c = document.getElementById("v1Clock");
    if (!c) { c = document.createElement("div"); c.className = "v1-clock"; c.id = "v1Clock"; c.setAttribute("aria-hidden", "true"); c.innerHTML = "<b></b><span></span>";
      const inner = lock.querySelector(".lock-in"); if (!inner) return; inner.prepend(c); }
    const d = new Date();
    c.firstChild.textContent = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    c.lastChild.textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }
  clock(); setInterval(() => { const l = document.getElementById("lock"); if (l && !l.hidden) clock(); }, 10000);

  // ---- numbers that count up to their value (a word stays a word)
  function count(el, to, ms) {
    if (!el) return;
    const n = Number(to);
    if (!isFinite(n) || still()) { el.textContent = String(to); return; }
    const from = Number(el.dataset.v || 0); el.dataset.v = String(n);
    if (from === n) { el.textContent = String(n); return; }
    const t0 = performance.now(), d = ms || 900;
    const step = now => { const p = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - p, 4); el.textContent = String(Math.round(from + (n - from) * e)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  // ---- page moves: deeper pages come in from the right, going back comes in from the left, side moves just settle
  const DEPTH = { home: 0, calendar: 0, backup: 0, unbacked: 0, drives: 0, team: 0, settings: 0, classic: 1, drive: 1, editor: 1, job: 2 };
  // camera moves: a deeper page is a push in, going back is a pull out, a page beside it is a whip pan
  const ORDER = ["home", "calendar", "backup", "unbacked", "drives", "team", "settings"];
  function enter(el, from, to, old) {
    if (!el || still()) return;
    const a = DEPTH[from] == null ? 0 : DEPTH[from], b = DEPTH[to] == null ? 0 : DEPTH[to], soft = fine.matches;
    let k;
    if (b > a) k = [{ opacity: 0, transform: "scale(.9)", filter: soft ? "blur(10px)" : "none" }, { opacity: 1, offset: .5 }, { opacity: 1, transform: "none", filter: "blur(0)" }];
    else if (b < a) k = [{ opacity: 0, transform: "scale(1.08)", filter: soft ? "blur(10px)" : "none" }, { opacity: 1, offset: .5 }, { opacity: 1, transform: "none", filter: "blur(0)" }];
    else { const d = ORDER.indexOf(to) >= ORDER.indexOf(from) ? 1 : -1;
      k = [{ opacity: 0, transform: `translate3d(${90 * d}px, 0, 0) skewX(${-7 * d}deg)`, filter: soft ? "blur(4px)" : "none" }, { opacity: 1, transform: `translate3d(${-6 * d}px, 0, 0) skewX(${1 * d}deg)`, filter: "blur(0)", offset: .55 }, { opacity: 1, transform: "none", filter: "blur(0)" }]; }
    if (old) {   // on a phone the page before moves out as this one comes in: there is never an empty frame between them (1.0.17)
      const d = b > a ? 0 : b < a ? 0 : ORDER.indexOf(to) >= ORDER.indexOf(from) ? 1 : -1; k[0].opacity = .75;
      old.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: d ? `translate3d(${-50 * d}px, 0, 0)` : `scale(${b > a ? 1.06 : .95})` }], { duration: 150, easing: "cubic-bezier(.2, .6, .4, 1)", fill: "forwards" }).onfinish = e => { old._bye(); e.target.cancel(); };
    }
    el.animate(k, { duration: b === a ? 420 : 620, easing: "cubic-bezier(.16, 1, .3, 1)" });
  }

  // tap: an autofocus frame closes in on what you pressed and locks on it (instead of a ripple)
  let af = null;
  const AF = ".btn, .ibtn, .seg button, .chips button, .chip, .nav-i, .tabs a, .row, .bk-row, .v1-tile, .cal .c, .avatar, .link, .sugg button, .pc-open";
  document.addEventListener("pointerdown", e => {
    const t = e.target instanceof Element && e.target.closest(AF); if (!t || t.disabled || still()) return;
    if (!af) { af = document.createElement("div"); af.className = "v1-af"; af.setAttribute("aria-hidden", "true"); af.innerHTML = "<i></i><i></i><i></i><i></i>"; document.body.append(af); }
    const r = t.getBoundingClientRect(), g = Math.min(14, 6 + r.height / 6);
    af.getAnimations().forEach(x => x.cancel());
    af.animate([
      { left: r.left - g + "px", top: r.top - g + "px", width: r.width + 2 * g + "px", height: r.height + 2 * g + "px", opacity: 0 },
      { left: r.left - 2 + "px", top: r.top - 2 + "px", width: r.width + 4 + "px", height: r.height + 4 + "px", opacity: 1, offset: .45 },
      { left: r.left - 2 + "px", top: r.top - 2 + "px", width: r.width + 4 + "px", height: r.height + 4 + "px", opacity: 1, offset: .75 },
      { left: r.left - 2 + "px", top: r.top - 2 + "px", width: r.width + 4 + "px", height: r.height + 4 + "px", opacity: 0 }],
      { duration: 520, easing: "cubic-bezier(.2, .9, .2, 1)", fill: "both" });
  }, { passive: true });

  // a message: letterbox bars slide in for a beat, the text comes in as a subtitle
  let lb = null;
  function letterbox(kind) {
    if (still()) return;
    if (!lb) { lb = document.createElement("div"); lb.className = "v1-lb"; lb.setAttribute("aria-hidden", "true"); lb.innerHTML = "<i></i><i></i>"; document.body.append(lb); }
    lb.className = "v1-lb " + kind; void lb.offsetWidth; lb.classList.add("go");
  }

  // signed in: the aperture opens on the workspace
  function iris(el) {
    if (!el || still()) return;
    const w = innerWidth, h = innerHeight, cx = w / 2, cy = h / 2, R = Math.hypot(w, h) * .62;
    const hex = (r, rot) => "polygon(" + [0, 1, 2, 3, 4, 5].map(i => { const a = rot + i * Math.PI / 3; return `${(cx + r * Math.cos(a)).toFixed(1)}px ${(cy + r * Math.sin(a)).toFixed(1)}px`; }).join(", ") + ")";
    el.animate([{ clipPath: hex(0, 0), filter: "brightness(1.6)" }, { clipPath: hex(R * .35, .7), filter: "brightness(1.2)", offset: .4 }, { clipPath: hex(R * 1.2, 1.4), filter: "brightness(1)" }],
      { duration: 1000, easing: "cubic-bezier(.65, 0, .25, 1)" });
  }

  // ---- keyboard: ⌘1–4 pages, / search, ? this list
  const GO = { "1": "#/home", "2": "#/calendar", "3": "#/backup", "4": "#/unbacked" };
  const typing = t => t instanceof Element && (t.closest("input, textarea, select, [contenteditable]"));
  function keys(show) {
    let k = document.getElementById("v1Keys");
    if (!k) {
      k = document.createElement("div"); k.className = "v1-keys"; k.id = "v1Keys"; k.hidden = true; k.setAttribute("role", "dialog"); k.setAttribute("aria-label", "Keyboard shortcuts");
      const row = (ks, d) => `<dt>${ks.map(x => `<kbd>${x}</kbd>`).join("")}</dt><dd>${d}</dd>`;
      k.innerHTML = `<div><h2>Keyboard shortcuts</h2><dl>${row(["⌘", "K"], "Ask M")}${row(["⌘", "1"], "Home")}${row(["⌘", "2"], "Calendar")}${row(["⌘", "3"], "Backup")}${row(["⌘", "4"], "Not backed up")}${row(["/"], "Search on the Backup page")}${row(["?"], "Show this list")}${row(["Esc"], "Close")}</dl></div>`;
      k.addEventListener("click", e => { if (e.target === k) keys(false); });
      document.body.append(k);
    }
    k.hidden = !show;
  }
  document.addEventListener("keydown", e => {
    const shell = document.getElementById("shell"); if (!shell || shell.hidden) return;
    if ((e.metaKey || e.ctrlKey) && GO[e.key]) { e.preventDefault(); location.hash = GO[e.key]; return; }
    if (e.key === "Escape") { const k = document.getElementById("v1Keys"); if (k && !k.hidden) { keys(false); e.stopPropagation(); } return; }
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "?") { e.preventDefault(); keys(true); return; }
    if (e.key === "/") { const q = document.getElementById("bkQ"); if (q && q.offsetParent) { e.preventDefault(); q.focus(); q.select(); } }
  }, true);

  window.V1 = { count, enter, letterbox, iris };
})();

const MBTN = document.getElementById("mBtn");   
const $ = id => document.getElementById(id) || (MBTN && MBTN.querySelector("#" + id));   // kept by reference: a page redraw can take the card he stands on (and him) out of the page
const CFG = window.M_API || { apiUrl: "" };
const DEMO = !CFG.apiUrl;
const M = window.M = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Touch screens (phones, tablets): animations move and fade but never blur. A moving blur is redrawn from scratch every frame,
// which is what made page changes, cards and 小M's jumps stutter on a phone. Computers keep the soft focus.
const TOUCH = matchMedia("(pointer: coarse)").matches;
const noBlur = frames => frames.map(f => { const g = Object.assign({}, f); delete g.filter; return g; });
// a toggle you just turned on gives one jelly wobble (only the one you pressed, not on every redraw)
document.addEventListener("click", e => { const b = e.target.closest(".seg button, .chips button, .fchip, .te-role button"); if (!b || STILL) return;
  requestAnimationFrame(() => { const el = b.isConnected ? b : null; if (!el || !el.classList.contains("on")) return; el.classList.remove("jel"); void el.offsetWidth; el.classList.add("jel"); el.addEventListener("animationend", () => el.classList.remove("jel"), { once: true }); }); });
// The lamp: with a mouse it follows the pointer and lights whatever is under it; with a finger it flashes where you
// touch and fades. Only the layer's position changes (a transform), so it costs nothing to repaint.
(() => {
  const lamp = document.querySelector(".light .lamp"); let q = 0, x = 0, y = 0, off = 0;
  const put = () => { q = 0; if (lamp) lamp.style.transform = `translate3d(${x}px,${y}px,0)`; };
  addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || (typeof AWAY !== "undefined" && AWAY.on)) return; x = e.clientX; y = e.clientY; document.body.classList.add("lamp-on"); if (!q) q = requestAnimationFrame(put); }, { passive: true });
  document.addEventListener("mouseleave", () => document.body.classList.remove("lamp-on"));
  addEventListener("pointerdown", e => { if (e.pointerType === "mouse" || STILL) return; x = e.clientX; y = e.clientY; put();
    const b = document.body.classList; b.remove("lamp-off"); b.add("lamp-tap"); clearTimeout(off);
    off = setTimeout(() => { b.add("lamp-off"); off = setTimeout(() => b.remove("lamp-tap", "lamp-off"), 700); }, 140); }, { passive: true });
})();
// a firm spring for things that snap into place: fast in, one small overshoot, settled
const SNAP = "linear(0, .25 6%, .68 15%, 1.04 26%, 1.09 32%, 1.05 40%, .995 52%, .99 62%, 1)";
// Grids that re-flow (a column more or less when the window changes, a card that opens) glide to their new places
// instead of jumping: each card remembers where it was and slides from there (only jumps of 24px or more, so a
// card opening frame by frame doesn't fight it).
function flipGrid(el) {
  if (STILL || !window.ResizeObserver) return;
  const key = c => c.dataset.n || c.dataset.d || c.getAttribute("href") || c;
  const look = () => { const out = new Map(); for (const c of el.children) { const r = c.getBoundingClientRect(); out.set(key(c), [r.left, r.top, c]); } return out; };
  let last = look();
  const ro = new ResizeObserver(() => {
    const now = look();
    now.forEach(([x, y, c], k) => { const was = last.get(k); if (!was || !c.isConnected || c.classList.contains("editing")) return;
      const dx = was[0] - x, dy = was[1] - y; if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
      c.animate(noBlur([{ translate: `${dx}px ${dy}px`, filter: "blur(1.5px)" }, { translate: "0 0", filter: "blur(0)" }]), { duration: 520, easing: SNAP, composite: "add" }); });
    last = now; now.forEach(([, , c]) => ro.observe(c));
  });
  ro.observe(el); for (const c of el.children) ro.observe(c);
  new MutationObserver(() => { for (const c of el.children) ro.observe(c); }).observe(el, { childList: true });
}
// the phone keyboard: pop-ups size themselves to the part of the screen above it
if (window.visualViewport) { const vv = visualViewport, fit = () => { const r = document.documentElement.style; r.setProperty("--vvh", vv.height + "px"); r.setProperty("--vvtop", vv.offsetTop + "px"); };
  vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); fit();
  // the field being typed in, and the pop-up's Next / Save under it, stay above the keyboard
  addEventListener("focusin", e => { const el = e.target; if (!el.matches || !el.matches("input, textarea, select") || !el.closest(".sheet")) return;
    setTimeout(() => { el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 320); });
  document.addEventListener("gesturestart", e => e.preventDefault()); }
let session = null;   // { name, token } — kept only in memory, so closing the app always asks for the PIN again

// ---------------------------------------------------------------- API
// Inside the Mac app, requests go out through Tauri's HTTP plugin (no browser CORS rules, so local servers like
// Hermes Agent work without opening CORS); in a plain browser (tests, demo) the normal fetch is used.
// Mac app: a link to a website (a job's Drive or Google link, a link in M's answer, the Classic Backup page's links) opens in
// the Mac's own browser. The app's window can't open a new tab, so before this a click on one did nothing.
const openOut = (window.__TAURI__ && window.__TAURI__.opener && window.__TAURI__.opener.openUrl) || null;
function outLinks(doc) {
  if (!openOut || !doc || doc._outLinks) return; doc._outLinks = true;
  doc.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]"); if (!a || e.defaultPrevented) return;
    const u = a.href; if (!/^(https?:|mailto:|tel:)/i.test(u)) return;
    if (/^https?:/i.test(u) && new URL(u).origin === location.origin && a.target !== "_blank") return;   // the app's own pages stay inside
    e.preventDefault(); openOut(u).catch(err => toast("Couldn't open the link: " + (err && err.message || err)));
  }, true);
}
outLinks(document);
const net = (window.__TAURI__ && window.__TAURI__.http && window.__TAURI__.http.fetch) || window.fetch.bind(window);
// The Team page's log says where a sign-in or a change came from. Apps Script can't see the caller's address, so the
// app asks ipify once for its public IP and sends it along with a short device name (both reported, not proven).
const DEV = (() => { const u = navigator.userAgent;
  const os = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) || (/Mac/.test(u) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : /Windows/.test(u) ? "Windows" : /Linux/.test(u) ? "Linux" : "Other";
  const app = window.__TAURI__ ? "app" : matchMedia("(display-mode: standalone)").matches ? "home screen app" : /Edg\//.test(u) ? "Edge" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "browser";
  return os + " " + app; })();
let myIp = "";
if (!DEMO) window.fetch("https://api.ipify.org?format=json").then(r => r.json()).then(j => { myIp = String(j && j.ip || ""); }).catch(() => {});
const OPEN_FNS = new Set(["team", "login", "setMyPin", "register", "resetPin"]);
M.api = async function (fn, args = []) {
  if (DEMO) return demo(fn, args);
  if (!OPEN_FNS.has(fn) && session && session.auth) await session.auth;
  if (!OPEN_FNS.has(fn) && (!session || session.offline)) throw new Error("Offline");
  const ms = fn === "ask" ? 60000 : 30000;
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  let timer = 0;
  try {
    const req = net(CFG.apiUrl, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },   // text/plain: no CORS preflight
      body: JSON.stringify({ token: session && session.token, fn, args, ip: myIp, dev: DEV }),
      ...(ac ? { signal: ac.signal } : {})
    });
    const res = await Promise.race([
      req,
      new Promise((_, rej) => {
        timer = setTimeout(() => {
          rej(new Error("Request timed out. Check your connection and try again."));   // before the abort, or its own wordless error wins
          if (ac) try { ac.abort(); } catch (e) {}
        }, ms);
      })
    ]);
    const txt = await res.text();
    let out;
    try { out = JSON.parse(txt); } catch (e) { throw new Error("Server returned an unexpected response. Try again."); }
    if (out.error) {
      if (/^SESSION/.test(out.error)) lock("Signed out. Enter your PIN again.");
      throw new Error(out.error);
    }
    return out.result;
  } finally {
    clearTimeout(timer);
  }
};

// Demo data (no server): PINs Hang (boss) 111111, Mun (admin) 222222, Michael 3333 (an old 4-digit one), 小M 999999; studio PIN 0000
function demoRows() {
  const y = new Date().getFullYear(), at = y + "-01-01T00:00:00Z", out = [];
  // [year offset, section, name, MM-DD, drive, editor, video backed up?, photo row: undefined = none, true/false = backed up?]
  const L = [
    [0, "Wedding", "Tan & Lee Wedding", "03-14", "M1", "Hang", 1, 1], [0, "Corporate", "Petronas Gala Night", "05-17", "M2", "Mun", 0],
    [0, "Corporate", "Maybank Townhall", "06-09", "M1", "Michael", 1], [0, "Event", "Deepavali Open House", "10-20", "M1", "Mun", 0, 0],
    [0, "Wedding", "Wong & Lim Wedding", "08-02", "M2", "Hang", 1, 0], [0, "Event", "Sunway Launch", "02-11", "M1", "Hang", 0],
    [0, "Event", "CNY Dinner", "02-01", "M1", "Mun", 1, 1], [0, "Event", "Raya Open House", "04-12", "M1", "Mun", 1],
    [0, "Portrait", "Lim Family Portrait", "07-19", "M1", "Hang", 1], [0, "Travel", "Rinjani Trip", "09-05", "M2", "Michael", 0, 1],
    [0, "Corporate", "AirAsia Offsite", "03-28", "M2", "Hang", 1], [0, "Corporate", "Grab Year End", "01-18", "M2", "Mun", 1, 1],
    [0, "Wedding", "Chong & Yap Wedding", "09-26", "M3", "Mun", 1], [0, "Wedding", "Ng & Teo Wedding", "10-03", "M3", "Michael", 1, 1],
    [0, "Event", "Merdeka Run", "08-31", "M3", "Michael", 1], [0, "Corporate", "Shopee Kickoff", "06-30", "M3", "Mun", 0],
    [-1, "Wedding", "Goh & Lau Wedding", "11-09", "M1", "Hang", 1, 1], [-1, "Corporate", "CIMB Awards", "12-05", "M2", "Mun", 1],
    [-1, "Event", "Christmas Market", "12-20", "M2", "Michael", 0], [-1, "Travel", "Sabah Trip", "07-14", "M1", "Michael", 1, 1]
  ];
  L.forEach(([o, sec, name, md, drv, ed, v, p], i) => {
    const yr = String(y + o), base = { year: yr, name, date: `${yr}-${md}`, drive: `${drv} ${yr}`, editor: ed, createdAt: at, updatedAt: at, no: String(i + 1) };
    out.push({ ...base, id: "d" + i, section: sec, ...(v ? { backedUp: "Video", backupDate: `${yr}-${md}` } : {}) });
    if (p !== undefined) out.push({ ...base, id: "d" + i + "p", section: sec + " · Photo", ...(p ? { backedUp: "Photo", backupDate: `${yr}-${md}` } : {}) });
  });
  return out;
}
function demo(fn, args) {
  const db = store.get("mDemo6", null) || { rev: 1, shoots: [], settings: {}, team: ["Hang", "Mun", "Michael"],
    pins: { Hang: "111111", Mun: "222222", Michael: "3333", "M": "999999" }, roles: { Mun: "admin" }, gmail: { Mun: "mun.studiom@gmail.com" }, rows: demoRows(),
    pending: [{ id: "p1", name: "Aina", gmail: "aina.films@gmail.com", birthday: "1998-05-02", pin: "444444", at: new Date(Date.now() - 36e5).toISOString(), ip: "175.139.20.11" }],
    log: [{ at: new Date(Date.now() - 36e5).toISOString(), who: "Aina", action: "signed up", target: "Aina", detail: "aina.films@gmail.com", ip: "175.139.20.11", device: "iPhone Safari" },
      { at: new Date(Date.now() - 864e5).toISOString(), who: "Mun", action: "signed in", target: "Mun", detail: "", ip: "60.53.12.4", device: "Mac Chrome" }] };
  if (!db.shoots.length && !db.seeded) {   // two upcoming shoots so Home has something to show
    const d = n => { const t = new Date(); t.setDate(t.getDate() + n); return ymd(t); };
    db.shoots = [{ id: "s_demo1", name: "Lim Wedding", dates: d(3), location: "Ipoh", type: "both", crew: "Hang,Mun", notes: "", jobId: "" },
      { id: "s_demo2", name: "Genting Launch", dates: d(9) + "," + d(10), location: "Genting", type: "video", crew: "Michael", notes: "", jobId: "" },
      { id: "s_demo3", name: "Petaling Food Fair", dates: d(-4), location: "Petaling Jaya", type: "both", crew: "Mun", notes: "", jobId: "" },
      { id: "s_demo4", name: "Deepavali Open House", dates: new Date().getFullYear() + "-10-20", location: "Brickfields", type: "both", crew: "Mun,Hang", notes: "", jobId: "" }];
    db.birthdays = { Hang: "1990-03-12", Mun: "1994-08-21" };
    db.seeded = true;
  }
  const save = () => { db.rev++; store.set("mDemo6", db); };
  if (!store.get("mDemo6", null)) store.set("mDemo6", db);
  const ok = v => new Promise(r => setTimeout(() => r(v), 120)), no = m => Promise.reject(new Error(m));
  db.pending = db.pending || []; db.log = db.log || []; db.roles = db.roles || {}; db.gmail = db.gmail || {};
  let me = session ? session.name : "";
  const roleD = n => n === "M" ? "xiaom" : n === db.team[0] ? "boss" : db.roles[n] === "admin" ? "admin" : "member", rankD = n => ({ member: 1, admin: 2, xiaom: 3, boss: 4 })[roleD(n)];
  const signersD = () => db.team.concat(db.pins["M"] ? ["M"] : []);
  const logD = (action, target, detail, who) => { db.log.push({ at: new Date().toISOString(), who: who || me, action, target: target || "", detail: detail || "", ip: "203.106.88.17", device: DEV }); if (db.log.length > 300) db.log.shift(); };
  const peopleD = () => ({ me: { name: me, role: roleD(me) }, people: signersD().map(n => ({ name: n, role: roleD(n), hasPin: !!db.pins[n], gmail: rankD(me) >= 2 ? db.gmail[n] || "" : "" })),
    pending: rankD(me) >= 2 ? db.pending.map(({ pin, ...p }) => p) : [] });
  switch (fn) {
    case "team": return ok({ members: db.team.map(n => ({ name: n, hasPin: !!db.pins[n] })), xiaom: !!db.pins["M"], studioPin: true, pinLength: 6 });
    case "login": {
      const [pin, nm] = args, n = nm ? (db.pins[nm] === pin ? nm : "") : signersD().find(x => db.pins[x] === pin);
      if (nm && db.pending.some(p => p.name === nm)) return no("Your sign-up is waiting for approval");
      if (!n) { logD("sign-in failed", nm, "", nm || "?"); save(); return no("Wrong PIN"); }
      me = n; logD("signed in", n, "", n); save(); return ok({ name: n, token: "demo", role: roleD(n), upgrade: pin.length !== 6, rev: db.rev });
    }
    case "setMyPin": {
      const [n, auth, pin] = args;
      if (db.pins[n] ? auth !== db.pins[n] : auth !== "0000") return no(db.pins[n] ? "Current PIN is wrong" : "Studio PIN is wrong");
      logD(db.pins[n] ? "changed PIN" : "set first PIN", n, "", n); db.pins[n] = pin; save(); me = n; return ok({ name: n, token: "demo", role: roleD(n) });
    }
    case "resetPin": {
      const [n, pin, by, byPin] = args;
      if (db.pins[by] !== byPin) { logD("PIN reset refused", n, "wrong PIN for " + by, by); save(); return no("That admin PIN is wrong"); }
      if (rankD(by) < 2) return no(by + " can't reset PINs (admin, M or boss only)");
      if (rankD(n) > rankD(by)) return no(by + " can't reset the PIN of a " + roleD(n));
      db.pins[n] = pin; logD("reset PIN", n, "vouched by " + by, by); save(); me = n; return ok({ name: n, token: "demo", role: roleD(n) });
    }
    case "register": {
      const [n, gmail, bd, pin] = args;
      if (db.team.some(x => x.toLowerCase() === n.toLowerCase())) return no("That name is already on the team. Use First time or Forgot PIN.");
      db.pending.push({ id: "p" + Date.now(), name: n, gmail, birthday: bd, pin, at: new Date().toISOString(), ip: "" }); logD("signed up", n, gmail, n); save(); return ok({ waiting: true });
    }
    case "people": return ok(peopleD());
    case "approve": case "reject": {
      if (rankD(me) < 2) return no("Only admins and above can do that");
      const i = db.pending.findIndex(p => p.id === args[0]); if (i < 0) return no("That sign-up is gone (someone else handled it)");
      const p = db.pending.splice(i, 1)[0];
      if (fn === "approve") { db.team.push(p.name); db.birthdays[p.name] = p.birthday; db.pins[p.name] = p.pin; db.gmail[p.name] = p.gmail; }
      logD(fn === "approve" ? "approved" : "rejected", p.name, p.gmail); save(); return ok(peopleD());
    }
    case "setRole": if (rankD(me) < 3) return no("Only xiaoms and above can do that"); db.roles[args[0]] = args[1]; logD("role " + args[1], args[0]); save(); return ok(peopleD());
    case "removeMember": {
      const n = args[0];
      if (n === me) return no("You can't remove yourself");
      if (roleD(n) === "boss") return no("Nobody can remove the boss");
      if (rankD(n) >= rankD(me)) return no("You can't remove a " + roleD(n));
      if (n === "M") delete db.pins["M"]; else { db.team = db.team.filter(x => x !== n); delete db.birthdays[n]; delete db.pins[n]; delete db.roles[n]; }
      logD("removed", n); save(); return ok(peopleD());
    }
    case "setPinFor": {
      const [n, pin] = args;
      if (rankD(me) < 2) return no("Only admins and above can do that");
      if (n === me) return no("Change your own PIN below");
      if (rankD(n) > rankD(me)) return no("You can't reset the PIN of a " + roleD(n));
      db.pins[n] = pin; logD("reset PIN", n, "on the Team page"); save(); return ok(peopleD());
    }
    case "auditLog": if (rankD(me) < 2) return no("Only admins and above can do that"); logD("opened the log", ""); save(); return ok(db.log.slice().reverse());
    case "getAll": return ok({ rev: db.rev, rows: db.rows, team: db.team, birthdays: db.birthdays || {}, settings: db.settings, pinRequired: false, me: { name: me, role: roleD(me) } });
    case "boot": return ok({ all: { rev: db.rev, rows: db.rows, team: db.team, birthdays: db.birthdays || {}, settings: db.settings, pinRequired: false, me: { name: me, role: roleD(me) } }, shoots: db.shoots });
    case "getRev": return ok(db.rev);
    case "getJob": return ok(db.rows.find(r => r.id === args[0]) || null);
    case "saveJob": { const j = args[1], i = db.rows.findIndex(r => r.id === j.id); if (i < 0) db.rows.push(j); else db.rows[i] = j; save(); return ok(true); }
    case "deleteJob": db.rows = db.rows.filter(r => r.id !== args[1]); save(); return ok(true);
    case "batchJobs": {
      for (const op of (args[1] || [])) {
        if (op.fn === "delete") db.rows = db.rows.filter(r => r.id !== op.id);
        else if (op.job) { const j = op.job, i = db.rows.findIndex(r => r.id === j.id); if (i < 0) db.rows.push(j); else db.rows[i] = j; }
      }
      save(); return ok(true);
    }
    case "setTeam": { const add = args[1].filter(n => !db.team.includes(n)); if (add.length && rankD(me) < 2) return no("Only admins and above can do that"); if (add.length) logD("added", add.join(", ")); db.team = args[1]; if (args[2]) db.birthdays = args[2]; save(); return ok(true); }
    case "setSetting": db.settings[args[1]] = args[2]; save(); return ok(true);
    case "addFeedback": return ok(true);
    case "getShoots": return ok(db.shoots);
    case "saveShoot": { const s = args[1], i = db.shoots.findIndex(x => x.id === s.id); if (i < 0) db.shoots.push(s); else db.shoots[i] = s; save(); return ok(true); }
    case "deleteShoot": db.shoots = db.shoots.filter(x => x.id !== args[1]); save(); return ok(true);
  }
  return Promise.reject(new Error("Unknown call: " + fn));
}

// ---------------------------------------------------------------- small helpers
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseYmd = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); if (!m) return null; const d = new Date(+m[1], m[2] - 1, +m[3]); return ymd(d) === s ? d : null; };
const fmtDay = s => { const d = parseYmd(s); return d ? `${WD[(d.getDay() + 6) % 7]} ${d.getDate()} ${MON[d.getMonth()]}` : s; };
const fmtShortCache = new Map();
const fmtShort = s => {
  const k = String(s || "").slice(0, 10);
  if (fmtShortCache.has(k)) return fmtShortCache.get(k);
  const d = parseYmd(k), out = d ? `${d.getDate()} ${MON[d.getMonth()]}` : String(s || "");
  if (fmtShortCache.size > 2000) fmtShortCache.clear();
  fmtShortCache.set(k, out);
  return out;
};   // "16 Oct", no year (Backup rule)
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => "s_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const datesOf = s => String(s.dates || "").split(",").map(x => x.trim()).filter(Boolean);
const crewOf = s => String(s.crew || "").split(",").map(x => x.trim()).filter(Boolean);
// A message on a clapperboard. One that must be seen (an error, a rejection, an update) stands in the middle over a blurred page, and a
// click beside it puts it away; the rest are small and out of the way (toastPlace). It stays as long as it takes to read, waits while the pointer is on it, and closes with a
// click. One that comes while another has only just appeared waits its turn, so none is lost. keep: stays until it is answered.
const TOASTS = [];
function toast(text, label, fn, keep) {
  const m = { text: String(text == null ? "" : text), label, fn, keep }, on = toast.on;
  if (on && on.text === m.text && on.label === m.label) { TOASTS.length = 0; toastShow(m); return; }
  if (!on) { toastShow(m); return; }
  if (on.keep && !TOASTS.includes(on)) TOASTS.push(on);   // back again after this one
  const seen = performance.now() - toast.at;
  if (label && !keep) { if (!on.keep && !on.label && seen < 3000) TOASTS.unshift(on); toastShow(m); return; }   // one with a button (Undo) can't wait: the one it covers comes back after
  TOASTS.splice(TOASTS.filter(x => !x.keep).length, 0, m); clearTimeout(toast.t); toast.t = setTimeout(toastNext, on.keep ? 0 : Math.max(0, 3000 - seen));
}
function toastNext() { clearTimeout(toast.t); $("toast").classList.remove("hold"); const m = TOASTS.shift(); if (m) toastShow(m); else {
  toast.on = null; const t = $("toast"); $("toastVeil").classList.remove("on"); if (STILL || t.hidden) { t.hidden = true; return; }
  t.classList.remove("in", "next"); t.classList.add("out"); clearTimeout(toast.out); toast.out = setTimeout(() => { t.hidden = true; t.classList.remove("out"); }, 300);   // the stick opens and the board drops away
} }
function toastShow(m) {
  const { text, label, fn, keep } = m, t = $("toast"), sound = /^(Saved|Added|Deleted|Moved|Copied|Done|Updated|Backed up|Sent|Approved|Changed|Exported|Restored|All )|saved\b|backed up\.?$/i.test(text);
  const kind = /not backed up/i.test(text) ? "info" : /^(Couldn't|Can't|Failed|Error|No connection|Wrong|Too many)|failed|not saved|didn't (save|delete)|offline/i.test(text) ? "err" : / rejected$| removed$/.test(text) ? "cut" : sound || /approved|^(New PIN|Marked|PIN reset|Removed|List copied)| on$/.test(text) ? "ok" : "info";
  clearTimeout(toast.out); const mid = keep ? !m.shown : kind === "cut" || (kind === "err" && !/^Offline/.test(text)); m.shown = true;   // an update that comes back after another message is a small one
  const more = !t.hidden && !t.classList.contains("out") && t.classList.contains("mid") === mid;   // one after another: the board stays, only the stick claps again
  t.textContent = ""; t.className = "toast " + kind + (mid ? " mid" : ""); $("toastVeil").classList.toggle("on", mid); toast.on = m; toast.at = performance.now();
  // a clapperboard: the stick is up as it comes in, and claps shut
  const el = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const clap = el("span", "tb-clap"); clap.setAttribute("aria-hidden", "true"); clap.append(el("i", "tb-up"), el("i", "tb-lo"));
  for (let k = 0; k < 9; k++) { const c = el("u", "tb-dust"), a = Math.random(); c.style.cssText = `left:${12 + k * 10.5}%;--x:${Math.round((a - .4) * 34)}px;--y:${-Math.round(10 + Math.random() * 20)}px;--z:${(1.5 + Math.random() * 2).toFixed(1)}px`; clap.append(c); }   // chalk dust
  const head = el("span", "tb-head"); head.setAttribute("aria-hidden", "true"); toast.n = (toast.n || 0) + 1;
  head.append(el("b", "", "SCENE"), el("span", "tb-v", $("shell").hidden ? "Sign in" : route.name === "home" ? "Home" : $("topTitle").textContent || "Home"), el("b", "", "TAKE"), el("span", "tb-v tb-n", toast.n), el("span", "v1-ti", keep ? "NEW" : { ok: "GOOD ✓", err: "ERROR", cut: "CUT", info: "CUE" }[kind]));
  const s = el("span", "v1-sub", text), body = el("span", "tb-body"); body.append(s); t.append(clap, head, body);
  V1.letterbox(kind === "cut" ? "info" : kind);
  if (kind === "ok" && sound) fx("ok");
  if (label) { const b = document.createElement("button"); b.type = "button"; b.className = "toast-act"; b.textContent = label; b.onclick = e => { e.stopPropagation(); toastNext(); fn(); }; body.append(b); }
  const x = document.createElement("button"); x.type = "button"; x.className = "toast-x"; x.setAttribute("aria-label", "Close"); x.textContent = "×"; body.append(x);
  if (/^(Couldn't|Can't|Failed|Error|No connection)|failed|not saved/i.test(text)) fx("err");
  const ms = label ? 12000 : clamp(3500 + text.length * 70, 5000, 10000) + (kind === "err" ? 2000 : 0);
  if (!keep) { const ln = document.createElement("i"); ln.className = "v1-tl"; t.style.setProperty("--t", ms / 1000 + "s"); t.append(ln); }
  t.hidden = false; toastPlace(); t.classList.remove("in"); void t.offsetWidth; t.classList.add("in"); t.classList.toggle("next", more); clearTimeout(toast.t); toast.left = ms; toast.from = performance.now(); if (!keep) toast.t = setTimeout(toastNext, ms);
}
// It stands in the empty part of the sidebar, under the editors, where it covers nothing. No sidebar (a phone) or no room left
// there (a small window, a long list): at the bottom in the middle.
function toastPlace() {
  const t = $("toast"), side = $("side"), a = side.getBoundingClientRect(), last = $("sideEds").lastElementChild; t.classList.remove("aside"); t.style.left = t.style.bottom = t.style.width = "";
  if (t.hidden || t.classList.contains("mid") || a.width < 180 || !last) return;
  const foot = side.querySelector(".side-me").getBoundingClientRect().top; t.classList.add("aside");
  t.style.left = Math.round(a.left + 12) + "px"; t.style.width = Math.round(a.width - 24) + "px"; t.style.bottom = Math.round(innerHeight - foot + 10) + "px";
  if (foot - 10 - t.offsetHeight - 9 < last.getBoundingClientRect().bottom + 4) { t.classList.remove("aside"); t.style.left = t.style.bottom = t.style.width = ""; }
}
addEventListener("resize", toastPlace);
$("toast").addEventListener("click", toastNext);
// Beside the one in the middle: the click only puts it away and presses nothing behind it. A click already on its way as it came up doesn't count.
$("toastVeil").addEventListener("pointerdown", e => e.preventDefault()); $("toastVeil").addEventListener("mousedown", e => e.preventDefault());   // what was being typed in keeps the cursor
$("toastVeil").addEventListener("click", e => { e.stopPropagation(); if (toast.on && performance.now() - toast.at > 400) toastNext(); });
addEventListener("keydown", e => { if (e.key === "Escape" && toast.on && $("toast").classList.contains("mid") && $("cele").hidden) { e.stopImmediatePropagation(); e.preventDefault(); toastNext(); } }, true);
$("toast").addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || !toast.on || toast.on.keep || $("toast").classList.contains("hold")) return;   // move, not enter: the next message can come up under a pointer that is already there
  clearTimeout(toast.t); toast.left -= performance.now() - toast.from; $("toast").classList.add("hold"); });
$("toast").addEventListener("pointerleave", () => { if (!$("toast").classList.contains("hold")) return; $("toast").classList.remove("hold"); if (!toast.on || toast.on.keep) return; clearTimeout(toast.t); toast.from = performance.now(); toast.left = Math.max(toast.left, 1500); toast.t = setTimeout(toastNext, toast.left); });
const RANGE_MAX = 92;
function range(from, to) {   // every day from..to, as YYYY-MM-DD
  const a = parseYmd(from), b = parseYmd(to || from); if (!a || !b || b < a) return a ? [from] : [];
  const out = []; for (const d = new Date(a); d <= b && out.length < RANGE_MAX; d.setDate(d.getDate() + 1)) out.push(ymd(d));
  return out;
}
const fx = k => { if (window.UIFx) UIFx(k); else if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {} };   // sound + haptic, see fx.js
const buzz = () => fx("toggle");

// ---------------------------------------------------------------- Backup rules (the same as the Backup page)
// Video and Photo of one job are two rows ("Wedding" and "Wedding · Photo", same year and name). A row counts as
// backed up only when it AND its twin are; FullHD / link don't change the colour.
const drivesCache = new WeakMap();
// Who edited a job: "Mun, Hang" is two people, and the job counts for each of them. A name from the team list wins over how it was typed ("mun").
let edsFor = null, edsSeen = new Map();   // kept per spelling, until the team list changes
const edsOf = r => {
  if (edsFor !== team) { edsFor = team; edsSeen = new Map(); }
  const k = String(r.editor || ""); let out = edsSeen.get(k);
  if (!out) edsSeen.set(k, out = [...new Set(k.split(/\s*[,，、;&+/]\s*|\s+and\s+/i).map(x => x.trim()).filter(Boolean).map(x => team.find(t => t.toLowerCase() === x.toLowerCase()) || x))]);
  return out;
};
const drivesOf = r => {
  if (r && typeof r === "object") { const c = drivesCache.get(r); if (c) return c; }
  const out = String(r.drive || "").split(/\s*,\s*/).filter(Boolean);
  if (r && typeof r === "object") drivesCache.set(r, out);
  return out;
};
const dName = d => d === "未知" ? "Unknown" : d;   // the Sheet's placeholder drive, shown in English
const sectionOf = r => r.section || "Event";
const baseOf = sec => String(sec).replace(/ · Photo$/, "");
const isPhotoSec = sec => / · Photo$/.test(String(sec));
const normName = n => String(n || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");   // any language: with a-z only, every Chinese name was the same empty one
let twinIndex = new Map();   // row id -> the row with the other half of the same job
function buildTwins() {
  twinIndex = new Map(); const by = new Map();
  (data.rows || []).forEach(r => { const n = normName(r.name); if (!n) return; const k = r.year + "|" + baseOf(sectionOf(r)) + "|" + n, e = by.get(k) || by.set(k, { v: [], p: [] }).get(k); e[isPhotoSec(sectionOf(r)) ? "p" : "v"].push(r); });
  const pair = (a, b) => { twinIndex.set(a.id, b); twinIndex.set(b.id, a); };
  by.forEach(({ v, p }) => { if (!v.length || !p.length) return;
    if (v.length === 1 && p.length === 1) return pair(v[0], p[0]);
    // the same name more than once in a year: the same day belongs together, then the nearest day
    const left = p.slice(), take = (x, i) => { pair(x, left[i]); left.splice(i, 1); }, day = x => Date.parse(x.date) || 0;
    v.filter(x => { const i = left.findIndex(y => String(y.date || "") === String(x.date || "")); if (i < 0) return true; take(x, i); return false; })
      .forEach(x => { if (!left.length) return; let best = 0; left.forEach((y, i) => { if (Math.abs(day(y) - day(x)) < Math.abs(day(left[best]) - day(x))) best = i; }); take(x, best); }); });
}
const twinOf = r => twinIndex.get(r.id);
// the Sheet keeps text: "false" there is not backed up
const cleanRows = all => { ((all && all.rows) || []).forEach(r => { if (r.backedUp && /^(false|0|no)$/i.test(String(r.backedUp).trim())) r.backedUp = ""; }); return all; };
const selfUnbacked = r => !r.backupDate && !r.backedUp;
function unbacked(r) { if (selfUnbacked(r)) return true; const t = twinOf(r); return !!(t && selfUnbacked(t)); }
const rowsOf = y => (data.rows || []).filter(r => String(r.year) === String(y));
const byDate = (a, b) => String(b.date || "").localeCompare(String(a.date || ""));
const kindLabel = r => isPhotoSec(sectionOf(r)) ? "Photo" : "Video";

// ---------------------------------------------------------------- M, the camera mascot (same drawing as in Backup)
let mN = 0;
function mSVG(back) {
  const id = "mmc" + (++mN);
  return `<svg viewBox="-5 -10 130 130" role="img" aria-label="M"><defs><clipPath id="${id}"><circle cx="60" cy="70" r="23"/></clipPath></defs>
    <ellipse cx="60" cy="112" rx="34" ry="4.5" fill="#000" opacity=".22"/>
    <g class="mm-all">
      <ellipse class="mm-foot l" cx="40" cy="104" rx="9" ry="5" fill="#f48020"/><ellipse class="mm-foot r" cx="80" cy="104" rx="9" ry="5" fill="#f48020"/>
      <path d="M36 40 C34 30 42 26 48 32 L52 36 L56 32 C62 26 70 30 68 40 Z" fill="#f48020"/>
      <rect x="18" y="38" width="84" height="64" rx="20" fill="#f48020"/>
      <g class="mm-face"><rect x="76" y="31" width="16" height="9" rx="3" fill="#fff"/><circle class="mm-flash" cx="84" cy="35" r="10" fill="#fff"/>
      <circle cx="60" cy="70" r="23" fill="#fff"/>
      <g class="mm-pupil"><circle cx="60" cy="70" r="12" fill="#141414"/><circle cx="64" cy="65" r="3.5" fill="#fff"/><circle cx="56.5" cy="74" r="1.5" fill="#fff"/></g>
      <rect class="mm-lid" x="36" y="46" width="48" height="48" fill="#f48020" clip-path="url(#${id})"/>
      <path class="mm-brow" d="M45 47 L56 42 M75 47 L64 42" stroke="#141414" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="28" cy="88" rx="4" ry="2.5" fill="#fff" opacity=".35"/><ellipse cx="92" cy="88" rx="4" ry="2.5" fill="#fff" opacity=".35"/>
      <path class="mm-mouth" d="M55 96 Q60 99 65 96" fill="none" stroke="#141414" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse class="mm-open" cx="60" cy="97" rx="4" ry="3" fill="#141414"/></g>
      ${back ? '<g class="mm-back"><rect x="28" y="31" width="16" height="9" rx="3" fill="#fff"/><path d="M44 62 Q60 56 76 62 M48 74 Q60 69 72 74" fill="none" stroke="#d2650c" stroke-width="2" stroke-linecap="round" opacity=".5"/><g class="mm-peek"><circle cx="100" cy="58" r="11" fill="#fff"/><circle cx="104" cy="58" r="5.5" fill="#141414"/><circle cx="105.5" cy="56" r="1.6" fill="#fff"/></g></g>' : ""}
    </g></svg>`;
}
// 小M is the 2.5D one from xiaom.js (the same file the Backup page uses); the flat drawing above is only the fallback
const X = window.XiaoM;
// the always-there 小M (PIN screen, the 小M button, avatars) is drawn into one canvas when it can be (m-canvas.js, 0.9.47): the CSS 3D
// one kept WindowServer at ~90% in Safari and the Mac app. Every festival outfit is drawn there too, and the celebration scenes'
// 小M is the same canvas one (cele2d.js); the CSS 3D 小M is only the fallback when there is no canvas.
const MC = window.MCanvas;
const face = back => X ? (MC ? MC.html(back) : back ? X.camBackSVG("", "M") : X.camSVG("", "", "M")) : mSVG(back);
// one move at a time on a 2.5D 小M (hop, cheer, shrug, squish, land…), taken off again when it is done
function act(host, name, ms) {
  const m = host.querySelector(".m25"); if (!m) return;
  clearTimeout(host._act); if (host._actName) m.classList.remove(host._actName);
  void m.offsetWidth; m.classList.add(name); host._actName = name;
  host._act = setTimeout(() => { m.classList.remove(name); host._actName = ""; }, ms || 1300);
}
// 小M is built from a few hundred stacked slices, 2 model px apart; at button size on a phone that is a fraction of a screen
// pixel, and every slice is one more 3D layer the phone re-sorts on every frame of his breathing and blinking. So on a touch
// screen, a small 小M keeps every second plain slice (front, back, outlined and other distinct slices always stay): the same
// picture, half the layers. The big 小M of festival scenes is never touched.
function thinOne(m) {
  m.dataset.thin = "1";
  const groups = new Set(); m.querySelectorAll(".slice").forEach(sl => groups.add(sl.parentElement));
  groups.forEach(g => {
    const sl = [...g.children].filter(c => c.classList.contains("slice")); if (sl.length < 5) return;
    const key = e => e.innerHTML + "|" + (e.style.background || e.style.backgroundColor) + "|" + e.style.borderRadius + "|" + e.style.width + "|" + e.style.height;
    const ks = sl.map(key), last = sl.length - 1;
    sl.forEach((e, k) => { if (k === 0 || k === last || k % 2 === 0) return; if (ks[k] !== ks[k - 1] || ks[k] !== ks[k + 1]) return; e.remove(); });
  });
}
// Each new 小M is decided once, the first time it has a size (ResizeObserver: no forced layout). This used to measure every
// 小M not yet thinned on every change anywhere on the page, and a hidden one (0 wide) was measured again each time, forever:
// on a phone that was the biggest single cost of changing pages.
if (TOUCH && window.ResizeObserver) {
  const ro = new ResizeObserver(es => es.forEach(e => {
    const m = e.target, w = e.contentRect.width; if (!w) return;
    ro.unobserve(m); if (m.dataset.thin) return;
    if (w <= 100) thinOne(m); else m.dataset.thin = "0";
  }));
  const seen = new WeakSet();
  const scan = n => { if (n.nodeType !== 1) return; const list = n.classList.contains("m25") ? [n] : n.querySelectorAll(".m25");
    list.forEach(m => { if (!seen.has(m) && !m.dataset.thin) { seen.add(m); ro.observe(m); } }); };
  const drop = n => { if (n.nodeType !== 1) return; (n.classList.contains("m25") ? [n] : n.querySelectorAll(".m25")).forEach(m => ro.unobserve(m)); };   // removed while still 0 wide: let it go
  new MutationObserver(ms => ms.forEach(r => { r.removedNodes.forEach(drop); r.addedNodes.forEach(scan); })).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
}
$("mSvg").innerHTML = face(false);
$("mpAv").innerHTML = face(false);
$("lockM").innerHTML = X ? face(false) : mSVG(true);
function lockMood(c) {
  const m = $("lockM");
  if (X) { if (c) act(m, c === "yay" ? "cheer" : "shrug", c === "yay" ? 1900 : 1300); return; }
  m.classList.remove("no", "yay", "turn"); void m.offsetWidth; if (c) m.classList.add(c);
}
// While the PIN is typed 小M turns its back (it has no hands to cover its eye), and now and then turns round to peek
let lockWant = false, lockShown = false, peekT = 0;
function lockFace(back) {
  if (lockShown === back) return; lockShown = back;
  const m = $("lockM");
  X.turn(m, () => { m.innerHTML = face(back); });
}
function lockTurn(back) {
  const m = $("lockM");
  if (!X) { if (m.classList.contains("cover") !== back) { m.classList.remove("turn"); void m.offsetWidth; m.classList.add("turn"); m.classList.toggle("cover", back); } return; }
  lockWant = back; clearTimeout(peekT); lockFace(back);
  if (back) peekT = setTimeout(function peek() {
    if (!lockWant) return; lockFace(false);
    peekT = setTimeout(() => { if (!lockWant) return; lockFace(true); peekT = setTimeout(peek, 2600 + Math.random() * 1600); }, 900);
  }, 2400);
}

// ---------------------------------------------------------------- Studio M loading
// the loading breathes out and is gone (the 1 s matches .boot.breathe in app.css: .45 s delay + .5 s fade)
function bootOut(b) { b.classList.add("breathe"); setTimeout(() => { if (b.classList.contains("breathe")) b.hidden = true; }, 1000); }
// Shows the loading only if the work takes longer than 600ms, so a fast sign-in never flashes it
async function slow(work) {
  const b = $("boot"); let shown = false;
  const t = setTimeout(() => { shown = true; b.classList.remove("breathe"); b.hidden = false; }, 600);
  try { return await work; }
  finally { clearTimeout(t); if (shown) bootOut(b); }
}

// After the PIN (computer only: the phone's Home is Ask M and needs no data to open) Home waits until it is whole: the
// data is in and the graph has drawn it. The loading logo only comes back if that takes longer than 600 ms, so a quick
// sign-in goes straight from the PIN to Home without a second logo. 8 s at most.
let graphReady = null, booting = false;
function holdBoot() {
  const b = $("boot"); booting = true;
  let done = false, shown = false;
  const show = setTimeout(() => { if (done || !session) return; shown = true; b.classList.remove("breathe"); b.hidden = false; }, 600);
  const out = () => {
    if (done) return; done = true; booting = false; graphReady = null; clearTimeout(cap); clearTimeout(show);
    if (!session) return;
    if (shown) bootOut(b);
    if (route.name === "home" && graph) setTimeout(() => graph.reset(), shown ? 650 : 0);   // the graph breathes as the loading lifts
  };
  const cap = setTimeout(out, 8000);
  return () => {   // the data is in
    if (route.name !== "home" || !graph || !(data.rows || []).length) { out(); return; }
    const want = graph.seq; graphReady = q => { if (q >= want) out(); };
  };
}

// ---------------------------------------------------------------- offline (the phone app with no connection)
// After a PIN works online, this device keeps a scrambled copy of it and the last data it loaded, so with no
// connection the same PIN still opens the app and shows that data (view only). Back online, the PIN is asked
// again so saving goes through the server as usual. Backup's own outbox keeps saves made offline.
const isNetErr = e => navigator.onLine === false || /failed to fetch|network|load failed|offline|internet/i.test(String((e && e.message) || e || ""));
async function pinHash(pin) {
  try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("studio-m|" + CFG.apiUrl + "|" + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  catch (e) { return ""; }
}
async function keepPin(pin, name) { if (DEMO) return; const h = await pinHash(pin); if (!h) return; const m = store.get("mPins", {}) || {}; for (const k in m) if (m[k] === name) delete m[k]; m[h] = name; store.set("mPins", m); }
async function offlineName(pin) { if (DEMO) return ""; const h = await pinHash(pin), m = store.get("mPins", {}) || {}; return (h && m[h]) || ""; }
// ---------------------------------------------------------------- fingerprint / Face ID
// The phone's own lock opens the app instead of typing the PIN. On first use the PIN is encrypted on this device with a
// key that only the phone's secure chip gives out, and only after the fingerprint or face matches (WebAuthn's PRF):
// the app never keeps the key, so the stored PIN can't be read without the finger or face. The PIN then signs in as usual.
// Needs a recent phone (iOS 18+, Chrome on Android). Not in the Mac app. A new PIN turns it off (sign in once to turn it on again).
const BIO_KEY = "mBio", BIO_NO = "mBioNo";
const bioName = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? "Face ID" : "fingerprint";
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
let bioOk = null;
async function bioCan() {
  if (bioOk !== null) return bioOk;
  try { bioOk = !DEMO && !window.__TAURI__ && !!window.PublicKeyCredential && isSecureContext && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
  catch (e) { bioOk = false; }
  return bioOk;
}
const bioOn = () => { const b = store.get(BIO_KEY, null); return !!(b && b.id && b.ct); };
// the 32-byte secret the phone gives after the finger / face matches, for this credential and salt (null: this phone has none)
async function bioAssert(id, salt) {
  const a = await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: "public-key", id: unb64(id) }], userVerification: "required", timeout: 60000,
    ...(salt ? { extensions: { prf: { eval: { first: salt } } } } : {}) } });
  // the phone's own flag that the finger / face was checked (bit 2 of the flags byte in authenticatorData)
  const ad = new Uint8Array(a.response.authenticatorData); if (!(ad[32] & 4)) throw new Error(`${bioName()} wasn't checked. Use your PIN.`);
  const r = a.getClientExtensionResults().prf; return r && r.results && r.results.first || null;
}
const aesOf = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
// Phones whose passkeys give no secret (some Android ones): the PIN is encrypted with a key made on this phone that can't be
// copied out of it (kept in its key store, never readable by the app), and the app only uses it after the fingerprint matched.
const idb = (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open("m-bio", 1); o.onupgradeneeded = () => o.result.createObjectStore("k");
  o.onerror = () => no(o.error); o.onsuccess = () => { const tx = o.result.transaction("k", mode), r = fn(tx.objectStore("k")); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => no(tx.error); }; });
async function bioEnroll(pin, name) {
  const salt = rnd(32);
  const c = await navigator.credentials.create({ publicKey: { rp: { name: "M Workspace" }, user: { id: rnd(16), name: name + " · M Workspace", displayName: name }, challenge: rnd(32),
    pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], timeout: 60000,
    authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "required", requireResidentKey: true },
    extensions: { prf: { eval: { first: salt } } } } });
  const id = b64(c.rawId), r = c.getClientExtensionResults().prf;
  let key = null, mode = "prf";
  if (r && r.results && r.results.first) key = await aesOf(r.results.first);   // given right away
  else if (r && r.enabled) { const out = await bioAssert(id, salt); if (out) key = await aesOf(out); }   // one more touch
  if (!key) {   // no secret from this phone: a key kept in its key store instead
    mode = "dev"; key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    await idb("readwrite", st => st.put(key, "pin"));
  }
  const iv = rnd(12), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(pin));
  store.set(BIO_KEY, { id, mode, salt: b64(salt), iv: b64(iv), ct: b64(ct), name }); store.set(BIO_NO, false);
}
async function bioPin() {
  const b = store.get(BIO_KEY, null);
  let key;
  if (b.mode === "dev") { await bioAssert(b.id, null); key = await idb("readonly", st => st.get("pin")); if (!key) throw new Error(`Turn ${bioName()} on again in Settings.`); }
  else { const out = await bioAssert(b.id, unb64(b.salt)); if (!out) throw new Error(`Turn ${bioName()} on again in Settings.`); key = await aesOf(out); }
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(b.iv) }, key, unb64(b.ct)));
}
const bioOff = () => { store.set(BIO_KEY, null); try { idb("readwrite", st => st.delete("pin")).catch(() => {}); } catch (e) {} drawBio(); };
// on the PIN screen: the button, and one try by itself when the app opens (a phone that wants a tap first just shows the button)
async function drawBio(auto) {
  const btn = $("bioBtn"); if (!btn) return;
  const on = bioOn() && await bioCan(); btn.hidden = !on;
  if (on) { btn.querySelector("span").textContent = "Use " + bioName(); if (auto && !drawBio.tried && !$("lock").hidden && !padLocked()) { drawBio.tried = true; bioGo(true); } }
}
async function bioGo(quiet) {
  if (bioGo.busy || padLocked()) return; bioGo.busy = true;
  let pin = ""; try { pin = await bioPin(); } catch (e) { bioGo.busy = false; if (!quiet && e.name !== "NotAllowedError" && e.name !== "AbortError") $("lockMsg").textContent = e.message || "Couldn't check. Use your PIN."; return; }
  bioGo.busy = false; bioUsed = true; entered = ""; bioBack(); signIn(pin);
}
let bioUsed = false;
// after a PIN sign-in: offer it once (and again only from Settings)
async function bioOffer(pin, name) {
  if (bioOn() || store.get(BIO_NO, false) || !(await bioCan())) return;
  setTimeout(() => toast(`Sign in with ${bioName()} next time?`, "Turn on", () => bioTurnOn(pin, name)), 2500);
  store.set(BIO_NO, true);   // asked once; Settings can still turn it on
}
async function bioTurnOn(pin, name) {
  const nm = bioName(), Nm = nm[0].toUpperCase() + nm.slice(1);
  try { await bioEnroll(pin, name); toast(`${Nm} sign-in is on`); fx("ok"); }
  catch (e) { if (e.name !== "NotAllowedError" && e.name !== "AbortError") toast(`Couldn't turn on ${nm}: ` + (e.message || e.name)); }
  drawBioSet(); drawBio();
}
let lastPin = "";   // the PIN of this sign-in, kept in memory only, so Settings can turn the fingerprint on
// a new PIN: the one kept for the fingerprint is old now
function newPin(pin) { lastPin = pin; if (bioOn()) { bioOff(); store.set(BIO_NO, false); } bioOffer(pin, session.name); }
// Settings: one switch. Turning it on asks for the PIN when this sign-in didn't use it (signed in with the fingerprint)
async function drawBioSet() {
  const c = $("bioCard"); if (!c) return;
  const can = await bioCan(); c.hidden = !can; if (!can) return;
  const nm = bioName(), on = bioOn(), sw = $("bioSw");
  c.querySelector("h3").textContent = nm === "Face ID" ? "Face ID" : "Fingerprint";
  sw.checked = on; $("bioPinRow").hidden = true;
  $("bioMsg").textContent = on ? `On: the app asks for your ${nm} when it opens. Your PIN still works.` : `Off: open the app with your ${nm} instead of typing the PIN.`;
}
async function bioSwitch(on) {
  if (!on) { bioOff(); drawBioSet(); toast("Turned off"); return; }
  if (!session) return;
  if (lastPin) return bioTurnOn(lastPin, session.name);
  $("bioPinRow").hidden = false; $("bioSw").checked = false; $("bioMsg").textContent = "Type your PIN once to turn it on."; setTimeout(() => $("bioPinIn").focus(), 50);
}
document.addEventListener("click", e => {
  if (e.target.closest && e.target.closest("#bioBtn")) bioGo(false);
  if (e.target.id === "bioPinGo") (async () => {
    const pin = $("bioPinIn").value.trim(); if (!/^\d{6}$/.test(pin)) { $("bioMsg").textContent = "PIN is 6 digits"; return; }
    const who = await offlineName(pin), known = !!store.get("mPins", null);
    if (known && who !== session.name) { $("bioMsg").textContent = "That's not your PIN"; fx("err"); return; }
    $("bioPinIn").value = ""; lastPin = pin; bioTurnOn(pin, session.name);
  })();
});
document.addEventListener("change", e => { if (e.target.id === "bioSw") bioSwitch(e.target.checked); });
const offlineCopy = () => { const c = store.get("mCache", null); return c && c.all && Array.isArray(c.all.rows) ? c : null; };
function useCopy(c, quiet) { data = cleanRows(c.all); team = c.all.team || []; shoots = c.sh || []; teamOk = false; birthdays = Object.assign({}, c.all.birthdays || {}); sortedFor = null; cachedNums = null;
  if (!quiet) { const d = new Date(c.at); toast(`Offline. Showing what was saved ${fmtShort(ymd(d))} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}.`); } }
addEventListener("online", () => { if (session && session.offline) lock("Back online. Enter your PIN to sync."); else if (session) { outCheck.told = null; refresh(); } });

// ---------------------------------------------------------------- shared into the app
// Android: WhatsApp (or any app) → Share → M Workspace opens the app with the text (manifest share_target). It waits
// here through the PIN, then goes to Ask M, which reads it (a pasted schedule becomes shoot cards).
(function () {
  const u = new URL(location.href), t = [u.searchParams.get("share_title"), u.searchParams.get("share_text"), u.searchParams.get("share_url")].filter(Boolean).join("\n").trim();
  if (!u.searchParams.has("share_text") && !u.searchParams.has("share_title") && !u.searchParams.has("share_url")) return;
  try { if (t) sessionStorage.setItem("mShare", t.slice(0, 20000)); } catch (e) {}
  ["share_title", "share_text", "share_url"].forEach(k => u.searchParams.delete(k));
  history.replaceState(null, "", u.pathname + u.search + (u.hash || ""));
})();
function takeShare() {
  let t = ""; try { t = sessionStorage.getItem("mShare") || ""; sessionStorage.removeItem("mShare"); } catch (e) {}
  if (!t || !session) return;
  if (location.hash !== "#/home" && location.hash !== "") location.hash = "#/home";
  setTimeout(() => ask(t), 700);
}

// ---------------------------------------------------------------- PIN lock
// Just the 6-digit PIN: the PIN says who you are. An old 4-digit PIN still opens once (press OK, or it goes by itself on
// a device that used it before), and then asks for a new 6-digit one. First time / Register / Forgot PIN sit below the pad.
const PIN_LEN = 6;
let entered = "", team = [], who = null, legacyT = 0;
function lock(msg) {
  session = null; entered = ""; clearTimeout(legacyT); preload = null; lastPin = "";
  $("shell").hidden = true; $("setup").hidden = true; $("lock").hidden = false;
  $("lockMsg").textContent = msg || ""; drawDots();
  $("backupFrame").removeAttribute("src"); backupLoaded = false; scenes(false); festKey = ""; celeSeen.clear(); celePending = null;
  undockM(); closeM(true); MBTN.hidden = true; if (graph) graph.stop();
  closeShoot(); if (streaming) streaming.abort(); gKey = ""; teamOk = false; closeJob(); if (askEnd) askEnd(false); if (!$("chkScrim").hidden) closeChk();
  ppl = null; logRows = null; pplAt = 0; editOpen = null; if (data) data.me = null; shownView = "";
  loadWho();
}
// who can sign in: everyone on the team with a PIN, and 小M when it has one (kept on the device for offline)
async function loadWho() {
  if (!who) { who = store.get("mWho", null); if (who) drawWho(); }
  try { who = await M.api("team"); store.set("mWho", who); } catch (e) { who = store.get("mWho", null); }
  drawWho();
}
function drawWho() { $("lockTitle").textContent = "Enter your PIN"; padWait(); drawBio(true); }
function drawDots() {
  [...$("dots").children].forEach((d, i) => d.classList.toggle("on", i < entered.length));
  $("dots").classList.toggle("old", entered.length === 4);
  $("padOk").classList.toggle("on", entered.length === 4);
  lockTurn(entered.length > 0);
}
async function signIn(pin) {
  clearTimeout(legacyT);
  // checking stays on the PIN screen (the dots ripple); the loading only comes once the PIN is right
  const dots = $("dots"); dots.classList.remove("bad"); dots.classList.add("checking"); $("pad").inert = true; $("lockMsg").textContent = "";
  const done = () => { dots.classList.remove("checking"); $("pad").inert = false; };
  try {
    if (!DEMO && pin.length === 6) {
      const known = await offlineName(pin), cached = known ? offlineCopy() : null;
      if (known && cached) {
        const cur = session = { name: known, token: "", auth: null, fast: true };
        done(); store.set(BAD_KEY, null);
        lastPin = pin; if (!bioUsed) bioOffer(pin, known); bioUsed = false;
        store.set("mUser", known); store.set("mLen4", false);
        entered = ""; drawDots(); lockMood("yay");
        cur.auth = (async () => {
          try {
            const srv = await M.api("login", [pin]);
            if (session !== cur) return;
            cur.token = srv.token; cur.auth = null; cur.fast = false;
            keepPin(pin, srv.name);
            if (srv.upgrade) { openUpgrade(pin); return; }
            if (srv.rev == null || data.rev == null || srv.rev !== data.rev) refresh(); else outCheck();
          } catch (e) {
            if (session !== cur) return;
            cur.auth = null; cur.fast = false;
            if (isNetErr(e)) { cur.offline = true; useCopy(cached, false); drawAll(); }
            else {
              const h = await pinHash(pin), m = store.get("mPins", {}) || {};
              if (h && m[h]) { delete m[h]; store.set("mPins", m); }
              lock(e.message || "Your PIN changed. Enter your new PIN.");
            }
          }
        })();
        unlock();
        return;
      }
    }
    session = await M.api("login", [pin]); done(); store.set(BAD_KEY, null);
    if (pin.length === 6) { lastPin = pin; if (!bioUsed) bioOffer(pin, session.name); } bioUsed = false;
    if (!session.upgrade) preload = loadData();   // the data starts coming now, while 小M cheers, not after
    keepPin(pin, session.name); store.set("mUser", session.name);
    store.set("mLen4", pin.length === 4);
    entered = ""; drawDots(); setTimeout(() => lockMood("yay"), 60);
    if (session.upgrade) { setTimeout(() => openUpgrade(pin), 320); return; }
    setTimeout(unlock, 320);
  } catch (e) {
    done();
    const off = isNetErr(e) && await offlineName(pin);
    if (off) { lastPin = pin; bioUsed = false; store.set(BAD_KEY, null); session = { name: off, token: "", offline: true }; entered = ""; drawDots(); setTimeout(() => lockMood("yay"), 60); setTimeout(unlock, 320); return; }
    if (isNetErr(e) && !DEMO) e = new Error(store.get("mPins", null) ? "No connection, and that PIN doesn't match. Try again." : "No connection. Sign in once with internet, then it opens offline too.");
    // wrong: the dots flash red and shake, a buzz, M shakes its head; the dots clear after the shake
    dots.classList.remove("shake"); void dots.offsetWidth; dots.classList.add("shake", "bad"); fx("err");
    $("lockMsg").textContent = e.message; setTimeout(() => lockMood("no"), 120);
    if (bioUsed && !isNetErr(e) && /wrong pin/i.test(e.message)) { bioOff(); $("lockMsg").textContent = `Your PIN changed. Type the new one, then turn ${bioName()} on again in Settings.`; }
    else if (isNetErr(e) ? !!store.get("mPins", null) : /wrong pin/i.test(e.message)) badPin();
    bioUsed = false;
    setTimeout(() => { dots.classList.remove("bad"); entered = ""; drawDots(); }, 520);
  }
}
// wrong PINs on this device: 5 in a row pause the pad for a minute, 10 for 5 minutes, then 15 (the server keeps its own limit too)
const BAD_KEY = "mBad";
function badPin() {
  const b = store.get(BAD_KEY, null) || { n: 0, until: 0 }; b.n++;
  if (b.n >= 5 && b.n % 5 === 0) b.until = Date.now() + (b.n >= 15 ? 15 : b.n >= 10 ? 5 : 1) * 60e3;
  store.set(BAD_KEY, b); padWait();
}
function padWait() {
  clearTimeout(padWait.t); const b = store.get(BAD_KEY, null), left = b ? Math.ceil((b.until - Date.now()) / 1000) : 0;
  $("pad").classList.toggle("wait", left > 0);
  if (left <= 0) { if (padWait.on) { padWait.on = false; $("lockMsg").textContent = ""; } return; }
  padWait.on = true; $("lockMsg").textContent = `Too many wrong PINs. Try again in ${left >= 60 ? Math.ceil(left / 60) + " min" : left + " s"}.`;
  padWait.t = setTimeout(padWait, 1000);
}
const padLocked = () => { const b = store.get(BAD_KEY, null); return !!b && b.until > Date.now(); };
function key(k) {
  clearTimeout(legacyT);
  if (window.XiaoMSfx && XiaoMSfx.unlock) XiaoMSfx.unlock();   // a key or tap: the sound made ready at boot may play later (WebKit)
  if (padLocked()) { padWait(); return; }
  if (k === "del") entered = entered.slice(0, -1);
  else if (k === "ok") { if (entered.length === 4) signIn(entered); return; }
  else if (entered.length < PIN_LEN && /\d/.test(k)) entered += k;
  drawDots();
  if (entered.length === PIN_LEN) signIn(entered);
  else if (entered.length === 4 && store.get("mLen4", false)) { const p = entered; legacyT = setTimeout(() => { if (entered === p) signIn(p); }, 1100); }
}
$("pad").addEventListener("click", e => { const b = e.target.closest("button"); if (b) key(b.dataset.k); });
document.addEventListener("keydown", e => {
  if ($("lock").hidden) return;
  if (/^\d$/.test(e.key)) key(e.key); else if (e.key === "Backspace") key("del"); else if (e.key === "Enter") key("ok");
});

// the cards under the PIN pad: one at a time, Back returns to the pad
function showForm(id) {
  $("lock").hidden = true; $("setup").hidden = false;
  [...$("setup").children].forEach(c => { c.hidden = c.id !== id; });
  const f = $(id); f.querySelectorAll(".msg").forEach(m => { m.textContent = ""; });
  const first = f.querySelector("input:not([hidden]), select"); if (first && window.innerWidth >= 900) setTimeout(() => first.focus(), 60);
  fx("open"); return f;
}
document.querySelectorAll("[data-form]").forEach(b => b.addEventListener("click", () => openForm(b.dataset.form)));
$("setup").addEventListener("click", e => { if (e.target.closest("[data-back]")) { fx("close"); lock(); } });
const sixOk = (a, b, msg) => { if (!/^\d{6}$/.test(a)) { msg.textContent = "PIN is 6 digits"; return false; } if (a !== b) { msg.textContent = "The two PINs are different"; return false; } return true; };
async function openForm(id) {
  const f = showForm(id);
  if (id === "regForm") { syncDmy($("rgBday")); return; }
  try { who = await M.api("team"); store.set("mWho", who); } catch (e) { f.querySelector(".msg").textContent = e.message; return; }
  // names are typed (the server no longer lists the team to someone not signed in); this device suggests the ones it knows
  const me = store.get("mUser", ""), ms = who.members || [], known = store.get("mNames", []) || [];
  const fill = list => { $("teamNames").innerHTML = [...new Set(list)].map(n => `<option value="${esc(n)}">`).join(""); };
  if (id === "setupForm") {
    f.dataset.mode = "first"; $("suTitle").textContent = "Set up your PIN"; $("suHint").textContent = "You're on the team but haven't picked a PIN yet. Type your name as the team has it.";
    $("suNameRow").hidden = false; $("suName").required = true; $("suName").value = me;
    fill(ms.length ? ms.filter(m => !m.hasPin).map(m => m.name) : known);
    $("suStudioRow").hidden = !who.studioPin; $("suStudioRow").firstChild.textContent = "Studio PIN";
  }
  if (id === "forgotForm") {
    fill((ms.length ? ms.filter(m => m.hasPin).map(m => m.name) : known).concat(who.xiaom ? ["M"] : []));
    $("fgName").value = me; $("fgBy").value = "";
  }
}
// an old 4-digit PIN worked: pick the new 6-digit one now (the old one is the "current PIN")
function openUpgrade(old) {
  const f = showForm("setupForm"); f.dataset.mode = "upgrade"; f.dataset.old = old;
  $("suTitle").textContent = "Pick a new 6-digit PIN"; $("suHint").textContent = `PINs are 6 digits now, ${session.name}. Your old one worked this last time.`;
  $("suNameRow").hidden = true; $("suName").required = false; $("suStudioRow").hidden = true;
}
$("setupForm").addEventListener("submit", async e => {
  e.preventDefault(); const f = e.target, msg = $("suMsg"), pin = $("suPin").value;
  if (!sixOk(pin, $("suPin2").value, msg)) return;
  const up = f.dataset.mode === "upgrade", name = up ? session.name : $("suName").value.trim();
  if (!name) return;
  try { session = await slow(M.api("setMyPin", [name, up ? f.dataset.old : $("suStudio").value, pin])); }
  catch (err) { msg.textContent = err.message; fx("err"); return; }
  newPin(pin);
  keepPin(pin, session.name); store.set("mUser", session.name); store.set("mLen4", false);
  f.reset(); delete f.dataset.old; fx("ok"); unlock();
});
$("regForm").addEventListener("submit", async e => {
  e.preventDefault(); const msg = $("rgMsg"), pin = $("rgPin").value, mail = $("rgMail").value.trim().toLowerCase(), name = $("rgName").value.trim().replace(/\s+/g, " ");
  if (!/^[^@\s]+@(gmail|googlemail)\.com$/.test(mail)) { msg.textContent = "Use a Gmail address"; return; }
  if (!$("rgBday").value) { msg.textContent = "Birthday is needed"; return; }
  if (!sixOk(pin, $("rgPin2").value, msg)) return;
  try { await slow(M.api("register", [name, mail, $("rgBday").value, pin])); }
  catch (err) { msg.textContent = err.message; fx("err"); return; }
  e.target.reset(); store.set("mUser", name);
  $("regSentText").textContent = `Thanks, ${name}. An admin sees your request on the Team page. Once it's approved, sign in with your name and PIN.`;
  showForm("regSent"); fx("ok");
});
$("forgotForm").addEventListener("submit", async e => {
  e.preventDefault(); const msg = $("fgMsg"), pin = $("fgPin").value, by = $("fgBy").value.trim();
  if (!sixOk(pin, $("fgPin2").value, msg)) return;
  if (!by) { msg.textContent = "Pick who approves"; return; }
  try { session = await slow(M.api("resetPin", [$("fgName").value.trim(), pin, by, $("fgByPin").value])); }
  catch (err) { msg.textContent = err.message; fx("err"); return; }
  newPin(pin);
  keepPin(pin, session.name); store.set("mUser", session.name); store.set("mLen4", false);
  e.target.reset(); fx("ok"); toast("PIN reset"); unlock();
});

// ---------------------------------------------------------------- shell + routes
// Every page has an address (#/drive/M1 2026, #/editor/Mun, #/job/<id>…), so links, Back and Forward all work.
let data = { rows: [], team: [] }, shoots = [], route = { name: "home" }, gYear = String(new Date().getFullYear()), onlyUn = false, graph = null;
let writeQ = Promise.resolve(), pendingWrites = 0, homeDirty = true, awayAt = 0;
// what is still being saved is kept without a revision number: opened again before it got through, the app reads the Sheet afresh
const persistCache = () => { if (!DEMO && data && Array.isArray(data.rows)) store.set("mCache", { at: Date.now(), all: pendingWrites > 0 ? { ...data, rev: null } : data, sh: shoots }); };
addEventListener("beforeunload", e => { if (pendingWrites > 0) { e.preventDefault(); e.returnValue = ""; } });
function unlock() {
  $("lock").hidden = true; $("setup").hidden = true; $("shell").hidden = false;
  if (!STILL) V1.iris($("shell"));
  try { localStorage.setItem("me", session.name); } catch (e) {}   // the Classic Backup page reads its user from here
  $("meBtn").textContent = $("meBtn2").textContent = session.name[0].toUpperCase();
  $("sideName").textContent = session.name;
  $("demoBadge").hidden = !DEMO;
  if (!DEMO && !(data.rows || []).length) { const c = offlineCopy(); if (c && c.all) useCopy(c, true); }
  if (!PHONE.matches) makeGraph();
  if (!location.hash || location.hash === "#/") history.replaceState(null, "", "#/home");
  const loaded = graph ? holdBoot() : () => {};
  route = parse(location.hash); drawAll(); render(true);
  if (session.fast) { loaded(); takeShare(); festAfterData(); }
  else refresh().then(() => { loaded(); takeShare(); });   // festivals / birthdays start once the first refresh brings the birthdays (festAfterData)
  if (updFound) setTimeout(() => { if (updFound && !$("shell").hidden) toast(`M Workspace ${updFound.version} is ready`, "Update", updInstall, true); }, 1200);
}
// the 3D graph is made the first time a computer-sized Home needs it; on a phone Home is Ask M and the graph is never built
function makeGraph() {
  if (graph) return;
  graph = Graph3D($("graph"), { onPin: drawPin, onOpen: n => { location.hash = hrefOf(n); }, onReady: q => graphReady && graphReady(q) });
  gKey = "";
}
function parse(h) {
  const p = String(h || "").replace(/^#\/?/, "").split("/").map(s => { try { return decodeURIComponent(s); } catch (e) { return s; } });
  const name = p[0] || "home";
  return ["home", "calendar", "team", "unbacked", "drives", "settings", "backup", "classic", "drive", "editor", "job"].includes(name) ? { name, key: p[1] || "" } : { name: "home", key: "" };
}
const hrefOf = n => n.kind === "drive" ? "#/drive/" + encodeURIComponent(n.key) : n.kind === "editor" ? "#/editor/" + encodeURIComponent(n.key)
  : n.kind === "shoot" ? "#/calendar/" + encodeURIComponent(n.date || "") : "#/job/" + encodeURIComponent(n.key);
const TITLES = { home: "Ask M", calendar: "Calendar", team: "Team", unbacked: "Not backed up", drives: "Drives", settings: "Settings", backup: "Backup", classic: "Classic Backup" };
addEventListener("hashchange", () => { if (session) { fx("nav"); render(false); } });
// ---- Back (1.0.18). It closes what is open on top first (a form, a question, the chat list), as on any phone; then it goes
// back a page, to where that page was scrolled. Each page visit has its number (i) in history.state; an open form adds one
// entry of its own (k: how many deep on that page), and one whose form was closed by hand is marked "over", so Back steps past it.
const NAV = { i: 0, n: 0, at: null, pos: new Map(), open: [], skip: false, back: false };
const navMark = o => { if (NAV.at && NAV.at.k && o.i === NAV.at.i && o.k == null) o.k = NAV.at.k; try { history.replaceState(o, "", location.href); } catch (e) {} NAV.at = o; };
function navStart() { const st = history.state; if (st && st.i) { NAV.n = Math.max(NAV.n, st.i); NAV.i = st.i; navMark(st.sheet || st.over ? { i: st.i, k: st.k, over: true } : { i: st.i }); } else { NAV.i = ++NAV.n; navMark({ i: NAV.i }); } }
function backOpen(id, close) {
  if (DESK.matches && !matchMedia("(pointer: coarse)").matches) return;   // a Mac has Esc; its Back is for pages
  NAV.open = NAV.open.filter(o => o.id !== id); NAV.open.push({ id, close }); if (!NAV.at) navStart();
  const o = { i: NAV.i, sheet: id }; if (NAV.at && NAV.at.over) navMark(o); else { o.k = (NAV.at && NAV.at.i === NAV.i && NAV.at.k || 0) + 1; try { history.pushState(o, "", location.href); } catch (e) {} NAV.at = o; }
}
function backShut(id) { if (!NAV.open.some(o => o.id === id)) return; NAV.open = NAV.open.filter(o => o.id !== id); if (NAV.at && NAV.at.sheet === id) navMark({ i: NAV.i, over: true }); }
addEventListener("popstate", () => {
  const was = NAV.at, now = history.state; NAV.at = now;
  if (!now || !now.i) { NAV.i = ++NAV.n; NAV.back = false; navMark({ i: NAV.i }); return; }   // a link: a new page visit
  if (NAV.skip) { NAV.skip = false; if (now.i === NAV.i) { if (now.sheet || now.over) { NAV.skip = true; history.back(); } return; } }
  else if (NAV.open.length && now.i === NAV.i) { const o = NAV.open.pop(); o.close(); if (now.sheet && !NAV.open.some(x => x.id === now.sheet)) navMark({ i: now.i, over: true }); return; }
  if (now.over || now.sheet) { if (now.i !== NAV.i || was && was.i !== now.i) { NAV.skip = true; NAV.back = now.i !== NAV.i; NAV.i = now.i; history.back(); return; } navMark({ i: now.i, over: true }); if (was && (was.k || 0) > (now.k || 0)) history.back(); return; }
  if (now.i === NAV.i) { if (was && was.over) history.back(); return; }   // only the closed form's own entry was left: go on to the page before
  NAV.back = true; NAV.i = now.i;
});
// Page changes are instant; a lightweight opacity + 8px GPU slide eases the new view in.
function render(first) {
  const next = parse(location.hash), prev = shownView, prevRoute = route;
  const top = $("views").scrollTop; if (render.old) render.old._bye();
  if (shownView) NAV.pos.set(render.at, { y: top, chat: $("thread").scrollTop }); if (!NAV.at) navStart(); const back = NAV.back && NAV.pos.get(NAV.i); NAV.back = false; render.at = NAV.i;
  route = next; paint(); perch();
  if (back && !first) { const put = () => { $("views").scrollTop = back.y; if (docked()) $("thread").scrollTop = back.chat; }; put();
    // a long list reaches its full height a moment later: keep to the place until then, or until you touch it
    const at = NAV.i, t0 = performance.now(), stop = () => { off = true; }, on = ["touchstart", "wheel", "pointerdown", "keydown"]; let off = false; on.forEach(e => addEventListener(e, stop, { passive: true, capture: true }));
    const again = () => { if (off || NAV.i !== at || performance.now() - t0 > 900) { on.forEach(e => removeEventListener(e, stop, true)); return; } if (Math.abs($("views").scrollTop - back.y) > 1 || docked()) put(); requestAnimationFrame(again); };
    requestAnimationFrame(again); }
  if (!first && !STILL && prev && prev !== shownView) {
    const el = $("v-" + shownView);
    if (el && PHONE.matches) { el.classList.add("turning"); clearTimeout(el._turn); el._turn = setTimeout(() => el.classList.remove("turning"), 1200); }
    if (el) V1.enter(el, prevRoute.name, route.name, PHONE.matches && prev !== "classic" ? leaving($("v-" + prev), top) : null);
  }
  if (PHONE.matches && !$("mPanel").hidden && !docked()) closeM(true);
}
// the page before, kept on screen where it was scrolled to while it moves out
function leaving(old, top) {
  if (!old) return null;
  old.hidden = false; old.classList.add("leaving"); old.scrollTop = top; old.inert = true; render.old = old;
  old._bye = () => { render.old = null; old.classList.remove("leaving"); old.inert = false; old.scrollTop = 0; old.hidden = old.id !== "v-" + shownView; };
  return old;
}
let shownView = "";
function paint() {
  if (shownView === "classic" && route.name !== "classic") refresh();   // jobs added or changed in Backup show up right away
  const v = { home: "home", calendar: "calendar", team: "team", settings: "settings", backup: "backup", classic: "classic", job: "job" }[route.name] || "list";
  document.querySelectorAll(".view").forEach(s => { s.hidden = s.id !== "v-" + v; });
  $("main").scrollTop = 0; $("views").scrollTop = 0;
  $("topTitle").textContent = route.name === "drive" ? dName(route.key) : route.name === "editor" ? route.key : route.name === "job" ? "Job" : TITLES[route.name] || "";
  document.body.dataset.route = route.name;
  markNav();
  if (v === "home" && !PHONE.matches) { if (!graph) { makeGraph(); drawHome(); } else if (homeDirty) drawHome(); graph.start(); graph.theme(); if (!booting) graph.reset(); }
  else { if (graph) graph.stop(); if (v === "home" && homeDirty) drawHome(); }
  dockM();
  if (v === "list") { const lk = route.name + ":" + route.key; if (lk !== drawList.key) { drawList.key = lk; listUn = false; } drawList(); }
  if (v === "job") drawJob();
  if (v === "calendar") { if (route.key && parseYmd(route.key)) { selDay = route.key; const d = parseYmd(route.key); calY = d.getFullYear(); calM = d.getMonth(); } drawCal(); }
  if (v === "backup") drawBackup(true);
  if (v === "classic") loadBackup();
  if (v === "team") { if (shownView !== "team") { $("teamLog").hidden = true; loadPeople(true).then(loadLog); } drawTeam(); }
  shownView = v;
  // each card on its own: one that fails no longer leaves every card after it undrawn (1.0.10)
  if (v === "settings") [drawTheme, drawAI, drawVoice, drawFx, drawFest, drawLearn, drawRemind, drawBioSet, drawMotion].forEach(f => { try { const r = f(); if (r && r.catch) r.catch(e => console.error(e)); } catch (e) { console.error("[settings] " + f.name, e); if (f !== drawFest) { festErrOf("settings " + f.name, e); drawFest(); } } });
}
function markNav() {
  const key = route.name === "drive" || route.name === "editor" ? route.name + ":" + route.key : route.name === "job" ? "" : route.name === "classic" ? "backup" : route.name;
  let on = null;
  document.querySelectorAll("#nav .nav-i").forEach(a => { const hit = a.dataset.r === key; a.classList.toggle("on", hit); if (hit) on = a; a.toggleAttribute("aria-current", hit); });
  const ind = $("navInd");
  if (on) { ind.style.transform = `translateY(${on.offsetTop}px)`; ind.style.height = on.offsetHeight + "px"; ind.style.opacity = 1; } else ind.style.opacity = 0;
  const tab = { home: "home", calendar: "calendar", backup: "backup", classic: "backup", team: "team", drives: "drives", drive: "drives" }[route.name];
  document.body.classList.toggle("on-team", route.name === "team");
  document.querySelectorAll("#tabs [data-r]").forEach(a => a.classList.toggle("on", a.dataset.r === tab));
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-href]"); if (b) { location.hash = b.dataset.href; return; }
});
$("backBtn").addEventListener("click", () => { if (history.length > 1) history.back(); else location.hash = "#/home"; });
// your profile is the Team page (you, then everyone); log out is right next to it
const toProfile = () => { if (location.hash !== "#/team") location.hash = "#/team"; };
$("meBtn").addEventListener("click", toProfile); $("meBtn2").addEventListener("click", toProfile);
document.querySelectorAll(".logout").forEach(b => b.addEventListener("click", () => { fx("close"); lock("Logged out."); }));

// the first load after the PIN was already started by signIn (preload); every later one asks the server again
let preload = null, canBoot = true, canBatch = true;
const loadData = () => {
  const p = canBoot
    ? M.api("boot").then(r => [r.all, r.shoots]).catch(e => {
        if (!/Unknown call: boot/i.test(String(e && e.message || ""))) throw e;
        canBoot = false;
        return Promise.all([M.api("getAll"), M.api("getShoots")]);
      })
    : Promise.all([M.api("getAll"), M.api("getShoots")]);
  p.catch(() => {});
  return p;
};
async function refresh() {
  if (session && session.offline) { const c = offlineCopy(); if (c) useCopy(c); drawAll(); festAfterData(); return; }
  const pre = preload; preload = null;
  if (pendingWrites > 0 && !pre) return;
  try {
    const [all, sh] = await (pre || loadData());
    if (pendingWrites > 0 && !pre) return;
    data = cleanRows(all); team = all.team || []; shoots = sh || [];
    sortedFor = null; cachedNums = null;
    teamOk = Array.isArray(all.team) && all.team.length > 0 && !!all.birthdays && typeof all.birthdays === "object";
    birthdays = Object.assign({}, all.birthdays || {});
    persistCache(); outCheck();
  } catch (e) { const c = !DEMO && isNetErr(e) && offlineCopy(); if (c && !(data.rows || []).length) useCopy(c); else toast(e.message); }
  drawAll(); festAfterData();
}
async function pollRev() {
  if (!session || session.offline || pendingWrites > 0) return;
  try {
    const r = await M.api("getRev");
    if (pendingWrites === 0 && (data.rev == null || r !== data.rev)) await refresh();
  } catch (e) {}
}
setInterval(() => { if (session && !document.hidden) pollRev(); }, 60000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) awayAt = Date.now();
  else if (awayAt && Date.now() - awayAt > 30000) { awayAt = 0; pollRev(); }
});

// a new day while the app stays open: Home, the Calendar's "today" and the year move on with it, unless you had picked another
let dayNow = ymd(new Date());
function newDay() {
  const t = ymd(new Date()); if (t === dayNow) return; const was = parseYmd(dayNow), d = new Date(), y0 = dayNow.slice(0, 4), y1 = t.slice(0, 4), first = selDay === dayNow, month = calY === was.getFullYear() && calM === was.getMonth(); dayNow = t;
  if (first) selDay = t; if (month) { calY = d.getFullYear(); calM = d.getMonth(); }
  if (y0 !== y1) { if (gYear === y0) gYear = y1; if (bk.year === y0) bk.year = y1; }
  if (session) drawAll();
}
setInterval(() => { if (!document.hidden) newDay(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) newDay(); });

function drawAll() {
  buildTwins();
  if (route.name === "home") drawHome(); else homeDirty = true;
  drawSide();
  if (route.name === "calendar") drawCal();
  if (["drive", "editor", "unbacked", "drives"].includes(route.name)) drawList();
  if (route.name === "job") drawJob();
  if (route.name === "team") drawTeam();
  if (session) requestAnimationFrame(() => perch());   // a redraw can take 小M's spot away
  if (route.name === "backup") drawBackup();
  clearTimeout(remind.t); remind.t = setTimeout(remind, 1500);
  if (team.length) store.set("mNames", team.slice(0, 80));   // suggested in First time / Forgot PIN on this device
}

// ---------------------------------------------------------------- reminders: a phone notification for shoots, birthdays and backups
// Worked out on this device from the data it has. The list is kept for the offline service worker too, which on Android
// (Chrome, installed app) can show them while the app is closed. Each one shows once.
const REMIND_KEY = "mRemind";
const canRemind = () => "Notification" in window && "serviceWorker" in navigator && !window.__TAURI__;
// a birthday's day in a year; 29 February is the 28th when there is none, as in the birthday scene
const bdayIn = (b, y) => { const m = /(\d{1,2})-(\d{1,2})$/.exec(String(b || "")); if (!m) return ""; const d = +m[1] === 2 && +m[2] === 29 && new Date(y, 1, 29).getMonth() !== 1 ? 28 : +m[2]; return ymd(new Date(y, m[1] - 1, d)); };
function remindList() {
  if (!session) return [];
  const me = session.name, d0 = new Date(), t = ymd(d0), d1 = new Date(d0); d1.setDate(d0.getDate() + 1); const tm = ymd(d1), out = [];
  shoots.forEach(s => { const ds = datesOf(s), mine = crewOf(s).includes(me), who = mine ? "You're on the crew" : crewOf(s).join(", ");
    if (ds.includes(tm) && !ds.includes(t)) out.push({ id: `shoot:${s.id}:${tm}`, day: t, title: `Shoot tomorrow: ${s.name}`, body: [timeOf(s), s.location, who].filter(Boolean).join(" · "), url: `#/calendar/${tm}` });
    if (ds.includes(t) && mine) out.push({ id: `shoot:${s.id}:${t}`, day: t, title: `Shooting today: ${s.name}`, body: [timeOf(s), s.location].filter(Boolean).join(" · "), url: `#/calendar/${t}` }); });
  Object.entries({ ...(data.birthdays || {}), ...birthdays }).forEach(([n, b]) => { if (bdayIn(b, d0.getFullYear()) === t) out.push({ id: `bday:${n}:${t}`, day: t, title: n === me ? "Happy birthday 🎂" : `It's ${n}'s birthday today 🎂`, body: n === me ? "From M and the whole studio!" : "Don't forget to wish them", url: "#/home" }); });
  const un = oneEach((data.rows || []).filter(r => edsOf(r).includes(me) && unbacked(r)));
  if (un.length) out.push({ id: `unb:${me}:${t}`, day: t, title: `${un.length} of your jobs aren't backed up`, body: un.slice(0, 3).map(r => r.name).join(", ") + (un.length > 3 ? "…" : ""), url: "#/unbacked" });
  return out;
}
async function remind() {
  if (!canRemind() || !session || !store.get(REMIND_KEY, false) || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker.ready, c = await caches.open("m-remind");
    const list = remindList(); await c.put("list", new Response(JSON.stringify(list)));
    const shown = await c.match("shown").then(r => r ? r.json() : []).catch(() => []);
    const fresh = list.filter(x => !shown.includes(x.id));
    for (const x of fresh) await reg.showNotification(x.title, { body: x.body, tag: x.id, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: x.url } });
    if (fresh.length) await c.put("shown", new Response(JSON.stringify([...shown, ...fresh.map(x => x.id)].slice(-300))));
  } catch (e) {}
}
async function remindOn(on) {
  if (on) {
    if (!canRemind()) { toast("This device can't show notifications"); return false; }
    const p = await Notification.requestPermission();
    if (p !== "granted") { toast("Notifications are blocked. Allow them for M Workspace in the phone's settings."); return false; }
    try { const reg = await navigator.serviceWorker.ready; if (reg.periodicSync) await reg.periodicSync.register("m-remind", { minInterval: 4 * 3600e3 }); } catch (e) {}
  }
  store.set(REMIND_KEY, on); drawRemind(); if (on) { remind(); toast("Reminders on"); } return true;
}
function drawRemind() {
  const b = $("remindBtn"), m = $("remindMsg"); if (!b) return;
  const on = store.get(REMIND_KEY, false) && canRemind() && Notification.permission === "granted";
  b.textContent = on ? "Turn off" : "Turn on reminders"; b.classList.toggle("ghost", on);
  m.textContent = !canRemind() ? (window.__TAURI__ ? "Reminders are on the phone app for now." : "This browser can't show notifications. On iPhone, add the app to the Home Screen first.")
    : on ? "On: tomorrow's shoots, birthdays, and your jobs not backed up yet. Each one once a day." : "Your phone tells you about tomorrow's shoots, birthdays, and your jobs not backed up yet.";
}
document.addEventListener("click", e => { if (e.target.id === "remindBtn") remindOn(!(store.get(REMIND_KEY, false) && Notification.permission === "granted")); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) remind(); });

// ---------------------------------------------------------------- sidebar: drives and editors of the year on Home
function yearsAll() { const s = new Set((data.rows || []).map(r => String(r.year)).filter(Boolean)); s.add(String(new Date().getFullYear())); return [...s].sort(); }
function drivesIn(y) {
  const m = new Map();
  rowsOf(y).forEach(r => drivesOf(r).forEach(d => { const o = m.get(d) || { name: d, n: 0, un: 0 }; o.n++; if (unbacked(r)) o.un++; m.set(d, o); }));
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
}
function editorsIn(y) {
  const names = [...new Set([...team, ...rowsOf(y).flatMap(edsOf)])];
  return names.map(n => { const rs = rowsOf(y).filter(r => edsOf(r).includes(n)); return { name: n, n: rs.length, un: rs.filter(unbacked).length }; });
}
function drawSide() {
  const un = (data.rows || []).filter(unbacked).length;   // every year: a job from December is still not safe on 1 January
  $("nUn").textContent = un || ""; $("nUn").hidden = !un;
  setHTML($("sideDrives"), drivesIn(gYear).map(d => `<a class="nav-i sub" href="#/drive/${encodeURIComponent(d.name)}" data-r="drive:${esc(d.name)}"><span class="hub drive" aria-hidden="true"></span><span>${esc(dName(d.name))}</span>
    <span class="mini" aria-hidden="true"><i class="ok" style="height:${Math.round(14 * (d.n - d.un) / Math.max(1, d.n))}px"></i><i class="no" style="height:${Math.round(14 * d.un / Math.max(1, d.n))}px"></i></span><em>${d.n}</em></a>`).join("")
    || `<p class="side-empty">No drives in ${esc(gYear)}</p>`);
  setHTML($("sideEds"), editorsIn(gYear).map(e => `<a class="nav-i sub" href="#/editor/${encodeURIComponent(e.name)}" data-r="editor:${esc(e.name)}"><span class="hub ed" aria-hidden="true">${esc(initials(e.name))}</span><span>${esc(e.name)}</span>${e.un ? `<em class="red">${e.un}</em>` : ""}</a>`).join(""));
  markNav();
}
// one letter, or two when someone earlier on the team starts with the same letter (Mun "M", Michael "Mi")
const initials = n => {
  const w = String(n || "").trim(), first = w.slice(0, 1).toUpperCase(), i = team.indexOf(w);
  return i > 0 && team.slice(0, i).some(t => t[0] && t[0].toUpperCase() === first) ? first + w.slice(1, 2) : first;
};

// ---------------------------------------------------------------- Home: one sentence + the graph
let gKey = "";
let homeH = -1;   // the hour Home was drawn: Morning, Afternoon and Evening move on by themselves
setInterval(() => { const h = new Date().getHours(), p = x => x < 12 ? 0 : x < 18 ? 1 : 2; if (session && homeH >= 0 && !document.hidden && p(h) !== p(homeH)) drawHome(); }, 60000);
function drawHome() {
  if (!session) return;
  homeDirty = false;
  const now = new Date(), h = now.getHours(), today = ymd(now), year = String(now.getFullYear()), me = session.name;
  homeH = h; $("hello").textContent = `${h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening"}, ${me}.`;
  const mine = (data.rows || []).filter(r => edsOf(r).includes(me) && unbacked(r)).length;
  const next = shoots.filter(s => crewOf(s).includes(me)).map(s => ({ s, d: datesOf(s).find(d => d >= today) })).filter(x => x.d).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  const a = mine ? `<a href="#/editor/${encodeURIComponent(me)}">${mine === 1 ? "1 of your jobs" : mine + " of your jobs"}</a> ${mine === 1 ? "is" : "are"} not backed up yet.` : "All your jobs are backed up.";
  const b = next ? ` Your next shoot is <a href="#/calendar/${esc(encodeURIComponent(next.d))}">${esc(fmtDay(next.d))}</a>, ${esc(next.s.name)}.` : " No shoots on your calendar yet.";
  $("sum").innerHTML = a + b;
  drawStats(year, today, next);
  drawYear(false);
  if (graph) { const gd = graphData(gYear), k = gYear + JSON.stringify(gd); if (k !== gKey) { gKey = k; graph.setData(gd, booting); drawPin(graph.pinned); } }
}
// 1.0 dashboard strip: four tiles under the greeting, each one a link; numbers count up when they change
function drawStats(year, today, next) {
  const box = $("v1Stats"); if (!box) return;
  const rows = rowsOf(year), un = (data.rows || []).filter(unbacked).length, drives = drivesIn(year).length, ok = rows.filter(r => !unbacked(r)).length;
  const soon = next || shoots.map(s => ({ s, d: datesOf(s).find(d => d >= today) })).filter(x => x.d).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  if (!box.firstChild) box.innerHTML = `<a class="v1-tile" href="#/backup"><small>Jobs</small><b data-k="n">0</b><span data-k="ns"></span><i class="v1-meter"><i data-k="m"></i></i></a>
    <a class="v1-tile" href="#/unbacked"><small>Not backed up</small><b data-k="u">0</b><span data-k="us"></span></a>
    <a class="v1-tile" href="#/drives"><small>Drives</small><b data-k="d">0</b><span data-k="ds"></span></a>
    <a class="v1-tile" data-k="sh" href="#/calendar"><small>Next shoot</small><b class="word" data-k="s"></b><span data-k="ss"></span></a>`;
  const q = k => box.querySelector(`[data-k="${k}"]`);
  V1.count(q("n"), rows.length); V1.count(q("u"), un); V1.count(q("d"), drives);
  q("ns").textContent = `in ${year}, ${ok} backed up`;
  q("m").style.width = rows.length ? Math.round(100 * ok / rows.length) + "%" : "0";
  q("u").parentNode.classList.toggle("no", !!un); q("u").parentNode.classList.toggle("ok", !un);
  q("us").textContent = un ? (un === 1 ? "1 row needs a copy" : un + " rows need a copy") : "Everything is safe";
  q("ds").textContent = drives === 1 ? "1 drive used this year" : drives + " drives used this year";
  q("s").textContent = soon ? fmtDay(soon.d) : "None yet";
  q("ss").textContent = soon ? soon.s.name : "Add one on the Calendar";
  q("sh").href = soon ? "#/calendar/" + encodeURIComponent(soon.d) : "#/calendar";
}
// nodes: drives and editors of the year, every job row of the year, and upcoming shoots not made into a job yet
function graphData(y) {
  const nodes = [], links = [], seen = new Set(), add = n => { if (!seen.has(n.id)) { seen.add(n.id); nodes.push(n); } };
  const today = ymd(new Date());
  editorsIn(y).forEach(e => add({ id: "e:" + e.name, key: e.name, kind: "editor", label: e.name, short: initials(e.name) }));
  rowsOf(y).forEach(r => {
    const j = { id: "j:" + r.id, key: r.id, kind: "job", label: r.name + (isPhotoSec(sectionOf(r)) ? " · Photo" : ""), status: unbacked(r) ? "no" : "ok" };
    add(j);
    drivesOf(r).forEach(d => { add({ id: "d:" + d, key: d, kind: "drive", label: dName(d) }); links.push({ a: j.id, b: "d:" + d }); });
    edsOf(r).forEach(e => { add({ id: "e:" + e, key: e, kind: "editor", label: e, short: initials(e) }); links.push({ a: j.id, b: "e:" + e }); });
  });
  shoots.filter(s => !s.jobId && datesOf(s).some(d => d >= today && d.slice(0, 4) === y)).forEach(s => {
    const n = { id: "s:" + s.id, key: s.id, kind: "shoot", label: s.name, date: datesOf(s).find(d => d >= today) };
    add(n); crewOf(s).forEach(c => { if (seen.has("e:" + c)) links.push({ a: n.id, b: "e:" + c }); });
  });
  return { nodes, links };
}
function drawYear(animate) {
  const el = $("yearBig"), ys = yearsAll(), i = ys.indexOf(gYear);
  if (el.textContent !== gYear) {
    if (animate && !STILL) el.animate([{ opacity: 0, transform: `translateY(${animate > 0 ? 24 : -24}px)` }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
    el.innerHTML = `${esc(gYear.slice(0, 2))}<em>${esc(gYear.slice(2))}</em>`;
  }
  $("yPrev").disabled = i <= 0; $("yNext").disabled = i >= ys.length - 1;
}
function setYear(dir) {
  const ys = yearsAll(), i = ys.indexOf(gYear) + dir; if (i < 0 || i >= ys.length) return;
  gYear = ys[i]; graph.pin(null); buzz(); drawYear(dir); drawSide(); const gd = graphData(gYear); gKey = gYear + JSON.stringify(gd); graph.setData(gd);
}
$("yPrev").addEventListener("click", () => setYear(-1));
$("yNext").addEventListener("click", () => setYear(1));
$("onlyUn").addEventListener("click", () => {
  onlyUn = !onlyUn; $("onlyUn").setAttribute("aria-pressed", onlyUn); buzz();
  graph.setFilter(onlyUn ? n => n.kind === "drive" || n.kind === "editor" || n.status === "no" : null);
});
// the card for the pinned dot: what it is, what it's linked to, and the way in
let pinOut = 0;
function drawPin(n) {
  const c = $("pinCard");
  clearTimeout(pinOut);
  if (!n) { if (!c.hidden) { c.classList.add("out"); pinOut = setTimeout(() => { c.hidden = true; c.classList.remove("out"); }, 200); } return; }
  c.classList.remove("out");
  const link = (k, v) => `<a href="#/${k}/${encodeURIComponent(v)}">${esc(v)}</a>`;
  const list = a => a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  let html = "";
  if (n.kind === "drive" || n.kind === "editor") {
    const rs = rowsOf(gYear).filter(r => n.kind === "drive" ? drivesOf(r).includes(n.key) : edsOf(r).includes(n.key)), un = rs.filter(unbacked).length;
    const other = n.kind === "drive" ? [...new Set(rs.flatMap(edsOf))].map(x => link("editor", x)) : [...new Set(rs.flatMap(drivesOf))].map(x => link("drive", x));
    html = `<div class="pc-h"><span class="hub ${n.kind === "drive" ? "drive" : "ed"}">${n.kind === "editor" ? esc(initials(n.key)) : ""}</span><b>${esc(n.key)}</b></div>
      <p>${rs.length} ${rs.length === 1 ? "job" : "jobs"} in ${esc(gYear)}${un ? `, <span class="red">${un} not backed up</span>` : ", all backed up"}.</p>
      ${other.length ? `<p>${n.kind === "drive" ? "Edited by" : "On"} ${list(other)}.</p>` : ""}
      <a class="pc-open" href="${hrefOf(n)}" data-open="${esc(n.id)}">Open ${n.kind === "drive" ? "drive" : "editor"}</a>`;
  } else if (n.kind === "job") {
    const r = (data.rows || []).find(x => x.id === n.key); if (!r) return;
    html = `<div class="pc-h"><i class="dot ${unbacked(r) ? "red" : "green"}"></i><b>${esc(r.name)}</b></div>
      <p>${esc(sectionOf(r))}, ${esc(fmtShort(r.date))}. ${unbacked(r) ? '<span class="red">Not backed up.</span>' : "Backed up."}</p>
      <p>${drivesOf(r).map(d => link("drive", d)).join(", ") || "No drive"}${edsOf(r).length ? ", edited by " + edsOf(r).map(e => link("editor", e)).join(", ") : ""}.</p>
      <a class="pc-open" href="${hrefOf(n)}" data-open="${esc(n.id)}">Open job</a>`;
  } else {
    const s = shoots.find(x => x.id === n.key); if (!s) return;
    html = `<div class="pc-h"><i class="dot hollow"></i><b>${esc(s.name)}</b></div><p>${esc(datesOf(s).map(fmtDay).join(", "))}${timeOf(s) ? ", " + esc(timeOf(s)) : ""}${s.location ? ", " + esc(s.location) : ""}.</p>
      <p>${crewOf(s).map(x => link("editor", x)).join(", ") || "No crew yet"}.</p><a class="pc-open" href="${hrefOf(n)}" data-open="${esc(n.id)}">Open in Calendar</a>`;
  }
  c.innerHTML = html + `<button type="button" class="ibtn plain pc-x" aria-label="Unpin">✕</button>`;
  if (c.hidden) { c.hidden = false; c.classList.remove("out"); c.classList.remove("in"); void c.offsetWidth; c.classList.add("in"); }
  else { c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap"); }
}
$("pinCard").addEventListener("click", e => {
  if (e.target.closest(".pc-x")) { graph.pin(null); return; }
  const o = e.target.closest("[data-open]");   // "Open …" flies into the dot first, then the page opens
  if (o && !STILL) { e.preventDefault(); graph.open(o.dataset.open); }
});

// ---------------------------------------------------------------- list pages: drive, editor, not backed up, drives, team
const ICON = {
  drive: '<span class="hub drive big"></span>', unbacked: '<span class="hub red big"></span>',
  drives: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="17" cy="12" r="1.3"/><path d="M6.5 12h6"/></svg>',
};
function setBar(n, un) {
  const b = $("listBar"); b.hidden = !n; if (!n) return;
  const [ok, no] = b.children; ok.style.flexGrow = n - un; no.style.flexGrow = un;
}
// A drive's page is its label: what's on it, from when to when, who edited, what still needs backing up, and a list to copy.
// A person's page is the same for their jobs. Jobs show once (Video + Photo together), newest first, grouped by month or year.
let listUn = false;
function spanOf(rs) {
  const ds = rs.map(r => String(r.date || "").slice(0, 10)).filter(d => parseYmd(d)).sort();
  if (!ds.length) return "";
  const a = parseYmd(ds[0]), z = parseYmd(ds[ds.length - 1]);
  return ds[0].slice(0, 7) === ds[ds.length - 1].slice(0, 7) ? `${MON[a.getMonth()]} ${a.getFullYear()}` : `${MON[a.getMonth()]}${a.getFullYear() !== z.getFullYear() ? " " + a.getFullYear() : ""} – ${MON[z.getMonth()]} ${z.getFullYear()}`;
}
function monthOf(r) { const d = parseYmd(String(r.date || "").slice(0, 10)); return d ? `${MON[d.getMonth()]} ${d.getFullYear()}` : "No date"; }
function listText(title, js) {   // plain text for the drive's label or a message
  return [title, ...js.map(j => { const r = j.main; return [fmtShort(r.date), splitJob(r).title, ["video", "photo"].filter(k => j[k]).map(k => (k === "video" ? "Video" : "Photo") + (selfUnbacked(j[k]) ? " (not backed up)" : "")).join(" + "), r.editor].filter(Boolean).join(" — "); })].join("\n");
}
function drawList() {
  const k = route.key; let title = "", sub = "", ico = "", html = "", n = 0, un = 0, tools = "";
  if (route.name === "drive" || route.name === "editor") {
    const drive = route.name === "drive";
    const rs = (data.rows || []).filter(r => drive ? drivesOf(r).includes(k) : edsOf(r).includes(k)).sort(byDate);
    const all = jobsOf(rs), js = listUn ? all.filter(j => j.un) : all;
    n = all.length; un = all.filter(j => j.un).length;
    title = drive ? dName(k) : k; ico = drive ? ICON.drive : `<span class="hub ed big">${esc(initials(k))}</span>`;
    const eds = drive ? [...new Set(rs.flatMap(edsOf))] : [], drvs = drive ? [] : [...new Set(rs.flatMap(drivesOf))];
    sub = n ? metaRow(`${n} ${n === 1 ? "job" : "jobs"}`, un ? `<b class="red">${un} not backed up</b>` : `<span class="green">all backed up</span>`, spanOf(rs)) : "No jobs yet";
    const who = drive ? (eds.length ? `<span class="muted small">Edited by</span>${eds.map(e => `<a class="fchip" href="#/editor/${encodeURIComponent(e)}">${esc(e)}</a>`).join("")}` : "")
      : (drvs.length ? `<span class="muted small">On</span>${drvs.slice(0, 8).map(d => `<a class="fchip" href="#/drive/${encodeURIComponent(d)}">${esc(dName(d))}</a>`).join("")}` : "");
    tools = `<div class="list-tools">${who}<span class="spacer"></span>${un ? `<button type="button" class="fchip${listUn ? " on" : ""}" id="listUn" aria-pressed="${listUn}"><i class="dot red"></i>Not backed up</button>` : ""}<button type="button" class="fchip" id="listCopy" data-title="${esc(title)}"><svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>Copy list</button></div>`;
    // a drive: by month (one drive is about one year); a person: by year
    const keyOf = drive ? monthOf : (j => String(j.year || "No year"));
    const groups = []; js.forEach(j => { const g = keyOf(j.main), last = groups[groups.length - 1]; if (last && last[0] === g) last[1].push(j); else groups.push([g, [j]]); });
    const num = numbers();
    html = groups.map(([g, l]) => `<section class="bk-group"><h3 class="bk-gh">${esc(g)}<span>${l.length} ${l.length === 1 ? "job" : "jobs"}</span></h3><div class="bk-rows">${l.map((j, i) => jobCard(j, i, { num, hide: route.name })).join("")}</div></section>`).join("")
      || `<p class="muted">${listUn ? "Everything here is backed up." : "Nothing here yet."}</p>`;
    drawList.copy = () => listText(title + (spanOf(rs) ? " (" + spanOf(rs) + ")" : ""), all);
  } else if (route.name === "unbacked") {
    const js = jobsOf((data.rows || []).slice().sort(byDate)).filter(j => j.un), ys = [...new Set(js.map(j => String(j.main.year || "")))].sort().reverse();   // every year, newest first
    title = "Not backed up"; ico = ICON.unbacked;
    sub = js.length ? `${js.length} in ${ys.length > 1 ? ys.length + " years" : ys[0] || "all"}. A job turns green once its Video and Photo are both backed up.` : "Everything is backed up.";
    const num = numbers(), rowsHtml = l => `<div class="bk-rows">${l.map((j, i) => jobCard(j, i, { num })).join("")}</div>`;
    html = !js.length ? "" : ys.length < 2 ? rowsHtml(js) : ys.map(y => { const l = js.filter(j => String(j.main.year || "") === y); return `<section class="bk-group"><h3 class="bk-gh">${esc(y || "No year")}<span>${l.length} ${l.length === 1 ? "job" : "jobs"}</span></h3>${rowsHtml(l)}</section>`; }).join("");
  } else if (route.name === "drives") {
    // every year, newest first: a jump strip on top, then each year's drives as cards
    const ys = bkYears().filter(y => rowsOf(y).length); title = "Drives"; ico = ICON.drives;
    let total = 0;
    html = ys.map(y => {
      const ds = drivesIn(y); total += ds.length;
      const none = jobsOf(rowsOf(y).filter(r => !drivesOf(r).length)), nu = none.filter(j => j.un).length, un = jobsOf(rowsOf(y)).filter(j => j.un).length;
      return `<section class="bk-group dv-year" id="dy-${y}"><h3 class="bk-gh"><i class="yr">${y.slice(0, 2)}<em>${y.slice(2)}</em></i><span>${ds.length} ${ds.length === 1 ? "drive" : "drives"}</span>${un ? `<span><b class="red">${un} not backed up</b></span>` : ""}</h3>
        <div class="hub-list">${ds.map((d, i) => driveCard(d, y, i)).join("")}${none.length ? `<a class="row hubrow" href="#/backup"><span class="hub drive none"></span><span class="r-name">No drive<small>${none.length} ${none.length === 1 ? "job" : "jobs"} without a drive yet</small></span><span class="r-links">${nu ? `<em class="red">${nu} not backed up</em>` : `<em>All backed up</em>`}</span></a>` : ""}</div></section>`;
    }).join("");
    sub = `${total} drives, ${ys[ys.length - 1] || ""}–${ys[0] || ""}. Open one to see its jobs.`;
    tools = ys.length > 1 ? `<div class="list-tools dv-years">${ys.map(y => `<button type="button" class="fchip" data-dy="${y}">${y}${jobsOf(rowsOf(y)).some(j => j.un) ? '<i class="dot red"></i>' : ""}</button>`).join("")}</div>` : "";
  }
  $("listTitle").textContent = title; $("listSub").innerHTML = sub; $("listIco").innerHTML = ico;
  setBar(n, un);
  setHTML($("listTools"), tools);
  setHTML($("listRows"), html || `<p class="muted">Nothing here yet.</p>`);
}
// a drive in the Drives list: its jobs, how far it's backed up, the months it covers, who edited
function driveCard(d, y, i) {
  const rs = rowsOf(y).filter(r => drivesOf(r).includes(d.name)), js = jobsOf(rs), u = js.filter(j => j.un).length, eds = [...new Set(rs.flatMap(edsOf))];
  const pct = js.length ? Math.round(100 * (js.length - u) / js.length) : 100;
  return `<a class="drive-card${u ? " has-un" : ""}" style="--i:${i || 0}" href="#/drive/${encodeURIComponent(d.name)}"><span class="hub drive"></span>
    <span class="dc-main"><b>${esc(dName(d.name))}</b><small>${metaRow(`${js.length} ${js.length === 1 ? "job" : "jobs"}`, esc(spanOf(rs) || ""), esc(eds.join(", ")))}</small>
    <span class="dc-bar" aria-hidden="true"><i style="width:${pct}%"></i></span></span>
    <span class="dc-st">${u ? `<em class="red">${u}</em><small>not backed up</small>` : `<em class="green">✓</em><small>all backed up</small>`}</span></a>`;
}
$("v-list").addEventListener("click", e => {
  if (e.target.closest("#listUn")) { listUn = !listUn; buzz(); drawList(); return; }
  const dy = e.target.closest("[data-dy]"); if (dy) { const sec = $("dy-" + dy.dataset.dy); if (sec) sec.scrollIntoView({ behavior: STILL ? "auto" : "smooth", block: "start" }); return; }
  const c = e.target.closest("#listCopy");
  if (c && drawList.copy) { const t = drawList.copy(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("List copied. Paste it on the drive's label or in a message."), () => toast("Couldn't copy here.")); buzz(); }
});
document.addEventListener("click", e => {   // a whole job row opens the job; its own links still go where they point
  if (e.target.closest(".bk-det")) return;
  const k = e.target.closest(".bk-row[data-job]");
  if (k) { if (!e.target.closest("a, button:not(.bk-more)")) bkToggle(k); return; }
});

// ---------------------------------------------------------------- job page: everything about one job, and what it links to
function drawJob() {
  const r = (data.rows || []).find(x => x.id === route.key), v = $("v-job");
  if (!r) { v.innerHTML = `<div class="page-head"><div><h1>Job not found</h1><p class="muted">It may have been deleted. <a href="#/home">Back to Home</a></p></div></div>`; return; }
  const un = unbacked(r), tw = twinOf(r), drives = drivesOf(r);
  const fact = (k, val) => val ? `<dt>${k}</dt><dd>${val}</dd>` : "";
  const sameDrive = (data.rows || []).filter(x => x.id !== r.id && (!tw || x.id !== tw.id) && drivesOf(x).some(d => drives.includes(d))).sort(byDate).slice(0, 16);
  const eds = edsOf(r), sameEd = eds.length ? (data.rows || []).filter(x => x.id !== r.id && (!tw || x.id !== tw.id) && edsOf(x).some(e => eds.includes(e)) && String(x.year) === String(r.year)).sort(byDate).slice(0, 8) : [];
  const safeUrl = u => /^https?:\/\//i.test(String(u || "")) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>` : esc(u);
  const w = whenOf(r);
  const daysHtml = w.parts.length > 1 ? `<ol class="dx-days">${w.parts.map((p, k) => `<li><span class="dt-n">${ROMAN(k + 1)}.</span><span>${esc(fmtPart(p)) || "–"}</span></li>`).join("")}</ol>` : "";
  v.innerHTML = `<div class="page-head"><span class="page-ico"><span class="hub ${un ? "red" : "green"} big"></span></span><div><h1>${esc(r.name)}</h1>
      <p class="muted">${esc(sectionOf(r))}, ${esc(r.year)}. <span class="${un ? "red" : "green"}">${un ? "Not backed up" : "Backed up"}</span></p></div></div>
    <dl class="facts">
      ${daysHtml ? fact("Days", daysHtml) : fact("Date", esc(fmtShort(r.date)))}
      ${fact("Drive", drives.map(d => `<a href="#/drive/${encodeURIComponent(d)}">${esc(dName(d))}</a>`).join(", ") || "—")}
      ${fact("Editor", eds.map(e => `<a href="#/editor/${encodeURIComponent(e)}">${esc(e)}</a>`).join(", ") || "—")}
      ${fact("Backed up", selfUnbacked(r) ? "Not yet" : esc([r.backedUp && r.backedUp !== true ? r.backedUp : "", r.backupDate ? fmtShort(r.backupDate) : ""].filter(Boolean).join(", ") || "Yes"))}
      ${tw ? fact(kindLabel(tw), `<a href="#/job/${encodeURIComponent(tw.id)}">${esc(tw.name)} · ${kindLabel(tw)}</a> <span class="${selfUnbacked(tw) ? "red" : "green"}">${selfUnbacked(tw) ? "not backed up" : "backed up"}</span>`) : ""}
      ${fact("Notes", r.notes ? esc(r.notes) : "")}
      ${fact("Link", r.link ? safeUrl(r.link) : "")}
    </dl>
    <div class="actions" style="justify-content:flex-start"><button type="button" class="btn" data-job-edit="${esc(r.id)}">${un ? "Edit or mark backed up" : "Edit job"}</button></div>
    ${sameDrive.length ? `<h3 class="grp">Also on ${esc(drives.map(dName).join(", "))}</h3><div class="bk-rows">${jobsOf(sameDrive).slice(0, 6).map((j, i) => jobCard(j, i, { hide: "drive" })).join("")}</div>` : ""}
    ${sameEd.length ? `<h3 class="grp">Also edited by ${esc(eds.join(" or "))} in ${esc(r.year)}</h3><div class="bk-rows">${jobsOf(sameEd).slice(0, 6).map((j, i) => jobCard(j, i, { hide: "editor" })).join("")}</div>` : ""}`;
}

// ---------------------------------------------------------------- calendar
// Month on the left, the chosen day on the right (phone: one above the other). Each shoot links to its crew, its job
// (once there is one) and that job's drive. Drag a shoot to another day to move it; Undo puts it back.
let calY = new Date().getFullYear(), calM = new Date().getMonth(), selDay = ymd(new Date());
const TYPE = { video: "Video", photo: "Photo", both: "Video + Photo" };
function calGo(dir) { calM += dir; if (calM < 0) { calM = 11; calY--; } if (calM > 11) { calM = 0; calY++; } buzz(); drawCal(dir); }
$("calPrev").addEventListener("click", () => calGo(-1));
$("calNext").addEventListener("click", () => calGo(1));
$("calToday").addEventListener("click", () => { const t = new Date(); const dir = Math.sign((t.getFullYear() - calY) * 12 + t.getMonth() - calM); calY = t.getFullYear(); calM = t.getMonth(); selDay = ymd(t); buzz(); drawCal(dir); });
function byDay() { const m = {}; shoots.forEach(s => datesOf(s).forEach(d => (m[d] = m[d] || []).push(s))); return m; }
// the job a shoot became: its jobId, or a job with the same name on one of its days (the Video row first)
function jobOfShoot(s) {
  const rows = data.rows || [];
  if (s.jobId) { const r = rows.find(x => x.id === s.jobId); if (r) return r; }
  const n = normName(s.name), ds = datesOf(s); if (!n) return null;
  const hit = rows.filter(r => normName(r.name) === n && ds.includes(String(r.date || "").slice(0, 10)));
  return hit.find(r => !isPhotoSec(sectionOf(r))) || hit[0] || null;
}
const isPast = s => { const ds = datesOf(s).sort(); return ds.length && ds[ds.length - 1] < ymd(new Date()); };
function drawCal(dir) {
  $("calTitle").textContent = `${MON[calM]} ${calY}`;
  const map = byDay(), today = ymd(new Date()), first = new Date(calY, calM, 1), start = new Date(first);
  start.setDate(1 - (first.getDay() + 6) % 7);
  let html = WD.map(w => `<div class="wd">${w}</div>`).join("");
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (i === 35 && d.getMonth() !== calM) break;
    const k = ymd(d), list = (map[k] || []).slice().sort((a, b) => datesOf(a)[0] < datesOf(b)[0] ? -1 : 1);
    const cls = ["c", d.getMonth() === calM ? "in" : "", k === today ? "today" : "", k === selDay ? "sel" : "", k < today ? "past" : ""].join(" ");
    const evs = list.slice(0, 3).map(s => { const ds = datesOf(s).sort(), at = ds.indexOf(k);
      const span = ds.length > 1 ? (at === 0 ? " first" : at === ds.length - 1 ? " last" : " mid") : "";
      return `<span class="ev t-${esc(s.type || "both")}${span}${jobOfShoot(s) ? " done" : ""}" data-sid="${esc(s.id)}" title="${esc(s.name)}">${esc(s.name)}</span>`; }).join("");
    html += `<div class="c ${cls}" role="button" tabindex="0" data-d="${k}" aria-label="${esc(fmtDay(k))}${list.length ? ", " + list.length + (list.length === 1 ? " shoot" : " shoots") : ""}"><span class="n">${d.getDate()}</span><span class="evs">${evs}${list.length > 3 ? `<span class="more">+${list.length - 3}</span>` : ""}</span></div>`;
  }
  const el = $("cal"); setHTML(el, html);
  if (dir && !STILL) el.animate([{ opacity: 0, transform: `translateX(${dir * 28}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" });
  drawDay();
}
function pickDay(k) {
  if (k === selDay) return;
  selDay = k; buzz();
  document.querySelectorAll("#cal .c.sel").forEach(c => c.classList.remove("sel"));
  const c = document.querySelector(`#cal .c[data-d="${k}"]`); if (c) c.classList.add("sel"); else { const d = parseYmd(k); calY = d.getFullYear(); calM = d.getMonth(); drawCal(); return; }
  drawDay(true);
  if (window.innerWidth < 900) $("day").scrollIntoView({ behavior: STILL ? "auto" : "smooth", block: "nearest" });
}
$("cal").addEventListener("click", e => { if (calDrag.moved) return; const b = e.target.closest("[data-d]"); if (b) pickDay(b.dataset.d); });
$("cal").addEventListener("keydown", e => { const b = e.target.closest("[data-d]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickDay(b.dataset.d); } });
function dayRange(ds) {
  if (ds.length < 2) return "";
  const a = parseYmd(ds[0]), b = parseYmd(ds[ds.length - 1]); if (!a || !b) return "";
  return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MON[b.getMonth()]}` : `${fmtShort(ds[0])} – ${fmtShort(ds[ds.length - 1])}`;
}
function drawDay(anim) {
  const list = byDay()[selDay] || [], d = parseYmd(selDay), today = ymd(new Date());
  const ed = n => `<a href="#/editor/${encodeURIComponent(n)}">${esc(n)}</a>`;
  const card = s => {
    const ds = datesOf(s).sort(), job = jobOfShoot(s), crew = crewOf(s);
    let jobLine;
    if (job) jobLine = `<p class="sh-job"><i class="dot ${unbacked(job) ? "red" : "green"}"></i><a href="#/job/${encodeURIComponent(job.id)}">Job</a> on ${drivesOf(job).map(x => `<a href="#/drive/${encodeURIComponent(x)}">${esc(x)}</a>`).join(", ") || "no drive yet"}, ${unbacked(job) ? '<span class="red">not backed up</span>' : "backed up"}.</p>`;
    else if (isPast(s)) jobLine = `<button type="button" class="btn sm" data-job="${esc(s.id)}">Make it a job</button>`;
    else jobLine = `<p class="muted small">Becomes a job after the shoot.</p>`;
    return `<article class="sh t-${esc(s.type || "both")}" data-id="${esc(s.id)}">
      <div class="sh-top"><b>${esc(s.name)}</b><button type="button" class="ibtn sm" data-edit="${esc(s.id)}" aria-label="Edit ${esc(s.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button></div>
      <p class="sh-meta">${timeOf(s) ? `<span class="sh-time">${esc(timeOf(s))}</span> · ` : ""}${esc(TYPE[s.type] || "")}${s.location ? `, ${esc(s.location)}` : ""}${ds.length > 1 ? `, ${esc(dayRange(ds))}` : ""}</p>
      <p class="sh-crew">${crew.length ? crew.map(n => `<span class="hub ed">${esc(initials(n))}</span>${ed(n)}`).join(" ") : '<span class="muted">No crew yet</span>'}</p>
      ${notesOf(s) ? `<p class="sh-notes">${esc(notesOf(s))}</p>` : ""}
      ${jobLine}</article>`;
  };
  const rel = selDay === today ? "Today" : d && Math.round((d - parseYmd(today)) / 864e5) === 1 ? "Tomorrow" : d && Math.round((d - parseYmd(today)) / 864e5) === -1 ? "Yesterday" : "";
  $("day").innerHTML = `<div class="day-h"><span class="day-wd">${d ? WD[(d.getDay() + 6) % 7] : ""}${rel ? `, ${rel}` : ""}</span><span class="day-n">${d ? d.getDate() + " " + MON[d.getMonth()] : esc(selDay)}</span></div>`
    + (list.length ? `<div class="sh-list">${list.map(card).join("")}</div>` : `<p class="muted day-empty">No shoot on this day.</p>`)
    + `<button type="button" class="btn ghost" id="dayAdd">+ Shoot on this day</button>`;
  if (anim && !STILL) $("day").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" });
}
$("day").addEventListener("click", e => {
  const ed = e.target.closest("[data-edit]"); if (ed) return openShoot(shoots.find(x => x.id === ed.dataset.edit));
  const mk = e.target.closest("[data-job]"); if (mk) return makeJob(shoots.find(x => x.id === mk.dataset.job));
  if (e.target.id === "dayAdd") return openShoot({ dates: selDay });
  const card = e.target.closest(".sh"); if (card && !e.target.closest("a, button")) openShoot(shoots.find(x => x.id === card.dataset.id));
});
$("newShoot").addEventListener("click", () => openShoot({ dates: selDay }));

// drag a shoot to another day: mouse right away, touch after a short hold
const calDrag = { s: null, moved: false };
(() => {
  const cal = $("cal"); let st = null, ghost = null, hold = 0, over = null;
  const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest("#cal .c[data-d]") : null; };
  const begin = e => {
    const s = shoots.find(x => x.id === st.sid); if (!s) { st = null; return; }
    calDrag.s = s; calDrag.moved = true; buzz();
    ghost = document.createElement("div"); ghost.className = "ev-ghost t-" + (s.type || "both"); ghost.textContent = s.name; document.body.appendChild(ghost);
    document.body.classList.add("cal-dragging"); try { cal.setPointerCapture(e.pointerId); } catch (x) {}
    move(e);
  };
  const move = e => { if (!ghost) return; ghost.style.transform = `translate(${e.clientX + 10}px, ${e.clientY - 14}px)`;
    const c = cellAt(e.clientX, e.clientY); if (c !== over) { over && over.classList.remove("drop"); over = c; over && over.classList.add("drop"); } };
  cal.addEventListener("pointerdown", e => {
    const ev = e.target.closest(".ev[data-sid]"); if (!ev || e.button) return;
    const c = ev.closest("[data-d]"); st = { sid: ev.dataset.sid, from: c.dataset.d, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== "mouse" };
    calDrag.moved = false;
    if (st.touch) { clearTimeout(hold); hold = setTimeout(() => { if (st) begin(e); }, 320); }
  });
  cal.addEventListener("pointermove", e => {
    if (!st || e.pointerId !== st.id) return;
    if (e.pointerType === "mouse" && !(e.buttons & 1)) { cancel(); return; }   // the button came up outside the calendar
    if (ghost) { e.preventDefault(); move(e); return; }
    if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 6) { if (st.touch) { clearTimeout(hold); st = null; } else begin(e); }
  });
  cal.addEventListener("touchmove", e => { if (ghost) e.preventDefault(); }, { passive: false });
  const cancel = () => { clearTimeout(hold); st = null; calDrag.s = null; calDrag.moved = false; if (ghost) { ghost.remove(); ghost = null; } document.body.classList.remove("cal-dragging"); over && over.classList.remove("drop"); over = null; };
  addEventListener("pointerup", e => { if (st && e.pointerId === st.id && !cal.contains(e.target)) cancel(); });
  const end = e => {
    clearTimeout(hold); if (!st || e.pointerId !== st.id) return;
    const was = st; st = null; if (!ghost) return;
    const to = over && e.type === "pointerup" ? over.dataset.d : null, cell = over, g = ghost; ghost = null;
    document.body.classList.remove("cal-dragging"); over && over.classList.remove("drop"); over = null;
    if (to && to !== was.from && !STILL) {   // it snaps into the day, and the day takes it with a bounce
      const r = cell.getBoundingClientRect(), gr = g.getBoundingClientRect();
      g.animate([{ transform: g.style.transform, opacity: 1 }, { transform: `translate(${r.left + r.width / 2 - gr.width * .3}px, ${r.top + r.height / 2 - gr.height * .3}px) scale(.6)`, opacity: 0 }], { duration: 170, easing: "cubic-bezier(.5, 0, .2, 1)" }).onfinish = () => g.remove();
      cell.animate([{ transform: "scale(1)" }, { transform: "scale(.9)", offset: .25 }, { transform: "scale(1.06)", offset: .6 }, { transform: "scale(1)" }], { duration: 420, delay: 120, easing: "cubic-bezier(.3, 1.5, .5, 1)" });
      fx("drag");
    } else g.remove();
    const s = calDrag.s; calDrag.s = null; setTimeout(() => { calDrag.moved = false; }, 0);
    if (to && to !== was.from) moveShoot(s, Math.round((parseYmd(to) - parseYmd(was.from)) / 864e5));
  };
  cal.addEventListener("pointerup", end); cal.addEventListener("pointercancel", end);
})();
async function moveShoot(s, days, undo) {
  const old = { ...s }, shift = k => { const d = parseYmd(k); d.setDate(d.getDate() + days); return ymd(d); };
  const next = { ...s, dates: datesOf(s).map(shift).join(","), updatedBy: session.name, updatedAt: new Date().toISOString() };
  const i = shoots.findIndex(x => x.id === s.id); if (i < 0) { toast("That shoot is gone"); return; }
  shoots[i] = next;
  selDay = datesOf(next)[0]; drawAll();
  if (await enqueueWrite([{ fn: "saveShoot", args: ["", next] }], { shoots: [old] }, "Shoot didn't move", next.name)) {
    buzz(); if (undo) toast("Moved back"); else toast(`Moved to ${fmtDay(datesOf(next)[0])}`, "Undo", () => { const now = shoots.find(x => x.id === next.id); if (now && datesOf(now).join() === datesOf(next).join()) moveShoot(now, -days, true); else toast(now ? "Its day was changed again since, so it stays there" : "That shoot is gone"); });
    act($("mSvg"), "land", 450);
  } else mood("huh");
}
// a shoot that is over becomes a job in Backup: the add form opens with its name, days and Video / Photo filled in
function makeJob(s) {
  if (!s) return;
  newJob({ name: s.name, dates: datesOf(s).sort(), type: s.type || "both" });
}

// ---------------------------------------------------------------- Backup (read only for now)
// The same jobs, counts and rules as the Backup page (Video and Photo are two rows; a job is green only when both are
// backed up; the red number counts rows), drawn in the Workspace's own look. Each job shows once, with its Video and
// Photo status side by side. Writing still happens in Classic Backup, one tap away.
const SECTIONS = ["Event", "Event · Photo", "Corporate", "Corporate · Photo", "Commercial", "Wedding"];
const ROMAN = n => { const t = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]; let o = ""; for (const [v, c] of t) while (n >= v) { o += c; n -= v; } return o; };
let bk = { year: null, cat: null, drive: null, un: false, scope: "all", all: false };
try { bk.desc = localStorage.getItem("bkDesc") === "1"; } catch (e) {}
// "16 Oct", "3–5 Oct", "30 Sep – 2 Oct"; the year only when it isn't this year (Backup's rule)
function fmtDates(list) {
  const cur = new Date().getFullYear(), P = s => { const d = parseYmd(String(s).slice(0, 10)); return d && { y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), t: Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) }; };
  const ds = [...new Set(list.map(s => String(s).slice(0, 10)).filter(s => parseYmd(s)))].sort().map(P);
  if (!ds.length) return "";
  const runs = [];
  for (const p of ds) { const l = runs[runs.length - 1]; if (l && p.t - l.b.t === 864e5) l.b = p; else runs.push({ a: p, b: p }); }
  const gs = [];
  for (const { a, b } of runs) {
    if (a.y === b.y && a.m === b.m) { const t = a.d === b.d ? `${a.d}` : `${a.d}–${b.d}`, g = gs[gs.length - 1]; if (g && !g.span && g.y === a.y && g.m === a.m) g.days.push(t); else gs.push({ y: a.y, m: a.m, days: [t] }); }
    else gs.push({ span: true, a, b, y: b.y });
  }
  return gs.map((g, i) => { const showY = g.y !== cur && !(gs[i + 1] && gs[i + 1].y === g.y);
    return g.span ? `${g.a.d} ${MON[g.a.m]}${g.a.y !== g.b.y ? " " + g.a.y : ""} – ${g.b.d} ${MON[g.b.m]}${showY ? " " + g.y : ""}` : `${g.days.join(", ")} ${MON[g.m]}${showY ? " " + g.y : ""}`; }).join(", ");
}
// a job's name may carry its days: "CNY Performance / 1. 12/1/2025 / 2. Ipoh" (Backup's format)
const MONS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
function dmyToIso(s) {
  s = String(s).trim();
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(s);
  const mi = m ? MONS.indexOf(m[2].slice(0, 3).toLowerCase()) : -1;
  return mi >= 0 ? `${m[3]}-${String(mi + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
}
const isoToDmy = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? `${+m[3]}/${+m[2]}/${m[1]}` : (s || ""); };
const isoToDmyPad = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? `${m[3]}/${m[2]}/${m[1]}` : (s || ""); };
function parseDmyInput(s) {
  s = String(s || "").trim();
  let m = /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2}|\d{4})$/.exec(s);
  if (!m) m = /^(\d{2})(\d{2})(\d{4})$/.exec(s);
  if (!m) return "";
  let day = +m[1], mo = +m[2], y = +m[3];
  if (m[3].length === 2) y += 2000;
  const d = new Date(y, mo - 1, day);
  if (y < 1900 || y > 2100 || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== day) return "";
  return `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
// never rewrites a date that is being typed: "10/12/20" turned into 10/12/2020 before the 26, and deleting made the year jump
function syncDmy(nat) {
  const t = nat && nat._dmy; if (!t) return;
  if (document.activeElement === t && nat.value && parseDmyInput(t.value) === nat.value) return;
  t.value = isoToDmyPad(nat.value);
}
function enhanceDates(root) {
  (root || document).querySelectorAll('input[type="date"]:not(.dmy-nat)').forEach(nat => {
    const wrap = document.createElement("span"); wrap.className = "dmy-wrap";
    const txt = document.createElement("input"); txt.type = "text"; txt.className = "dmy-in";
    txt.inputMode = "numeric"; txt.placeholder = "DD/MM/YYYY"; txt.maxLength = 10; txt.autocomplete = "off";
    if (nat.getAttribute("aria-label")) txt.setAttribute("aria-label", nat.getAttribute("aria-label"));
    const cal = document.createElement("span"); cal.className = "dmy-cal"; cal.setAttribute("aria-hidden", "true");
    cal.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
    nat.parentNode.insertBefore(wrap, nat);
    nat.classList.add("dmy-nat"); nat.tabIndex = -1;
    cal.appendChild(nat); wrap.append(txt, cal);
    nat._dmy = txt; txt.value = isoToDmyPad(nat.value);
    nat.addEventListener("change", () => syncDmy(nat));
    const set = iso => { if (iso !== nat.value) { nat.value = iso; nat.dispatchEvent(new Event("input", { bubbles: true })); nat.dispatchEvent(new Event("change", { bubbles: true })); } };
    // while typing, only a finished date counts (a year of 4 digits); "26" for 2026 is read when you leave the box or press Enter
    txt.addEventListener("input", () => {
      const v = txt.value.trim(), iso = parseDmyInput(v);
      if (!v) set(""); else if (iso && /\d{4}$/.test(v)) set(iso);
    });
    const done = () => { const v = txt.value.trim(), iso = parseDmyInput(v); if (!v || iso) set(iso); txt.value = isoToDmyPad(nat.value); };
    txt.addEventListener("blur", done);
    txt.addEventListener("keydown", e => { if (e.key === "Enter") done(); });
  });
}
const numVal = v => { if (v == null || v === "") return null; const n = Number(v); return isFinite(n) ? n : null; };
function partsOf(r) {
  let p = r && r.parts;
  if (typeof p === "string" && p.trim().startsWith("[")) { try { p = JSON.parse(p); } catch (e) { p = null; } }
  return Array.isArray(p) ? p.filter(x => x && typeof x === "object") : null;
}
const fmtPart = p => [p && p.label ? String(p.label).trim() : "", p && p.date ? fmtDates([p.date]) : ""].filter(Boolean).join(" - ");
let splitCache = new WeakMap(), whenCache = new WeakMap(), matchCache = new WeakMap();
function splitJob(r) {
  if (r && typeof r === "object") { const c = splitCache.get(r); if (c) return c; }
  const ps = partsOf(r);
  let out;
  if (ps && ps.length) out = { title: r.name, parts: ps };
  else {
    const segs = String((r && r.name) || "").split(" / ");
    if (segs.length < 2) out = { title: r && r.name, parts: [] };
    else {
      let items = segs.slice(1).map(x => x.replace(/^\s*\d+\.\s*/, "").trim()).filter(Boolean);
      if (items.length === 1 && items[0].split(/\s*,\s*/).every(dmyToIso)) items = items[0].split(/\s*,\s*/);
      out = { title: segs[0], parts: items.map(x => dmyToIso(x) ? { date: dmyToIso(x), label: "" } : { date: "", label: x }) };
    }
  }
  if (r && typeof r === "object") splitCache.set(r, out);
  return out;
}
function whenOf(r) {
  if (r && typeof r === "object") { const c = whenCache.get(r); if (c) return c; }
  const parts = splitJob(r).parts, isos = parts.map(p => p.date).filter(Boolean);
  const labels = [...new Set(parts.map(p => p.label).filter(Boolean))];
  const out = { when: isos.length ? fmtDates(isos) : (r.date ? fmtDates([r.date]) || String(r.date) : ""), parts, place: parts.length > 1 && labels.length > 1 ? "" : labels[0] || "" };
  if (r && typeof r === "object") whenCache.set(r, out);
  return out;
}
// one entry per job: its Video row and its Photo row
// (only a Video row and a Photo row with the same name pair up; names with no letters or numbers, and a second row of the same
// section, stay jobs of their own)
function jobsOf(list) {
  const m = new Map(), out = [];
  list.forEach(r => {
    const slot = isPhotoSec(sectionOf(r)) ? "photo" : "video", n = normName(r.name);
    const tw = twinOf(r), mate = tw && out.find(x => x.rows.includes(tw)); if (mate && !mate[slot]) { mate[slot] = r; mate.rows.push(r); return; }
    const k = n ? r.year + "|" + baseOf(sectionOf(r)) + "|" + n : "id|" + r.id;
    const es = m.get(k) || m.set(k, []).get(k);
    let e = tw ? null : es.find(x => !x[slot] && !x.rows.some(twinOf)); if (!e) { e = { rows: [] }; es.push(e); out.push(e); }
    e[slot] = r; e.rows.push(r);
  });
  return out.map(e => ({ ...e, main: e.video || e.photo, un: e.rows.some(unbacked) }));
}
// the Sheet's order, as Backup sorts it: numbered rows by section and position, the rest by date, then when they were added
const sortKey = r => r.date || (r.year ? r.year + "-00" : "");
function byExcelNo(a, b) {
  const an = numVal(a.no), bn = numVal(b.no), ax = an != null, bx = bn != null;
  if (ax !== bx) return ax ? -1 : 1;
  if (ax) return (numVal(a.sec) || 0) - (numVal(b.sec) || 0) || (numVal(a.ord) ?? an) - (numVal(b.ord) ?? bn);
  return String(sortKey(a)).localeCompare(String(sortKey(b))) || String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
}
let sortedFor = null, sortedRows = [], cachedNums = null;
function bkRows() { if (sortedFor !== data.rows) { sortedFor = data.rows; cachedNums = null; sortedRows = (data.rows || []).slice().sort(byExcelNo); } return sortedRows; }
function numbers() {   // No. within year + category, in the Sheet's order (as Backup numbers them)
  bkRows();
  if (cachedNums) return cachedNums;
  const n = new Map(), seen = {};
  sortedRows.forEach(r => { const k = r.year + "|" + sectionOf(r); seen[k] = (seen[k] || 0) + 1; n.set(r.id, seen[k]); });
  return (cachedNums = n);
}
const bkYears = () => [...new Set([String(new Date().getFullYear()), ...(data.rows || []).map(r => String(r.year || ""))].filter(Boolean))].sort().reverse();
// the Backup page's own tabs: one per section (Event, Event · Photo, Corporate …), each with its own numbers
function secsIn(list) {
  const pos = {};
  list.forEach(r => { const s = sectionOf(r), sec = r.sec != null && r.sec !== "" && isFinite(+r.sec) ? +r.sec : null, k = sec ?? 99 + (SECTIONS.indexOf(s) + 1 || 50); if (!(s in pos) || k < pos[s]) pos[s] = k; });
  return Object.keys(pos).sort((a, b) => pos[a] - pos[b] || a.localeCompare(b));
}
// one card per row of a section; its badges still show both halves (Video and its Photo twin)
const secJobs = rs => rs.map(r => { const tw = twinOf(r), p = isPhotoSec(sectionOf(r)); return { video: p ? tw : r, photo: p ? r : tw, rows: tw ? [r, tw] : [r], main: r, un: unbacked(r) }; });
const bkTerms = () => $("bkQ").value.trim().toLowerCase().split(/\s+/).filter(Boolean);
function matchStr(r) {
  let s = matchCache.get(r);
  if (s == null) {
    s = [r.date, r.year, r.name, splitJob(r).parts.map(p => [p.date, p.date ? isoToDmy(p.date) : "", fmtPart(p), p.label].filter(Boolean).join(" ")).join(" "), r.drive, r.backupDate, r.editor, r.notes, sectionOf(r)].join(" ").toLowerCase();
    matchCache.set(r, s);
  }
  return s;
}
const bkMatch = (r, ts) => { const s = matchStr(r); return ts.every(t => s.includes(t)); };
function hl(text, ts) {
  let h = esc(text); if (!ts.length) return h;
  const re = new RegExp("(" + ts.map(t => esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return h.split(/(&[#\w]+;)/).map(p => p.startsWith("&") ? p : p.replace(re, "<mark>$1</mark>")).join("");
}
// one job (its Video and Photo rows) as Backup draws it; used by Backup, a drive, a person and a job's neighbours
function jobCard(j, i, o) {
  o = o || {}; const ts = o.ts || [], num = o.num || numbers();
  const r = j.main, w = whenOf(r), t = splitJob(r).title, no = num.get(r.id);
    const st = k => j[k] ? `<span class="mt ${selfUnbacked(j[k]) ? "no" : "ok"}" title="${k === "video" ? "Video" : "Photo"}: ${selfUnbacked(j[k]) ? "not backed up" : "backed up" + (j[k].backupDate ? " " + esc(fmtDates([j[k].backupDate])) : "")}">${k === "video" ? "Video" : "Photo"}</span>` : "";
    const drives = [...new Set(j.rows.flatMap(drivesOf))];
    const deskMeta = [w.place && hl(w.place, ts), r.notes && `<span class="bk-notes">${hl(r.notes, ts)}</span>`].filter(Boolean);
    const meta = [w.when && `<span class="bk-when-m">${hl(w.when, ts)}</span>`, ...deskMeta].filter(Boolean).map(x => `<span class="mr">${x}</span>`).join("");
    const open = bkOpen.has(r.id);
    const links = w.parts.length > 1 ? "" : jobLinks(j).map(l => linkA(l, "bk-link")).join("");
    const act = j.un ? `<button type="button" class="btn sm bk-fix" data-job-edit="${esc(r.id)}">Back up</button>` : "";
    const drv = o.hide === "drive" ? "" : (drives.map(d => `<a href="#/drive/${encodeURIComponent(d)}">${hl(dName(d), ts)}</a>`).join("") || '<span class="muted small">No drive</span>');
    return `<div class="bk-row${j.un ? " un" : ""}${open ? " open" : ""}${o.hide === "drive" ? " no-drv" : ""}" data-job="${esc(r.id)}" tabindex="0" aria-expanded="${open}" style="--i:${Math.min(i, 14)}">
      <span class="bk-no">${no ? String(no).padStart(2, "0") : ""}</span>
      <span class="bk-main"><b>${hl(t, ts)}</b>${meta ? `<small${deskMeta.length ? "" : ' class="m-only"'}>${meta}</small>` : ""}</span>
      <span class="bk-when">${hl(w.when, ts)}</span>
      <span class="bk-media">${st("video")}${st("photo")}</span>
      <span class="bk-drv"><span class="bk-links">${links}</span><span class="bk-act">${act}</span>${o.hide === "drive" ? "" : `<span class="bk-d">${drv}</span>`}</span>
      <button type="button" class="bk-more" aria-label="Details"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      ${open ? `<div class="bk-det"><div class="bk-det-in">${bkDetail(r.id)}</div></div>` : ""}
    </div>`;
  }
// tap a job (or its arrow) and it opens in place, as on the Backup page: days, what's backed up where, who, notes, links, history
const bkOpen = new Set();
function relAt(at) {
  const d = new Date(at); if (isNaN(d)) return String(at || "");
  const m = Math.round((Date.now() - d) / 6e4);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 10080 ? `${Math.round(m / 1440)} ${Math.round(m / 1440) === 1 ? "day" : "days"} ago` : fmtShort(String(at).slice(0, 10)) + (d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : "");
}
const LINK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
// a job's links: with several days, link 1 goes with day i., link 2 with ii. …; with one day, the link carries the job's name
function jobLinks(j) {
  const r = j.main, w = whenOf(r), t = splitJob(r).title, many = w.parts.length > 1;
  const us = j.rows.flatMap(x => String(x.link || "").split(/\s*\n\s*/)).map(u => normLink(u) || "").filter(Boolean).filter((u, i, a) => a.indexOf(u) === i);
  return us.map((u, k) => ({ u, tag: us.length > 1 && (!many || k >= w.parts.length) ? String(k + 1) : "", name: many && w.parts[k] ? fmtPart(w.parts[k]) : t }));
}
const linkA = (l, cls) => `<a class="${cls}" href="${esc(l.u)}" target="_blank" rel="noopener" title="${esc(l.name)}: ${esc(l.u)}">${LINK_SVG}${l.tag ? `<span>${esc(l.tag)}</span>` : ""}</a>`;
// a job opened in place, as the Apps Script Backup does it: one quiet line under the name (where, what's backed up,
// what its twin is missing, notes, the last change), its days with their links, and Edit / Back up
// a row's change log: a list, or (straight from the Sheet) the same list as JSON text
function histOf(r) {
  const h = r && r.history; if (Array.isArray(h)) return h;
  if (typeof h === "string" && h.trim().startsWith("[")) { try { const a = JSON.parse(h); return Array.isArray(a) ? a : []; } catch (e) {} }
  return [];
}
function bkDetail(id) {
  const r = (data.rows || []).find(x => x.id === id); if (!r) return "";
  const j = jobsOf([r, twinOf(r)].filter(Boolean))[0], w = whenOf(r), links = jobLinks({ ...j, main: r }), many = w.parts.length > 1;
  const half = (k, x) => !x ? "" : selfUnbacked(x) ? `<span class="dx-no">${k} not backed up</span>` : `<span class="dx-ok">${k} backed up${x.backupDate ? " " + esc(fmtDates([x.backupDate])) : ""}</span>`;
  const notes = [...new Set(j.rows.map(x => x.notes).filter(Boolean))];
  const last = j.rows.flatMap(histOf).filter(h => h && typeof h === "object" && h.at).sort((a, b) => String(a.at).localeCompare(String(b.at))).at(-1);
  const made = j.rows.map(x => x.createdAt).filter(Boolean).sort()[0];
  const line = metaRow(half("Video", j.video), half("Photo", j.photo),
    ...notes.map(n => `<span class="dx-note">${esc(n)}</span>`),
    last ? `<span class="dx-by"><b>${esc(last.by || "Someone")}</b> ${esc((ACT[last.action] || last.action || "").toLowerCase())} <time title="${esc(String(last.at).slice(0, 16).replace("T", " "))}">${esc(relAt(last.at))}</time></span>`
      : made ? `<span class="dx-by">Added ${esc(relAt(made))}</span>` : "");
  const days = many ? `<ol class="dx-days">${w.parts.map((p, k) => `<li><span class="dt-n">${ROMAN(k + 1)}.</span><span>${esc(fmtPart(p)) || "–"}</span>${links[k] ? linkA(links[k], "dt-link") : ""}</li>`).join("")}</ol>` : "";
  const rest = many ? links.slice(w.parts.length) : [];
  return `<div class="dx"><p class="dx-line">${line}<button type="button" class="dx-edit" data-job-edit="${esc(r.id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 8.5l3 3"/></svg>Edit</button></p>${days}${rest.length ? `<div class="dx-acts">${rest.map(l => linkA(l, "dt-link")).join("")}</div>` : ""}</div>`;
}
function bkToggle(row) {
  const id = row.dataset.job, open = !row.classList.contains("open");
  open ? bkOpen.add(id) : bkOpen.delete(id);
  let d = row.querySelector(".bk-det");
  if (open && !d) { d = document.createElement("div"); d.className = "bk-det"; d.innerHTML = `<div class="bk-det-in">${bkDetail(id)}</div>`; row.appendChild(d); void d.offsetWidth; }
  clearTimeout(row._dt);
  row.classList.toggle("open", open); row.setAttribute("aria-expanded", open);
  if (!open && d) row._dt = setTimeout(() => { if (!row.classList.contains("open")) d.remove(); }, STILL ? 0 : 380);   // folds up, then goes
  fx(open ? "open" : "close");
}
// facts side by side, spaced, never strung together with dots
const metaRow = (...xs) => xs.filter(Boolean).map(x => `<span class="mr">${x}</span>`).join("");
// pop-ups are drawers: they push up from the bottom edge and slide back down; drag the top of one down to put it away
function sheetShow(sc) {
  const shut = sc.hidden || sc._closing;   // also one still on its way out
  sc._closing = false; (sc._anims || []).forEach(a => a.cancel()); sc._anims = null; if (shut) backOpen(sc.id, () => (SHEET_CLOSE[sc.id] || (() => sheetHide(sc)))()); sc.hidden = false;
}
function sheetHide(sc) {
  if (sc.hidden || sc._closing) return;
  backShut(sc.id);
  const sh = sc.querySelector(".sheet"); if (STILL || !sh) { sc.hidden = true; return; }
  sc._closing = true;
  if (DESK.matches) {
    sc._anims = [sh.animate(noBlur([{ transform: "none", opacity: 1, filter: "blur(0)" }, { transform: "translateY(10px) scale(.95)", opacity: 0, filter: "blur(6px)" }]), { duration: 240, easing: "cubic-bezier(.4,0,.7,.2)", fill: "forwards" }),
      sc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" })];
  } else {
  const cur = getComputedStyle(sh).transform, from = cur && cur !== "none" ? cur : "none";
  sc._anims = [sh.animate([{ transform: from }, { transform: "translateY(110%)" }], { duration: 280, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards" }),
    sc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: "forwards" })];
  }
  sc._anims[0].onfinish = () => { if (!sc._closing) return; sc._closing = false; sc._anims.forEach(a => a.cancel()); sc._anims = null; sc.hidden = true; };
}
// A pop-up closes on a click on the background behind it. Selecting text with the mouse and letting go outside the dialog also
// gives the background a click (the browser sends it to what the press and the release have in common), and that closed the
// dialog with the edit in it. So a background click only counts when the mouse went down and came up on the background. (1.0.12)
{ let down = null, up = null; const BACK = ".scrim, .v1-keys";
  addEventListener("pointerdown", e => { down = e.target; up = null; }, true);
  addEventListener("pointerup", e => { up = e.target; }, true);
  addEventListener("click", e => { const t = e.target; if (e.detail && t.matches && t.matches(BACK) && (down !== t || up !== t)) { e.stopPropagation(); e.preventDefault(); } }, true); }
// computer: pop-ups are dialogs in the middle (they rise in and sink back); phone: drawers from the bottom edge
const DESK = matchMedia("(min-width: 900px)");
const SHEET_CLOSE = { askScrim: () => askEnd && askEnd(false), jobScrim: () => closeJob(), chkScrim: () => closeChk(), shootScrim: () => closeShoot() };
document.querySelectorAll(".scrim > .sheet").forEach(sh => {
  // push it down and it goes; pull it up and it stretches like rubber and springs back. A finger drags it when the drawer
  // is scrolled to its top (down) or can't scroll further (up); otherwise the finger scrolls its content as usual.
  let y0 = null, dy = 0, t0 = 0, on = false;
  const pull = d => d >= 0 ? `translateY(${d}px)` : `translateY(${-Math.sqrt(-d) * 3.2}px) scaleY(${1 + Math.min(.06, Math.sqrt(-d) / 260)})`;
  const skip = t => t.closest("input, select, textarea, button, a, label, [contenteditable]");
  const start = (y, t) => { if (skip(t) || DESK.matches) return; y0 = y; dy = 0; on = false; t0 = performance.now(); sh.style.transformOrigin = "50% 100%"; };
  const move = (y, e) => { if (y0 == null) return; const d = y - y0;
    if (!on) { const atTop = sh.scrollTop <= 0, atEnd = sh.scrollTop + sh.clientHeight >= sh.scrollHeight - 1;
      if ((d > 6 && atTop) || (d < -6 && atEnd)) { on = true; y0 = y; } else if (Math.abs(d) > 6) { y0 = null; return; } else return; }
    if (e.cancelable) e.preventDefault(); dy = y - y0; sh.style.transform = dy ? pull(dy) : ""; };
  const end = () => { if (y0 == null) return; y0 = null; if (!on) return; on = false; const sc = sh.parentElement, fast = dy > 30 && dy / Math.max(1, performance.now() - t0) > .6;
    if (dy > 90 || fast) { SHEET_CLOSE[sc.id] && SHEET_CLOSE[sc.id](); requestAnimationFrame(() => { sh.style.transform = ""; }); return; }
    if (dy) { const from = pull(dy); sh.style.transform = ""; sh.animate([{ transform: from }, { transform: "none" }], { duration: dy < 0 ? 440 : 340, easing: SNAP }); fx("drag"); } };
  sh.addEventListener("touchstart", e => start(e.touches[0].clientY, e.target), { passive: true });
  sh.addEventListener("touchmove", e => move(e.touches[0].clientY, e), { passive: false });
  sh.addEventListener("touchend", end); sh.addEventListener("touchcancel", end);
  sh.addEventListener("pointerdown", e => { if (e.pointerType !== "touch" && !e.button) { start(e.clientY, e.target); if (y0 != null) sh.setPointerCapture(e.pointerId); } });
  sh.addEventListener("pointermove", e => { if (e.pointerType !== "touch") move(e.clientY, e); });
  sh.addEventListener("pointerup", e => { if (e.pointerType !== "touch") end(); }); sh.addEventListener("pointercancel", e => { if (e.pointerType !== "touch") end(); });
});
// a page drawn again with nothing changed keeps its rows as they are: no rebuild, no restyle of hundreds of rows
function setHTML(el, html) { if (el._html === html && el.isConnected) return false; el.innerHTML = html; el._html = html; return true; }
function drawBackup(first) {
  if (!session) return;
  const rows = bkRows(), ys = bkYears();
  if (!bk.year || !ys.includes(bk.year)) bk.year = ys[0];
  const inYear = rows.filter(r => String(r.year) === bk.year), unRows = inYear.filter(unbacked);
  if (!unRows.length) bk.un = false;
  { const i = ys.indexOf(bk.year), un = y => rows.some(r => String(r.year) === y && unbacked(r));   // ys is newest first: ‹ goes back in time
    $("bkPrev").disabled = i >= ys.length - 1; $("bkNext").disabled = i <= 0;
    $("bkPrev").querySelector(".dot").hidden = !ys.slice(i + 1).some(un); $("bkNext").querySelector(".dot").hidden = !ys.slice(0, Math.max(0, i)).some(un);
    $("bkPrev").title = ys[i + 1] || ""; $("bkNext").title = ys[i - 1] || ""; }
  const yEl = $("bkYear"); if (yEl.textContent !== bk.year) { yEl.innerHTML = `${esc(bk.year.slice(0, 2))}<em>${esc(bk.year.slice(2))}</em>`; if (!first && !STILL) yEl.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" }); }
  $("bkJobs").textContent = inYear.length; $("bkDrives").textContent = new Set(inYear.flatMap(drivesOf)).size; $("bkUnN").textContent = unRows.length;
  $("bkUn").classList.toggle("red", unRows.length > 0); $("bkUn").setAttribute("aria-pressed", bk.un); $("bkUn").disabled = !unRows.length;
  const ts = bkTerms(), searching = ts.length > 0, num = numbers();
  $("bkScope").hidden = !searching; $("bkScope").querySelector('[data-v="year"]').textContent = "Only " + bk.year;
  $("bkScope").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === bk.scope));
  const cats = secsIn(inYear);
  if (!cats.includes(bk.cat)) bk.cat = cats[0] || null;
  $("bkCats").hidden = searching || bk.un;
  setHTML($("bkCats"), cats.map(c => { const js = secJobs(inYear.filter(r => sectionOf(r) === c)); return `<button type="button" role="tab" data-c="${esc(c)}" aria-selected="${c === bk.cat}"><em class="sec-n">${esc(baseOf(c))}${isPhotoSec(c) ? `<i class="sec-sep">·</i>Photo` : ""}</em><span>${js.length}</span>${js.some(j => j.un) ? '<i class="dot red"></i>' : ""}</button>`; }).join(""));
  const row = (j, i) => jobCard(j, i, { num, ts });
  const TH = '<div class="bk-th" aria-hidden="true"><span>No.</span><span>Job</span><span>Date</span><span>Backed up</span><span>Drive</span></div>';
  const sortJ = js => bk.desc ? js.slice().reverse() : js;
  const head = (title, n, jump) => `<h3 class="bk-gh">${jump ? `<button type="button" class="bk-jump" data-y="${esc(title)}">${esc(title)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : esc(title)}<span>${n} ${n === 1 ? "job" : "jobs"}</span></h3>`;
  // right end of the filter row: Add backup, then the sort as an icon (the arrows turn over when the order flips)
  const SORT_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16M8 20l-3.5-3.5M8 20l3.5-3.5"/><path d="M16 20V4M16 4l-3.5 3.5M16 4l3.5 3.5"/></svg>';
  const tools = sort => `<span class="bk-tools"><button type="button" class="btn sm bk-add" id="bkAdd" aria-label="Add backup"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add backup</span></button>${sort ? `<button type="button" class="ibtn bk-sort${bk.desc ? "" : " asc"}" id="bkSort" aria-label="${bk.desc ? "Newest first" : "Oldest first"}" title="${bk.desc ? "Newest first" : "Oldest first"}">${SORT_I}</button>` : ""}</span>`;
  const sortBtn = tools(true), noSort = tools(false);
  let html = "", filt = "";
  if (searching) {
    const pool = bk.scope === "year" ? inYear : rows, hits = jobsOf(pool).filter(j => j.rows.some(r => bkMatch(r, ts)));
    const shown = bk.all ? hits : hits.slice(0, 60);
    filt = `<span class="muted">${hits.length ? `${hits.length} found` : ""}</span>${hits.length > 1 ? sortBtn : noSort}`;
    html = hits.length ? ys.map(y => [y, shown.filter(j => String(j.main.year) === y)]).filter(([, l]) => l.length).map(([y, l]) => `<section class="bk-group">${head(y, l.length, bk.scope === "all")}<div class="bk-rows">${TH}${sortJ(l).map(row).join("")}</div></section>`).join("")
      + (shown.length < hits.length ? `<button type="button" class="btn ghost" id="bkAll">Show all ${hits.length}</button>` : "")
      : `<div class="bk-empty">Nothing matches “${esc($("bkQ").value.trim())}”${bk.scope === "year" ? ` in ${esc(bk.year)}` : ""}.</div>`;
  } else if (bk.un) {
    const js = secJobs(inYear.filter(unbacked));
    filt = `<button type="button" class="fchip on" id="bkUnOff">Not backed up in ${esc(bk.year)} ✕</button>${js.length > 1 ? sortBtn : noSort}`;
    html = cats.map(c => [c, js.filter(j => sectionOf(j.main) === c)]).filter(([, l]) => l.length).map(([c, l]) => `<section class="bk-group">${head(c, l.length)}<div class="bk-rows">${TH}${sortJ(l).map(row).join("")}</div></section>`).join("");
  } else {
    const inCat = inYear.filter(r => sectionOf(r) === bk.cat);
    const drives = [...new Set(inCat.flatMap(drivesOf))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (bk.drive && !drives.includes(bk.drive)) bk.drive = null;
    const js = secJobs(inCat).filter(j => !bk.drive || drivesOf(j.main).includes(bk.drive));
    filt = (drives.length > 1 ? `<span class="muted small">Drives</span>${drives.map(d => `<button type="button" class="fchip${bk.drive === d ? " on" : ""}" data-drive="${esc(d)}" aria-pressed="${bk.drive === d}">${esc(dName(d))}</button>`).join("")}` : "") + (js.length > 1 ? sortBtn : noSort);
    html = js.length ? `<div class="bk-rows">${TH}${sortJ(js).map(row).join("")}</div>` : `<div class="bk-empty">No jobs in ${esc(bk.year)} yet.</div>`;
  }
  setHTML($("bkFilters"), filt);
  const list = $("bkList"), key = [bk.year, bk.cat, bk.drive, bk.un, bk.scope, ts.join(" "), bk.desc].join("|");
  setHTML(list, html);
  { const cs = $("bkCats"), on = cs.querySelector('[aria-selected="true"]');   // the chosen section is always in view on the strip (sideways only)
    if (on && !cs.hidden) { const l = on.offsetLeft - cs.offsetLeft, r = l + on.offsetWidth; if (l < cs.scrollLeft || r > cs.scrollLeft + cs.clientWidth - 24) cs.scrollTo({ left: Math.max(0, l - 16), behavior: first || STILL ? "auto" : "smooth" }); } }
  if (list.dataset.key !== key) { list.dataset.key = key; list.classList.remove("anim"); void list.offsetWidth; list.classList.add("anim"); }
}
const bkStep = d => { const ys = bkYears(), y = ys[ys.indexOf(bk.year) + d]; if (!y) return; bk.year = y; bk.drive = null; buzz(); drawBackup(); };
$("bkPrev").addEventListener("click", () => bkStep(1)); $("bkNext").addEventListener("click", () => bkStep(-1));
$("bkCats").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; bk.cat = b.dataset.c; bk.drive = null; buzz(); drawBackup(); });
$("bkUn").addEventListener("click", () => { bk.un = !bk.un; buzz(); drawBackup(); });
$("bkScope").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) { bk.scope = b.dataset.v; bk.all = false; drawBackup(); } });
let bkT = 0;
$("bkQ").addEventListener("input", () => { bk.all = false; clearTimeout(bkT); bkT = setTimeout(() => drawBackup(), $("bkQ").value ? 40 : 0); });
$("bkQ").addEventListener("keydown", e => { if (e.key === "Escape" && $("bkQ").value) { e.stopPropagation(); $("bkQ").value = ""; drawBackup(); } });
$("bkFilters").addEventListener("click", e => {
  const d = e.target.closest("[data-drive]"); if (d) { bk.drive = bk.drive === d.dataset.drive ? null : d.dataset.drive; buzz(); return drawBackup(); }
  if (e.target.closest("#bkAdd")) { fx("open"); return newJob(); }
  if (e.target.closest("#bkSort")) { bk.desc = !bk.desc; try { localStorage.setItem("bkDesc", bk.desc ? "1" : "0"); } catch (x) {} buzz(); return drawBackup(); }
  if (e.target.closest("#bkUnOff")) { bk.un = false; return drawBackup(); }
});
$("bkList").addEventListener("click", e => {
  const y = e.target.closest(".bk-jump"); if (y) { bk.year = y.dataset.y; $("bkQ").value = ""; buzz(); drawBackup(); $("views").scrollTop = 0; return; }
  if (e.target.closest("#bkAll")) { bk.all = true; return drawBackup(); }
});
document.addEventListener("keydown", e => { const r = e.target.closest && e.target.closest(".bk-row[data-job]"); if (r && e.target === r && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); bkToggle(r); } });
// ---------------------------------------------------------------- step-by-step forms
// A new job / new shoot is asked one question at a time (Name, then Date, then Video or Photo, ...), with Next all the way.
// It is the same form underneath: the steps only show and hide its fields, and the last step's Save is the form's own Save.
// "All fields" (or editing an existing job) shows the whole form at once.
function wizOn(form, o) {
  const units = [...form.querySelectorAll("[data-wz]")], n = Math.max(...units.map(u => +u.dataset.wz || 0));
  let w = form._wz;
  if (!w) {
    const head = document.createElement("div"); head.className = "wz-head";
    head.innerHTML = `<div class="wz-dots" aria-hidden="true"></div><p class="wz-q" aria-live="polite"></p><button type="button" class="wz-all">All fields</button>`;
    (form.querySelector(".jf-top") || form.querySelector("h2")).after(head);
    const acts = [...form.querySelectorAll(".actions")].pop(), save = acts.querySelector("button:not([type=button])"), cancel = [...acts.querySelectorAll("button")].find(b => /Cancel/.test(b.textContent));
    const back = document.createElement("button"); back.type = "button"; back.className = "btn ghost wz-back"; back.textContent = "Back";
    const next = document.createElement("button"); next.type = "button"; next.className = "btn wz-next"; next.textContent = "Next";
    cancel.after(back); save.before(next);
    w = form._wz = { head, back, next, save, cancel, i: 0, n: 0, o: null };
    back.addEventListener("click", () => wizGo(form, w.i - 1));
    next.addEventListener("click", () => wizNext(form));
    head.querySelector(".wz-all").addEventListener("click", () => { wizOff(form); fx("open"); });
    form.addEventListener("keydown", e => {
      if (!form.classList.contains("wiz") || e.key !== "Enter" || e.isComposing || e.target.tagName === "TEXTAREA" || e.target.tagName === "BUTTON") return;
      if (w.i < w.n - 1) { e.preventDefault(); wizNext(form); }
    });
  }
  w.n = n; w.o = o; w.i = -1; form.classList.add("wiz");
  w.head.querySelector(".wz-dots").innerHTML = Array.from({ length: n }, () => "<i></i>").join("");
  wizGo(form, 0, true);
}
function wizOff(form) {
  const w = form._wz; if (!w || !form.classList.contains("wiz")) return;
  form.classList.remove("wiz"); delete form.dataset.step;
  form.querySelectorAll(".wz-off, .wz-in, .wz-in-back").forEach(u => u.classList.remove("wz-off", "wz-in", "wz-in-back"));
  w.back.hidden = w.next.hidden = true; w.save.hidden = false; w.cancel.hidden = false;
}
function wizNext(form) {
  const w = form._wz, bad = w.o.check && w.o.check(w.i);
  if (bad) { w.o.need ? w.o.need(bad) : toast(bad[0]); fx("err"); return; }
  wizGo(form, w.i + 1);
}
function wizGo(form, i, first) {
  const w = form._wz; if (!w || i < 0 || i >= w.n || i === w.i) return;
  const back = i < w.i; w.i = i; form.dataset.step = i + 1;
  form.querySelectorAll("[data-wz]").forEach(u => {
    const on = u.dataset.wz === String(i + 1); u.classList.toggle("wz-off", !on);
    u.classList.remove("wz-in", "wz-in-back"); if (on && !first && !STILL) { void u.offsetWidth; u.classList.add(back ? "wz-in-back" : "wz-in"); }
  });
  w.head.querySelectorAll(".wz-dots i").forEach((d, k) => { d.classList.toggle("on", k === i); d.classList.toggle("done", k < i); });
  w.head.querySelector(".wz-q").textContent = (w.o.titles || [])[i] || "";
  w.back.hidden = i === 0; w.cancel.hidden = i > 0; w.next.hidden = i === w.n - 1; w.save.hidden = i !== w.n - 1;
  const msg = form.querySelector(".msg"); if (msg) msg.textContent = "";
  if (w.o.enter) w.o.enter(i);
  if (!first) fx(back ? "close" : "nav");
  const f = form.querySelector(`[data-wz="${i + 1}"] input:not([type=date]):not([type=checkbox]):not(.dmy-in), [data-wz="${i + 1}"] select, [data-wz="${i + 1}"]:is(input, select)`);
  if (f && (matchMedia("(hover: hover)").matches || i === 0 || f.type === "number")) setTimeout(() => f.focus({ preventScroll: true }), first ? 60 : 260);
}
// the step a field is on: a check on Save that fails on an earlier step goes back to it
function wizShow(form, el) { const u = el && el.closest("[data-wz]"); if (form.classList.contains("wiz") && u && /^\d+$/.test(u.dataset.wz)) wizGo(form, +u.dataset.wz - 1); }
// ---------------------------------------------------------------- job form: add, edit, back up, delete
// The form is the Workspace's own; Save plans the rows (planJobWrite) and puts them in the outbox (enqueueJobWrite).
const NOTE_PRESETS = ["FullHD", "Not yet FullHD", "Photo only", "Footage only", "No edit", "Livestream"];
const ACT = { 新增: "Added", 更新备份: "Backed up", 修改: "Edited", 同步: "Synced" };
let jf = null;   // { r, tw, type, tick: {video, photo}, drives: Set, extra: [], dup, busy }
const classicWin = () => { try { return $("backupFrame").contentWindow; } catch (e) { return null; } };
function classicState() { loadBackup(); const w = classicWin(); try { return (w && w.mReady && w.mReady()) || { ready: false }; } catch (e) { return { ready: false }; } }
function jfYear() { const d = jfParts().find(p => p.date); return d ? d.date.slice(0, 4) : String(jf.r ? jf.r.year : bk.year || new Date().getFullYear()); }
function jfParts() { return [...$("jfParts").querySelectorAll(".jf-part")].map(el => ({ date: el.querySelector("input[type=date]").value, label: el.querySelector(".jf-pl").value.trim() })); }
function jfSetParts(ps) {
  const many = ps.length > 1;
  $("jfParts").innerHTML = ps.map((p, i) => `<div class="jf-part">${many ? `<span class="jf-pn">${ROMAN(i + 1)}.</span>` : ""}<input type="date" value="${esc(p.date || "")}" aria-label="Day ${i + 1}"><input class="jf-pl" value="${esc(p.label || "")}" placeholder="Note, e.g. venue" aria-label="Day ${i + 1} note">${many ? `<button type="button" class="ibtn sm jf-rm" data-i="${i}" aria-label="Remove day ${i + 1}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>` : ""}</div>`).join("");
  enhanceDates($("jfParts"));
}
const PHOTO_SFX = " \u00b7 Photo";
const newJobId = () => "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const ordOfRow = r => { const o = numVal(r && r.ord); return o != null ? o : (numVal(r && r.no) ?? 0); };
function placeInSection(sec, yr, want, excludeId) {
  const peers = bkRows().filter(x => x.id !== excludeId && String(x.year) === String(yr) && sectionOf(x) === sec);
  const k = want > 0 ? Math.min(want, peers.length + 1) : peers.length + 1;
  const prev = peers[k - 2], next = peers[k - 1];
  const pSec = prev ? (numVal(prev.sec) || 0) : null, nSec = next ? (numVal(next.sec) || 0) : null;
  let secNum = null, ord = 1;
  if (prev && next && pSec < nSec) { secNum = numVal(next.sec); ord = ordOfRow(next) - 1; }
  else if (prev && next) { const a = ordOfRow(prev), b = ordOfRow(next); secNum = numVal(next.sec) ?? numVal(prev.sec); ord = a < b ? (a + b) / 2 : b - 0.001; }
  else if (next) { secNum = numVal(next.sec); ord = ordOfRow(next) - 1; }
  else if (prev) { secNum = numVal(prev.sec); ord = ordOfRow(prev) + 1; }
  if (secNum == null) secNum = numVal((peers.find(x => numVal(x.sec) != null) || {}).sec);
  return { no: k, ord, ...(secNum != null ? { sec: secNum } : {}) };
}
function upsertLocalRow(row) {
  data.rows = data.rows || [];
  const i = data.rows.findIndex(x => x.id === row.id);
  if (i < 0) data.rows.push(row); else data.rows[i] = row;
  sortedFor = null; cachedNums = null;
}
function removeLocalRow(id) {
  data.rows = (data.rows || []).filter(x => x.id !== id);
  sortedFor = null; cachedNums = null;
}
// ---- saving. Every job and shoot goes through one queue, in the order it was done (1.0.18):
// - someone else changed the same one meanwhile: only what you changed is written, the rest stays as they left it
// - a save that fails is looked up in the Sheet first (a slow one may have got there), then undone alone, and kept with "Try again"
const OUTBOX = "mOutbox";   // what hasn't reached the Sheet yet, so closing the app in the middle doesn't lose it
const outbox = () => { const a = store.get(OUTBOX, []); return Array.isArray(a) ? a : []; };
const WRITING = new Set(), SENT = new Map();   // on their way now; sent since signing in (those have had their own message)
const outSet = f => { if (!DEMO) store.set(OUTBOX, f(outbox()).slice(-40)); };
const same = (a, b) => { const n = v => v == null || v === false || v === "[]" || Array.isArray(v) && !v.length ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return n(a) === n(b); };
const isShootOp = o => /Shoot$/.test(o.fn), opRow = o => /^delete/.test(o.fn) ? null : o.args[1], opId = o => { const x = opRow(o); return x ? x.id : o.args[1]; };
const localOf = o => (isShootOp(o) ? shoots : data.rows || []).find(x => x.id === opId(o));
function localPut(o, row) { if (!row) { if (isShootOp(o)) shoots = shoots.filter(x => x.id !== opId(o)); else removeLocalRow(opId(o)); }
  else if (isShootOp(o)) { const i = shoots.findIndex(x => x.id === row.id); if (i < 0) shoots.push(row); else shoots[i] = row; } else upsertLocalRow(row); }
// your changes on top of what is in the Sheet now. late: an old change sent again; where the Sheet was changed since, the Sheet's stays (lost)
const META = ["id", "history", "updatedAt", "updatedBy", "createdAt", "createdBy"];
const changed = (base, mine) => [...new Set([...Object.keys(mine), ...Object.keys(base)])].filter(k => !META.includes(k) && !same(mine[k], base[k]));
const WHEN = ["date", "parts", "year"];   // a job's days go together: one person's date never ends up under another's year
// soft: what the form filled in by itself (your name as the editor); it gives way to what someone else put there
function merged(base, mine, theirs, late, soft) {
  const out = { ...mine, createdAt: theirs.createdAt || mine.createdAt, createdBy: theirs.createdBy || mine.createdBy }, lost = [], own = new Set(changed(base, mine).filter(k => !(soft || []).includes(k))), th = new Set(changed(base, theirs)); let other = false;
  const day = "year" in mine && WHEN.find(k => own.has(k)); if (day && WHEN.some(k => th.has(k))) WHEN.forEach(k => { own.add(k); th.add(k); });
  th.forEach(k => { if (own.has(k)) { if (!late || !late(day && WHEN.includes(k) ? day : k) || same(mine[k], theirs[k])) return; lost.push(k); } out[k] = theirs[k] == null ? "" : theirs[k]; other = true; });
  if (mine.history) { const h = histOf(theirs), have = new Set([...h, ...histOf(base)].map(x => JSON.stringify(x)));   // only this change's own lines: one before it may not have got there
    out.history = [...h, ...histOf(mine).filter(x => !have.has(JSON.stringify(x)))].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-30); }
  return { out, other, lost };
}
// is this very change in that row already? Its own line in the row's history (o.sign) says so, even when someone changed the row after it
const signed = (o, at) => !!o.sign && histOf(at).some(h => h && h.at === o.sign.at && h.by === o.sign.by);
const landed = (ops, bases, all, sh) => ops.every((o, i) => { if (!/^(save|delete)(Job|Shoot)$/.test(o.fn)) return true; const row = opRow(o), at = (isShootOp(o) ? sh : all.rows || []).find(x => x.id === opId(o)); return row ? !!at && (!bases[i] || String(at.updatedAt) === String(row.updatedAt) || signed(o, at)) : !at; });
const FIELD = { notes: "notes", editor: "editor", drive: "drive", link: "links", name: "name", date: "date", parts: "days", dates: "days", crew: "crew", location: "place", section: "category", type: "type", backupDate: "backup", backedUp: "backup", year: "date" };
// when each field was really changed: a change sent again keeps its first time
const lateFor = (o, now) => k => String(now.updatedAt) > String(o.when && o.when[k] || opRow(o).updatedAt);
const sameNew = (a, b) => normName(a.name) === normName(b.name) && ("dates" in a ? "dates" in b && datesOf(a).join() === datesOf(b).join() : String(a.year) === String(b.year) && a.section === b.section && same(a.date, b.date));
// nothing is waiting any more: its "Try again" goes too
function clearBad() {
  if (!session || outbox().some(x => x.who === session.name && !WRITING.has(x.id))) return; const bad = m => m && (m.label === "Try again" || m.label === "Save now");
  for (let i = TOASTS.length; i--;) if (bad(TOASTS[i])) TOASTS.splice(i, 1); if (bad(toast.on)) { toast.on.keep = false; toastNext(); }
}
function takeFresh([all, sh]) { data = cleanRows(all); shoots = sh || []; if (all.team) team = all.team; sortedFor = null; cachedNums = null; }
function enqueueWrite(ops, prev, errPrefix, label, keep) {
  if (!ops.length) return Promise.resolve(true);
  const who = session && session.name, id = keep ? keep.id : uid(), t = keep ? keep.t || keep.at : Date.now(); let bases = ops.map(o => (isShootOp(o) ? prev.shoots : prev.rows || []).find(x => x.id === opId(o)) || null);
  pendingWrites++; persistCache();
  if (!keep) ops.forEach((o, i) => { const h = bases[i] && opRow(o) && histOf(opRow(o)).slice(-1)[0]; if (h && h.at && !histOf(bases[i]).some(x => x && x.at === h.at && x.by === h.by)) o.sign = { at: h.at, by: h.by }; });
  if (!keep) outSet(a => a.map(x => {   // you went on with a job whose delete had failed: that delete is off
    if (x.who !== who || WRITING.has(x.id)) return x; const hit = x.ops.map(p => /^delete/.test(p.fn) && ops.some(o => opRow(o) && opId(o) === opId(p) && isShootOp(o) === isShootOp(p))); if (!hit.some(Boolean)) return x;
    const all = x.ops.every(p => /^delete/.test(p.fn)); return { ...x, ops: x.ops.filter((_, k) => !all && !hit[k]), bases: x.bases.filter((_, k) => !all && !hit[k]) }; }).filter(x => x.ops.length));
  const asked = ops.map((o, i) => ({ id: opId(o), sh: isShootOp(o), fresh: !bases[i], row: opRow(o), keys: opRow(o) && bases[i] ? changed(bases[i], opRow(o)) : null }));
  outSet(a => [...a.filter(x => x.id !== id), { id, who, label, ops, bases, at: Date.now(), t }]); WRITING.add(id); SENT.set(id, session);
  // saved: an older kept change it makes pointless goes too (same fields changed again, the job deleted, or a new job this one put in the Sheet)
  const done = () => outSet(a => a.map(x => { if (x.id === id || x.who !== who || WRITING.has(x.id) || (x.t || x.at) > t) return x;
    const on = x.ops.map((p, k) => { if (p.of && asked.some(y => !y.row && y.id === p.of) || opRow(p) && !x.bases[k] && asked.some(y => y.row && y.fresh && y.sh === isShootOp(p) && sameNew(opRow(p), y.row))) return false;
      const b = asked.find(y => y.id && y.id === opId(p) && y.sh === isShootOp(p)), mine = opRow(p); return !b || !!mine && !!b.row && !!x.bases[k] && !(b.keys && changed(x.bases[k], mine).every(f => b.keys.includes(f))) || !mine && !!b.row; });
    return { ...x, ops: x.ops.filter((_, k) => on[k]), bases: x.bases.filter((_, k) => on[k]) }; }).filter(x => x.id !== id && x.ops.some(o => /(Job|Shoot)$/.test(o.fn))));
  const doneAll = () => { done(); setTimeout(clearBad, 0); };
  const run = writeQ.then(async () => {
    let kept = false;
    try {
      if (!session || session.name !== who) throw new Error("Signed out before it was saved");
      const rev0 = data.rev, look = keep || bases.some(Boolean), rev = look ? await M.api("getRev") : rev0;
      if (look && (keep || rev0 == null || rev !== rev0)) {   // the Sheet changed since this device read it
        let other = false; const sh = ops.some(isShootOp) ? await M.api("getShoots") : [], skip = new Set(), gone = [], lost = new Map(); let twice = false;
        // not in the Sheet because its own first save failed too, not because someone deleted it
        const unborn = (rid, sh) => outbox().some(x => x.id !== id && x.ops.some((p, k) => opId(p) === rid && isShootOp(p) === sh && opRow(p) && !x.bases[k])); let all = null;
        for (let i = 0; i < ops.length; i++) { const o = ops[i], mine = opRow(o), base = bases[i]; if (!/^save(Job|Shoot)$/.test(o.fn) || !base && !keep) continue;
          const now = isShootOp(o) ? sh.find(x => x.id === mine.id) : await M.api("getJob", [mine.id]), put = row => { const here = localOf(o); if (here && here.updatedAt === mine.updatedAt) localPut(o, row); };
          if (!now) {
            if (base ? !unborn(mine.id, isShootOp(o)) : o.of && !unborn(o.of, false) && !await M.api("getJob", [o.of])) { put(null); skip.add(i); gone.push(o); continue; }
            if (!base) { all = all || (isShootOp(o) ? sh : (await loadData())[0].rows || []); if (all.some(x => x.id !== mine.id && sameNew(x, mine) && String(x.createdAt) > String(mine.createdAt))) { put(null); skip.add(i); twice = true; } }
            continue; }
          if (!base || keep && signed(o, now)) { put(now); skip.add(i); continue; }   // it got there after all
          const seen = now.updatedBy === who || now.updatedAt === base.updatedAt || outbox().some(x => x.ops.some((p, k) => opId(p) === mine.id && x.bases[k] && x.bases[k].updatedAt === now.updatedAt));
          const m = merged(base, mine, now, keep && lateFor(o, now), o.soft); if (!m.other) continue;
          m.lost.forEach(k => { if (FIELD[k]) lost.set(FIELD[k], k === "notes" ? mine.notes : lost.get(FIELD[k]) || ""); });
          if (!changed(now, m.out).length) { put(now); skip.add(i); continue; }
          if (!seen) other = true;
          m.out.updatedAt = new Date().toISOString(); ops[i] = { ...o, args: ["", m.out], when: Object.fromEntries(changed(base, mine).map(k => [k, o.when && o.when[k] || mine.updatedAt])) }; bases[i] = now; put(m.out); }
        ops.forEach((o, i) => { if (o.of && gone.some(g => opId(g) === o.of)) { const here = localOf(o); if (here) localPut(o, null); skip.add(i); gone.push(o); } });   // the new half of a job that is gone
        ops = ops.filter((_, i) => !skip.has(i)); bases = bases.filter((_, i) => !skip.has(i));
        if (gone.length && !ops.some(o => /(Job|Shoot)$/.test(o.fn))) throw Object.assign(new Error("it was deleted meanwhile"), { gone: true });
        outSet(a => a.map(x => x.id === id ? { ...x, ops, bases } : x));
        if (skip.size || other || lost.size) drawAll();
        if (gone.length) toast(`${label ? label + ": " : ""}the other half was deleted meanwhile. The rest is saved.`);
        if (lost.size) { kept = true; const n = lost.get("notes"); toast(`${label ? label + ": " : ""}changed again since, so the newer ${[...lost.keys()].join(" and ")} stays.${n ? ` Your notes were: "${n.length > 160 ? n.slice(0, 160) + "…" : n}"` : ""}`); }
        else if (twice) { kept = true; toast(`${label ? label + ": " : ""}you added it again since, so it isn't added twice.`); }
        else if (other) toast("Someone else changed this too. Both changes are kept.");
        if (!ops.some(o => /(Job|Shoot)$/.test(o.fn))) { doneAll(); data.rev = null; return kept ? "kept" : true; }
      }
      const jobOps = ops.filter(o => o.fn === "saveJob" || o.fn === "deleteJob"); let muts = 0;
      if (canBatch && jobOps.length > 1) {
        try { await M.api("batchJobs", ["", jobOps.map(o => o.fn === "deleteJob" ? { fn: "delete", id: o.args[1] } : { fn: "save", job: o.args[1] })]); muts++; }
        catch (be) { if (!/Unknown call: batchJobs/i.test(String(be && be.message || ""))) throw be; canBatch = false; for (const o of jobOps) { await M.api(o.fn, o.args); muts++; } }
      } else for (const o of jobOps) { await M.api(o.fn, o.args); muts++; }
      for (const o of ops) if (!jobOps.includes(o)) { await M.api(o.fn, o.args); if (isShootOp(o)) muts++; }
      if (typeof data.rev === "number" && rev === rev0) data.rev += muts; else data.rev = null;
      doneAll();
      return kept ? "kept" : true;
    } catch (e) {
      let fresh = null; if (session && session.name === who) try { fresh = await loadData(); } catch (x) {}
      if (!e.gone && fresh && landed(ops, bases, fresh[0], fresh[1] || [])) { doneAll(); if (pendingWrites === 1) takeFresh(fresh); drawAll(); return true; }
      // undo this one only; a newer change to the same job or shoot stays
      ops.forEach((o, i) => { const here = localOf(o), mine = opRow(o); if (mine ? here && here.updatedAt === mine.updatedAt : !here && bases[i]) localPut(o, bases[i]); });
      data.rev = null; if (fresh && pendingWrites === 1) takeFresh(fresh);
      drawAll();
      if (e.gone) { outSet(a => a.filter(x => x.id !== id)); toast(`${errPrefix}: ${e.message}.`); }
      else if (session) toastBad(`${errPrefix}${label ? ` (${label})` : ""}: ${sayErr(e)}`, "Try again", resendAll, true);
      return false;
    } finally {
      pendingWrites--; WRITING.delete(id); persistCache();
      if (!pendingWrites && session) M.api("getRev").then(r => { if (!pendingWrites && r !== data.rev) refresh(); }).catch(() => {});
    }
  });
  writeQ = run.catch(() => {});
  return run;
}
// it didn't save after all: this takes the place of the "Saved" that is up or waiting
function toastBad(...m) { for (let i = TOASTS.length; i--;) if (!TOASTS[i].keep && !TOASTS[i].label) TOASTS.splice(i, 1); if (toast.on && !toast.on.keep) toast.on = null; toast(...m); }
const sayErr = e => /abort|failed to fetch|load failed|network|timed out/i.test(String(e && (e.name + " " + e.message))) ? "no answer from the server. Nothing you typed is lost." : e.message;
const enqueueJobWrite = (ops, prevRows, errPrefix, label) => enqueueWrite(ops, { rows: prevRows, shoots }, errPrefix, label);
// send a kept change again: worked out on today's data, so it can't bring back an old copy of the rest
function resend(id) {
  const x = outbox().find(o => o.id === id); if (!x || !session || x.who !== session.name || WRITING.has(id)) return null;
  const prev = { rows: [], shoots: [] }; x.ops.forEach((o, i) => { const base = x.bases[i], mine = opRow(o), now = localOf(o); if (base) prev[isShootOp(o) ? "shoots" : "rows"].push(base);
    if (!/(Job|Shoot)$/.test(o.fn) || mine && !!base !== !!now) return;   // a new one that did get there, or one that is gone: sorted out when it is sent
    localPut(o, mine && now ? { ...merged(base, mine, now, lateFor(o, now), o.soft).out, updatedAt: mine.updatedAt } : mine); });
  data.rev = null; drawAll(); return enqueueWrite(x.ops, prev, "It didn't save", x.label, x).then(ok => ok === true && (x.label || "your change"));
}
// several kept changes to one job or shoot become one: the newest value of each field, each with its own time
function foldKept(list) {
  list = list.map(x => ({ ...x, ops: x.ops.slice(), bases: x.bases.slice() }));
  list.forEach((x, n) => x.ops.forEach((o, i) => { const base = x.bases[i], mine = opRow(o); if (!/(Job|Shoot)$/.test(o.fn) || !base) return;
    for (const y of list.slice(0, n)) for (let k = y.ops.length; k--;) { const p = y.ops[k], was = y.bases[k], old = opRow(p); if (!/^save(Job|Shoot)$/.test(p.fn) || !was || opId(p) !== opId(o) || isShootOp(p) !== isShootOp(o)) continue;
      if (mine) { const cur = x.ops[i], row = { ...opRow(cur) }, b = { ...x.bases[i] }, keys = changed(b, row), when = Object.fromEntries(keys.map(f => [f, cur.when && cur.when[f] || row.updatedAt]));
        const soft = (cur.soft || []).slice(), days = WHEN.some(f => keys.includes(f)); changed(was, old).forEach(f => { if (keys.includes(f) && !soft.includes(f) || days && WHEN.includes(f)) return; row[f] = old[f] == null ? "" : old[f]; b[f] = was[f]; when[f] = p.when && p.when[f] || old.updatedAt; if (soft.includes(f) && !(p.soft || []).includes(f)) soft.splice(soft.indexOf(f), 1); });
        if (row.history || old.history) { const h = histOf(row), at = p.sign && histOf(old).find(z => z.at === p.sign.at); if (at && !h.some(z => z.at === at.at && z.by === at.by)) row.history = [...h, at].sort((a, c) => String(a.at).localeCompare(String(c.at))).slice(-30); }
        row.updatedAt = new Date().toISOString(); x.ops[i] = { ...cur, args: ["", row], when, soft, sign: null }; x.bases[i] = b; }
      y.ops.splice(k, 1); y.bases.splice(k, 1); }
  }));
  list.forEach((y, n) => { if (!y.ops.some(o => /(Job|Shoot)$/.test(o.fn)) && y.ops.length && list[n + 1]) { list[n + 1].ops.unshift(...y.ops); list[n + 1].bases.unshift(...y.bases); y.ops = []; } });
  return list.filter(x => x.ops.length);
}
// everything kept goes again, oldest first, so one press is enough and a newer change always lands last
async function resendAll() {
  if (!session) return; for (let i = TOASTS.length; i--;) if (TOASTS[i].label === "Try again" || TOASTS[i].label === "Save now") TOASTS.splice(i, 1);
  const waits = () => outbox().filter(x => x.who === session.name && !WRITING.has(x.id)).sort((a, b) => (a.t || a.at) - (b.t || b.at));
  const list = foldKept(waits()), ids = new Set(waits().map(x => x.id)); outSet(a => [...a.filter(x => !ids.has(x.id)), ...list]);
  if (!list.length) return toast("Nothing left to save: it was changed again or deleted since.");
  const got = [...new Set((await Promise.all(list.map(x => resend(x.id)))).filter(Boolean))]; if (got.length) toast(`Saved: ${got.length < 3 ? got.join(" and ") : got.length + " changes"}`);
}
// after signing in: something from last time that never got through
function outCheck() {
  if (DEMO || !session || session.offline || pendingWrites) return;
  const mine = outbox().filter(x => x.who === session.name && !WRITING.has(x.id) && SENT.get(x.id) !== session), done = mine.filter(x => landed(x.ops, x.bases, data, shoots) || Date.now() - x.at > 14 * 864e5);
  if (done.length) outSet(a => a.filter(x => !done.some(d => d.id === x.id)));
  const left = mine.filter(x => !done.includes(x)); if (!left.length || outCheck.told === session) return; outCheck.told = session;
  toastBad(left.length === 1 ? `Not saved last time: ${left[0].label || "a change"}` : `${left.length} changes weren't saved last time`, "Save now", resendAll, true);
}
function jfCats() {
  const cfg = (data.settings && data.settings["settings/categories"]) || {};
  const added = Array.isArray(cfg.added) ? cfg.added : [], hid = Array.isArray(cfg.hidden) ? cfg.hidden : [];
  const cur = $("jfCat").value || (jf.r ? baseOf(sectionOf(jf.r)) : baseOf(bk.cat || "Event"));
  const l = [...new Set([...SECTIONS, ...(data.rows || []).map(sectionOf), ...added].map(baseOf))].filter(c => !hid.includes(c));
  if (!l.includes(cur)) l.push(cur);
  $("jfCat").innerHTML = l.map(c => `<option${c === cur ? " selected" : ""}>${esc(c)}</option>`).join("");
}
function jfDrives() {
  const y = jfYear();
  const hid = (data.settings && data.settings["settings/drives"] && data.settings["settings/drives"].hidden && data.settings["settings/drives"].hidden[y]) || [];
  const used = [...new Set((data.rows || []).filter(x => String(x.year) === y && (!jf.r || x.id !== jf.r.id)).flatMap(drivesOf).map(d => d.toUpperCase()).filter(d => d !== "未知" && !hid.includes(d)))];
  const list = [...new Set([...used, ...jf.extra, ...jf.drives])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  $("jfDrives").innerHTML = list.length ? list.map(d => `<button type="button" class="${jf.drives.has(d) ? "on" : ""}" data-d="${esc(d)}" aria-pressed="${jf.drives.has(d)}">${esc(d)}</button>`).join("") : `<span class="muted small">No drives used in ${esc(y)} yet. Add one below.</span>`;
}
function jfType() {
  const t = jf.type, has = h => t === "both" || t === h;
  document.querySelectorAll("#jfType button").forEach(b => { b.classList.toggle("on", b.dataset.v === t); b.setAttribute("aria-pressed", b.dataset.v === t); });
  const note = $("jfTypeNote"), half = { video: jf.r && (isPhotoSec(sectionOf(jf.r)) ? jf.tw : jf.r), photo: jf.r && (isPhotoSec(sectionOf(jf.r)) ? jf.r : jf.tw) };
  if (jf.r) {
    const gone = ["video", "photo"].filter(h => half[h] && !has(h)), kept = ["video", "photo"].some(h => half[h] && has(h));
    note.hidden = !gone.length;
    note.textContent = !gone.length ? "" : kept ? `Saving removes this job's ${gone[0] === "video" ? "Video" : "Photo"} row.` : `This job changes from ${gone[0] === "video" ? "Video" : "Photo"} to ${t === "photo" ? "Photo" : "Video"} when you save.`;
    $("jfMarkBox").hidden = false;
    $("jfMarks").innerHTML = ["video", "photo"].filter(has).map(h => { const r = half[h], done = r && !selfUnbacked(r), on = jf.tick[h];
      return `<button type="button" class="jf-mark${on ? " on" : ""}${done ? " done" : ""}" data-h="${h}" aria-pressed="${!!on}"><i aria-hidden="true"></i><span><b>${h === "video" ? "Video" : "Photo"}</b><small>${!r ? "New, not backed up yet" : done ? "Backed up" + (r.backupDate ? " " + esc(fmtDates([r.backupDate])) : "") : "Not backed up yet"}</small></span></button>`; }).join("");
    ["video", "photo"].forEach(h => { if (!has(h)) jf.tick[h] = false; });
  } else { note.hidden = true; $("jfMarkBox").hidden = true; }
  const marking = jf.tick.video || jf.tick.photo;
  $("jfDrvLbl").textContent = marking ? "Drives (needed to back up)" : "Drives";
  $("jfSave").textContent = marking ? "Save and mark backed up" : jf.r ? "Save" : "Add job";
}
function jfNotes() {
  const have = $("jfNotes").value.split(/\s*&\s*/).map(x => x.trim().toLowerCase()).filter(Boolean);
  $("jfNoteChips").innerHTML = NOTE_PRESETS.map(n => `<button type="button" class="${have.includes(n.toLowerCase()) ? "on" : ""}" data-n="${esc(n)}">${esc(n)}</button>`).join("");
}
function jfConn() {
  if (!jf) return;
  const off = !!(session && session.offline);
  $("jfSave").disabled = $("jfDel").disabled = off || !!jf.gone;
  if (off && !$("jfMsg").textContent) $("jfMsg").textContent = "You're offline. Reconnect to save changes.";
  if (!jf.catsOk) { jf.catsOk = true; jfCats(); jfDrives(); }
}
// r: the job's row to edit (null for a new job); pre: { name, dates, type } for a new one
function openJob(r, pre) {
  if (!session) return;
  if (r && !(data.rows || []).some(x => x.id === r.id)) return toast("This job isn't in Backup any more");
  const tw = r ? twinOf(r) : null;
  jfFill(r, tw, r ? numbers().get(r.id) || "" : "", pre);
  sheetShow($("jobScrim")); fx("open");
  jfConn(); jfNoHint();
  if (!r) wizOn($("jobForm"), { titles: ["What's the job?", "Which days?", "Video or photo?", "Which No.?"],
    check: i => { const p = jfPayload(); return i === 0 && !p.name ? ["Fill in the name.", "jfName"] : i === 1 && !p.parts.some(x => x.date) ? ["Pick the day.", "jfParts"] : i === 2 && !p.type ? ["Choose Video, Photo or Video + Photo.", "jfType"] : null; },
    need: b => { $("jfMsg").textContent = b[0]; jfNeed(b[1]); }, enter: i => { if (i === 3) jfNoHint(); } });
  else { wizOff($("jobForm")); if (matchMedia("(hover: hover)").matches) $("jfName").focus(); }
}
function jfFill(r, tw, no, pre) {
  const j = r ? splitJob(r) : null;
  jf = { r, tw, no: no || "", type: r ? (tw ? "both" : isPhotoSec(sectionOf(r)) ? "photo" : "video") : (pre && pre.type) || "", tick: { video: false, photo: false }, drives: new Set(r ? drivesOf(r).map(d => d.toUpperCase()).filter(d => d !== "未知") : []), extra: [], catsOk: false };
  $("jfTitle").textContent = r ? "Edit job" : "New job";
  $("jfCat").innerHTML = ""; $("jfCat").value = "";
  jfCats(); if (r) $("jfCat").value = baseOf(sectionOf(r));
  $("jfName").value = r ? j.title || "" : (pre && pre.name) || "";
  const ps = r ? (j.parts.length ? j.parts : [{ date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || "") ? r.date : "", label: "" }]) : (pre && pre.dates && pre.dates.length ? pre.dates.map(d => ({ date: d, label: "" })) : [{ date: bk.year === String(new Date().getFullYear()) ? ymd(new Date()) : "", label: "" }]);
  jfSetParts(ps);
  $("jfNo").value = jf.no; $("jfNo").placeholder = "Last";
  $("jfEditor").value = r ? r.editor || session.name : "";
  $("jfTeam").innerHTML = team.map(n => `<option value="${esc(n)}">`).join("");
  $("jfNotes").value = r ? r.notes || "" : ""; jfNotes();
  $("jfLinks").value = r ? String(r.link || "") : "";
  const hist = r ? histOf(r).filter(h => h && typeof h === "object" && h.at) : [];
  $("jfHist").hidden = !hist.length;
  $("jfHist").innerHTML = hist.length ? `<summary>History, ${hist.length} ${hist.length === 1 ? "change" : "changes"}</summary><ol>${hist.slice().reverse().map(h => `<li><b>${esc(h.by || "")}</b> ${esc(ACT[h.action] || h.action || "")}<span>${esc(fmtShort(h.at))} ${esc(String(h.at).slice(11, 16))}</span></li>`).join("")}</ol>` : "";
  document.querySelectorAll("[data-jf-edit]").forEach(el => { el.hidden = !r; });   // as in Backup: editor, notes and links come with the backup
  $("jfDel").hidden = !r; $("jfCfm").hidden = true; $("jfActs").hidden = false; $("jfMsg").textContent = "";
  $("jfTypeLbl").textContent = r ? "Job type" : "What does this job have?";
  jfType(); jfDrives(); jf.was = jfPayload();
}
// what the job form shows for a row
const formOf = r => { const j = splitJob(r); return { name: j.title || "", cat: baseOf(sectionOf(r)), parts: (j.parts.length ? j.parts : [{ date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || "") ? r.date : "", label: "" }]).filter(p => p.date || p.label), type: twinOf(r) ? "both" : isPhotoSec(sectionOf(r)) ? "photo" : "video",
  drives: drivesOf(r).map(d => d.toUpperCase()).filter(d => d !== "未知"), editor: r.editor || (session && session.name) || "", notes: r.notes || "", link: String(r.link || "") }; };
function closeJob() { if (!$("jobScrim").hidden) fx("close"); sheetHide($("jobScrim")); jf = null; }
function normLink(v) {
  v = String(v || "").trim(); if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = "https://" + v.replace(/^\/+/, "");
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch (e) { return ""; }
}
function jfPayload() {
  const parts = jfParts().filter(p => p.date || p.label);
  const no = $("jfNo").value.trim();
  return { id: jf.r ? jf.r.id : "", was: jf.was, from: jf.r, newDrives: jf.extra.slice(), cat: $("jfCat").value, name: $("jfName").value.trim(), parts, type: jf.type, tick: { ...jf.tick },
    drives: [...jf.drives], editor: $("jfEditor").value.trim(), notes: $("jfNotes").value.trim(),
    link: $("jfLinks").value.split(/\n/).map(x => x.trim()).filter(Boolean).join("\n"),
    no: no && String(no) !== String(jf.no) ? +no : null };
}
function jfCheck(p) {
  if (!p.name) return ["Fill in the name.", "jfName"];
  if (!jf.r && !p.parts.some(x => x.date)) return ["Pick the day.", "jfParts"];
  if (!p.type) return ["Choose Video, Photo or Video + Photo.", "jfType"];
  if ((p.tick.video || p.tick.photo) && !p.drives.length) return ["Pick the drive it's backed up on.", "jfDrives"];
  if ((p.tick.video || p.tick.photo) && !p.editor) return ["Fill in the editor.", "jfEditor"];
  const bad = p.link.split("\n").findIndex(u => u && !normLink(u));
  if (bad >= 0) return [`Link ${bad + 1} isn't a web address.`, "jfLinks"];
  if (p.no != null && !(Number.isInteger(p.no) && p.no >= 1)) return ["No. is a whole number from 1.", "jfNo"];
  return null;
}
function jfNeed(id) { const el = $(id); wizShow($("jobForm"), el); el.classList.remove("need"); void el.offsetWidth; el.classList.add("need"); (el.querySelector("input,button") || el).focus({ preventScroll: true }); el.scrollIntoView({ behavior: STILL ? "auto" : "smooth", block: "center" }); }
function planJobWrite(p) {
  const me = (session && session.name) || "";
  if (!me) return { ok: false, msg: "Session ended. Sign in again." };
  const now = new Date().toISOString(), stamp = ymd(new Date());
  const date = (p.parts.find(x => x.date) || {}).date || "";
  const parts = p.parts.length > 1 || p.parts.some(x => x.label) ? p.parts : [];
  const drive = (p.drives || []).map(s => String(s).trim().toUpperCase()).filter(Boolean).join(", ");
  const link = p.link ? p.link.split("\n").map(normLink).filter(Boolean).join("\n") : "";
  const ops = [];
  const unhideDrives = yr => {
    const hd = (data.settings && data.settings["settings/drives"] && data.settings["settings/drives"].hidden) || {};
    const cur = hd[yr] || [];
    const back = (p.newDrives || []).filter(d => (p.drives || []).includes(d) && cur.includes(d));
    if (!back.length) return;
    const next = { ...hd, [yr]: cur.filter(d => !back.includes(d)) };
    if (data.settings) data.settings["settings/drives"] = { hidden: next };
    ops.push({ fn: "setSetting", args: ["", "settings/drives", { hidden: next }] });
  };
  if (!p.id) {
    const yr = date ? date.slice(0, 4) : String(bk.year || new Date().getFullYear());
    const nm = normName(p.name);
    const same = nm && (data.rows || []).find(x => String(x.year) === yr && baseOf(sectionOf(x)) === p.cat && normName(x.name) === nm);
    if (same && !p.force) return { ok: false, dup: true, msg: `${yr} ${p.cat} already has a job called "${splitJob(same).title}".` };
    const prevRows = (data.rows || []).slice();
    const secs = p.type === "video" ? [p.cat] : p.type === "photo" ? [p.cat + PHOTO_SFX] : [p.cat, p.cat + PHOTO_SFX];
    for (const sec of secs) {
      const place = placeInSection(sec, yr, p.no, "");
      const row = { id: newJobId(), name: p.name, date, parts, year: yr, section: sec, drive, editor: p.editor, notes: p.notes, link, ...place,
        history: [{ by: me, at: now, action: "新增" }], createdBy: me, createdAt: now, updatedBy: me, updatedAt: now };
      ops.push({ fn: "saveJob", args: ["", row] });
      upsertLocalRow(row);
    }
    unhideDrives(yr);
    persistCache();
    return { ok: true, added: true, year: yr, ops, prevRows };
  }
  const orig = (data.rows || []).find(x => x.id === p.id);
  if (!orig) return { ok: false, stale: true, msg: "This job isn't in Backup any more. It may have been deleted." };
  const kept = k => !!p.was && same(p[k], p.was[k]), mineToo = { days: kept("parts"), name: kept("name"), drive: kept("drives"), editor: kept("editor"), notes: kept("notes"), link: kept("link") };   // not changed in this form
  // someone else's change came in while the form was open: what you didn't touch is theirs, not the old value the form still shows
  if (p.was && p.from && (String(orig.updatedAt) !== String(p.from.updatedAt) || !!twinOf(orig) !== (p.was.type === "both"))) { const now = formOf(orig), q = { ...p, was: null };
    Object.keys(now).forEach(k => { if (kept(k)) q[k] = now[k]; }); if (p.tick && (p.tick.video && q.type === "photo" || p.tick.photo && q.type === "video")) q.type = "both"; q.kept = mineToo; return planJobWrite(q); }
  const prevRows = (data.rows || []).slice();
  const yr = date ? date.slice(0, 4) : String(orig.year || bk.year || new Date().getFullYear());
  const textDate = orig.date && !/^\d{4}-\d{2}-\d{2}$/.test(orig.date) && !date;   // "Mar 2026": the form can't show it, so an untouched date stays
  const theirs = k => (p.kept || mineToo)[k], sameDays = theirs("days");
  const twinBefore = twinOf(orig);
  let ownIsP = isPhotoSec(sectionOf(orig));
  const wantP = p.type !== "video", wantV = p.type !== "photo";
  let ownWanted = ownIsP ? wantP : wantV, otherWanted = ownIsP ? wantV : wantP, dropOwn = false, switched = false;
  if (!ownWanted) { if (twinBefore) dropOwn = true; else { ownIsP = !ownIsP; ownWanted = true; otherWanted = false; switched = true; } }
  const ownSec = ownIsP ? p.cat + PHOTO_SFX : p.cat;
  const otherSec = ownIsP ? p.cat : p.cat + PHOTO_SFX;
  const tickOwn = !dropOwn && !!(p.tick && p.tick[ownIsP ? "photo" : "video"]);
  const tickOther = (otherWanted || dropOwn) && !!(p.tick && p.tick[ownIsP ? "video" : "photo"]);
  if (!dropOwn) {
    const row = { ...orig, name: p.name, date, parts, year: yr, section: ownSec, drive, editor: p.editor, notes: p.notes, link, updatedBy: me, updatedAt: now };
    if (textDate) row.date = orig.date;
    const raw = { drive: theirs("drive"), notes: theirs("notes"), link: theirs("link"), parts: sameDays, date: sameDays }; Object.keys(raw).forEach(k => { if (raw[k] && !(tickOwn && k === "drive")) row[k] = orig[k] == null ? "" : orig[k]; });   // untouched: exactly as it was
    if (switched && !tickOwn) { row.backupDate = ""; row.backedUp = ""; }
    if (tickOwn) { row.backupDate = stamp; row.backedUp = true; if (!row.editor) row.editor = me; }
    const moved = orig.no == null || orig.no === "" || sectionOf(orig) !== ownSec || String(orig.year) !== yr;
    const curNo = numbers().get(orig.id);
    const wantsSpot = p.no != null && p.no > 0 && (moved || p.no !== curNo);
    if (moved || wantsSpot) Object.assign(row, placeInSection(ownSec, yr, wantsSpot ? p.no : 0, orig.id));
    row.history = [...histOf(orig), { by: me, at: now, action: tickOwn ? "更新备份" : "修改" }].slice(-30);
    ops.push({ fn: "saveJob", args: ["", row], soft: theirs("editor") && !orig.editor ? ["editor"] : [] });
    upsertLocalRow(row);
  } else {
    ops.push({ fn: "deleteJob", args: ["", orig.id] });
    removeLocalRow(orig.id);
  }
  if (twinBefore && !otherWanted && !dropOwn) {
    ops.push({ fn: "deleteJob", args: ["", twinBefore.id] });
    removeLocalRow(twinBefore.id);
  } else if (otherWanted || dropOwn) {
    const tw = twinBefore;
    if (tw) {
      const twRow = { ...tw, name: p.name, date, parts, year: yr, section: otherSec, updatedBy: me, updatedAt: now };
      if (sameDays) Object.assign(twRow, { date: tw.date || "", parts: tw.parts || "", year: tw.year }); else if (textDate) twRow.date = tw.date;
      if (theirs("name")) twRow.name = tw.name;
      if (dropOwn) Object.entries({ drive, editor: p.editor, notes: p.notes, link }).forEach(([k, v]) => { if (!theirs(k)) twRow[k] = v; });   // the half that stays keeps its own drive, editor and links
      if (tickOther) Object.assign(twRow, { drive, editor: p.editor || me, backupDate: stamp, notes: p.notes, link, backedUp: true });
      if (sectionOf(tw) !== otherSec || String(tw.year) !== String(twRow.year)) Object.assign(twRow, placeInSection(otherSec, String(twRow.year), 0, tw.id));
      twRow.history = [...histOf(tw), { by: me, at: now, action: tickOther ? "更新备份" : "修改" }].slice(-30);
      ops.push({ fn: "saveJob", args: ["", twRow] });
      upsertLocalRow(twRow);
    } else {
      const place = placeInSection(otherSec, yr, 0, "");
      const twRow = { id: newJobId(), name: p.name, date, parts, year: yr, section: otherSec,
        ...(dropOwn ? { drive, editor: p.editor, notes: p.notes, link } : {}),
        ...(tickOther ? { drive, editor: p.editor || me, backupDate: stamp, notes: p.notes, link, backedUp: true } : {}),
        ...place, history: [{ by: me, at: now, action: "新增" }, ...(tickOther ? [{ by: me, at: now, action: "更新备份" }] : [])],
        createdBy: me, createdAt: now, updatedBy: me, updatedAt: now };
      ops.push({ fn: "saveJob", args: ["", twRow], of: orig.id });
      upsertLocalRow(twRow);
    }
  }
  unhideDrives(yr);
  persistCache();
  return { ok: true, added: false, year: yr, ops, prevRows };
}
function jfSave(force) {
  if (!jf) return;
  const p = jfPayload(), bad = jfCheck(p);
  if (bad) { $("jfMsg").textContent = bad[0]; jfNeed(bad[1]); return; }
  if (session && session.offline) { $("jfMsg").textContent = "You're offline. Reconnect to save changes."; return; }
  p.force = !!force;
  const res = planJobWrite(p);
  if (!res.ok) {
    if (res.stale) { jf.gone = true; $("jfSave").disabled = $("jfDel").disabled = true; }
    if (res.dup) { $("jfMsg").innerHTML = `${esc(res.msg)} <button type="button" class="btn ghost sm" id="jfDup">Add it anyway</button>`; }
    else $("jfMsg").textContent = res.msg || "Backup didn't save.";
    return;
  }
  const r = jf.r, marked = p.tick.video || p.tick.photo, name = p.name;
  closeJob(); buzz();
  toast(marked ? `Marked backed up: ${name}` : r ? `Saved: ${name}` : `Added to ${res.year || jfYear()}: ${name}`);
  saved();
  if (!r && res.year) { bk.year = String(res.year); bk.cat = p.type === "photo" ? p.cat + PHOTO_SFX : p.cat; }
  drawAll();
  enqueueJobWrite(res.ops, res.prevRows, "Backup didn't save", name);
}
function jfDelete() {
  if (!jf || !jf.r) return;
  if (session && session.offline) { $("jfMsg").textContent = "You're offline. Reconnect to delete."; return; }
  const list = [jf.r, jf.tw].filter(Boolean);
  const prevRows = (data.rows || []).slice();
  const ops = list.map(x => ({ fn: "deleteJob", args: ["", x.id] }));
  list.forEach(x => removeLocalRow(x.id));
  persistCache();
  const name = splitJob(jf.r).title, wasJob = route.name === "job";
  closeJob(); buzz(); toast(`Deleted: ${name}`);
  if (wasJob) location.hash = "#/backup";
  drawAll();
  enqueueJobWrite(ops, prevRows, "Backup didn't delete it", `delete ${name}`);
}
$("jfType").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b || !jf) return; jf.type = b.dataset.v; jfType(); jfNoHint(); if ($("jobForm").dataset.step === "3") setTimeout(() => wizNext($("jobForm")), 260); });
// No.: empty = the job goes last; a number already taken = it goes in at that place and the ones after move down (Backup's own rule)
function jfNoHint() {
  const h = $("jfNoHint"); if (!jf) return;
  const d = (jfParts().find(x => x.date) || {}).date || "", y = d.slice(0, 4) || (jf.r ? String(jf.r.year) : String(new Date().getFullYear()));
  const cat = $("jfCat").value, sec = jf.r ? sectionOf(jf.r) : cat + (jf.type === "photo" ? PHOTO_SFX : "");
  const n = bkRows().filter(r => (!jf.r || r.id !== jf.r.id) && String(r.year) === y && sectionOf(r) === sec).length;
  const v = parseInt($("jfNo").value, 10);
  h.textContent = !cat ? "" : v > 0 && v <= n ? `It goes in as No. ${v} in ${sec} ${y}; No. ${v} to ${n} move down one.`
    : v > n + 1 ? `${sec} ${y} has ${n} jobs, so it goes last, as No. ${n + 1}.`
    : `Leave it empty and it goes last in ${sec} ${y}, as No. ${n + 1}. Type a number that's taken to put it in that place.`;
}
["jfNo", "jfCat"].forEach(id => $(id).addEventListener("input", jfNoHint));
$("jfParts").addEventListener("input", jfNoHint);
$("jfMarks").addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (!b || !jf) return; jf.tick[b.dataset.h] = !jf.tick[b.dataset.h]; if (jf.tick[b.dataset.h] && !$("jfEditor").value.trim()) $("jfEditor").value = session.name; buzz(); jfType(); });
$("jfDrives").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (!b || !jf) return; const d = b.dataset.d; jf.drives.has(d) ? jf.drives.delete(d) : jf.drives.add(d); jfDrives(); });
function jfAddDrive() { const d = $("jfDriveNew").value.trim().replace(/\s+/g, " ").toUpperCase(); if (!d || !jf) return; if (d.includes(",")) { $("jfMsg").textContent = "A drive name can't have a comma."; return; } if (!jf.extra.includes(d)) jf.extra.push(d); jf.drives.add(d); $("jfDriveNew").value = ""; jfDrives(); }
$("jfDriveAdd").addEventListener("click", jfAddDrive);
$("jfDriveNew").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); jfAddDrive(); } });
$("jfAddPart").addEventListener("click", () => { const ps = jfParts(); ps.push({ date: "", label: "" }); jfSetParts(ps); const ds = $("jfParts").querySelectorAll(".dmy-in"); ds[ds.length - 1].focus(); });
$("jfParts").addEventListener("click", e => { const b = e.target.closest(".jf-rm"); if (!b || !jf) return; const ps = jfParts(); ps.splice(+b.dataset.i, 1); jfSetParts(ps.length ? ps : [{ date: "", label: "" }]); jfDrives(); });
$("jfParts").addEventListener("change", () => { if (jf) jfDrives(); });
$("jfNoteChips").addEventListener("click", e => {
  const b = e.target.closest("[data-n]"); if (!b) return;
  const n = b.dataset.n, ln = n.toLowerCase(); let ps = $("jfNotes").value.split(/\s*&\s*/).map(x => x.trim()).filter(Boolean);
  if (ps.some(x => x.toLowerCase() === ln)) ps = ps.filter(x => x.toLowerCase() !== ln);
  else { if (/fullhd$/i.test(n)) ps = ps.filter(x => !/^(not yet )?fullhd$/i.test(x)); ps.push(n); }
  $("jfNotes").value = ps.join(" & "); jfNotes();
});
$("jfNotes").addEventListener("input", jfNotes);
$("jobForm").addEventListener("input", e => { if (e.target.id !== "jfMsg") { $("jfMsg").textContent = ""; e.target.closest(".need")?.classList.remove("need"); } });
$("jobForm").addEventListener("submit", e => { e.preventDefault(); jfSave(false); });
$("jfMsg").addEventListener("click", e => { if (e.target.closest("#jfDup")) jfSave(true); });
$("jfCancel").addEventListener("click", closeJob);
$("jobScrim").addEventListener("click", e => { if (e.target === $("jobScrim")) closeJob(); });
$("jfDel").addEventListener("click", () => {
  if (!jf || !jf.r) return;
  const list = [jf.r, jf.tw].filter(Boolean), n = list.length, num = numbers();
  $("jfCfmT").textContent = `Delete ${n} ${n === 1 ? "row" : "rows"} for everyone?`;
  $("jfCfmList").innerHTML = list.map(x => `<li><b>${esc(splitJob(x).title)}</b><small>${esc([x.year, sectionOf(x), num.has(x.id) ? "No." + String(num.get(x.id)).padStart(2, "0") : "", drivesOf(x).join(", ") || "No drive"].filter(Boolean).join(", "))}</small></li>`).join("");
  $("jfCfmYes").textContent = `Delete ${n} ${n === 1 ? "row" : "rows"}`;
  $("jfCfm").hidden = false; $("jfActs").hidden = true; $("jfMsg").textContent = ""; $("jfCfmNo").focus();
});
$("jfCfmNo").addEventListener("click", () => { $("jfCfm").hidden = true; $("jfActs").hidden = false; $("jfDel").focus(); });
$("jfCfmYes").addEventListener("click", jfDelete);
function newJob(pre) { openJob(null, pre && pre.name != null ? pre : null); }
document.addEventListener("click", e => { const b = e.target.closest("[data-job-edit]"); if (!b) return; openJob((data.rows || []).find(x => x.id === b.dataset.jobEdit) || null);
  if (b.classList.contains("bk-fix") && jf) {   // "Back up" on a row: the form opens with the missing halves ticked, ready for the drive and Save
    // one at a time: each click draws the two buttons again (1.0.15: only Video was ticked, and Photo stayed not backed up)
    for (let m, n = 0; n < 2 && (m = document.querySelector("#jfMarks .jf-mark:not(.done):not(.on)")); n++) m.click();
    const box = $("jfMarkBox"); if (box && !box.hidden) setTimeout(() => box.scrollIntoView({ block: "center", behavior: STILL ? "auto" : "smooth" }), 320);
  } });

// Check data: the same name twice (same year and category), or backed up with no drive or no editor
let chkScope = "year";
function drawCheck() {
  const rows = bkRows(), list = chkScope === "year" ? rows.filter(r => String(r.year) === bk.year) : rows, num = numbers();
  const g = new Map(); list.forEach(r => { const k = r.year + "|" + sectionOf(r) + "|" + normName(r.name); if (normName(r.name)) (g.get(k) || g.set(k, []).get(k)).push(r); });
  const groups = [["Same name twice", "Same year, category and name. Usually one of them should go, or be renamed.", [...g.values()].filter(x => x.length > 1).flat()],
    ["Backed up, no drive", "Marked as backed up, but no drive is filled in.", list.filter(r => !selfUnbacked(r) && !drivesOf(r).filter(d => d !== "未知").length)],
    ["Backed up, no editor", "Marked as backed up, but no editor is filled in.", list.filter(r => !selfUnbacked(r) && !String(r.editor || "").trim())]];
  const total = groups.reduce((n, x) => n + x[2].length, 0);
  $("chkYear").textContent = bk.year;
  $("chkScope").querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === chkScope));
  $("chkSum").textContent = total ? `${total} to look at in ${chkScope === "year" ? bk.year : "all years"}. Tap one to open it.` : "";
  $("chkList").innerHTML = total ? groups.filter(x => x[2].length).map(([t, d, l]) => `<section class="chk-g"><h4>${esc(t)}<span>${l.length}</span></h4><p class="muted small">${esc(d)}</p>
    ${l.slice(0, 60).map(r => `<a class="chk-item" href="#/job/${encodeURIComponent(r.id)}"><b>${esc(splitJob(r).title)}</b><small>${[r.year, sectionOf(r), num.has(r.id) ? "No." + String(num.get(r.id)).padStart(2, "0") : "", drivesOf(r).join(", ") || "No drive"].filter(Boolean).map(esc).join(", ")}</small></a>`).join("")}
    ${l.length > 60 ? `<p class="muted small">And ${l.length - 60} more. Pick one year to see them all.</p>` : ""}</section>`).join("")
    : `<div class="chk-ok"><b>All good</b><small>No repeated names, and every backed-up job has a drive and an editor${chkScope === "year" ? " in " + esc(bk.year) : ""}.</small></div>`;
}
$("bkCheck").addEventListener("click", () => { chkScope = "year"; drawCheck(); sheetShow($("chkScrim")); buzz(); });
$("chkScope").addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (b) { chkScope = b.dataset.v; drawCheck(); } });
const closeChk = () => { sheetHide($("chkScrim")); };
$("chkClose").addEventListener("click", closeChk);
$("chkScrim").addEventListener("click", e => { if (e.target === $("chkScrim") || e.target.closest(".chk-item")) closeChk(); });

// Export: the year as the original Studio M_Backup Excel file, laid out by Classic Backup's own export (title bars, orange
// headers, red rows for not backed up, dates, links, print setup). If that can't run (offline: the Excel library comes from
// the internet), a plain CSV of the Sheet's Jobs columns instead.
const FIELDS = ["id", "year", "section", "sec", "ord", "no", "name", "parts", "date", "drive", "editor", "backupDate", "backedUp", "notes", "link", "secTitle", "sheet", "history", "createdBy", "createdAt", "updatedBy", "updatedAt"];
// The Mac app's window can't download (it drops the file without a word), so there the shell writes it to Downloads. Also used
// by Classic Backup's own Export (tools/build.mjs). Says where the file went, "" in a browser
const saveFile = window.mSaveFile = async (blob, name) => {
  const T = window.__TAURI__ && window.__TAURI__.core;
  if (T) { await T.invoke("save_file", { name, data: [...new Uint8Array(await blob.arrayBuffer())] }); return " to Downloads"; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return ""; };
$("bkExport").addEventListener("click", async () => {
  const b = $("bkExport"); if (b.classList.contains("busy")) return;
  const y = bk.year, rows = bkRows().filter(r => String(r.year) === y);
  b.classList.add("busy");
  let out = null;
  try {
    if (!classicState().ready) {
      loadBackup();
      for (let i = 0; i < 66 && !classicState().ready; i++) await new Promise(r => setTimeout(r, 120));
    }
    const w = classicWin();
    if (classicState().ready && w && w.mExport) out = await w.mExport(y, JSON.stringify(data.rows || []));
  } catch (e) {} finally { b.classList.remove("busy"); }
  const save = async (blob, name, msg) => { try { const at = await saveFile(blob, name); toast(msg + at); buzz(); } catch (e) { toast(`Couldn't save the file: ${e.message || e}`); } };
  if (out) return save(new Blob([out.data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), out.name, `Exported ${out.n != null ? out.n : rows.length} jobs from ${y}`);
  const cell = v => { v = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  save(new Blob(["\ufeff" + [FIELDS.join(","), ...rows.map(r => FIELDS.map(f => cell(r[f])).join(","))].join("\r\n")], { type: "text/csv" }), `Studio M Backup ${y}.csv`, `Excel layout unavailable (offline?), exported ${rows.length} rows from ${y} as CSV`);
});

// ---------------------------------------------------------------- team
// One card per person: this year's jobs and what isn't backed up, the next shoot, the birthday. Below: sign-up requests
// (admins and above), everyone grouped by role with birthdays, role and Remove where you're allowed, changing your
// own PIN, and the activity log (admins and above).
// Roles: boss > 小M > admin > member. The server checks every one of these; the buttons only show what will work.
let birthdays = {}, memArmed = null, teamOk = false, ppl = null, pplAt = 0, pplOld = false, logRows = null;
const RANK = { member: 1, admin: 2, xiaom: 3, boss: 4 }, ROLE_NAME = { boss: "Boss", xiaom: "M", admin: "Admin", member: "Member" };
const myRank = () => RANK[(ppl && ppl.me.role) || (data.me && data.me.role) || "member"] || 1;
const roleOf = n => { const p = ppl && ppl.people.find(x => x.name === n); return p ? p.role : "member"; };
const canRemove = n => n !== session.name && (pplOld || (roleOf(n) !== "boss" && myRank() >= 2 && RANK[roleOf(n)] < myRank()));
const canReset = n => !pplOld && myRank() >= 2 && n !== session.name && RANK[roleOf(n)] <= myRank();
const canRole = n => !pplOld && myRank() >= 3 && n !== session.name && !["boss", "xiaom"].includes(roleOf(n));
const bdayText = v => { const m = /^(\d{4}|-{0,4})-?(\d{2})-(\d{2})$/.exec(v || ""); return m ? `${+m[3]} ${MON[+m[2] - 1]}` : ""; };
async function loadPeople(force) {
  if (!session || session.offline || pplOld || (!force && Date.now() - pplAt < 30000)) return;
  if (!force && !ppl && pplAt) return;   // the first load is still on its way
  pplAt = Date.now();
  try { ppl = await M.api("people"); }
  catch (e) { if (/Unknown call/.test(e.message)) pplOld = true; else { pplAt = 0; return; } }   // an older MApp.gs: the plain list, as before
  if (route.name === "team") drawTeam();
  if (myRank() < 2) $("teamLog").hidden = true;
}
async function loadLog() {
  if (!session || myRank() < 2 || pplOld || session.offline) { $("teamLog").hidden = true; return; }
  $("teamLog").hidden = false; $("logList").innerHTML = logRows ? $("logList").innerHTML : '<p class="muted small">Loading…</p>';
  try { logRows = await M.api("auditLog", [150]); drawLog(); } catch (e) { $("logList").innerHTML = `<p class="msg">${esc(e.message)}</p>`; }
}
$("logMore").addEventListener("click", () => { fx("tap"); loadLog(); });
const when = iso => { const d = new Date(iso); if (isNaN(d)) return esc(iso); const t = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return ymd(d) === ymd(new Date()) ? `Today ${t}` : `${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? " " + d.getFullYear() : ""} ${t}`; };
const LOG_KIND = a => /fail|refused|rejected|removed/.test(a) ? "bad" : /approved|added|signed up|role/.test(a) ? "key" : "";
function drawLog() {
  const rs = logRows || [];
  $("logList").innerHTML = rs.length ? rs.map(r => `<div class="lg ${LOG_KIND(r.action)}">
    <time>${when(r.at)}</time>
    <p><b>${esc(r.who || "Someone")}</b> ${esc(r.action)}${r.target && r.target !== r.who ? ` <b>${esc(r.target)}</b>` : ""}${r.detail ? `<span class="muted"> ${esc(r.detail)}</span>` : ""}</p>
    <span class="lg-from">${esc(r.ip || "no IP")}${r.device ? `<br>${esc(r.device)}` : ""}</span></div>`).join("") : '<p class="muted small">Nothing recorded yet.</p>';
}
function drawReq() {
  const pend = (ppl && ppl.pending) || [];
  $("teamReq").hidden = !pend.length || myRank() < 2;
  $("reqN").textContent = pend.length;
  $("reqList").innerHTML = pend.map(p => `<div class="rq" data-id="${esc(p.id)}"><span class="hub ed">${esc(initials(p.name))}</span>
    <div class="rq-who"><b>${esc(p.name)}</b><span class="muted small">${esc(p.gmail)}</span><span class="muted small">Birthday ${esc(bdayText(p.birthday) || "?")}, asked ${when(p.at)}${p.ip ? ", from " + esc(p.ip) : ""}</span></div>
    <div class="rq-act"><button type="button" class="btn ghost sm" data-rq="reject">Reject</button><button type="button" class="btn sm" data-rq="approve">Approve</button></div></div>`).join("");
}
$("reqList").addEventListener("click", async e => {
  const b = e.target.closest("[data-rq]"); if (!b || b.disabled) return;
  const row = b.closest(".rq"), p = ppl.pending.find(x => x.id === row.dataset.id), yes = b.dataset.rq === "approve";
  row.querySelectorAll("button").forEach(x => { x.disabled = true; }); $("reqMsg").textContent = "";
  try { ppl = await M.api(b.dataset.rq, [row.dataset.id]); fx(yes ? "ok" : "off"); toast(`${p.name} ${yes ? "approved. They can sign in now." : "rejected"}`);
    drawReq(); if (yes) refresh(); else drawTeam(); if (logRows) loadLog(); }
  catch (err) { $("reqMsg").textContent = err.message; fx("err"); row.querySelectorAll("button").forEach(x => { x.disabled = false; }); }
});
// one card per person, highest role first. Edit opens the card's own settings: birthday, role, a new PIN, Remove.
let editOpen = null;
const PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const canEdit = n => n === session.name ? n !== "M" : (canRole(n) || canReset(n) || canRemove(n) || myRank() >= 2);
function cardEditor(p) {
  const n = p.name, bot = p.role === "xiaom", v = birthdays[n] || "", m = /(\d{2})-(\d{2})$/.exec(v), yy = /^(\d{4})-/.exec(v);
  const y0 = new Date().getFullYear(), years = Array.from({ length: 67 }, (_, i) => y0 - 14 - i);
  const bd = bot ? "" : `<div class="te-row"><span class="te-l">Birthday</span><div class="te-bd"><select data-bd="m" aria-label="Month"><option value="">Month</option>${MON.map((x, i) => `<option value="${String(i + 1).padStart(2, "0")}"${m && +m[1] === i + 1 ? " selected" : ""}>${x}</option>`).join("")}</select>
    <select data-bd="d" aria-label="Day"><option value="">Day</option>${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, "0")}"${m && +m[2] === i + 1 ? " selected" : ""}>${i + 1}</option>`).join("")}</select>
    <select data-bd="y" aria-label="Year"><option value="">Year</option>${years.map(x => `<option${yy && +yy[1] === x ? " selected" : ""}>${x}</option>`).join("")}</select></div></div>`;
  const role = canRole(n) ? `<div class="te-row"><span class="te-l">Role</span><div class="seg te-role" data-role="${esc(n)}"><button type="button" data-v="member" class="${p.role === "member" ? "on" : ""}">Member</button><button type="button" data-v="admin" class="${p.role === "admin" ? "on" : ""}">Admin</button></div></div>` : "";
  const pin = canReset(n) ? `<form class="te-row rp-form" data-for="${esc(n)}"><span class="te-l">New PIN</span><div class="te-pin"><input type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" placeholder="6 digits" aria-label="New PIN for ${esc(n)}" autocomplete="new-password" required><button class="btn ghost sm">Set PIN</button></div></form>` : "";
  const rm = canRemove(n) ? `<button type="button" class="btn ghost sm rm${memArmed === n ? " armed" : ""}" data-rm="${esc(n)}">${memArmed === n ? `Remove ${esc(n)}?` : "Remove from team"}</button>` : "";
  const meta = p.gmail ? `<p class="muted small te-mail">${esc(p.gmail)}</p>` : "";
  return `<div class="tm-edit"><div class="tm-edit-in">${meta}${bd}${role}${pin}${rm ? `<div class="te-foot">${rm}</div>` : ""}</div></div>`;
}
function drawTeam() {
  if (!session) return;
  loadPeople();
  const g = $("teamGrid");
  // a half-picked birthday or a PIN being typed stays as it is through the minute refresh
  if (g.querySelector(".tm-edit :focus") || [...g.querySelectorAll(".tm-add input")].some(x => x.value || x === document.activeElement) || [...g.querySelectorAll(".te-bd")].some(r => { const v = [...r.querySelectorAll("select")].map(x => !!x.value); return v.some(Boolean) && !v.every(Boolean); })) return;
  birthdays = Object.assign({}, data.birthdays || {});
  const y = String(new Date().getFullYear()), today = ymd(new Date());
  const people = ppl && !pplOld ? ppl.people.slice() : team.map(n => ({ name: n, role: "member" }));
  people.sort((a, b) => (RANK[b.role] || 0) - (RANK[a.role] || 0));
  g.innerHTML = people.map((p, i) => {
    const n = p.name, ro = p.role, bot = ro === "xiaom", open = editOpen === n && canEdit(n);
    const rs = rowsOf(y).filter(r => edsOf(r).includes(n)), un = rs.filter(unbacked).length, ok = rs.length - un;
    const next = shoots.filter(s => crewOf(s).includes(n)).map(s => ({ s, d: datesOf(s).sort().find(d => d >= today) })).filter(x => x.d).sort((a, b) => a.d < b.d ? -1 : 1)[0];
    const bd = bdayText(birthdays[n]);
    const body = bot ? `<p class="tm-next muted">Signs in like everyone else. It can approve sign-ups, change roles and remove admins and members.</p>`
      : `<div class="tm-stats"><a href="#/editor/${encodeURIComponent(n)}"><b>${rs.length}</b><span>${rs.length === 1 ? "job" : "jobs"} in ${y}</span></a>
        <a href="#/editor/${encodeURIComponent(n)}" class="${un ? "red" : ""}"><b>${un}</b><span>not backed up</span></a></div>
      <div class="bar" aria-hidden="true"><i class="ok" style="flex-grow:${ok}"></i><i class="no" style="flex-grow:${un}"></i>${rs.length ? "" : '<i style="flex-grow:1"></i>'}</div>
      <p class="tm-next">${next ? `Next shoot <a href="#/calendar/${esc(encodeURIComponent(next.d))}">${esc(fmtDay(next.d))}</a>, ${esc(next.s.name)}.` : '<span class="muted">No shoots coming up.</span>'}</p>`;
    return `<article class="tm${n === session.name ? " me" : ""}${bot ? " bot" : ""}${open ? " editing" : ""}" data-n="${esc(n)}" style="--i:${i}">
      <div class="tm-h"><span class="tm-av r-${ro}">${bot ? "M" : esc(initials(n))}</span><div><span class="tm-name"><b>${esc(n)}</b>${n === session.name ? '<span class="tag">You</span>' : ""}${ro !== "member" && !bot ? `<span class="role r-${ro}">${ROLE_NAME[ro]}</span>` : ""}</span><span class="muted small">${bot ? "Studio assistant" : bd ? "Birthday " + esc(bd) : "No birthday yet"}${!bot && p.hasPin === false ? ", no PIN yet" : ""}</span></div>
        ${canEdit(n) ? `<button type="button" class="ibtn tm-ed" data-ed="${esc(n)}" aria-expanded="${open}" aria-label="Edit ${esc(n)}" title="Edit">${PEN}</button>` : ""}</div>
      ${body}${canEdit(n) ? cardEditor(p) : ""}
    </article>`;
  }).join("") + (pplOld || myRank() >= 2 ? `<form class="tm tm-add" style="--i:${people.length}"><span class="tm-av r-member" aria-hidden="true">+</span><input maxlength="40" placeholder="Add someone by name" aria-label="New member's name" autocomplete="off"><button class="btn ghost sm">Add</button></form>` : "");
  drawReq();
}
async function saveTeam(members, bd, msg) {
  // never write a team list that didn't come from a good load, or one without you in it: that would wipe the list in Backup too
  if (!teamOk || !(members.includes(session.name) || session.name === "M")) { $("memMsg").textContent = "The team list hasn't loaded yet. Try again in a moment."; return; }
  const prevT = team, prevB = birthdays;
  team = members; birthdays = bd; data.team = members; data.birthdays = bd; drawTeam(); drawSide();
  try {
    if (!DEMO) {   // the whole list is written, so start from today's: only the birthdays changed here are changed there
      const now = await M.api("getAll"), all = Object.assign({}, now.birthdays || {}), ms = now.team || prevT;
      new Set([...Object.keys(prevB), ...Object.keys(bd)]).forEach(n => { if (same(prevB[n], bd[n])) return; if (bd[n]) all[n] = bd[n]; else delete all[n]; });
      members = [...ms, ...members.filter(n => !prevT.includes(n) && !ms.includes(n))]; bd = all; team = members; birthdays = bd; data.team = members; data.birthdays = bd;
    }
    await M.api("setTeam", ["", members, bd]); toast(msg); buzz(); pplAt = 0; loadPeople(); }
  catch (err) { team = prevT; birthdays = prevB; data.team = prevT; data.birthdays = prevB; drawTeam(); $("memMsg").textContent = err.message; }
}
flipGrid($("teamGrid"));
$("teamGrid").addEventListener("change", e => {
  const row = e.target.closest(".te-bd"); if (!row) return;
  const n = e.target.closest(".tm").dataset.n, m = row.querySelector('[data-bd="m"]').value, d = row.querySelector('[data-bd="d"]').value, y = row.querySelector('[data-bd="y"]').value;
  if (!(m && d && y) && (m || d || y)) return;   // wait for all three (Backup keeps the year for the zodiac hat)
  const bd = Object.assign({}, birthdays);
  if (m) bd[n] = `${y}-${m}-${d}`; else delete bd[n];
  if (m && !parseYmd(bd[n])) { $("memMsg").textContent = "That day doesn't exist."; return; }
  $("memMsg").textContent = ""; document.activeElement.blur(); saveTeam(team, bd, m ? `Birthday saved for ${n}` : `Birthday cleared for ${n}`);
});
$("teamGrid").addEventListener("submit", async e => {
  e.preventDefault();
  const add = e.target.closest(".tm-add");
  if (add) {
    const inp = add.querySelector("input"), n = inp.value.trim().replace(/\s+/g, " ");
    if (!n) return;
    if (team.some(x => x.toLowerCase() === n.toLowerCase())) { $("memMsg").textContent = `${n} is already on the team.`; return; }
    if (/[,<>"]/.test(n) || n === "M") { $("memMsg").textContent = "Use letters and spaces only."; return; }
    inp.value = ""; inp.blur(); $("memMsg").textContent = "";
    saveTeam([...team, n], birthdays, `${n} added. They pick a PIN with First time.`); return;
  }
  const f = e.target.closest(".rp-form"); if (!f) return;
  const n = f.dataset.for, v = f.querySelector("input").value;
  if (!/^\d{6}$/.test(v)) { $("memMsg").textContent = "PIN is 6 digits"; return; }
  f.querySelector("button").disabled = true; $("memMsg").textContent = "";
  try { ppl = await M.api("setPinFor", [n, v]); fx("ok"); toast(`New PIN set for ${n}. Tell them in person.`); if (logRows) loadLog(); f.querySelector("input").value = ""; f.querySelector("input").blur(); }
  catch (err) { $("memMsg").textContent = err.message; fx("err"); }
  f.querySelector("button").disabled = false;
});
$("teamGrid").addEventListener("click", async e => {
  const ed = e.target.closest("[data-ed]");
  if (ed) {
    const n = ed.dataset.ed, card = ed.closest(".tm"); editOpen = editOpen === n ? null : n; memArmed = null;
    $("teamGrid").querySelectorAll(".tm.editing").forEach(c => { if (c !== card) { c.classList.remove("editing"); c.querySelector("[data-ed]").setAttribute("aria-expanded", "false"); } });
    card.classList.toggle("editing", editOpen === n); ed.setAttribute("aria-expanded", String(editOpen === n)); fx(editOpen === n ? "open" : "close"); return;
  }
  const rb = e.target.closest(".te-role button");
  if (rb) {
    const seg = rb.parentElement, n = seg.dataset.role, v = rb.dataset.v; if (rb.classList.contains("on")) return;
    seg.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === rb)); $("memMsg").textContent = "";
    try { ppl = await M.api("setRole", [n, v]); fx("ok"); toast(`${n} is now ${v === "admin" ? "an admin" : "a member"}`); if (logRows) loadLog(); }
    catch (err) { $("memMsg").textContent = err.message; fx("err"); }
    drawTeam(); return;
  }
  const b = e.target.closest("[data-rm]"); if (!b) return;
  const n = b.dataset.rm;
  if (memArmed !== n) { memArmed = n; fx("tap"); b.classList.add("armed"); b.textContent = `Remove ${n}?`; setTimeout(() => { if (memArmed === n) { memArmed = null; b.classList.remove("armed"); b.textContent = "Remove from team"; } }, 3000); return; }
  memArmed = null; editOpen = null;
  if (pplOld) { const bd = Object.assign({}, birthdays); delete bd[n]; saveTeam(team.filter(x => x !== n), bd, `${n} removed`); return; }
  b.disabled = true; $("memMsg").textContent = "";
  try { ppl = await M.api("removeMember", [n]); fx("off"); toast(`${n} removed`); refresh(); if (logRows) loadLog(); }
  catch (err) { $("memMsg").textContent = err.message; fx("err"); b.disabled = false; }
  drawTeam();
});

// ---------------------------------------------------------------- shoot form
// a question before something is deleted, in the app itself: the Mac app's window has no confirm() (it always answered "no",
// so deleting a shoot and removing copies did nothing there)
let askEnd = null;
function askFirst(title, list, yes) {
  if (askEnd) askEnd(false);
  $("askT").textContent = title; $("askYes").textContent = yes;
  $("askList").innerHTML = list.filter(Boolean).map(x => `<li><small>${esc(x)}</small></li>`).join("");
  const from = document.activeElement; sheetShow($("askScrim")); $("askNo").focus();
  return new Promise(ok => { askEnd = v => { askEnd = null; sheetHide($("askScrim")); if (from && from.isConnected) from.focus(); ok(v); }; });
}
$("askYes").addEventListener("click", () => askEnd && askEnd(true));
$("askNo").addEventListener("click", () => askEnd && askEnd(false));
$("askScrim").addEventListener("click", e => { if (e.target === $("askScrim") && askEnd) askEnd(false); });

let editing = null, sfType = "both", sfCrew = new Set();
function openShoot(s, onSaved) {
  editing = { ...s, onSaved, had: !!s.id && shoots.some(x => x.id === s.id) };
  const ds = datesOf(s).sort();
  $("sfTitle").textContent = s.id ? "Edit shoot" : "New shoot";
  $("sfName").value = s.name || ""; $("sfFrom").value = ds[0] || ""; $("sfTo").value = ds.length > 1 ? ds[ds.length - 1] : "";
  syncDmy($("sfFrom")); syncDmy($("sfTo"));
  $("sfLoc").value = s.location || ""; $("sfTime").value = timeOf(s); $("sfNotes").value = notesOf(s); $("sfMsg").textContent = "";
  sfType = s.type || "both"; sfCrew = new Set(crewOf(s));
  drawSeg(); drawCrew(); $("sfDel").hidden = !s.id; sheetShow($("shootScrim"));
  if (!s.id) wizOn($("shootForm"), { titles: ["What's the shoot?", "When and where?", "Video or photo?", "Who's going?"],
    check: i => i === 0 && !$("sfName").value.trim() ? ["Fill in the name.", "sfName"] : i === 1 && !$("sfFrom").value ? ["Pick the day.", "sfFrom"] : null,
    need: b => { $("sfMsg").textContent = b[0]; const el = $(b[1]); (el && el._dmy || el).focus(); } });
  else { wizOff($("shootForm")); $("sfName").focus(); }
}
function drawSeg() { document.querySelectorAll("#sfType button").forEach(b => b.classList.toggle("on", b.dataset.v === sfType)); }
function drawCrew() { $("sfCrew").innerHTML = team.map(n => `<button type="button" class="${sfCrew.has(n) ? "on" : ""}" data-n="${esc(n)}">${esc(n)}</button>`).join(""); }
$("sfType").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { sfType = b.dataset.v; drawSeg(); if ($("shootForm").dataset.step === "3") setTimeout(() => wizNext($("shootForm")), 260); } });
$("sfCrew").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const n = b.dataset.n; sfCrew.has(n) ? sfCrew.delete(n) : sfCrew.add(n); drawCrew(); });
const closeShoot = () => { sheetHide($("shootScrim")); editing = null; };
$("sfCancel").addEventListener("click", closeShoot);
$("shootScrim").addEventListener("click", e => { if (e.target === $("shootScrim")) closeShoot(); });
$("shootForm").addEventListener("submit", e => {
  if (!editing) return e.preventDefault();   // Save pressed twice
  e.preventDefault();
  const was = datesOf(editing).sort(), f = $("sfFrom").value, t = $("sfTo").value, kept = was.length > 1 && f === was[0] && (t || f) === was[was.length - 1];
  const dates = kept ? was : range(f, t);   // days apart (2, 5 and 9 Jan) stay apart unless From or To was changed
  if (!dates.length) { $("sfMsg").textContent = "Pick the date"; return; }
  if (!kept && t && dates[dates.length - 1] < t) { $("sfMsg").textContent = `A shoot can be ${RANGE_MAX} days at most.`; return; }
  if (MSched.pack($("sfTime").value.trim(), $("sfNotes").value.trim()).length > 4000) { $("sfMsg").textContent = "The notes are too long: 4,000 letters at most, the rest would be cut off."; $("sfNotes").focus(); return; }
  const now = new Date().toISOString(), old = editing;
  const s = { id: old.id || uid(), name: $("sfName").value.trim(), dates: dates.join(","), location: $("sfLoc").value.trim(), type: sfType,
    crew: [...sfCrew].join(","), notes: MSched.pack($("sfTime").value.trim(), $("sfNotes").value.trim()), jobId: old.jobId || "",
    createdBy: old.createdBy || session.name, createdAt: old.createdAt || now, updatedBy: session.name, updatedAt: now };
  // changed by someone else while the form was open: what you didn't touch is theirs
  const cur = old.id && shoots.find(x => x.id === old.id);
  if (old.had && !cur) { $("sfMsg").textContent = "This shoot isn't in the Calendar any more. It may have been deleted."; return; }
  if (cur && cur.updatedAt !== old.updatedAt) {
    if (s.name === String(old.name || "").trim()) s.name = cur.name; if (s.dates === was.join(",")) s.dates = datesOf(cur).join(","); if (s.location === String(old.location || "").trim()) s.location = cur.location || "";
    if (s.type === (old.type || "both")) s.type = cur.type || "both"; if (s.crew === crewOf(old).join(",")) s.crew = crewOf(cur).join(","); s.jobId = cur.jobId || "";
    const tm = $("sfTime").value.trim(), nt = $("sfNotes").value.trim(); s.notes = MSched.pack(tm === timeOf(old) ? timeOf(cur) : tm, nt === notesOf(old).trim() ? notesOf(cur) : nt);
  }
  const prevShoots = shoots.slice();
  const i = shoots.findIndex(x => x.id === s.id); if (i < 0) shoots.push(s); else shoots[i] = s;
  persistCache(); closeShoot(); toast("Shoot saved"); saved(); selDay = dates[0]; const d = parseYmd(dates[0]); calY = d.getFullYear(); calM = d.getMonth();
  drawAll();
  if (old.onSaved) old.onSaved(s);
  enqueueWrite([{ fn: "saveShoot", args: ["", s] }], { shoots: prevShoots }, "Shoot didn't save", s.name);
});
$("sfDel").addEventListener("click", async () => {
  const e0 = editing; if (!e0 || !await askFirst(`Delete "${e0.name}"?`, [datesOf(e0).map(fmtDay).join(", ")], "Delete") || editing !== e0) return;
  const id = editing.id, prevShoots = shoots.slice();
  shoots = shoots.filter(x => x.id !== id);
  persistCache(); closeShoot(); toast("Shoot deleted"); drawAll();
  enqueueWrite([{ fn: "deleteShoot", args: ["", id] }], { shoots: prevShoots }, "Shoot didn't delete", `delete ${e0.name}`);
});

// ---------------------------------------------------------------- Ask M (AI)
// Any OpenAI-compatible chat server. Default: Hermes Agent on this Mac (its API server: `hermes gateway` with
// API_SERVER_ENABLED=true, port 8642, Bearer API_SERVER_KEY). Others: Ollama / LM Studio, or a cloud API with a key.
// Default on the phone and the web: DeepSeek through the studio's own server (MApp.gs keeps the key; nothing to fill in).
const AI_PROVIDERS = {
  studio: { label: "DeepSeek (Studio M)", url: "", model: "deepseek-chat", hint: "Uses the studio's DeepSeek key, kept on the Studio M server. Nothing to fill in here." },
  hermes: { label: "Hermes Agent (this Mac)", url: "http://127.0.0.1:8642/v1", model: "hermes-agent",
    hint: "In ~/.hermes/.env set API_SERVER_ENABLED=true and API_SERVER_KEY, run `hermes gateway`, and paste that key below." },
  ollama: { label: "Ollama (this Mac)", url: "http://127.0.0.1:11434/v1", model: "hermes3", hint: "No key needed. Model = a name from `ollama list`." },
  lmstudio: { label: "LM Studio (this Mac)", url: "http://127.0.0.1:1234/v1", model: "", hint: "Start the server in LM Studio. No key needed." },
  openai: { label: "OpenAI", url: "https://api.openai.com/v1", model: "gpt-4o-mini", hint: "Paste an OpenAI API key." },
  anthropic: { label: "Claude (Anthropic)", url: "https://api.anthropic.com/v1", model: "claude-sonnet-5-5", hint: "Paste an Anthropic API key." },
  openrouter: { label: "OpenRouter", url: "https://openrouter.ai/api/v1", model: "nousresearch/hermes-4-70b", hint: "Paste an OpenRouter API key." },
  custom: { label: "Other (OpenAI-compatible)", url: "", model: "", hint: "Any server with /v1/chat/completions." },
  off: { label: "M only (no AI)", url: "", model: "", hint: "No AI: M answers on this device from its own brain (backups, shoots, drives, who's free, summaries, adding a shoot). Instant, free, works offline." }
};
const aiCfg = () => {
  const c = store.get("mAI", null);
  // nothing chosen yet, or the Mac-only Hermes default on a phone / the web: the studio's DeepSeek
  if (!c || (!window.__TAURI__ && c.prov === "hermes" && !c.key)) return { prov: "studio", url: "", model: AI_PROVIDERS.studio.model, key: "" };
  return c;
};
const jobLine = r => [r.name, r.date || r.year, sectionOf(r), "drive " + (r.drive || "-"), "editor " + (r.editor || "-"),
  unbacked(r) ? "NOT backed up" : `backed up${r.backedUp && r.backedUp !== true ? " (" + r.backedUp + ")" : ""}${r.backupDate ? " " + r.backupDate : ""}`,
  r.notes ? "notes " + String(r.notes).slice(0, 120) : "", splitJob(r).parts.length ? "days " + splitJob(r).parts.map(fmtPart).join("; ").slice(0, 200) : "",
  r.link ? "link " + r.link : ""].filter(Boolean).join(" | ");
// the jobs whose name, drive, editor, section, year or date match words in the question (best first)
const STOP = ["the", "and", "where", "which", "what", "is", "are", "my", "job", "jobs", "drive", "in", "on", "of", "for", "was", "did"];
const wordsOf = q => (String(q || "").toLowerCase().match(/[a-z0-9&]{2,}|[一-鿿]{2,}/g) || []).filter(w => !STOP.includes(w));
// every row as M's finder reads it (kept per row: an edited job is a new row)
const askCache = new WeakMap();
const askRows = () => (data.rows || []).map(r => { let x = askCache.get(r); if (!x) { x = { r, id: r.id, name: String(r.name || ""), date: r.date || "", side: [r.drive, r.editor, r.year, r.date].filter(Boolean).join(" "),
  more: [r.notes, baseOf(sectionOf(r)), ...splitJob(r).parts.map(p => p.label)].filter(Boolean).join(" ") }; askCache.set(r, x); } return x; });
const askNames = () => [...team, ...Object.keys(learnDb().nick)].filter(n => n.length > 1);
function findJobs(q, max) {
  const hit = window.MBrain ? MBrain.find(q, askRows(), askNames()).hits.map(x => x.r) : []; if (hit.length) return hit.slice(0, max || 25);
  const words = wordsOf(q);   // no name in it: a drive, an editor, a date
  if (!words.length) return [];
  return (data.rows || []).map(r => {
    const hay = [r.name, r.drive, r.editor, r.section, r.year, r.date].join(" ").toLowerCase();
    return { r, n: words.filter(w => hay.includes(w)).length };
  }).filter(x => x.n).sort((a, b) => b.n - a.n || String(b.r.date || "").localeCompare(String(a.r.date || ""))).slice(0, max || 25).map(x => x.r);
}
function aiSystem(q, about, cards) {
  const now = new Date(), today = ymd(now), year = String(now.getFullYear());
  const upcoming = shoots.filter(s => datesOf(s).some(d => d >= today)).slice(0, 30).map(s => `${s.name} | ${s.dates} | ${timeOf(s)} | ${s.location || ""} | ${s.type} | crew ${s.crew || "-"}`);
  const notBacked = (data.rows || []).filter(unbacked).sort(byDate).slice(0, 60)
    .map(r => `${r.name} (${sectionOf(r)}, editor ${r.editor || "-"}, drive ${r.drive || "-"})`);
  const found = [...new Set([...findJobs(q), ...(about || [])])].slice(0, 25).map(jobLine), ys = yearsAll().slice(-3).reverse();
  const totals = ys.map(y => { const js = jobsOf(rowsOf(y)); return `${y}: ${rowsOf(y).length} jobs, ${rowsOf(y).filter(unbacked).length} not backed up (Video and Photo counted apart, as on Home), which is ${js.length} events, ${js.filter(j => j.un).length} not fully backed up; drives ${drivesIn(y).map(d => `${d.name} ${d.n} jobs${d.un ? " (" + d.un + " not backed up)" : ""}`).join(", ") || "-"}; editors ${editorsIn(y).filter(e => e.n).map(e => `${e.name} ${e.n}`).join(", ") || "-"}`; });
  return `You are M, the assistant in M Workspace, the Studio M Production team app (event video and photo). Today is ${today} (${WD[(now.getDay() + 6) % 7]}).
Team: ${team.join(", ")}. You are talking with ${session.name}. Answer in the language they write in; Markdown is fine.
Your personality: you are 小M, the team's little camera buddy: cheeky, giggly, easily excited, a bit clumsy, and very loyal to the team. You talk like an excitable little sidekick: short bursts, a playful word or a giggle now and then ("嘻嘻", "wah~", "yeay!", "lai lai lai!", "aiyo"), a little Malaysian flavour (lah, leh) when they write casually, the odd emoji. You cheer when work is done and fret (cutely) about jobs not backed up. Keep the fun to a word or two per reply: the facts (dates, names, drives, jobs) are always exact and come first, and you never make anything up to be funny. When they are stressed or it's serious, be calm and helpful.
When they want to add shoots, write one short line, then one block per shoot like this (every day of the shoot):
\`\`\`shoot
{"name":"short event name","dates":["YYYY-MM-DD"],"time":"2.30pm - 8.30pm or morning, empty if not given","location":"","type":"video|photo|both","crew":["Hang"],"notes":""}
\`\`\`
A pasted schedule with many events (a WhatsApp list) gets one block for every event, all in this one reply, nothing between the blocks; never say you'll do them one by one. One date with two numbered events is two blocks. crew: only team members (match nicknames and tags like "@JHang" or "Mun (Studio M)" to the team name). Everything else goes in notes, short: times, roles, people outside the team, gear, TBC.
type: video if only video, photo if only photo, otherwise both. The app shows each block as a card they confirm. Never say a shoot is saved; they save it from the cards.
Upcoming shoots:
${upcoming.join("\n") || "none"}
Jobs not backed up in ${year} (Video and Photo are separate rows; a job counts as backed up only when both are):
${notBacked.join("\n") || "none"}
Totals (exact, use these for any "how many"):
${totals.join("\n") || "none"}
When they ask where something is (a job, a drive, an editor's jobs), answer from these. A message that is only a name means "tell me about that job". Short follow-ups ("which drive?", "谁剪的") are about the jobs talked about just before. If the answer isn't in this data, say so and ask one short question; never guess a drive, a date or a person.${cards ? "\nThe app shows a card for each matching job under your reply (date, drive, editor, backup): answer in one or two sentences and don't list those fields again." : ""}
Jobs that match their question (name | date | section | drive | editor | backup):
${found.join("\n") || "none matched; ask them for the event name, couple's name, drive or editor"}`;
}
// Streams the reply (Server-Sent Events) and calls onText with the text so far; falls back to one plain reply
async function callModel(messages, onText, signal) {
  if (!DEMO) return callServer(messages, onText, signal);
  try { return await callServer(messages, onText, signal); } catch (e) { if ((signal && signal.aborted) || e.mOnly) throw e; throw Object.assign(new Error("demo"), { local: false }); }
}
// DeepSeek through MApp.gs: one reply, written out quickly so it still reads as M typing
async function callStudio(messages, onText, signal) {
  if (DEMO) throw new Error("demo");
  const out = await Promise.race([M.api("ask", [messages]), new Promise((_, no) => { if (signal) signal.addEventListener("abort", () => no(new DOMException("Aborted", "AbortError")), { once: true }); })]); const full = String(out && out.text || "");
  if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
  const chars = Array.from(full), step = Math.max(2, Math.ceil(chars.length / 90));
  for (let k = step; k < chars.length; k += step) {
    if (signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
    onText(chars.slice(0, k).join("")); await new Promise(r => setTimeout(r, 16));
  }
  onText(full); return full;
}
async function callServer(messages, onText, signal) {
  const c = aiCfg();
  if (c.prov === "studio") return callStudio(messages, onText, signal);
  if (c.prov === "off") throw Object.assign(new Error("M only"), { mOnly: true });
  const url = c.url.replace(/\/+$/, "") + "/chat/completions";
  const headers = { "Content-Type": "application/json" }; if (c.key) headers.Authorization = "Bearer " + c.key;
  const res = await net(url, { method: "POST", headers, signal, body: JSON.stringify({ model: c.model, messages, temperature: 0.4, stream: true }) });
  if (!res.ok) throw new Error(`Model server said ${res.status}`);
  let text = "", buf = "";
  const eat = chunk => {
    buf += chunk; const lines = buf.split("\n"); buf = lines.pop();
    for (const l of lines) {
      const d = l.replace(/^data:\s*/, "").trim(); if (!l.startsWith("data:") || !d || d === "[DONE]") continue;
      try { const o = JSON.parse(d), c0 = o.choices && o.choices[0]; text += (c0 && (c0.delta && c0.delta.content || c0.message && c0.message.content)) || ""; } catch (e) {}
    }
    onText(text);
  };
  const type = (res.headers.get("content-type") || "");
  if (res.body && res.body.getReader && !type.includes("application/json")) {
    const rd = res.body.getReader(), dec = new TextDecoder();
    for (;;) { const { value, done } = await rd.read(); if (done) break; eat(dec.decode(value, { stream: true })); }
    eat("\n");
  } else {
    const raw = await res.text();
    if (raw.trim().startsWith("{")) { const o = JSON.parse(raw); text = String(o.choices && o.choices[0] && o.choices[0].message && o.choices[0].message.content || ""); onText(text); }
    else eat(raw + "\n");
  }
  return text;
}
// ---------------------------------------------------------------- M offline: learns from every AI answer
// Each time the AI handles a request, M keeps (on this device) what kind of request it was and the words that went
// with it: places from the shoots it set up, names people use. With no internet, or when the AI can't be reached,
// M answers from that and from the data already on the phone: what isn't backed up, upcoming shoots, where a job
// is, and a shoot card to add (saving it still needs the server). Answers are always worked out from today's data,
// never replayed from old replies.
const LEARN_KEY = "mLearn";
const learnDb = () => { const d = store.get(LEARN_KEY, null) || {}; d.ex = d.ex || []; d.loc = d.loc || []; d.nick = d.nick || {}; return d; };
const normQ = t => String(t || "").toLowerCase().replace(/\d{4}-\d{2}-\d{2}|\d+/g, "#").replace(/[^\p{L}#& ]+/gu, " ").replace(/\s+/g, " ").trim();
const grams = t => { const s = normQ(t).replace(/ /g, ""), g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g; };
const dice = (a, b) => { if (!a.size || !b.size) return 0; let n = 0; a.forEach(x => { if (b.has(x)) n++; }); return 2 * n / (a.size + b.size); };
const isZh = t => /[一-鿿]/.test(t);
const RULES = [
  ["add", /\b(add|book|schedule|new shoot|set up a shoot)\b|加(个|一个)?(shoot|拍摄|行程)|安排|排(个|一个)|帮我(加|排)|要拍|去拍|新(的)?(shoot|拍摄)/i],
  ["unbacked", /not backed|n'?t backed|unbacked|haven'?t backed|backup|back up|没(有)?备份|未备份|还没备|备份/i],
  ["shoots", /shoots?\b|schedule|calendar|this week|next week|tomorrow|today|拍摄|行程|日程|这周|本周|下周|明天|今天|后天|几号拍/i],
  ["find", /where|which drive|find|哪(个|里|颗)|在哪|硬盘|找/i]
];
function learnFrom(q, reply) {
  if (!q || !reply) return;
  const d = learnDb(), sm = reply.match(SHOOT_RE); let intent = "";
  if (sm) {
    intent = "add";
    try { const o = JSON.parse(sm[1]); if (o.location && !d.loc.includes(o.location)) d.loc.unshift(o.location);
      const inJob = w => [o.name, o.location, ...(data.rows || []).map(r => r.name), ...shoots.map(x => x.name)].some(x => String(x || "").includes(w));   // 小米 is a client, not a person
      if ((o.crew || []).length === 1) (q.match(/[\p{L}]{2,4}(?=[,，、和 ]|$)/gu) || []).forEach(w => { if (!team.includes(w) && /^阿|^小|仔$/.test(w) && !inJob(w)) d.nick[w] = o.crew[0]; });
    } catch (e) {}
  } else {
    const low = reply.toLowerCase();
    const unb = (data.rows || []).filter(unbacked).filter(r => low.includes(String(r.name).toLowerCase())).length;
    const sh = shoots.filter(s => low.includes(String(s.name).toLowerCase())).length;
    const fj = findJobs(q, 5).filter(r => low.includes(String(r.name).toLowerCase())).length;
    intent = unb >= 2 ? "unbacked" : sh ? "shoots" : fj ? "find" : "";
  }
  if (!intent) return;
  d.ex = [{ t: q.slice(0, 160), i: intent, at: Date.now() }, ...d.ex.filter(x => normQ(x.t) !== normQ(q))].slice(0, 400);
  d.loc = d.loc.slice(0, 60);
  store.set(LEARN_KEY, d); drawLearn();
}
// everything typed is one job's name ("next gen", "free fire tournament"): that job, whatever the words could also ask for
function fullName(q) { const w = normName(q); if (w.length < 6 || !/\s|[^\x00-\x7f]/.test(q.trim())) return false; return (data.rows || []).some(r => { const n = normName(r.name); return n && (n === w || (n.startsWith(w) || n.endsWith(w)) && w.length >= Math.max(6, n.length * .45)); }); }
function intentOf(q) {
  if (fullName(q)) return "find";
  const d = learnDb(), g = grams(q); let best = null, sim = 0;
  d.ex.forEach(x => { const s = dice(g, grams(x.t)); if (s > sim) { sim = s; best = x; } });
  if (best && sim >= .62) return best.i;   // said like something the AI handled before
  if (datesIn(q).length && /拍|shoot|婚礼|wedding|活动|发布会|gala|event|launch|dinner|party|晚宴/i.test(q) && !/[?？]|什么|哪|几|谁|有空|没备份|where|which|what|when|any|who|free|back/i.test(q)) return "add";
  const b = brainOf(q); if (b && b.score >= .15) return b.intent;   // M's own brain (src/brain.js): a few hundred examples
  for (const [k, re] of RULES) if (re.test(q)) return k;
  if (best && sim >= .45) return best.i;
  return findJobs(q, 1).length ? "find" : "help";
}
// the brain sees names, drives and job names as placeholders, from the data on this device
function brainOf(q) {
  return window.MBrain ? MBrain.classify(q, askCtx()) : null;
}
function askCtx() {
  const jobs = new Set(); (data.rows || []).forEach(r => (String(r.name || "").toLowerCase().match(/[a-z][a-z&']{2,}/g) || []).forEach(w => jobs.add(w)));
  shoots.forEach(x => (String(x.name || "").toLowerCase().match(/[a-z][a-z&']{2,}/g) || []).forEach(w => jobs.add(w)));
  const drives = [...new Set((data.rows || []).flatMap(drivesOf))];
  return { names: askNames(), drives, jobs };
}
const drivesNamed = q => { const low = q.toLowerCase(), all = [...new Set((data.rows || []).flatMap(drivesOf))].sort((a, b) => b.length - a.length);
  const hit = all.filter(d => low.includes(d.toLowerCase())); if (hit.length) return [hit[0]];
  const m = low.match(/(?:^|[^a-z0-9])m\s?(\d{1,2})(?![\da-z])/); if (!m) return []; const named = yearIn(q), y = named || String(new Date().getFullYear());
  const re = new RegExp("^m\\s?" + m[1] + "\\b", "i"), c = all.filter(d => re.test(d)); return c.length ? [c.find(d => d.includes(y)) || (named && c.some(d => /20\d\d/.test(d)) ? "" : c.sort()[c.length - 1])].filter(Boolean) : []; };
// a drive named by its number that isn't there ("m9", or "m4 2025")
const driveGone = q => { const m = q.match(/(?:^|[^a-z0-9])m\s?(\d{1,2})(?![\da-z])/i); return m && !drivesNamed(q).length ? ["M" + m[1], yearIn(q)].filter(Boolean).join(" ") : ""; };
const go = (h, zh, en, cn) => { setTimeout(() => { location.hash = h; }, 700); return zh ? `好，打开 ${cn || en}。` : `Opening ${en}.`; };
// people named in the text: team names, learned nicknames, and "me / 我"
function namesIn(q) {
  const d = learnDb(), low = q.toLowerCase(), out = team.filter(n => n.length > 1 && (/^[a-z]+$/i.test(n) ? new RegExp("(?<![a-z])" + n + "(?![a-z])", "i").test(q) : low.includes(n.toLowerCase())));   // whole words: "M" isn't in "team", nor Hang in Hangzhou
  Object.entries(d.nick).forEach(([w, n]) => { if (q.includes(w) && !(data.rows || []).some(r => String(r.name || "").includes(w)) && team.includes(n) && !out.includes(n)) out.push(n); });
  if (/\b(me|my|mine|i)\b|我/i.test(q) && session && !out.includes(session.name)) out.push(session.name);
  return out;
}
// dates in plain words: today, tomorrow, next Saturday, 下周六, 12月5日, 5 Dec, 2026-12-05, "5 to 7 Dec", 5号到7号
const datesIn = q => MSched.dates(q, Date.now()).days.map(parseYmd);
const yearIn = q => MSched.yearIn(q, Date.now());
const fmtDayY = s => fmtDay(s) + (String(s).slice(0, 4) !== String(new Date().getFullYear()) ? " " + String(s).slice(0, 4) : "");   // the year too, when it isn't this one
// the span someone asks about: this week, next week, this month, or the next two weeks
function spanIn(q) {
  const t = new Date(), mon = new Date(t); mon.setDate(t.getDate() - (t.getDay() + 6) % 7);
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  if (/next week|下(个)?(周|星期|礼拜)/i.test(q)) return [add(mon, 7), add(mon, 13), isZh(q) ? "下周" : "next week"];
  if (/this week|这(个)?(周|星期|礼拜)|本周/i.test(q)) return [t, add(mon, 6), isZh(q) ? "这周" : "this week"];
  if (/this month|这个月|本月/i.test(q)) return [t, new Date(t.getFullYear(), t.getMonth() + 1, 0), isZh(q) ? "这个月" : "this month"];
  const mo = !datesIn(q).length && (q.match(new RegExp(`\\b(?:in |for )?(${MSched.monthNames})\\b(?: shoots?|$|\\s*[?？])`, "i")) || q.match(/(?:^|\D)(\d{1,2})月/)); if (mo) { const m = /^\d/.test(mo[1]) ? mo[1] - 1 : MON.findIndex(x => x.toLowerCase() === mo[1].slice(0, 3).toLowerCase()), y = +yearIn(q) || t.getFullYear() + (m < t.getMonth() ? 1 : 0);
    if (m >= 0 && m < 12) return [new Date(y, m, 1), new Date(y, m + 1, 0), isZh(q) ? `${y} 年 ${m + 1} 月` : `in ${MON[m]} ${y}`]; }
  const ds = datesIn(q); if (ds.length) return [ds[0], ds[ds.length - 1], ds.length > 1 ? `${fmtDay(ymd(ds[0]))}–${fmtDay(ymd(ds[ds.length - 1]))}` : fmtDay(ymd(ds[0]))];
  return [t, add(t, 13), isZh(q) ? "接下来两周" : "the next two weeks"];
}
// a job's Video and Photo rows are one job in M's answers (listed once)
const oneEach = rs => { const seen = new Set(); return rs.filter(r => { const n = normName(r.name), tw = n && twinOf(r), k = tw ? [r.id, tw.id].sort().join("|") : r.id; return !seen.has(k) && seen.add(k); }); };
const mdName = n => String(n || "").replace(/\[/g, "［").replace(/\]/g, "］").replace(/[*`]/g, "·");   // a name is never read as link or bold code
const jobLink = r => `[${mdName(r.name)}](#/job/${encodeURIComponent(r.id)})`;
// a pasted schedule (WhatsApp style) -> shoot cards: src/sched.js (tested in tools/test-sched.mjs)
const scheduleOf = q => MSched.parse(q, { team, today: Date.now() });
// a shoot's name out of a request: the asking words at the front go, and the small words left hanging; words inside the name stay
function shootName(t, who, d) {
  t = " " + t + " "; const any = /[a-z]/i;
  (who || []).forEach(n => { t = any.test(n) ? t.replace(new RegExp("(^|[^a-z])" + n + "(?:'s)?(?![a-z])", "ig"), "$1 ") : t.split(n).join(" "); }); Object.keys((d && d.nick) || {}).forEach(w => { t = t.replace(w, " "); });
  t = t.replace(/\b(?:to|in|into|on)\s+(?:the |my |our )?calendar\b|\bsave the date\b|(?:加|放)(?:进|入|到)\s*(?:日历|calendar)|日历里?/gi, " ").replace(/\((?:video|photo|both)\)/gi, " ");
  const LEAD = /^[\s,，。.:：;；、&+-]*(?:(?:please|can you|could you|pls|help me|add|book|schedule|put|block|create|new(?! year)|calendar|a|an|the|shoot|event|for|with|on|at|in|and|to|me|my|i|video|photo|tolong|tambah)(?![\w'&-])|帮我|帮忙|麻烦|请|把|加(?!坡|油)一?个?|安排一?个?|排一?个?|记一下|要去?拍|去拍|拍摄|拍|行程|一个|新的|新(?=\s)|我们?|和|跟|在|的|有|个|视频|录像|照片)/i, TAIL = /(?:[\s,，。.:：;；、&+-]|\b(?:on|at|in|for|with|and|to|from|by|please|pls|shoot|video|photo|me|my|i)\b|和|跟|在|去拍|要拍|拍摄|拍|到|至|的|视频|录像|照片|帮我(?:加|安排|记)?|我)$/i;
  t = t.replace(/\b(on|at|in|for|with|from|by|and|to)\s+(?=(?:on|at|in|for|with|from|by|and|to)\b|[,，;；])/gi, " ").replace(/\s+/g, " ").trim();
  for (let i = 0, was; i < 14 && was !== t; i++) { was = t; t = t.replace(LEAD, "").trim(); }
  for (let i = 0, was; i < 14 && was !== t; i++) { was = t; t = t.replace(TAIL, "").trim(); }
  return t.replace(/\s+/g, " ").slice(0, 120);
}
// the year to answer for: the one named, else this one, else (early January) the last one this person has jobs in
const yearOf = (q, p) => { const y = yearIn(q), now = String(new Date().getFullYear()); if (y || rowsOf(now).some(r => edsOf(r).includes(p))) return y || now; return yearsAll().reverse().find(v => rowsOf(v).some(r => edsOf(r).includes(p))) || now; };
function localM(q, sure, many) {
  const zh = isZh(q);
  if (q.split(/\n/).filter(l => l.trim()).length >= 3) { const sch = scheduleOf(q);
    if (sch.length >= 2) { const had = sch.filter(c => sameShoot(cleanShoot(c))).length, fresh = sch.length - had, dup = dupShoots().length;
      return (zh ? `看懂了，一共 ${sch.length} 个拍摄` + (had ? `，其中 ${had} 个日历里已经有了（不会重复加）` : "") + (fresh ? `。确认一下，可以一个一个加，或者全部加：` : "。都已经在日历里了 👍")
        : `Got it: ${sch.length} shoots` + (had ? `, ${had} already in the Calendar (they won't be added again)` : "") + (fresh ? ". Check them, then add one by one or all at once:" : ". All of them are in the Calendar already 👍"))
        + (dup ? (zh ? `\n\n日历里有 ${dup} 个重复的拍摄：[删掉重复的](#/dedupe)` : `\n\nThe Calendar has ${dup} duplicate shoot${dup > 1 ? "s" : ""}: [remove the copies](#/dedupe)`) : "")
        + sch.map(c => "\n```shoot\n" + JSON.stringify(c) + "\n```").join(""); } }
  if (/重复|duplicate|dupes?\b|copies/i.test(q)) { const dup = dupShoots();
    return dup.length ? (zh ? `日历里有 ${dup.length} 个重复的拍摄：\n` : `${dup.length} duplicate shoot${dup.length > 1 ? "s" : ""} in the Calendar:\n`) + dup.map(x => `- ${fmtDay(datesOf(x)[0] || "")} **${x.name}**`).join("\n") + (zh ? "\n\n[删掉重复的](#/dedupe)（每个留第一个）" : "\n\n[Remove the copies](#/dedupe) (the first of each stays)")
      : (zh ? "日历里没有重复的拍摄 👍" : "No duplicate shoots in the Calendar 👍"); }
  const who = namesIn(q), it = sure || intentOf(q), named = yearIn(q), year = named || String(new Date().getFullYear()), gone = driveGone(q);
  if (gone && /^(unbacked|drive|find)$/.test(it)) return zh ? `没有 ${gone} 这颗硬盘。` : `There is no drive called ${gone}.`;
  if (it === "unbacked") {
    const drv = drivesNamed(q)[0], inY = named && !drv; let rs = oneEach((inY ? rowsOf(year) : (data.rows || []).slice()).filter(unbacked).sort(byDate));   // no year named: every year
    if (who.length) rs = rs.filter(r => edsOf(r).some(e => who.includes(e))); if (drv) rs = rs.filter(r => drivesOf(r).includes(drv));
    const head = [who.join(", "), drv && dName(drv)].filter(Boolean).join(zh ? "，" : ", "), of = who.length ? who.join(", ") + (drv ? "'s jobs on " + dName(drv) : "'s jobs") : drv ? "Everything on " + dName(drv) : "Everything";
    if (!rs.length) return zh ? `${head ? head + "：" : ""}${inY ? year + " 年" : ""}都备份好了 👍` : `${of}${inY ? " in " + year : ""} ${who.length ? "are all" : "is"} backed up 👍`;
    return (zh ? `${head ? head + "：" : ""}${inY ? year + " 年" : ""}还有 ${rs.length} 个没备份：\n` : `${rs.length} not backed up${inY ? " in " + year : ""}${head ? " (" + head + ")" : ""}:\n`) +
      rs.slice(0, 12).map(r => `- ${jobLink(r)} (${sectionOf(r)}, ${r.editor || "-"}, ${r.drive || (zh ? "没写硬盘" : "no drive")})`).join("\n") + (rs.length > 12 ? (zh ? `\n…还有 ${rs.length - 12} 个，在 [Not backed up](#/unbacked) 看全部。` : `\n…and ${rs.length - 12} more in [Not backed up](#/unbacked).`) : "");
  }
  if (it === "shoots") {
    const [a, b, label] = spanIn(q), A = ymd(a), B = ymd(b);
    let ss = shoots.filter(s => datesOf(s).some(d => d >= A && d <= B)); if (who.length) ss = ss.filter(s => crewOf(s).some(n => who.includes(n)));
    ss.sort((x, y) => (datesOf(x).find(d => d >= A) || "").localeCompare(datesOf(y).find(d => d >= A) || ""));
    if (!ss.length) return zh ? `${label}没有拍摄${who.length ? "（" + who.join("、") + "）" : ""}。` : `No shoots ${label}${who.length ? " for " + who.join(", ") : ""}.`;
    return (zh ? `${label}的拍摄：\n` : `Shoots ${label}:\n`) + ss.map(s => { const d = datesOf(s).filter(x => x >= A && x <= B);
      return `- [${fmtDay(d[0])}](#/calendar/${d[0]})${d.length > 1 ? "–" + fmtDay(d[d.length - 1]) : ""} **${s.name}**${timeOf(s) ? " " + timeOf(s) : ""}${s.location ? ", " + s.location : ""} (${crewOf(s).join(", ") || "-"})`; }).join("\n");
  }
  if (it === "find") {
    const rs = oneEach(findJobs(q, 12)).slice(0, 6);
    if (!rs.length) return zh ? "没找到。告诉我活动名、新人名字、硬盘或剪辑师，我再找。" : "Nothing matched. Tell me the event, the couple's names, the drive or the editor.";
    return rs.map(r => `- ${jobLink(r)}: ${r.drive || (zh ? "没写硬盘" : "no drive yet")}, ${r.editor || "-"}, ${unbacked(r) ? (zh ? "**还没备份**" : "**not backed up**") : (zh ? "已备份" : "backed up")}`).join("\n");
  }
  if (window.MBrain && MBrain.writes(q) && !sure && !datesIn(q).length) return zh ? "这个要 AI 帮忙写。现在连不上 AI，等一下再试，或者先问我资料：我找得到备份、拍摄和硬盘。" : "Writing that needs the AI, and it can't be reached right now. Try again in a bit. Meanwhile I can still look up backups, shoots and drives.";
  if (it === "add") {
    const d = learnDb(), tm = MSched.time(q), dd = MSched.dates(tm.text, Date.now()), ds = dd.days;
    // several jobs in one line, each with its own day: "5 Jan Lim dinner and 7 Jan Tan launch"
    const parts = q.split(/\s*(?:\band\b|&|,|，|；|;|\+|和|还有)\s*/i).filter(Boolean); if (!many && parts.length > 1 && ds.length > 1) { const own = parts.map(x => MSched.dates(MSched.time(x).rest, Date.now())); if (own.every(o => o.days.length && shootName(o.rest, [], d).length > 1)) { const cards = parts.map(x => localM(x, "add", true)); return (zh ? `好，${cards.length} 个，确认一下：` : `Got it: ${cards.length} shoots. Check them, then tap Add:`) + cards.map(c => "\n" + (c.match(/```shoot[\s\S]*```/) || [""])[0]).join(""); } }
    let text = dd.text; const locM = text.match(/(?:\bat\b|\bin\b|@|在)\s*([^\s,，。.;；]{2,30}(?:\s[A-Z][^\s,，。]*)?)/), loc = (locM && locM[1]) || d.loc.find(l => q.toLowerCase().includes(l.toLowerCase())) || "";
    const type = /video|录像|视频|摄像/i.test(q) && !/photo|照片|拍照|摄影/i.test(q) ? "video" : /photo|照片|拍照|摄影/i.test(q) && !/video|视频|录像|摄像/i.test(q) ? "photo" : "both";
    if (window.MBrain) text = text.replace(/[a-z-]+/gi, w => { const f = MBrain.spell(w.toLowerCase()); return f === w.toLowerCase() ? w : f; });
    if (locM) text = text.replace(locM[0], " "); else if (loc) text = text.replace(loc, " ");
    text = text.replace(/[\u0001\u0002]+/g, " ");   // where the day and the time were
    const name = shootName(text, who, d);
    const card = { name: name || (zh ? "新拍摄" : "New shoot"), dates: ds, time: tm.time, location: loc, type, crew: who.length ? who : [session.name], notes: "" };
    return (zh ? (ds.length ? "好，帮你排好了，确认一下：" : "日期没听清楚，点 Edit 选日期：") : (ds.length ? "Got it. Check this and tap Add:" : "I couldn't catch the date. Tap Edit to pick it:")) + "\n```shoot\n" + JSON.stringify(card) + "\n```";
  }
  const today = ymd(new Date());
  if (it === "drive") {
    const dv = drivesNamed(q);
    if (!dv.length) { const ys = yearsAll().slice().reverse(), list = [...new Set(ys.flatMap(y => drivesIn(y).map(d => d.name)))].map(name => { const js = askJobs((data.rows || []).filter(r => drivesOf(r).includes(name))); return { name, n: js.length, un: js.filter(j => j.un).length }; });
      if (!list.length) return zh ? "还没有硬盘资料。" : "No drives yet.";
      return (zh ? `一共 ${list.length} 颗硬盘：\n` : `${list.length} drives:\n`) + list.slice(0, 15).map(d => `- [${dName(d.name)}](#/drive/${encodeURIComponent(d.name)}): ${d.n} ${zh || d.n === 1 ? "job" : "jobs"}${d.un ? (zh ? `，${d.un} 个没备份` : `, ${d.un} not backed up`) : ""}`).join("\n"); }
    const d = dv[0], rs = oneEach((data.rows || []).filter(r => drivesOf(r).includes(d)).sort(byDate)), un = rs.filter(unbacked);
    if (!rs.length) return zh ? `${d} 里还没有 job。` : `Nothing on ${d} yet.`;
    return (zh ? `**${dName(d)}** 有 ${rs.length} 个 job${un.length ? `，${un.length} 个没备份` : "，全部备份好了 👍"}：\n` : `**${dName(d)}** has ${rs.length} jobs${un.length ? `, ${un.length} not backed up` : ", all backed up 👍"}:\n`) +
      rs.slice(0, 10).map(r => `- ${jobLink(r)} (${r.editor || "-"}${unbacked(r) ? (zh ? "，**没备份**" : ", **not backed up**") : ""})`).join("\n") + (rs.length > 10 ? `\n[${zh ? "看全部" : "See all"}](#/drive/${encodeURIComponent(d)})` : "");
  }
  if (it === "editor") {
    const p = who[0] || session.name, year = yearOf(q, p), rs = oneEach(rowsOf(year).filter(r => edsOf(r).includes(p)).sort(byDate)), un = rs.filter(unbacked);
    if (!rs.length) return zh ? `${p} ${year} 年还没有 job。` : `${p} has no jobs in ${year}.`;
    return (zh ? `**${p}** ${year} 年剪了 ${rs.length} 个 job${un.length ? `，${un.length} 个没备份` : "，全部备份好了 👍"}：\n` : `**${p}** has ${rs.length} jobs in ${year}${un.length ? `, ${un.length} not backed up` : ", all backed up 👍"}:\n`) +
      rs.slice(0, 10).map(r => `- ${jobLink(r)} (${r.drive || "-"}${unbacked(r) ? (zh ? "，**没备份**" : ", **not backed up**") : ""})`).join("\n") + (rs.length > 10 ? `\n[${zh ? "看全部" : "See all"}](#/editor/${encodeURIComponent(p)})` : "");
  }
  if (it === "count") {
    const rs = rowsOf(year), un = rs.filter(unbacked), secs = {}; rs.forEach(r => { const k = baseOf(sectionOf(r)); secs[k] = (secs[k] || 0) + 1; });
    const up = shoots.filter(x => datesOf(x).some(d => d >= today)).length, eds = editorsIn(year).filter(e => e.n).sort((a, b) => b.n - a.n);
    return zh ? `**${year} 年**\n- ${rs.length} 个 job，${un.length} 个没备份（Video 和 Photo 分开算，跟首页一样；合起来是 ${jobsOf(rs).length} 个活动）\n- ${Object.entries(secs).map(([k, n]) => `${k} ${n}`).join("，") || "-"}\n- ${drivesIn(year).length} 颗硬盘\n- 剪辑：${eds.map(e => `${e.name} ${e.n}`).join("，") || "-"}\n- 接下来 ${up} 场拍摄`
      : `**${year}**\n- ${rs.length} jobs, ${un.length} not backed up (Video and Photo counted apart, as on Home; ${jobsOf(rs).length} events in all)\n- ${Object.entries(secs).map(([k, n]) => `${k} ${n}`).join(", ") || "-"}\n- ${drivesIn(year).length} drives\n- Editors: ${eds.map(e => `${e.name} ${e.n}`).join(", ") || "-"}\n- ${up} shoots coming up`;
  }
  if (it === "go") {
    const l = window.MBrain ? MBrain.spell(q.toLowerCase()) : q.toLowerCase();
    if (/classic/.test(l)) return go("#/classic", zh, "Classic Backup");
    if (/not backed|unbacked|没备份/.test(l)) return go("#/unbacked", zh, "Not backed up", "没备份列表");
    if (/calendar|日历|行事历|日程/.test(l)) return go("#/calendar", zh, "Calendar", "日历");
    if (/drive|硬盘/.test(l)) return go("#/drives", zh, "Drives", "硬盘");
    if (/setting|设置|设定/.test(l)) return go("#/settings", zh, "Settings", "设置");
    if (/team|团队|成员/.test(l)) return go("#/team", zh, "Team", "团队");
    if (/backup|备份/.test(l)) return go("#/backup", zh, "Backup", "备份");
    return go("#/home", zh, "Home", "首页");
  }
  if (it === "birthday") {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const list = Object.entries(birthdays).map(([n, v]) => { let iso = bdayIn(v, t0.getFullYear()); if (!iso) return null; if (iso < today) iso = bdayIn(v, t0.getFullYear() + 1); const d = parseYmd(iso); return { n, d, in: Math.round((d - t0) / 864e5) }; })
      .filter(Boolean).filter(x => !who.length || who.includes(x.n)).sort((a, b) => a.d - b.d);
    if (!list.length) return who.length ? (zh ? `${who.join("、")} 还没填生日。在 Team 里可以填。` : `No birthday saved for ${who.join(", ")} yet. Add it in Team.`) : zh ? "还没有生日资料。在 Team 里可以填。" : "No birthdays saved yet. Add them in Team.";
    const when = x => x.in === 0 ? (zh ? "**今天！** 🎂" : "**today!** 🎂") : x.in === 1 ? (zh ? "明天" : "tomorrow") : zh ? `${x.in} 天后` : `in ${x.in} days`;
    return (zh ? "生日：\n" : "Birthdays:\n") + list.slice(0, 6).map(x => `- **${x.n}** ${fmtDay(ymd(x.d))}, ${when(x)}`).join("\n");
  }
  if (it === "free") {
    const crew = team.filter(n => n !== "M");
    if (who.length && !datesIn(q).length) {
      const p = who[0], busy = shoots.filter(x => crewOf(x).includes(p)).flatMap(datesOf).filter(d => d >= today).sort().slice(0, 10);
      return busy.length ? (zh ? `${p} 有拍摄的日子：${busy.map(fmtDay).join("、")}。其他天都有空。` : `${p} is shooting on ${busy.map(fmtDay).join(", ")}. Free on the other days.`)
        : (zh ? `${p} 接下来都没有拍摄，都有空。` : `${p} has no shoots coming up: free.`);
    }
    const sp = /next week|this week|this month|周|星期|礼拜|这个月|本月/i.test(q) && !datesIn(q).length ? spanIn(q) : null, ds = sp ? Array.from({ length: Math.min(31, Math.round((sp[1] - sp[0]) / 864e5) + 1) }, (_, i) => { const x = new Date(sp[0]); x.setDate(x.getDate() + i); return ymd(x); }) : (datesIn(q).length ? datesIn(q) : [new Date()]).map(ymd);
    return ds.slice(0, 7).map(d => { const on = shoots.filter(x => datesOf(x).includes(d)), busy = new Set(on.flatMap(crewOf));
      const free = (who.length ? who : crew).filter(n => !busy.has(n)), taken = (who.length ? who : crew).filter(n => busy.has(n));
      return `**${fmtDay(d)}**: ` + (zh ? `有空 ${free.join("、") || "没有人"}${taken.length ? `；在拍 ${taken.join("、")}（${on.map(x => x.name).join("、")}）` : ""}` : `free ${free.join(", ") || "nobody"}${taken.length ? `; shooting ${taken.join(", ")} (${on.map(x => x.name).join(", ")})` : ""}`); }).join("\n");
  }
  if (it === "recent") {
    const rs = oneEach((data.rows || []).slice().sort(byDate)).slice(0, 8);
    if (!rs.length) return zh ? "还没有 job。" : "No jobs yet.";
    return (zh ? "最近的 job：\n" : "Latest jobs:\n") + rs.map(r => `- ${jobLink(r)} ${r.date ? fmtDay(r.date) : ""} (${r.editor || "-"}, ${r.drive || "-"})`).join("\n");
  }
  if (it === "newjob") { setTimeout(() => newJob(), 600); return zh ? "好，打开新增 job。" : "Opening a new job."; }
  if (it === "theme") {
    const l = q.toLowerCase(), cur = document.documentElement.getAttribute("data-theme");
    const t = /light|white|day|浅|白|亮|cerah/.test(l) ? "light" : /dark|black|night|深|黑|暗|夜|gelap/.test(l) ? "dark" : cur === "dark" ? "light" : "dark";
    setTimeout(() => { const b = document.querySelector(`#themeSeg [data-t="${t}"]`); if (b) b.click(); }, 500);
    return zh ? (t === "dark" ? "换成深色。" : "换成浅色。") : `Switching to ${t} mode.`;
  }
  if (it === "date") {
    const n = new Date(), on = shoots.filter(x => datesOf(x).includes(today));
    return (zh ? `今天是 ${fmtDay(today)}，星期${"日一二三四五六"[n.getDay()]}，${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}。` : `Today is ${fmtDay(today)}, ${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}.`) +
      (on.length ? (zh ? `今天有拍摄：${on.map(x => x.name).join("、")}。` : ` Shooting today: ${on.map(x => x.name).join(", ")}.`) : "");
  }
  if (it === "greet") return zh ? `嘻嘻～嗨 ${session.name}！我是小M 📸 问我没备份的、拍摄、硬盘、谁有空都可以！` : `Wah~ hi ${session.name}! I'm 小M 📸 Ask me about backups, shoots, drives or who's free!`;
  if (it === "thanks") return zh ? "不客气 😊" : "Any time 😊";
  const hits = it === "help" ? [] : findJobs(q, 4);
  if (hits.length) return (zh ? "可能是这些：\n" : "Maybe one of these:\n") + hits.map(r => `- ${jobLink(r)} (${r.drive || "-"})`).join("\n");
  // didn't get it: offer M's best guesses; a tap teaches M this sentence (kept on this device) and answers it
  const askedHelp = /help|帮助|帮忙|你会|能做什么|会什么|what can you|tolong/i.test(q), b = brainOf(q);
  const guesses = askedHelp || !b ? [] : b.top.map(x => x.intent).filter(x => TEACH[x]).slice(0, 3);
  if (guesses.length) { teachQ = q; return (zh ? "我还没学会这句 🤔 你是想：\n" : "I haven't learned that one yet 🤔 Did you mean:\n") + guesses.map(x => `- [${TEACH[x][zh ? 0 : 1]}](#/teach/${x})`).join("\n") + (zh ? "\n\n点一个，我就记住了。" : "\n\nTap one and I'll remember it."); }
  return zh ? "没有 AI 我也可以帮你：\n- 没备份的（「Mun 还有哪些没备份」）\n- 拍摄（「下周拍什么」）\n- 找 job（「Rinjani 在哪」）\n- 加拍摄（「12月5日 在 Ipoh 拍 Lim 婚礼」）\n- 硬盘（「M1 有什么」）、某人的 job（「Mun 剪了哪些」）\n- 统计（「今年几个 job」）、谁有空（「周六谁有空」）、生日\n- 最近的 job、新增 job、打开页面（「打开日历」）、换深色/浅色"
    : "Without the AI I can still:\n- list what isn't backed up (\"what has Mun not backed up?\")\n- show shoots (\"shoots next week\")\n- find a job (\"where is Rinjani?\")\n- set up a shoot (\"Lim wedding on 5 Dec at Ipoh\")\n- show a drive (\"what's on M1\") or someone's jobs (\"Mun's jobs\")\n- give a summary (\"how many jobs this year\"), who's free (\"who's free Saturday\"), birthdays\n- latest jobs, a new job, open a page (\"open calendar\"), dark / light mode";
}
// ---- answers with cards: a job, a drive, a person or what isn't backed up is looked up here, at once, and shown as Backup cards
// under one line that says it all. Everything else goes to the AI, with the same jobs to work from.
const askJobs = rows => jobsOf([...new Set(rows.flatMap(r => [r, twinOf(r)]).filter(Boolean))]);   // Video and Photo together
const askIds = js => js.map(j => j.main.id);
// the language to answer in: the one written, or for a bare name the one used just before
function askZh(q) {
  if (isZh(q)) return true; if (/\b(where|which|what|who|when|was|were|did|do|does|has|have|had|is|are|not|back(?:ed|up)?|show|find|link|edit(?:ed|or)?|jobs?|how|open|please|the|any|last|next|siapa|mana|bila|belum|ada)\b/i.test(q)) return false;
  for (const c of chats) for (let i = c.msgs.length - 1; i >= 0; i--) { const m = c.msgs[i]; if (m.role === "user" && m.content !== q && /[a-z]{2}|[一-鿿]/i.test(m.content)) return isZh(m.content); }
  return false;
}
const FOLLOW = /哪|谁|几时|什么时候|几号|日期|链接|备份了|备份好|剪的|where|which|who|when|link|backed up|\b(it|that|this)\b|mana|siapa|bila/i;
// coming shoots a question is about: named as the jobs found, or by the question's own words
function shootsFor(q, js) {
  const t = ymd(new Date()), names = new Set((js || []).map(j => normName(j.main.name)).filter(Boolean)), up = shoots.filter(s => datesOf(s).some(d => d >= t)).sort((a, b) => datesOf(a).find(d => d >= t) < datesOf(b).find(d => d >= t) ? -1 : 1);
  const said = !up.length ? [] : MBrain.find(q, up.map(s => ({ id: s.id, name: String(s.name || ""), more: String(s.location || ""), side: crewOf(s).join(" "), date: datesOf(s)[0], s })), askNames()).hits.map(h => h.s);
  return [...new Set([...up.filter(s => names.has(normName(s.name))), ...said])].slice(0, 3);
}
const shootLines = (up, zh) => { const t = ymd(new Date()); return up.map(s => { const d = datesOf(s).find(x => x >= t); return `📅 ${zh ? "接下来有拍摄" : "Coming up"}: [${fmtDayY(d)}](#/calendar/${d}) **${mdName(s.name)}**${timeOf(s) ? ", " + timeOf(s) : ""}${s.location ? ", " + mdName(s.location) : ""}${crewOf(s).length ? ` (${crewOf(s).join(", ")})` : ""}`; }).join("\n\n"); };
function askPlan(q, prev) {   // { rows: jobs it is about, answer: { content, jobs } when no AI is needed, cards }
  if (!window.MBrain || q.split(/\n/).length > 2) return { rows: [] };
  const R = MBrain.route(q, askCtx(), askRows()), zh = askZh(q), named = yearIn(q), who = namesIn(q);
  const n = (k, a, b) => zh ? `${k} ${a}` : `${k} ${k === 1 ? b : b + "s"}`;
  const left = js => { const u = js.filter(j => j.un).length; return !u ? (zh ? "全部备份好了 👍" : "all backed up 👍") : zh ? (u === js.length ? "都还没备份" : `${u} 个还没备份`) : u === js.length ? "not backed up yet" : `${u} not backed up`; };
  const unFirst = js => js.slice().sort((a, b) => b.un - a.un || byDate(a.main, b.main));
  const before = (prev || []).map(id => (data.rows || []).find(r => r.id === id)).filter(Boolean);
  if (R.bare && before.length && FOLLOW.test(q) && !/有什么|哪些|what'?s? (?:on|in)|没(有)?备份的/i.test(q)) { const js = askJobs(before); return { rows: before, answer: { content: askLine(js, q, zh), jobs: askIds(js) } }; }
  if (R.do === "jobs") {
    let js = askJobs(R.hits.map(x => x.r)); const all = js; if (R.un) js = js.filter(j => j.un);
    if (!js.length) return { rows: [], answer: { content: zh ? `找到 ${all.length} 个，${left(all)}` : `${n(all.length, "", "job")} found, ${left(all)}`, jobs: askIds(all) } };
    const ds = ymd(new Date()), up = shootsFor(q, js);
    return { rows: R.hits.map(x => x.r), answer: { jobs: askIds(js), content: (js.length === 1 ? askLine(js, q, zh) : zh ? `找到 ${js.length} 个，${left(js)}：` : `Found ${n(js.length, "", "job").replace("  ", " ")}, ${left(js)}:`)
      + (up.length ? "\n\n" + shootLines(up, zh) : "") } };
  }
  if (R.do === "drive" && drivesNamed(q).length) {
    const d = drivesNamed(q)[0], js = unFirst(askJobs((data.rows || []).filter(r => drivesOf(r).includes(d))));
    if (js.length) return { rows: [], answer: { jobs: askIds(js), content: zh ? `**${dName(d)}** 有 ${js.length} 个 job，${left(js)}：` : `**${dName(d)}** has ${js.length} job${js.length === 1 ? "" : "s"}, ${left(js)}:` } };
  }
  if (R.do === "editor") {
    const e = who[0] || session.name, year = yearOf(q, e), js = unFirst(askJobs(rowsOf(year).filter(r => edsOf(r).includes(e))));
    if (js.length) return { rows: [], answer: { jobs: askIds(js), content: zh ? `**${e}** ${year} 年剪了 ${js.length} 个 job，${left(js)}：` : `**${e}** has ${js.length} job${js.length === 1 ? "" : "s"} in ${year}, ${left(js)}:` } };
  }
  if (R.do === "unbacked") {
    const d = drivesNamed(q)[0], inY = named && !d, js = driveGone(q) ? [] : askJobs((inY ? rowsOf(named) : data.rows || []).filter(unbacked)).filter(j => (!who.length || j.rows.some(r => edsOf(r).some(e => who.includes(e)))) && (!d || j.rows.some(r => drivesOf(r).includes(d)))).sort((a, b) => byDate(a.main, b.main));
    const ys = [...new Set(js.map(j => String(j.main.year)))].sort().reverse(), yT = ys.length === 1 ? ys[0] : "", split = ys.length > 1 ? (zh ? "（" : " (") + ys.map(y => `${y}: ${js.filter(j => String(j.main.year) === y).length}`).join(", ") + (zh ? "）" : ")") : "";
    const of = [who.join(", "), d && dName(d)].filter(Boolean).join(", ");
    if (js.length) return { rows: [], answer: { jobs: askIds(js), content: zh ? `${of ? of + "：" : yT ? yT + " 年" : ""}还有 ${js.length} 个没备份${split}：` : `${js.length} job${js.length === 1 ? "" : "s"} not backed up${of ? " (" + of + ")" : yT ? " in " + yT : ""}${split}:` } };
  }
  if (R.do) return { rows: [], answer: { content: localM(q, R.do) } };
  // a booked shoot nobody has put in Backup yet
  if (!R.hits.length && !MBrain.writes(q) && !datesIn(q).length) { const up = shootsFor(q, []), f = up.length && MBrain.find(q, up.map(s => ({ id: s.id, name: String(s.name || ""), more: String(s.location || ""), side: "", date: "" })), askNames()); if (f && f.only) return { rows: [], answer: { content: shootLines(up, zh) } }; }
  return { rows: R.hits.map(x => x.r), cards: R.cards, bare: R.bare, before };
}
// one job in a sentence: the thing asked about comes first
function askLine(js, q, zh) {
  if (js.length > 1) return js.map(j => `- **${splitJob(j.main).title}**: ${askLine([j], q, zh).replace(/^\*\*.*?\*\*[：:]? ?/, "")}`).join("\n");
  const j = js[0], r = j.main, ds = [...new Set(j.rows.flatMap(drivesOf))].map(dName).join(", "), es = [...new Set(j.rows.flatMap(edsOf))].join(", "), miss = ["video", "photo"].filter(k => j[k] && selfUnbacked(j[k])), part = j.video && j.photo && miss.length === 1;
  const F = { drive: ds ? (zh ? `在 **${ds}**` : `on **${ds}**`) : zh ? "还没写硬盘" : "no drive yet", ed: es ? (zh ? `${es} 剪` : `edited by ${es}`) : zh ? "还没写谁剪" : "no editor yet",
    up: !j.un ? (zh ? "已备份 ✓" : "backed up ✓") : part ? (zh ? `**${miss[0] === "photo" ? "Photo" : "Video"} 还没备份**` : `**${miss[0]} not backed up**`) : zh ? "**还没备份**" : "**not backed up yet**", when: whenOf(r).when };
  const k = /谁|who|siapa|edit|剪/i.test(q) ? "ed" : /几时|什么时候|几号|日期|when|date|bila/i.test(q) ? "when" : /备份|back/i.test(q) ? "up" : "drive";
  return `**${splitJob(r).title}**${zh ? "：" : ": "}` + [k, ...["drive", "ed", "up", "when"].filter(x => x !== k)].map(x => F[x]).filter(Boolean).join(zh ? "，" : ", ") + (zh ? "。" : ".");
}
// the cards under an answer: always today's data (a job backed up since then shows as backed up)
const ASK_SHOW = 4;
function askCards(ids) {
  const by = new Map((data.rows || []).map(r => [r.id, r])), js = askJobs(ids.map(id => by.get(id)).filter(Boolean)), box = document.createElement("div"); if (!js.length) return null;
  box.className = "mj-list"; let shown = 0;
  const more = document.createElement("button"); more.type = "button"; more.className = "btn ghost mj-more";
  const add = n => { js.slice(shown, shown + n).forEach((j, i) => { const t = document.createElement("div"); t.innerHTML = askCard(j, i); more.before(t.firstElementChild); }); shown = Math.min(js.length, shown + n);
    const l = js.length - shown; more.hidden = !l; more.textContent = `Show ${Math.min(l, 20)} more${l > 20 ? " of " + l : ""}`; };
  box.append(more); add(js.length === ASK_SHOW + 1 ? ASK_SHOW + 1 : ASK_SHOW); more.onclick = () => { fx("open"); add(20); };
  return box;
}
function askCard(j, i) {
  const r = j.main, w = whenOf(r), ds = [...new Set(j.rows.flatMap(drivesOf))], es = [...new Set(j.rows.flatMap(edsOf))], links = jobLinks(j);
  const st = k => j[k] ? `<span class="mt ${selfUnbacked(j[k]) ? "no" : "ok"}">${k === "video" ? "Video" : "Photo"}${selfUnbacked(j[k]) ? "" : " ✓"}</span>` : "";
  const cell = (k, v) => `<span class="mj-c"><small>${k}</small><b>${v}</b></span>`;
  return `<article class="mj${j.un ? " un" : ""}" data-mj="${esc(r.id)}" tabindex="0" role="link" aria-label="${esc(splitJob(r).title)}" style="--i:${i}">
    <header><b>${esc(splitJob(r).title)}</b><em>${j.un ? "Not backed up" : "Backed up"}</em></header>
    <div class="mj-g">${cell("Date", esc(w.when || r.year || "-"))}${cell("Drive", ds.map(d => `<a href="#/drive/${encodeURIComponent(d)}">${esc(dName(d))}</a>`).join(", ") || "-")}${cell("Editor", es.map(e => team.includes(e) ? `<a href="#/editor/${encodeURIComponent(e)}">${esc(e)}</a>` : esc(e)).join(", ") || "-")}</div>
    ${w.parts.length > 1 ? `<ul class="mj-d">${w.parts.slice(0, 4).map(p => `<li>${esc(fmtPart(p))}</li>`).join("")}${w.parts.length > 4 ? `<li>+ ${w.parts.length - 4} more</li>` : ""}</ul>` : w.place ? `<p class="mj-n">${esc(w.place)}</p>` : ""}${r.notes ? `<p class="mj-n">${esc(String(r.notes).slice(0, 140))}</p>` : ""}
    <footer><span class="mj-m">${st("video")}${st("photo")}</span>${links.slice(0, 3).map(l => linkA(l, "bk-link")).join("")}${j.un ? `<button type="button" class="btn sm" data-job-edit="${esc(r.id)}">Back up</button>` : ""}</footer></article>`;
}
const mjOpen = el => { location.hash = "#/job/" + encodeURIComponent(el.dataset.mj); if (innerWidth < 900) closeM(); };
$("chat").addEventListener("click", e => { const c = e.target.closest(".mj"); if (!c) return; if (e.target.closest("a[href^='#']")) { if (innerWidth < 900) closeM(); return; } if (!e.target.closest("a, button")) mjOpen(c); });
$("chat").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.classList.contains("mj")) { e.preventDefault(); mjOpen(e.target); } });
// what each of M's skills is called when M offers its guesses
const TEACH = { unbacked: ["没备份的", "What isn't backed up"], shoots: ["看拍摄", "Shoots"], find: ["找 job", "Find a job"], add: ["加拍摄", "Add a shoot"],
  drive: ["硬盘里有什么", "What's on a drive"], editor: ["某人的 job", "Someone's jobs"], count: ["统计", "A summary"], go: ["打开页面", "Open a page"],
  birthday: ["生日", "Birthdays"], free: ["谁有空", "Who's free"], recent: ["最近的 job", "Latest jobs"], newjob: ["新增 job", "A new job"],
  theme: ["换深色/浅色", "Dark / light mode"], date: ["今天日期", "Today's date"] };
let teachQ = "";
// a guess tapped: M keeps "this sentence means that" and answers it now
function teach(intent, from) {
  const q = from || teachQ; if (!q || !TEACH[intent] || !cur || streaming) return;
  const d = learnDb(); d.ex = [{ t: q.slice(0, 160), i: intent, at: Date.now() }, ...d.ex.filter(x => normQ(x.t) !== normQ(q))].slice(0, 400);
  store.set(LEARN_KEY, d); drawLearn(); teachQ = "";
  const bot = { role: "assistant", content: (isZh(q) ? "记住了 👍\n\n" : "Got it, I'll remember that 👍\n\n") + localM(q), local: true };
  cur.msgs.push(bot); const i = cur.msgs.length - 1, el = addMsg(bot, i); fillBot(el, bot, i, false); saveChats(); scrollEnd(); fx("ok");
}
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href^="#/teach/"]'); if (!a) return; e.preventDefault();
  // the question above the answer that was tapped, not the last one asked
  const el = a.closest("#chat .cm"), k = el ? [...document.querySelectorAll("#chat .cm")].indexOf(el) : -1, was = k > 0 && cur ? cur.msgs.slice(0, k).reverse().find(m => m.role === "user") : null; teach(a.getAttribute("href").slice(8), was && was.content); }, true);
function drawLearn() { const el = $("learnN"); if (!el) return; const n = learnDb().ex.length;
  el.textContent = n ? `M has learned from ${n} of your requests, so it can still answer offline or when the AI is down.` : "M learns from each request you make, so it can still answer offline or when the AI is down."; }

// Small Markdown: code blocks, inline code, bold, italic, headings, lists, links. Everything is escaped first.
function md(src) {
  const blocks = [];
  let t = esc(src).replace(/```(\w*)\n?([\s\S]*?)(```|$)/g, (m, lang, code) => { blocks.push(`<pre><code>${code.replace(/\n$/, "")}</code></pre>`); return `\u0000${blocks.length - 1}\u0000`; });
  const inline = x => x.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\((#\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  const out = []; let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const line of t.split("\n")) {
    let m;
    if (/^\u0000\d+\u0000$/.test(line.trim())) { close(); out.push(line.trim()); }
    else if ((m = line.match(/^#{1,3}\s+(.*)/))) { close(); out.push(`<h3>${inline(m[1])}</h3>`); }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { close(); out.push("<ul>"); list = "ul"; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { close(); out.push("<ol>"); list = "ol"; } out.push(`<li>${inline(m[1])}</li>`); }
    else if (!line.trim()) close();
    else { close(); out.push(`<p>${inline(line)}</p>`); }
  }
  close();
  return linkify(out.join("").replace(/<\/p><p>/g, "<br>").replace(/\u0000(\d+)\u0000/g, (m, n) => blocks[n]));
}
// drive names and team names in M's replies become links into their pages (only in text, never inside tags or code)
function linkify(html) {
  const names = [...drivesIn(gYear).map(d => ["drive", d.name]), ...yearsAll().flatMap(y => drivesIn(y).map(d => ["drive", d.name])), ...team.map(n => ["editor", n])];
  const seen = new Set(), list = names.filter(([k, n]) => n && !seen.has(n) && seen.add(n)).sort((a, b) => b[1].length - a[1].length);
  if (!list.length) return html;
  const re = new RegExp("\\b(" + list.map(([, n]) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "g");
  const kind = Object.fromEntries(list.map(([k, n]) => [n, k]));
  return html.split(/(<pre[\s\S]*?<\/pre>|<a[\s\S]*?<\/a>|<[^>]+>|&#?\w+;)/).map(p => p.startsWith("<") || p.startsWith("&") ? p : p.replace(re, n => `<a href="#/${kind[n]}/${encodeURIComponent(n)}" class="ml">${n}</a>`)).join("");
}
const SHOOT_RE = /```shoot\s*([\s\S]*?)(```|$)/;
const SHOOTS_RE = /```(?:shoot|json)\s*([\s\S]*?)(```|$)/g;   // every shoot block in a reply (a pasted schedule gives many)
// What the model says is never saved as is: dates must be real days, crew only team names, then the person confirms
function cleanShoot(o) {
  const dates = (Array.isArray(o.dates) ? o.dates : [o.dates]).map(String).filter(d => parseYmd(d)).sort().slice(0, 31);
  const lower = Object.fromEntries(team.map(n => [n.toLowerCase(), n]));
  const crew = (Array.isArray(o.crew) ? o.crew : String(o.crew || "").split(",")).map(n => lower[String(n).trim().toLowerCase()]).filter(Boolean);
  return { name: String(o.name || "").trim().slice(0, 200), dates: [...new Set(dates)].join(","), location: String(o.location || "").trim().slice(0, 200),
    type: ["video", "photo", "both"].includes(o.type) ? o.type : "both", crew: [...new Set(crew)].join(","),
    notes: MSched.pack(String(o.time != null ? o.time : timeOf(o)).slice(0, 80), notesOf(o)).slice(0, 4000) };
}
// M's moods show on whichever M you can see: the one in the corner, or the one at the top of the open chat
function mood(c) {
  ["mBtn", "mpAv"].forEach(id => { const b = $(id); b.classList.remove("listen", "think", "happy", "huh"); void b.offsetWidth; if (c) b.classList.add(c); });
  Pet.busy = c === "listen" || c === "think";
  const host = mOpen ? $("mpAv") : $("mSvg");
  if (c === "happy") act(host, "cheer", 1900); else if (c === "huh") act(host, "shrug");
}
// what M says shows in a small bubble over its head; "live" ones stay until replaced, others fade after a while
function status(t) {
  const b = $("mStatus"); clearTimeout(status.t);
  if (!t || mOpen) { b.hidden = true; return; }
  b.textContent = t; b.hidden = false;
  status.t = setTimeout(() => { b.hidden = true; }, 2600);
}

// ---------------------------------------------------------------- 小M ⇄ chat
// Tap 小M: it jumps up into the top of the chat as the chat grows out of the spot where it stood.
// Close: the chat shrinks back into that spot and 小M lands there again. ⌘K / Ctrl+K does the same; Esc closes.
let mOpen = false, mAnim = null;
function centerOf(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }
function openM(text) {
  if (PHONE.matches && session && route.name !== "home") { dockM.text = text; location.hash = "#/home"; return; }
  if (mOpen) { if (text != null) setInput(text); $("aiIn").focus(); return; }
  mOpen = true; fx("open"); status(""); fanHide(true);
  if (mAnim) { mAnim.forEach(a => a.cancel()); mAnim = null; }
  const b = MBTN, p = $("mPanel"), hasBtn = !b.hidden && !phoneW(), from = hasBtn ? centerOf(b) : null;
  anchorPanel(); p.hidden = false; b.setAttribute("aria-expanded", "true"); document.body.classList.add("m-open");
  drawChat(); if (text != null) setInput(text);
  if (STILL || !hasBtn) {
    if (hasBtn) b.style.visibility = "hidden";
    $("mpAv").style.visibility = "";
    if (!STILL) mAnim = [p.animate([{ opacity: 0, transform: "translateY(8px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" })];
    if (!phoneW()) setTimeout(() => $("aiIn").focus({ preventScroll: true }), 120);
    return;
  }
  const pr = p.getBoundingClientRect(), av = centerOf($("mpAv")), cx = from.x - pr.left, cy = from.y - pr.top;
  $("mpAv").style.visibility = "hidden";
  const big = Math.hypot(Math.max(cx, pr.width - cx), Math.max(cy, pr.height - cy));
  mAnim = [
    p.animate([{ clipPath: `circle(${from.w / 2}px at ${cx}px ${cy}px)` }, { clipPath: `circle(${big}px at ${cx}px ${cy}px)` }], { duration: 460, easing: "cubic-bezier(.2,.8,.2,1)" }),
    p.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 220, easing: "ease-out" }),
    // 小M hops in an arc up into the chat's header and shrinks to the size of the avatar there
    b.animate([{ transform: "none" },
      { transform: `translate(${(av.x - from.x) * .45}px, ${(av.y - from.y) * .5 - 40}px) scale(${(av.w / from.w + 1) / 2})`, offset: .55 },
      { transform: `translate(${av.x - from.x}px, ${av.y - from.y}px) scale(${av.w / from.w})` }], { duration: 460, easing: "cubic-bezier(.3,.7,.3,1)" })
  ];
  mAnim[2].onfinish = () => { b.style.visibility = "hidden"; $("mpAv").style.visibility = ""; act($("mpAv"), "land", 450); };
  if (!phoneW()) setTimeout(() => $("aiIn").focus({ preventScroll: true }), 120);
}
// Phone: Home is Ask M. The chat is not a pop-up there but the page itself, between the top bar and the tab bar
// (the 3D graph stays on the computer). Leave Home and it goes back to being 小M's pop-up; Ask M from anywhere comes back here.
const docked = () => document.body.classList.contains("m-dock");
// the chat's own place in the page, outside every view: undocked it goes back there. (It used to go next to 小M, who may be
// standing on a card; a redraw of that page then threw the chat away with the card, and Home showed "null" in its place.)
const M_PANEL = $("mPanel"), M_PANEL_AT = M_PANEL.nextSibling;
function dockM() {
  const p = M_PANEL, want = !!session && PHONE.matches && route.name === "home";
  if (!want) { undockM(); return; }
  if (!docked()) {
    if (mOpen) { if (mAnim) mAnim.forEach(a => a.cancel()); mAnim = null; }
    document.body.classList.add("m-dock"); $("v-home").append(p);
    mOpen = true; fanHide(true); status("");
    p.hidden = false; anchorPanel();
    MBTN.style.visibility = "hidden"; MBTN.setAttribute("aria-expanded", "true"); $("mpAv").style.visibility = "";
    drawChat();
  }
  if (dockM.text != null) { setInput(dockM.text); dockM.text = null; }
}
function undockM() {
  if (!docked()) return;
  document.body.classList.remove("m-dock"); document.body.insertBefore(M_PANEL, M_PANEL_AT);
  closeM(true);
}
function closeM(now) {
  if (!mOpen || docked()) return;   // docked on the phone's Home: it is the page, there is nothing to close
  mOpen = false; fx("close"); histShut(); $("histBtn").setAttribute("aria-expanded", "false");
  const b = MBTN, p = $("mPanel"), hasBtn = !b.hidden && !phoneW();
  b.setAttribute("aria-expanded", "false"); document.body.classList.remove("m-open");
  if (mAnim) mAnim.forEach(a => a.cancel());
  if (now || STILL || p.hidden) { p.hidden = true; if (hasBtn) b.style.visibility = ""; $("mpAv").style.visibility = ""; return; }
  if (!hasBtn) {
    mAnim = [p.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px) scale(.97)" }], { duration: 160, easing: "ease-in" })];
    mAnim[0].onfinish = () => { p.hidden = true; $("mpAv").style.visibility = ""; };
    return;
  }
  b.style.visibility = ""; const to = centerOf(b), av = centerOf($("mpAv")), pr = p.getBoundingClientRect(), cx = to.x - pr.left, cy = to.y - pr.top;
  const big = Math.hypot(Math.max(cx, pr.width - cx), Math.max(cy, pr.height - cy));
  $("mpAv").style.visibility = "hidden";
  mAnim = [
    p.animate([{ clipPath: `circle(${big}px at ${cx}px ${cy}px)`, opacity: 1 }, { clipPath: `circle(${to.w / 2}px at ${cx}px ${cy}px)`, opacity: .3 }], { duration: 360, easing: "cubic-bezier(.5,0,.75,0)" }),
    b.animate([{ transform: `translate(${av.x - to.x}px, ${av.y - to.y}px) scale(${av.w / to.w})` },
      { transform: `translate(${(av.x - to.x) * .5}px, ${(av.y - to.y) * .5 - 30}px) scale(.8)`, offset: .5 }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.7,.3,1)" })
  ];
  mAnim[0].onfinish = () => { p.hidden = true; $("mpAv").style.visibility = ""; };
  mAnim[1].onfinish = () => { act($("mSvg"), "land", 450); perch(); };
}
// Tap 小M: he does one of five little things (never the same twice in a row). Point at him (or tap, on a phone) and three
// choices fan out beside him: Ask M (the chat), Add backup (a new job, step by step), Add calendar (a new shoot).
const TRICKS = [["t-ha", "ok", 1500], ["t-spin", "nav", 1400], ["t-shy", "toggle", 1600], ["t-sneeze", "err", 1500], ["cheer", "pin", 1900]];
let lastTrick = -1;
function trick() {
  let i; do { i = Math.floor(Math.random() * TRICKS.length); } while (i === lastTrick && TRICKS.length > 1); lastTrick = i;
  const [name, sound, ms] = TRICKS[i]; act($("mSvg"), name, ms); fx(sound);
}
// 小M's personality: cheeky, giggly, easily excited, a bit clumsy, loyal to the team. He says it in his bubble: a giggle
// when tapped, a sulk when poked again and again (that never lasts), a yawn or a hum or a stumble when nobody's doing
// anything, a cheer when something is saved, a fret about jobs not backed up. His own little words, no sound for them.
const SAY = {   // English only (JHang, 1.0.16)
  tap: ["Hehe~", "What's up?", "Hello hello!", "Hehe, I'm right here!", "Wow~", "Come, come, come!", "That tickles!", "You called? 📸"],
  poke: ["Hmph! Stop poking me! 😤", "Ouch, that hurts!", "I'm getting angry…", "Poke me again and I'll bite!"],
  forgive: ["Hehe, just kidding~", "Okay okay, I forgive you!", "It didn't really hurt, hehe"],
  yawn: ["Yaaawn~ so sleepy…", "zzz… huh? I wasn't asleep!"], hum: ["♪ La la la~", "♪ Doo doo doo~", "♪ Snap snap snap~"],
  trip: ["Oops!", "I'm fine, I'm fine… 😅", "I meant to do that!"], peek: ["Just peeking 👀", "What are you up to?", "Hmm…?"],
  done: ["Yay! Done! 🎉", "Yay! Well done!", "Nice and steady!", "Wow, amazing!", "Another one done!"],
  unbacked: n => n === 1 ? ["1 job isn't backed up yet 😱", "1 job is waiting for a backup…", "Oh no, 1 job still needs a backup!"]
    : [`${n} jobs aren't backed up yet 😱`, `${n} jobs are waiting for a backup…`, `Oh no, ${n} jobs still need a backup!`]
};
const pickOf = a => a[Math.floor(Math.random() * a.length)];
const mSay = t => { if (session && !MBTN.hidden && !mOpen) status(t); };
let taps = [], sulk = 0;
MBTN.addEventListener("click", e => {
  e.preventDefault();   // he may stand inside a card that is a link: tapping him never follows it
  if (e.detail === 0) { openM(); return; }   // keyboard: Enter / Space opens the chat as before
  const now = Date.now(); taps = taps.filter(t => now - t < 2500); taps.push(now);
  if (sulk) { /* still sulking: he ignores you */ }
  else if (taps.length >= 4) {   // poked again and again: he sulks, then can't keep it up and laughs
    taps = []; act($("mSvg"), "fret", 1400); mSay(pickOf(SAY.poke)); fx("err");
    sulk = setTimeout(() => { sulk = 0; act($("mSvg"), "t-ha", 1500); mSay(pickOf(SAY.forgive)); fx("ok"); }, 1700);
  } else { trick(); mSay(pickOf(SAY.tap)); }
  if (!matchMedia("(hover: hover)").matches) fanShow(); });
// idle: when nobody has touched anything for a while he amuses himself (a yawn, a hum, a stumble, a peek) or frets about
// jobs not backed up; now and then, never while busy, in the chat or with animations off
let idleAt = Date.now();
["pointerdown", "keydown", "wheel", "touchmove"].forEach(ev => addEventListener(ev, () => { idleAt = Date.now(); }, { passive: true, capture: true }));
const IDLE = [["yawn", 1800, "yawn"], ["wiggle", 900, "hum"], ["squish", 700, "trip"], ["puzzled", 1500, "peek"]];
function idleTick() {
  setTimeout(idleTick, 25000 + Math.random() * 30000);
  if (STILL || document.hidden || mOpen || MBTN.hidden || Pet.busy || !session || Date.now() - idleAt < 15000) return;
  const un = Math.random() < .3 ? (data.rows || []).filter(unbacked).length : 0;
  if (un) { act($("mSvg"), "fret", 1400); mSay(pickOf(SAY.unbacked(un))); return; }
  const [mv, ms, line] = pickOf(IDLE); act($("mSvg"), mv, ms); if (Math.random() < .7) mSay(pickOf(SAY[line]));
}
setTimeout(idleTick, 30000);
const fan = document.createElement("div"); fan.className = "m-fan"; fan.id = "mFan"; fan.hidden = true; fan.setAttribute("role", "menu");
fan.innerHTML = [["ask", "Ask M", '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>'],
  ["job", "Add backup", '<path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/>'],
  ["shoot", "Add calendar", '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13v4M10 15h4"/>']]
  .map(([f, t, d], i) => `<button type="button" role="menuitem" data-f="${f}" aria-label="${t}" style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg></button>`).join("");
document.body.appendChild(fan);
let fanT = 0;
// the three buttons open in a ring round 小M, on the side that has room (towards the middle of the screen)
function fanShow() {
  clearTimeout(fanT); const b = MBTN; if (mOpen || b.hidden) return;
  const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 + (phoneW() ? 28 : 30);
  const a0 = Math.atan2(innerHeight * .45 - cy, innerWidth / 2 - cx), step = phoneW() ? .78 : .74;
  fan.style.left = cx + "px"; fan.style.top = cy + "px"; fan.sy = $("views").scrollTop;
  fan.querySelectorAll("button").forEach((x, i) => { const a = a0 + (i - 1) * step; x.style.setProperty("--x", Math.cos(a) * R + "px"); x.style.setProperty("--y", Math.sin(a) * R + "px"); });
  if (fan.hidden) { fan.hidden = false; fan.classList.remove("in", "out"); void fan.offsetWidth; fan.classList.add("in"); }
  if (!matchMedia("(hover: hover)").matches) fanT = setTimeout(fanHide, 4500);
}
function fanHide(now) { clearTimeout(fanT); if (fan.hidden) return; if (now || STILL) { fan.hidden = true; return; } fan.classList.add("out"); fanT = setTimeout(() => { fan.hidden = true; fan.classList.remove("out"); }, 200); }
const fanLater = () => { clearTimeout(fanT); fanT = setTimeout(fanHide, 280); };
MBTN.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") fanShow(); });
MBTN.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") fanLater(); });
fan.addEventListener("pointerenter", () => clearTimeout(fanT));
fan.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") fanLater(); });
fan.addEventListener("click", e => {
  const b = e.target.closest("[data-f]"); if (!b) return; fanHide(true);
  if (b.dataset.f === "ask") openM();
  else if (b.dataset.f === "job") newJob();
  else openShoot({ dates: route.name === "calendar" && selDay ? selDay : ymd(new Date()) });
});
$("views").addEventListener("scroll", () => { if (Math.abs($("views").scrollTop - (fan.sy || 0)) > 8) fanHide(true); }, { passive: true });   // the circle stays put on 小M; a real scroll closes it
document.addEventListener("pointerdown", e => { if (!fan.hidden && !fan.contains(e.target) && !MBTN.contains(e.target)) fanHide(); }, true);
// 小M stands on the page, as on the Backup page: on the top edge of its main panel (the graph, the calendar, the Backup
// strip, the team cards, the list, the job). When you go to another page he hops over and lands on its panel.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const phoneW = () => window.innerWidth < 900;
const PHONE = matchMedia("(max-width: 899px)");
PHONE.addEventListener("change", () => { if (session) render(true); });   // turned / resized across the phone size: Home swaps between Ask M and the graph
function perch() {
  const b = MBTN;
  const mon = session && shownView === "home" && !PHONE.matches && !docked() && $("monitor");
  if (mon && mon.offsetParent) {
    b.hidden = false;
    b.style.visibility = mOpen ? "hidden" : "";
    b.style.opacity = "";
    space.on(b, mon);
    return;
  }
  fanHide(true);
  space.off(b);
  if (b.parentElement !== document.body) document.body.appendChild(b);
  b.hidden = true;
}
// 小M in space (Home). He drifts where he rests, slowly turning, as if there were no up or down. Turn the graph and the
// turning sweeps him along; he swims back against it to the front of the screen, coming closer (bigger) as he does,
// leaning into each stroke. Let go and he drifts back to his spot. Moves only through translate / rotate / scale, so the
// jump-in and blink animations (which use transform) still play on top.
const space = (() => {
  let b = null, mon = null, raf = 0, last = 0, W = 0, H = 0, front = { x: 0, y: 0 }, bw = 0, chk = 0, busy = false, placed = false;
  // z is depth: 0 = right in front of you (big), 1 = far back in the graph (small, behind its dots)
  const p = { x: 0, y: 0 }, v = { x: 0, y: 0 }; let z = .6, vz = 0, rot = 0, vr = 0, face = 1, ptr = null, sw = false, zi = "";
  const NEAR = 1.12, FAR = .38, scOf = z => NEAR + (FAR - NEAR) * z;
  const size = () => { const r = mon.getBoundingClientRect(); W = r.width; H = r.height; const w = bw = b.offsetWidth || 76;
    front = { x: W * (W < 600 ? .66 : .7) - w / 2, y: H * .58 - w / 2 };
    if (W > 0 && H > 0 && !placed) { placed = true; p.x = front.x; p.y = front.y; if (b) b.style.translate = p.x.toFixed(1) + "px " + p.y.toFixed(1) + "px"; } };
  const down = e => { if (e.target.closest(".mbtn, button, a")) return; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; };
  // turning the graph throws him: along the turn and back into the scene, harder the faster you swipe; he tumbles as he goes
  const move = e => { if (!ptr || e.pointerId !== ptr.id) return; const now = performance.now(), dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, dt = Math.max(8, now - ptr.t) / 1000;
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = now; const sp = Math.hypot(dx, dy) / dt;
    v.x += dx * 1.1; v.y += dy * .7; vz += Math.min(3, sp / 900) * .5; vr += dx * .9; };
  const up = e => { if (ptr && e.pointerId === ptr.id) ptr = null; };
  const ro = window.ResizeObserver ? new ResizeObserver(() => b && size()) : null;
  function tick(now) {
    raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; if (!dt) return;
    // let a blink finish first. Asking for his animations (and his width) every frame made the browser recalculate the
    // page each frame: the check runs 5 times a second, and the width comes from the ResizeObserver
    if (now - chk > 200) { chk = now; busy = b.getAnimations().some(a => a.playState === "running"); } if (busy) return;
    const t = now / 1000, w = bw;
    // left alone he works his way to the front, in strokes; once there he just drifts, weightless
    const tx = front.x + Math.sin(t * .31) * 10 + Math.sin(t * .17 + 1) * 6, ty = front.y + Math.sin(t * .23 + 2) * 12;
    const ax = tx - p.x, ay = ty - p.y, d = Math.hypot(ax, ay) || 1, far = z > .12 || d > 30;
    const stroke = .45 + .55 * Math.max(0, Math.sin(t * 8));
    if (!ptr && far) { const f = Math.min(1, d / 50) * 520 * stroke; v.x += ax / d * f * dt; v.y += ay / d * f * dt; vz -= (z > .02 ? .9 * stroke : 0) * dt; }
    else if (!ptr) { v.x += ax * 1.1 * dt; v.y += ay * 1.1 * dt; vz += (0 - z) * 1.5 * dt; }
    const damp = Math.pow(.3, dt); v.x *= damp; v.y *= damp; vz *= Math.pow(.25, dt); vr *= Math.pow(.2, dt);
    p.x += v.x * dt; p.y += v.y * dt; z = Math.max(0, Math.min(1, z + vz * dt)); if (z === 1 || z === 0) vz *= -.3;
    // soft walls: he bumps off the edges of the screen instead of leaving it
    const sc = scOf(z), half = w * sc / 2, cx = w / 2, mx = W - cx - half * .6, my = H - cx - half * .6, nx = half * .6 - cx, ny = half * .6 - cx;
    if (p.x < nx) { p.x = nx; v.x = Math.abs(v.x) * .5; } if (p.x > mx) { p.x = mx; v.x = -Math.abs(v.x) * .5; }
    if (p.y < ny) { p.y = ny; v.y = Math.abs(v.y) * .5; } if (p.y > my) { p.y = my; v.y = -Math.abs(v.y) * .5; }
    const speed = Math.hypot(v.x, v.y), swim = !ptr && far && (speed > 25 || vz < -.05);
    if (swim !== sw) { sw = swim; b.classList.toggle("swim", swim); }
    if (Math.abs(v.x) > 40) face = v.x < 0 ? -1 : 1;
    const lean = swim ? Math.max(-50, Math.min(50, (v.x / (speed || 1)) * 45)) : Math.sin(t * .4) * 9;
    rot += vr * dt;   // a hard swipe sets him spinning
    const settle = ((rot % 360) + 540) % 360 - 180; rot -= (settle - lean) * Math.min(1, dt * (Math.abs(vr) > 60 ? .4 : 2.2));
    // far back he slips behind the graph's dots
    const nz = z > .55 ? "0" : ""; if (nz !== zi) { zi = nz; b.style.zIndex = nz; }
    b.style.translate = p.x.toFixed(1) + "px " + p.y.toFixed(1) + "px"; b.style.rotate = rot.toFixed(2) + "deg";
    b.style.scale = (swim ? face : 1) * sc + " " + sc; b.style.opacity = (1 - z * .35).toFixed(3);
  }
  return {
    on(el, m) {
      if (b === el && mon === m && el.classList.contains("space")) {
        if (!placed) size();
        if (!STILL && !raf && !AWAY.on) { last = 0; raf = requestAnimationFrame(tick); }
        return;
      }
      b = el; mon = m; placed = false; if (b.parentElement !== mon) mon.appendChild(b); b.classList.add("space"); size();
      if (placed) { b.style.translate = p.x.toFixed(1) + "px " + p.y.toFixed(1) + "px"; }
      v.x = v.y = 0; z = .25; vz = 0; rot = 0; vr = 0; ptr = null; zi = "";
      b.style.rotate = "0deg"; b.style.scale = String(scOf(z));
      mon.addEventListener("pointerdown", down); addEventListener("pointermove", move, { passive: true }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
      if (ro) { ro.observe(mon); ro.observe(b); } chk = 0; busy = false;
      if (!STILL && !raf && !AWAY.on) { last = 0; raf = requestAnimationFrame(tick); }
    },
    // window not in front: he stops drifting where he is, and carries on when you come back
    away(on) { if (!b) return; if (on) { cancelAnimationFrame(raf); raf = 0; } else if (!STILL && !raf) { last = 0; raf = requestAnimationFrame(tick); } },
    off(el) {
      if (!b) return; cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect();
      mon.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      el.classList.remove("space", "swim"); el.style.translate = el.style.rotate = el.style.scale = el.style.zIndex = el.style.opacity = ""; sw = false; b = null; placed = false;
    }
  };
})();
document.addEventListener("visibilitychange", () => { const b = MBTN; if (b.classList.contains("space")) { if (document.hidden) space.off(b); else perch(); } });
// When the window isn't in front (another app, minimised, a hidden tab), 小M's endless animations, his drift in space and the
// graph's slow turn pause, and carry on from where they were when you come back. In Safari and the Mac app (WebKit) each of
// their frames made macOS redraw the window: WindowServer at ~90% CPU with the app merely open behind other windows.
const AWAY = { on: false };
let celePending = null;   // a festival / birthday greeting waiting for the app to be in front (celeShow, 1.0.4)
// Coming back by Cmd-Tab or the Dock, WebKit doesn't always say the page has focus again until it is clicked, so moving the
// mouse over the window or pressing a key also counts as being back; the mouse leaving a window that isn't in front, as away.
function awaySync(e) {
  const t = e && e.type, back = t === "pointermove" || t === "pointerdown" || t === "keydown";
  const on = document.hidden ? true : back ? false : t === "pointerout" ? !e.relatedTarget && !document.hasFocus() : !document.hasFocus();
  if (on === AWAY.on) return; AWAY.on = on;
  document.documentElement.classList.toggle("away", on);
  if (!on && celePending) { const c = celePending; celePending = null; celePlay(c); }   // a greeting that waited for you (1.0.4)
  if (!document.documentElement.classList.contains("cele-open")) {
    space.away(on);
    if (graph) { if (on) graph.stop(); else if (session && !$("shell").hidden && !PHONE.matches && parse(location.hash).name === "home") graph.start(); }
  }
}
addEventListener("blur", awaySync); addEventListener("focus", awaySync); document.addEventListener("visibilitychange", awaySync); awaySync();
["pointermove", "pointerdown", "keydown"].forEach(t => addEventListener(t, e => { if (AWAY.on) awaySync(e); }, { capture: true, passive: true }));
document.addEventListener("pointerout", e => { if (!e.relatedTarget && !AWAY.on) awaySync(e); }, { passive: true });
// 1.0.4: a festival or birthday greeting only starts while the app is in front. Started while it is away, every animation is
// paused (html.away), so the scene sat on its first, invisible frame and closed by itself 8 s later: nobody saw it. That is
// what happened after a fingerprint sign-in on Android: the phone's fingerprint sheet takes the page's focus, and the page
// doesn't always get it back until the screen is touched. Now the greeting waits and starts the moment you're back.
function celeShow(c) { if (AWAY.on) { celePending = c; return; } celePending = null; celePlay(c); }
// a scene that fails to start must not leave a half-open, invisible overlay: close it and say why (Settings → Festivals card)
function celePlay(c) { try { celebrate(c); } catch (e) { festErrOf("scene " + (c && c.key || ""), e); try { celeClose(true); } catch (x) {} if (route.name === "settings") drawFest(); } }
// the finger (or face) just matched on this phone: the person is looking at the app, whatever focus the page was given back
function bioBack() {
  const go = () => { if (!document.hidden) awaySync({ type: "pointerdown" }); };
  if (document.hidden) document.addEventListener("visibilitychange", go, { once: true }); else go();
}
// on a wide screen the chat opens on 小M's side of the screen, or where you last dragged it (by its top bar)
let mpPos = store.get("mpPos", null);
function anchorPanel() {
  const p = $("mPanel");
  if (!phoneW() && mpPos) { const w = p.offsetWidth || 420, h = p.offsetHeight || 600;
    p.style.right = p.style.bottom = "auto"; p.style.left = clamp(mpPos.x * innerWidth, 8, Math.max(8, innerWidth - w - 8)) + "px"; p.style.top = clamp(mpPos.y * innerHeight, 8, Math.max(8, innerHeight - h - 8)) + "px"; return; }
  p.style.left = p.style.right = p.style.top = p.style.bottom = "";
}
addEventListener("resize", () => { if (mOpen) anchorPanel(); });
MBTN.addEventListener("dblclick", e => e.preventDefault());
$("mClose").addEventListener("click", () => closeM());
(() => {
  const p = $("mPanel"), h = p.querySelector(".mp-head"); let st = null;
  h.addEventListener("pointerdown", e => { if (phoneW() || e.button || e.target.closest("input")) return; const r = p.getBoundingClientRect(); st = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId, on: false, x: e.clientX, y: e.clientY }; });
  h.addEventListener("pointermove", e => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.on) { if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 4) return; st.on = true; h.setPointerCapture(e.pointerId); p.classList.add("moving"); if (mAnim) mAnim.forEach(a => a.finish()); }
    p.style.right = p.style.bottom = "auto";
    p.style.left = clamp(e.clientX - st.dx, 8, innerWidth - p.offsetWidth - 8) + "px"; p.style.top = clamp(e.clientY - st.dy, 8, innerHeight - p.offsetHeight - 8) + "px";
  });
  const end = e => { if (!st || e.pointerId !== st.id) return; const was = st.on; st = null; if (!was) return; p.classList.remove("moving");
    h._moved = true; setTimeout(() => { h._moved = false; }, 300);
    // within 72px of an edge it snaps flush to the 12px margin, in one firm spring
    const r = p.getBoundingClientRect(), M = 12, Z = 72;
    let x = r.left, y = r.top;
    if (x < Z) x = M; else if (innerWidth - r.right < Z) x = innerWidth - r.width - M;
    if (y < Z) y = M; else if (innerHeight - r.bottom < Z) y = innerHeight - r.height - M;
    if ((x !== r.left || y !== r.top) && !STILL) { p.style.left = x + "px"; p.style.top = y + "px"; p.animate([{ translate: `${r.left - x}px ${r.top - y}px` }, { translate: "0 0" }], { duration: 380, easing: SNAP }); }
    else { p.style.left = x + "px"; p.style.top = y + "px"; }
    mpPos = { x: x / innerWidth, y: y / innerHeight }; store.set("mpPos", mpPos); fx("drag"); };
  h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
  h.addEventListener("click", e => { if (h._moved) { h._moved = false; e.stopPropagation(); e.preventDefault(); } }, true);   // a drag that started on a button doesn't press it
  h.addEventListener("dblclick", e => { if (e.target.closest("button")) return; mpPos = null; store.set("mpPos", null); anchorPanel(); });   // double-click the bar: back to its usual place
})();
document.addEventListener("keydown", e => {
  if (!session) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); mOpen ? closeM() : openM(); return; }
  if (e.key === "Escape") {
    if (askEnd) { askEnd(false); return; }
    if (!$("jobScrim").hidden) { if (!$("jfCfm").hidden) $("jfCfmNo").click(); else closeJob(); return; }
    if (!$("chkScrim").hidden) { closeChk(); return; }
    if (!$("shootScrim").hidden) { closeShoot(); return; }
    if (mOpen && !docked()) { closeM(); MBTN.focus(); return; }
    if (graph && graph.pinned) graph.pin(null);
  }
});
function setInput(t) { $("aiIn").value = t; grow(); drawHits(); }

// ---- instant matches while you type: drives, editors, jobs, shoots. Click (or ↑↓ + Enter) to go there.
let hits = [], hitI = -1;
function drawHits() {
  const q = $("aiIn").value.trim(), lq = q.toLowerCase();
  hits = [];
  if (q.length >= 2 && !/^add a shoot/i.test(q)) {
    const has = s => String(s || "").toLowerCase().includes(lq);
    yearsAll().reverse().flatMap(drivesIn).filter(d => has(d.name)).slice(0, 3).forEach(d => hits.push({ kind: "drive", label: dName(d.name), sub: `${d.n} jobs${d.un ? ", " + d.un + " not backed up" : ""}`, href: "#/drive/" + encodeURIComponent(d.name) }));
    team.filter(has).forEach(n => hits.push({ kind: "editor", label: n, sub: "Editor", href: "#/editor/" + encodeURIComponent(n) }));
    findJobs(q, 5).forEach(r => hits.push({ kind: unbacked(r) ? "no" : "ok", label: r.name + (isPhotoSec(sectionOf(r)) ? " · Photo" : ""), sub: [r.drive, r.editor, fmtShort(r.date)].filter(Boolean).join(", "), href: "#/job/" + encodeURIComponent(r.id) }));
    shoots.filter(s => has(s.name) || has(s.location)).slice(0, 2).forEach(s => hits.push({ kind: "shoot", label: s.name, sub: datesOf(s).map(fmtDay).join(", "), href: "#/calendar/" + encodeURIComponent(datesOf(s)[0] || "") }));
    hits = hits.slice(0, 7);
  }
  hitI = -1;
  const h = $("hits");
  h.innerHTML = hits.map((x, i) => `<a class="hit" href="${esc(x.href)}" data-i="${i}" role="option"><span class="hub ${x.kind === "drive" ? "drive" : x.kind === "editor" ? "ed" : x.kind === "no" ? "red" : x.kind === "ok" ? "green" : "hollow"}">${x.kind === "editor" ? esc(initials(x.label)) : ""}</span><b>${esc(x.label)}</b><small>${esc(x.sub)}</small></a>`).join("")
    + (hits.length ? `<p class="hits-foot">Enter asks M. ↑↓ picks a match.</p>` : "");
  h.hidden = !hits.length;
}
function markHit() { [...$("hits").querySelectorAll(".hit")].forEach((a, i) => a.classList.toggle("sel", i === hitI)); }
$("hits").addEventListener("click", e => { if (e.target.closest(".hit")) { setInput(""); if (innerWidth < 900) closeM(); } });

// ---- conversations: kept on this device (last 50), newest first
let chats = store.get("mChats", []), cur = null, streaming = null;
const saveChats = () => store.set("mChats", chats.slice(0, 50));
const MINI = () => `<span class="av">${face(false)}</span>`;
const stopNow = () => { if (streaming) { streaming.abort(); streaming = null; setSending(false); } };
const histShut = () => { $("mpHist").hidden = true; $("histBtn").setAttribute("aria-expanded", "false"); backShut("mpHist"); };
function newChat() { stopNow(); cur = null; drawChat(); histShut(); $("aiIn").focus(); }
function openChat(id) { stopNow(); cur = chats.find(c => c.id === id) || null; drawChat(); histShut(); $("histBtn").setAttribute("aria-expanded", "false"); }
function drawChat() {
  const msgs = cur ? cur.msgs : [];
  $("empty").hidden = msgs.length > 0;
  $("chat").innerHTML = "";
  msgs.forEach((m, i) => addMsg(m, i));
  scrollEnd(false);
}
function scrollEnd(smooth = true) { const t = $("thread"); t.scrollTo({ top: t.scrollHeight, behavior: smooth && !STILL ? "smooth" : "auto" }); }
function addMsg(m, i) {
  const d = document.createElement("div");
  if (m.role === "user") { d.className = "cm user"; d.textContent = m.content; }
  else { d.className = "cm bot"; d.innerHTML = MINI() + `<div class="md"></div>`; fillBot(d, m, i, false); }
  $("chat").appendChild(d); return d;
}
// the reply text, with the ```shoot block turned into a confirm card once it is complete
function fillBot(d, m, i, live) {
  const box = d.querySelector(".md");
  if (m.error) { box.innerHTML = `<p class="err">${esc(m.error)}</p>`; }
  else {
    // text and shoot blocks in their order: each block becomes a card once it is complete
    const parts = []; let at = 0, k = 0, x; SHOOTS_RE.lastIndex = 0;
    while ((x = SHOOTS_RE.exec(m.content))) { parts.push({ t: m.content.slice(at, x.index) }); parts.push({ b: x[1], done: !!x[2], k: k++ }); at = x.index + x[0].length; if (!x[0]) break; }
    parts.push({ t: m.content.slice(at) });
    box.innerHTML = ""; const cards = [];
    parts.forEach(p => {
      if (p.t != null) { const t = p.t.trim(); if (t) box.insertAdjacentHTML("beforeend", md(t)); return; }
      let o = null; if (p.done || !live) try { o = JSON.parse(p.b); } catch (e) {}
      if (o && (o.dates || o.name)) { const c = confirmCard(cleanShoot(o), m, i, p.k); box.appendChild(c); cards.push(c); }
      else if (live) box.insertAdjacentHTML("beforeend", '<p class="muted small">Preparing the card…</p>');
    });
    if (!box.childElementCount && live) box.innerHTML = '<span class="dots3"><i></i><i></i><i></i></span>';
    else if (live && !parts.some(p => p.b != null && !p.done)) { const last = box.lastElementChild && box.lastElementChild.matches("ul,ol") ? box.lastElementChild.lastElementChild : box.lastElementChild || box; if (last && !last.classList.contains("confirm")) last.insertAdjacentHTML("beforeend", '<span class="caret"></span>'); }
    // several cards: one button adds every one still waiting
    const open = cards.filter(c => c.querySelector('[data-a="add"]'));
    if (!live && open.length > 1) { const all = document.createElement("div"); all.className = "actions add-all"; all.style.justifyContent = "flex-start";
      all.innerHTML = `<button type="button" class="btn">Add all ${open.length} to Calendar</button>`;
      all.firstChild.onclick = async () => { all.firstChild.disabled = true; all.firstChild.classList.add("busy");
        for (const c of open) { const b = c.querySelector('[data-a="add"]'); if (b && !b.disabled) await c._add(); }
        all.remove(); };
      box.appendChild(all); }
  }
  if (m.jobs && !live) { const c = askCards(m.jobs); if (c) box.appendChild(c); }
  if (m.error) { const b = document.createElement("div"); b.className = "actions"; b.style.justifyContent = "flex-start"; b.innerHTML = '<a class="btn ghost" href="#/settings">AI settings</a><button type="button" class="btn ghost">+ Shoot by hand</button>';
    b.children[1].onclick = () => openShoot({ dates: ymd(new Date()) }); box.appendChild(b); }
}
async function ask(text) {
  fx("send");
  if (rec) { const r = rec; rec = null; r.onend = null; r.abort(); $("micBtn").classList.remove("on"); }
  if (streaming) { $("aiIn").value = text; $("aiIn").dispatchEvent(new Event("input")); toast("M is still answering. Press Stop to ask this now."); return; }   // never lost
  $("hits").hidden = true;
  const lastBot = cur && cur.msgs[cur.msgs.length - 1], plan = askPlan(text, lastBot && lastBot.jobs);
  if (!cur) { cur = { id: uid(), title: text.slice(0, 60), at: Date.now(), msgs: [] }; chats.unshift(cur); }
  cur.at = Date.now(); chats = [cur, ...chats.filter(c => c !== cur)];
  const chat = cur; cur.msgs.push({ role: "user", content: text });
  const bot = { role: "assistant", content: "" }; cur.msgs.push(bot);
  $("empty").hidden = true;
  addMsg(cur.msgs[cur.msgs.length - 2]);
  const i = cur.msgs.length - 1, d = addMsg(bot, i); fillBot(d, bot, i, true); scrollEnd();
  if (plan.answer) {   // the studio's own data has the whole answer: no waiting, nothing made up
    Object.assign(bot, plan.answer, { local: true }); fillBot(d, bot, i, false); mood("happy"); saveChats(); drawChats(); scrollEnd(); return;
  }
  mood("think"); setSending(true);
  const ctl = new AbortController(); streaming = ctl;
  try {
    const history = cur.msgs.slice(0, -1).slice(-12).map(m => ({ role: m.role, content: m.content }));
    if (navigator.onLine === false || (session && session.offline)) throw Object.assign(new Error("offline"), { local: true });
    // a pasted schedule: M reads it here at once (no AI needed, same cards)
    if ((text.split(/\n/).filter(l => l.trim()).length >= 3 && !(window.MBrain && MBrain.writes(text.trim().split(/\n/)[0])) && scheduleOf(text).length >= 2) || (text.length < 40 && /重复|duplicate/i.test(text))) throw Object.assign(new Error("schedule"), { mOnly: true });
    await callModel([{ role: "system", content: aiSystem(text, [...plan.rows, ...(plan.before || [])], plan.cards) }, ...history], t => {
      bot.content = t; fillBot(d, bot, i, true);
      const th = $("thread"); if (th.scrollHeight - th.scrollTop - th.clientHeight < 160) th.scrollTop = th.scrollHeight;
    }, ctl.signal);
    // a long schedule can run past the reply limit and stop inside a block: ask for the rest (up to 3 more times)
    for (let n = 0; n < 3 && /```(?:shoot|json)(?![\s\S]*```)/.test(bot.content.replace(/```(?:shoot|json)[\s\S]*?```/g, "")); n++) {
      const cut = bot.content.lastIndexOf("```"), head = bot.content.slice(0, cut);
      await callModel([{ role: "system", content: aiSystem(text, [...plan.rows, ...(plan.before || [])], plan.cards) }, ...history, { role: "assistant", content: head },
        { role: "user", content: "Your reply was cut off. Continue with the remaining shoots only: the shoot blocks, nothing else, starting from the one that was cut." }], t => {
        bot.content = head.trimEnd() + "\n" + t; fillBot(d, bot, i, true);
      }, ctl.signal);
    }
    mood("happy"); if (!DEMO) learnFrom(text, bot.content);
  } catch (e) {
    if (e.name === "AbortError") { if (!bot.content) bot.content = "_Stopped._"; }
    else {   // no internet, or the AI is down: M answers from what it has learned and the data on this device
      const zh = isZh(text);
      bot.content = localM(text) + (e.mOnly ? "" : "\n\n*" + (e.local ? (zh ? "离线回答，用的是手机里的资料。" : "Offline answer, from the data on this phone.") : DEMO ? (zh ? "Demo 模式：这是 M 自己的离线回答。" : "Demo mode: this is M's own offline answer.") : (zh ? "AI 暂时连不上，这是我自己学过的回答。" : "The AI can't be reached right now, so this is M's own answer.")) + "*");
      bot.local = true; fillBot(d, bot, i, false); mood("happy");
    }
  }
  if (streaming === ctl || !streaming) { streaming = null; setSending(false); }
  if (plan.cards && !bot.error && !/```shoot/.test(bot.content)) bot.jobs = askIds(askJobs(plan.rows));
  if (cur !== chat) { saveChats(); drawChats(); return; }   // stopped by opening another chat: that one stays as it is
  fillBot(d, bot, i, false); saveChats(); drawChats(); scrollEnd();
}
function setSending(on) { $("sendBtn").classList.toggle("stop", on); $("sendBtn").setAttribute("aria-label", on ? "Stop" : "Send"); }
// the same shoot already in the Calendar: a shared day and the same name (case, spaces and small differences don't matter)
const sameShoot = s => MSched.sameIn(shoots, s);
const dupShoots = () => MSched.dupsOf(shoots);
const timeOf = s => MSched.timeOf(s), notesOf = s => MSched.notesOf(s);
async function dedupe() {
  const ex = dupShoots(); if (!ex.length) { toast("No copies in the Calendar"); return; }
  if (!await askFirst(`Remove ${ex.length} cop${ex.length > 1 ? "ies" : "y"}? The first one of each stays.`, ex.map(x => `${fmtDay(datesOf(x)[0] || "")}  ${x.name}`), "Remove")) return;
  let n = 0; for (const x of ex) { try { await M.api("deleteShoot", ["", x.id]); shoots = shoots.filter(y => y.id !== x.id); n++; } catch (e) { toast(e.message); break; } }
  drawAll(); if (n) { toast(`Removed ${n} cop${n > 1 ? "ies" : "y"}`); fx("ok"); }
}
document.addEventListener("click", e => { const a = e.target.closest && e.target.closest('a[href="#/dedupe"]'); if (!a) return; e.preventDefault(); dedupe(); }, true);
function confirmCard(s, m, i, k) {
  k = k || 0; const st0 = () => (m.cards && m.cards[k]) || (k === 0 ? m.card : "");
  const there = !st0() && sameShoot(s);   // already in the Calendar: nothing to add (shown, not saved, so it re-checks next time)
  const st = () => st0() || (there ? `Already in the Calendar. <a href="#/calendar/${esc(datesOf(there)[0] || "")}">See ${esc(fmtDay(datesOf(there)[0] || ""))}</a>` : "");
  const ds = datesOf(s), b = document.createElement("div"); b.className = "confirm" + (there ? " ok" : "");
  b.innerHTML = `<b>${esc(s.name || "New shoot")}</b><p class="muted small">${esc(ds.map(fmtDayY).join(", ") || "Pick a date")}${timeOf(s) ? ", " + esc(timeOf(s)) : ""}${s.location ? ", " + esc(s.location) : ""}. ${esc({ video: "Video", photo: "Photo", both: "Video and photo" }[s.type])}. ${esc(crewOf(s).join(", ") || "No crew yet")}.</p>` +
    (st() ? `<p class="muted small done">${st()}</p>` : `<div class="actions"><button type="button" class="btn" data-a="add">Add to Calendar</button><button type="button" class="btn ghost" data-a="edit">Edit</button><button type="button" class="btn ghost" data-a="no">Not now</button></div>`);
  const done = html => { m.cards = m.cards || {}; m.cards[k] = html; saveChats(); const a = b.querySelector(".actions"); if (a) { a.outerHTML = `<p class="muted small done">${html}</p>`; } b.classList.add("ok"); };
  const added = saved => done(`Added to the Calendar. <a href="#/calendar/${esc(datesOf(saved)[0] || "")}">See ${esc(fmtDay(datesOf(saved)[0] || ""))}</a>`);
  const save = async (btn, quiet) => {
    btn.disabled = true; btn.classList.add("busy");
    const now = new Date().toISOString(), full = { ...s, id: uid(), jobId: "", createdBy: session.name, createdAt: now, updatedBy: session.name, updatedAt: now };
    try { await M.api("saveShoot", ["", full]); shoots.push(full); drawAll(); added(full); if (!quiet) { toast("Added to the Calendar"); saved(); } buzz(); return true; }
    catch (err) { btn.disabled = false; btn.classList.remove("busy"); toast(err.message); return false; }
  };
  b._add = () => { const btn = b.querySelector('[data-a="add"]'); if (!btn || !s.name || !ds.length) return Promise.resolve(false); return save(btn, true); };   // "Add all"
  b.addEventListener("click", async e => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    if (a === "no") return done("Not added.");
    if (a === "edit" || !s.name || !ds.length) return openShoot(s, added);
    save(e.target);
  });
  return b;
}
// past chats, inside the panel
function drawChats() {
  $("chatList").innerHTML = chats.length ? chats.map(c => `<div class="chat-item${cur && cur.id === c.id ? " on" : ""}" data-id="${esc(c.id)}"><button type="button"><b>${esc(c.title)}</b><span>${esc(new Date(c.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }))}</span></button><button type="button" class="ibtn plain del" aria-label="Delete chat">✕</button></div>`).join("")
    : `<p class="muted small" style="padding:8px 10px">No chats yet.</p>`;
}
$("histBtn").addEventListener("click", () => { const h = $("mpHist"), open = h.hidden; drawChats(); h.hidden = !open; $("histBtn").setAttribute("aria-expanded", String(open));
  if (open) backOpen("mpHist", () => { h.hidden = true; $("histBtn").setAttribute("aria-expanded", "false"); }); else backShut("mpHist"); });
$("newChat").addEventListener("click", newChat);
$("chatList").addEventListener("click", e => {
  const it = e.target.closest(".chat-item"); if (!it) return;
  if (e.target.closest(".del")) { chats = chats.filter(c => c.id !== it.dataset.id); if (cur && cur.id === it.dataset.id) { cur = null; drawChat(); } saveChats(); drawChats(); return; }
  openChat(it.dataset.id);
});
$("sugg").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (!b) return; const q = b.dataset.q; if (q.endsWith(": ")) { setInput(q); $("aiIn").focus(); } else ask(q); });
// composer: Enter sends (or opens the picked match), Shift+Enter new line, grows with the text
function grow() { const t = $("aiIn"); t.style.height = "auto"; t.style.height = Math.min(160, t.scrollHeight) + "px"; }
$("aiIn").addEventListener("input", () => { grow(); drawHits(); });
$("aiIn").addEventListener("keydown", e => {
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hits.length) { e.preventDefault(); hitI = (hitI + (e.key === "ArrowDown" ? 1 : -1) + hits.length + 1) % (hits.length + 1) - 1; if (hitI < -1) hitI = hits.length - 1; markHit(); return; }
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    if (hitI >= 0 && hits[hitI]) { location.hash = hits[hitI].href; setInput(""); if (innerWidth < 900) closeM(); return; }
    $("aiForm").requestSubmit();
  }
});
// Voice: tap the mic to speak; what was heard goes to M like typed text
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
const voiceLang = () => store.get("mVoice", "zh-CN");
function listen() {
  if (rec) { rec.stop(); return; }
  if (!SR) { mood("huh"); toast("No voice input here. Type instead."); $("aiIn").focus(); return; }
  let heard = "", failed = false;
  rec = new SR(); rec.lang = voiceLang(); rec.interimResults = true; rec.continuous = false;
  rec.onresult = e => { heard = [...e.results].map(r => r[0].transcript).join(""); $("aiIn").value = heard; grow(); };
  rec.onerror = e => { failed = true; toast(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Microphone is off. Allow it in System Settings → Privacy." : "Didn't catch that. Try again."); mood("huh"); };
  rec.onend = () => {
    rec = null; $("micBtn").classList.remove("on");
    const t = heard.trim();
    if (t) { setInput(""); ask(t); } else if (!failed) mood("");
  };
  try { rec.start(); } catch (e) { rec = null; toast("Voice isn't available here. Type instead."); return; }
  mood("listen"); $("micBtn").classList.add("on");
}
$("micBtn").addEventListener("click", listen);
$("aiForm").addEventListener("submit", e => { e.preventDefault(); if (streaming) { streaming.abort(); return; } const t = $("aiIn").value.trim(); if (!t) return; setInput(""); ask(t); });

// ---------------------------------------------------------------- Classic Backup (the old Backup page, in a frame) + scenes
let backupLoaded = false;
function loadBackup() {
  if (backupLoaded) return; backupLoaded = true;
  // the Backup page skips its "Who are you?" when a name was picked in the last 10 minutes; the PIN already said who
  try { localStorage.setItem("me", session.name); localStorage.setItem("meAt", String(Date.now())); } catch (e) {}
  $("backupFrame").src = "backup.html";
  if (!loadBackup.hooked) { loadBackup.hooked = true; $("backupFrame").addEventListener("load", () => { try { outLinks($("backupFrame").contentDocument); } catch (e) {} }); }
}
// ---------------------------------------------------------------- festivals and birthdays (hang6803/xiaom-module)
// The 14 days before a festival: its particles drift for 8 s each time the app opens and 小M wears its outfit; on the day the
// particles stay all day and 小M plays the festival's scene once. Birthdays: your own scene (Hang, Michael and Mun each have
// their own); someone else's birthday plays that person's scene too, with 小M's wishes from everyone. Settings → Festivals & birthdays can pretend today is another day.
const FX = { stop: () => {}, celeStop: () => {}, t: 0 };
// Simulate date is the developer's preview tool (Hang builds the app): only Hang sees it in Settings, and for anyone else a
// date left on the device is ignored. Matched by name (Hang or JHang, any case), not by role: the boss is Michael.
const isDev = () => !!session && /^j?hang$/i.test(String(session.name || "").trim());
const simDate = () => { if (!isDev()) return ""; const v = store.get("mSimDate", ""); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ""; };
// 1.0.10: an error here used to stop everything after it without a word (on the Mac app: no greeting, "Play today again" did
// nothing and Settings stopped at the Festivals card). Now it is caught, kept in festErr and shown on that card, and the
// festivals still work without the birthdays if those are what failed.
let festErr = "";
const festErrOf = (where, e) => { festErr = where + ": " + (e && (e.name ? e.name + ": " : "") + (e && e.message || e) || "unknown error"); try { console.error("[festivals] " + where, e); } catch (x) {} };
function festStatus() {
  const F = window.XiaoMFestivals; if (!F || !session) return null;
  const when = simDate() || new Date();
  try {
    const people = Object.entries(birthdays || {}).map(([name, birthday]) => ({ name, birthday }));
    return F.status(when, { people, me: session.name });
  } catch (e) {
    festErrOf("festival dates", e);
    try { return F.status(when, { people: [], me: session.name }); } catch (e2) { festErrOf("festival dates (no birthdays)", e2); return null; }
  }
}
function startFestParticles(s, z, opt) {
  opt = opt || {};
  const T = window.XiaoMFestTheme, t = s && s.theme, kind = t && T && T.KIND && T.KIND[t.id];
  if (!kind) return () => {};
  // 1.0: Christmas snow and Dongzhi's tangyuan steam are shot through a lens: near flakes are big soft bokeh discs, far ones
  // small and sharp, and the steam rises in slow soft wisps. Every other festival keeps its 0.9 particles.
  const v1 = document.documentElement.classList.contains("ui1") && (kind === "snow" || kind === "bubble");
  const lv = T.level(t), down = kind === "snow" || kind === "petal" || kind === "leaf" || kind === "spark" || kind === "dust";
  const cv = document.createElement("canvas");
  cv.className = "fest-particles";
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = `position:${opt.host ? "absolute" : "fixed"};left:0;top:0;width:100%;height:${down && !opt.full ? "52vh" : "100%"};pointer-events:none;opacity:.88;z-index:${z != null ? z : 15}`;
  if (opt.host) opt.host.insertBefore(cv, opt.host.firstChild); else document.body.appendChild(cv);
  const g = cv.getContext("2d"), pal = (T.COLOR && {
    newyear: ["#f48020", "#ffd166", "#ffffff"], merdeka: ["#cc0001", "#ffcc00", "#ffffff", "#3d5afe"], malaysiaday: ["#cc0001", "#ffcc00", "#ffffff", "#3d5afe"],
    cny: ["#e5383b", "#d62828"], chapgohmei: ["#e5383b", "#f48020"], aidilfitri: ["#f2d16b", "#ffffff", "#5fd39a"], haji: ["#f2d16b", "#ffffff", "#5fd3c0"],
    wesak: ["#f7c6d9", "#ffffff", "#f2a541"], duanwu: ["#6bab3f", "#a7c957", "#4c9a2a"], midautumn: ["#f2d59a", "#ffe8b8", "#f48020"],
    deepavali: ["#ff9933", "#ffcc66", "#ff6b3d"], dongzhi: ["#ffffff", "#ffd6e0", "#ffe9c7"], christmas: ["#ffffff", "#e9f2f8"],
    qingming: ["#9e9e9e"], zhongyuan: ["#9e9e9e"]
  }[t.id]) || ["#ffffff"];
  const BASE = { spark: 12, lantern: 7, star: 16, petal: 12, leaf: 9, glow: 14, ember: 16, bubble: 8, snow: 26, dust: 8 };
  const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
  let W = 0, H = 0, list = [], raf = 0, alive = true, last = 0;
  const away = () => document.hidden || document.documentElement.classList.contains("away") || (!opt.host && document.documentElement.classList.contains("cele-open"));
  const SPR = new Map();
  function spr(c, ring) {   // one soft disc per colour, drawn once: a lens's out-of-focus highlight (a brighter rim) or plain steam
    const k = c + (ring ? "r" : ""); let o = SPR.get(k); if (o) return o;
    o = document.createElement("canvas"); o.width = o.height = 64;
    const x = o.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (ring) { gr.addColorStop(0, c + "55"); gr.addColorStop(.7, c + "88"); gr.addColorStop(.86, c + "ee"); gr.addColorStop(1, c + "00"); }
    else { gr.addColorStop(0, c + "ff"); gr.addColorStop(.45, c + "99"); gr.addColorStop(1, c + "00"); }
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); SPR.set(k, o); return o;
  }
  const lens = !!opt.host;
  function spawnV1(fresh) {
    const p = { t: rnd(0, 1000), ph: rnd(0, 6.3) };
    if (kind === "snow") {
      const zz = Math.random(); p.near = lens && zz > .8;   // big out-of-focus discs only in the scene, never over the work
      p.c = p.near && t.id === "christmas" && Math.random() < .4 ? pick(["#ffd9a0", "#ffc27a"]) : pick(pal);   // warm fairy lights out of focus
      if (p.near) { p.r = rnd(12, 26); p.vy = rnd(1.1, 1.9); p.o = rnd(.22, .4); p.sa = .6; }
      else { p.r = .8 + zz * 2.6; p.vy = .3 + zz * 1.1; p.o = .3 + zz * .55; p.sa = .25 + zz * .4; }
      p.vx = rnd(-.25, .25); p.x = rnd(0, W); p.y = fresh ? rnd(0, H) : -p.r * 2;
    } else {   // Dongzhi: warm bokeh drifting up, and steam rising from below as over a bowl of tangyuan
      p.steam = Math.random() < .3; p.c = p.steam ? "#ffffff" : pick(["#ffb3c4", "#ffd9a8", "#fff1e0"]);
      if (p.steam) { p.r = rnd(28, 52); p.vy = -rnd(.35, .7); p.o = rnd(.07, .13); p.sa = .9; p.x = rnd(W * .15, W * .85); }
      else { p.r = lens ? rnd(5, 16) : rnd(1.5, 4); p.vy = -rnd(.2, .55); p.o = rnd(.32, .58); p.sa = .3; p.x = rnd(0, W); }
      p.vx = rnd(-.12, .12); p.y = fresh ? rnd(0, H) : H + p.r * 2;
    }
    return p;
  }
  function drawV1(p, a) {
    g.globalAlpha = a;
    if (kind === "snow" && !p.near) { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); return; }
    const o = spr(p.c, !p.steam);
    if (p.steam) { const w = p.r * 1.3, h = p.r * 2.6; g.drawImage(o, p.x - w / 2, p.y - h / 2, w, h); }
    else g.drawImage(o, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  }
  function spawn(fresh) {
    if (v1) return spawnV1(fresh);
    const p = { c: pick(pal), x: rnd(0, W), y: 0, t: rnd(0, 1000) };
    const up = !down && kind !== "star";
    p.y = fresh ? rnd(0, H) : (up ? H + 20 : -16);
    if (kind === "snow") { p.r = rnd(1.2, 3.2); p.vy = rnd(.45, 1.25); p.vx = rnd(-.3, .3); p.o = rnd(.35, .85); }
    else if (kind === "dust") { p.r = rnd(.8, 1.8); p.vy = rnd(.16, .4); p.vx = rnd(-.1, .1); p.o = rnd(.15, .35); }
    else if (kind === "petal") { p.r = rnd(4, 6.5); p.vy = rnd(.6, 1.3); p.vx = rnd(-.5, .5); p.o = rnd(.45, .8); p.rot = rnd(0, 6.3); p.vr = rnd(-.04, .04); }
    else if (kind === "leaf") { p.r = rnd(6, 10); p.vy = rnd(.7, 1.4); p.vx = rnd(-.6, .6); p.o = rnd(.4, .7); p.rot = rnd(0, 6.3); p.vr = rnd(-.05, .05); }
    else if (kind === "star") { p.r = rnd(1, 2.4); p.vy = 0; p.vx = 0; p.o = rnd(.4, .9); p.y = rnd(0, H); p.life = rnd(120, 300); p.age = fresh ? rnd(0, p.life) : 0; }
    else if (kind === "spark") { p.r = rnd(1.2, 2.5); p.vy = rnd(.4, .9); p.vx = rnd(-.25, .25); p.o = rnd(.35, .8); }
    else { p.r = kind === "lantern" ? rnd(5, 9) : rnd(1.5, 4.5); p.vy = -rnd(.3, .7); p.vx = rnd(-.16, .16); p.o = rnd(.45, .85); }
    return p;
  }
  function size() {
    const b = cv.getBoundingClientRect();
    W = Math.max(1, Math.round(b.width)); H = Math.max(1, Math.round(b.height));
    // DPR=1: soft ambient particles, 4x fewer pixels than 2x Retina. 1.0.11: in a celebration on a computer they are drawn at
    // the screen's density (up to 2×), so its small far flakes and sparks are sharp on a Mac's screen; a phone keeps 1×
    const d = opt.host && !TOUCH ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); if (d !== 1) g.setTransform(d, 0, 0, d, 0, 0);
    const area = (W * H) / (1280 * (down ? 416 : 800));
    let want = Math.round((BASE[kind] || 12) * [0, .45, .7, 1][lv] * Math.min(1.3, Math.max(.45, area)));
    if (t.kind === "quiet") want = Math.round((BASE[kind] || 8) * .5);
    if (v1) want = Math.round(want * 1.4);
    list = list.slice(0, want);
    while (list.length < want) list.push(spawn(true));
    if (STILL) paint();
  }
  function paint() {
    g.clearRect(0, 0, W, H);
    const fStart = H * .32, fSpan = Math.max(1, H - fStart);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      let alpha = p.o;
      if (down && p.y > fStart) alpha *= Math.max(0, 1 - Math.pow((p.y - fStart) / fSpan, 1.5));
      if (alpha < .01) continue;
      if (v1) { drawV1(p, alpha); continue; }
      g.globalAlpha = alpha; g.fillStyle = p.c;
      if (kind === "petal") { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); g.ellipse(0, 0, p.r, p.r * .5, 0, 0, 6.283); g.fill(); g.restore(); }
      else if (kind === "leaf") { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); g.moveTo(-p.r, 0); g.quadraticCurveTo(0, -p.r * .38, p.r, 0); g.quadraticCurveTo(0, p.r * .38, -p.r, 0); g.fill(); g.restore(); }
      else if (kind === "star") { const tw = Math.sin(p.age / p.life * Math.PI); g.globalAlpha = alpha * tw; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + tw), 0, 6.283); g.fill(); }
      else if (kind === "lantern") {
        g.save(); g.translate(p.x + Math.sin(p.t * .02) * 3, p.y);
        g.beginPath(); g.ellipse(0, 0, p.r, p.r * .85, 0, 0, 6.283); g.fill();
        g.globalAlpha = alpha * .9; g.fillStyle = "#f2c14e";
        g.fillRect(-p.r * .45, -p.r * .95, p.r * .9, p.r * .2); g.fillRect(-p.r * .45, p.r * .75, p.r * .9, p.r * .2);
        g.restore();
      }
      else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill(); }
    }
    g.globalAlpha = 1;
  }
  function step(now) {
    raf = 0;
    if (!alive || away()) return;
    if (now - last >= 32) {   // ~30 fps cap
      last = now;
      for (let i = 0; i < list.length; i++) {
        const p = list[i]; p.t++;
        if (kind === "star") { if (++p.age > p.life) list[i] = spawn(false); continue; }
        p.x += p.vx + (v1 ? Math.sin(p.t * .02 + p.ph) * p.sa : kind === "snow" || kind === "petal" || kind === "leaf" ? Math.sin(p.t * .03) * .45 : 0);
        p.y += p.vy;
        if (p.rot != null) p.rot += p.vr;
        const m = v1 ? p.r * 3 : 0;
        if (p.y > H + 20 + m || p.y < -24 - m || p.x < -24 - m || p.x > W + 24 + m) list[i] = spawn(false);
      }
      paint();
    }
    raf = requestAnimationFrame(step);
  }
  const wake = () => { if (alive && !STILL && !away() && !raf) raf = requestAnimationFrame(step); };
  const mo = new MutationObserver(wake);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  size();
  addEventListener("resize", size); document.addEventListener("visibilitychange", wake); addEventListener("focus", wake);
  if (!STILL && !away()) raf = requestAnimationFrame(step);
  let fadeT = 0, endT = 0;
  if (lv < 3) { cv.style.transition = "opacity 2s ease"; fadeT = setTimeout(() => { cv.style.opacity = "0"; endT = setTimeout(stop, 2100); }, 8000); }
  return stop;
  function stop() {
    clearTimeout(fadeT); clearTimeout(endT); alive = false; cancelAnimationFrame(raf); raf = 0;
    mo.disconnect(); removeEventListener("resize", size); document.removeEventListener("visibilitychange", wake); removeEventListener("focus", wake);
    cv.remove();
  }
}
// 1.0.16: the four seasons drift down the top of the app the way Christmas snow does: cherry petals (Mar to May), green leaves
// (Jun to Aug), maple and brown leaves (Sep to Nov), snow (Dec to Feb). It settles on the cards and along the bottom of the
// window, and the pointer sweeps it off. It never catches a click. Each piece is drawn once into a small picture, then only moved, turned and tipped, so a
// whole day of it costs next to nothing.
const SEASONS = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
const seasonSet = () => { const v = store.get("mSeason", "auto"); return v === "off" || (isDev() && SEASONS.includes(v)) ? v : "auto"; };
const newYear = () => /-(12-31|01-01)$/.test(simDate() || ymd(new Date()));
const seasonNow = () => { const v = seasonSet(); return v !== "auto" ? v : newYear() ? "newyear" : SEASONS[(+simDate().slice(5, 7) || new Date().getMonth() + 1) - 1]; };
const seasonArt = {
  strip(x, c) { x.fillStyle = seasonArt.shade(x, c); x.fillRect(-.2, -.42, .4, .84); },
  dot(x, c) { x.fillStyle = seasonArt.shade(x, c); x.beginPath(); x.arc(0, 0, .32, 0, 6.283); x.fill(); },
  curl(x, c) { x.strokeStyle = seasonArt.shade(x, c); x.lineWidth = .15; x.lineCap = "round"; x.beginPath(); x.moveTo(-.16, -.4); x.bezierCurveTo(.42, -.24, -.42, .02, .12, .14); x.bezierCurveTo(.34, .2, .12, .36, -.1, .4); x.stroke(); },
  // unit shapes, about 1 wide, middle at 0,0; c = [light side, dark side]
  petal(x, c) { x.fillStyle = seasonArt.shade(x, c); x.beginPath(); x.moveTo(0, .5); x.bezierCurveTo(-.5, .2, -.42, -.38, -.13, -.5); x.lineTo(0, -.36); x.lineTo(.13, -.5); x.bezierCurveTo(.42, -.38, .5, .2, 0, .5); x.fill(); },
  leaf(x, c) { x.fillStyle = seasonArt.shade(x, c); x.beginPath(); x.moveTo(0, -.5); x.bezierCurveTo(.34, -.24, .3, .2, 0, .4); x.bezierCurveTo(-.3, .2, -.34, -.24, 0, -.5); x.fill();
    x.strokeStyle = c[1]; x.lineWidth = .03; x.lineCap = "round"; x.beginPath(); x.moveTo(0, -.38); x.lineTo(0, .5); for (const y of [-.14, .04, .2]) { x.moveTo(0, y); x.lineTo(.13, y - .11); x.moveTo(0, y); x.lineTo(-.13, y - .11); } x.stroke(); },
  maple(x, c) { x.fillStyle = seasonArt.shade(x, c); x.beginPath();
    const half = [[0, -.5], [.08, -.33], [.17, -.37], [.14, -.14], [.27, -.27], [.31, -.2], [.46, -.22], [.41, -.07], [.48, -.01], [.25, .14], [.28, .22], [.03, .2]];
    half.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); half.slice(1).reverse().forEach(([a, b]) => x.lineTo(-a, b)); x.closePath(); x.lineJoin = "round"; x.lineWidth = .035; x.strokeStyle = c[0]; x.fill();
    x.strokeStyle = c[1]; x.lineWidth = .025; x.lineCap = "round"; x.beginPath(); x.moveTo(0, .5); x.lineTo(0, -.34); x.moveTo(0, .14); x.lineTo(.32, -.12); x.moveTo(0, .14); x.lineTo(-.32, -.12); x.stroke(); },
  snow(x, c) { const g = x.createRadialGradient(0, 0, 0, 0, 0, .5); g.addColorStop(0, c[0]); g.addColorStop(.55, c[0]); g.addColorStop(1, c[0] + "00"); x.fillStyle = g; x.fillRect(-.5, -.5, 1, 1); },
  shade(x, c) { const g = x.createLinearGradient(-.35, -.4, .35, .45); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); return g; }
};
const SEASON = {
  newyear: { n: 22, size: [10, 20], fall: [30, 62], sway: 30, sky: () => startFireworks(), art: [["strip", ["#ffe08a", "#f2b01e"]], ["strip", ["#ffa552", "#f0701a"]], ["dot", ["#ff8fa0", "#e23b57"]], ["strip", ["#8fdcff", "#2f9fe0"]], ["curl", ["#ffd166", "#f08a1e"]], ["dot", ["#a8efad", "#3fae5a"]], ["strip", ["#d9b8ff", "#8f5be0"]], ["curl", ["#ff8fa0", "#d93a55"]]] },
  spring: { n: 12, size: [9, 17], fall: [20, 40], sway: 26, art: [["petal", ["#ffe3ec", "#f7a8c0"]], ["petal", ["#ffd0de", "#ee8fae"]], ["petal", ["#fff4f7", "#f9c2d2"]]], light: [["petal", ["#ffc3d5", "#ea7a9f"]], ["petal", ["#ffb0c8", "#dd6690"]], ["petal", ["#ffd3e0", "#f090ae"]]] },
  summer: { n: 9, size: [13, 24], fall: [22, 42], sway: 34, art: [["leaf", ["#b4dc6c", "#5c9a34"]], ["leaf", ["#8fcb5a", "#3f8238"]], ["leaf", ["#d6e88a", "#7fae3c"]]] },
  autumn: { n: 11, size: [15, 30], fall: [26, 50], sway: 40, art: [["maple", ["#ff9a3c", "#c8481c"]], ["maple", ["#f2603a", "#a42a1c"]], ["leaf", ["#f3b64a", "#b0691e"]], ["maple", ["#ffc24d", "#d97a1c"]], ["leaf", ["#d98a4a", "#8a4a22"]]] },
  winter: { n: 34, size: [4, 13], fall: [20, 54], sway: 14, art: [["snow", ["#ffffff"]]], light: [["snow", ["#9db7d3"]]] }   // light: white and pale pink can't be seen on the light theme
};
const LEDGES = ".side, .v1-tile, .monitor, .cal-box, .day, .bk-hero, .bk-rows, .drive-card, .tm, .view .card";   // not the phone's tab bar: the list runs right down to it
function startSeason(name) {
  const K = SEASON[name]; if (!K || STILL) return () => {};
  const root = document.documentElement, snowy = name === "winter", PX = 64, R = 40, COL = 4, rnd = (a, b) => a + Math.random() * (b - a), clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  const skyStop = K.sky ? K.sky() : () => {};   // the fireworks go behind the confetti
  const layer = () => { const c = document.createElement("canvas"); c.className = "season"; c.dataset.season = name; c.setAttribute("aria-hidden", "true"); document.body.appendChild(c); return c; };
  const pcv = layer(), pg = pcv.getContext("2d"), cv = layer(), g = cv.getContext("2d");   // what has settled (drawn only when it changes), and what is in the air
  // it falls in front of the top of the page only (the title, the year strip, the search, the tabs) and is gone where the lists begin
  let topH = 52;   // a phone (JHang): only over the logo bar and the line under it, gone before the first card's text
  const low = () => inside ? topH + 73 : Math.min(H * .36, 320), fade = y => { const k = clampN((y / low() - .5) / .5, 0, 1); return 1 - k * k * (3 - 2 * k); };
  let W = 0, H = 0, d = 1, list = [], fly = [], pics = [], ledges = [], raf = 0, last = 0, tick = 0, alive = true, dark = null, dirty = true, hold = 0, was = [], ptr = null, inside = false, PH = 0;
  // on a phone what has settled is part of the page, so it scrolls with the cards by itself; `oy` is where that picture starts on the screen
  const oy = () => inside ? $("views").getBoundingClientRect().top - $("views").scrollTop : 0;
  const piles = new Map();   // page + place -> what lies there, so it is still there when you come back to the page
  const away = () => document.hidden || root.classList.contains("away") || root.classList.contains("cele-open");
  function art() {   // the pictures, again when the theme changes
    const now = root.getAttribute("data-theme") === "dark"; if (now === dark) return; dark = now; dirty = true;
    pics = (!dark && K.light || K.art).map(([shape, c]) => { const o = document.createElement("canvas"); o.width = o.height = PX; const x = o.getContext("2d"); x.translate(PX / 2, PX / 2); x.scale(PX * .94, PX * .94); seasonArt[shape](x, c); return o; });
  }
  const born = fresh => { const z = Math.random(), s = K.size[0] + (K.size[1] - K.size[0]) * z * z;   // most are small and far, a few near
    return { i: Math.random() * 60 | 0, s, x: rnd(-.05, 1.05) * W, y: fresh ? rnd(-.2, 1) * low() : -s - rnd(0, 60), vy: K.fall[0] + (K.fall[1] - K.fall[0]) * (.3 * Math.random() + .7 * z), o: .4 + .45 * z, bx: 0,
      a: rnd(0, 6.28), va: rnd(-.7, .7), t: rnd(0, 6.28), vt: rnd(.7, 1.5), f: rnd(0, 6.28), vf: rnd(.8, 1.9) }; };

  // ---- where it can settle: the top edge of the cards on this page, and the bottom of the window (not on a phone: the tab bar is there)
  function measure() {
    const view = $("views").getBoundingClientRect(), up = oy(), top0 = inside ? view.top - up : 0, out = [], floor = !$("tabs").offsetWidth; let n = 0;
    document.querySelectorAll(LEDGES).forEach(e => {
      const key = e.id === "side" ? e.id : location.hash + ":" + n++, r = e.getBoundingClientRect(); if (r.width < 120 || r.height < 20) return;
      const inPage = e.id !== "side";
      const y = r.top + top0;   // on a phone: where it is when the page isn't scrolled
      if (inPage && (y < view.top + 4 || y > view.bottom - 6 || y > low() + (inside ? 6 : 40))) return;   // scrolled out of sight, or down where the lists are
      out.push({ key, x: Math.round(r.left) + 8, y: Math.round(r.top - up) + 1, w: Math.round(r.width) - 16, max: inPage ? 9 : 7, o: inPage ? Math.min(1, (low() + 40 - y) / 70) : 1 });
    });
    if (floor) out.push({ key: "floor", x: 0, y: H, w: W, max: 24, o: 1, floor: true });
    if (out.length !== ledges.length || out.some((l, i) => { const o = ledges[i]; return o.key !== l.key || o.x !== l.x || o.y !== l.y || o.w !== l.w; })) dirty = true;
    ledges = out.map(l => { const cols = Math.max(2, Math.ceil(l.w / COL) + 1); let p = piles.get(l.key); if (!p || p.cols !== cols) { p = { cols, h: new Float32Array(cols), top: Float32Array.from({ length: cols }, (_, i) => .62 + .2 * Math.sin(i * .11 + cols) + .18 * Math.sin(i * .037 + 2)), bits: [], rest: 0 }; piles.set(l.key, p); } l.p = p; return l; });
  }
  const room = l => Math.round(l.w / (l.floor ? 17 : 34));
  const lay = (l, q, x) => l.p.bits.push({ i: q.i, s: q.s, x: clampN(x - l.x, 4, l.w - 4), up: rnd(0, l.floor ? 5 : 3), a: q.a % 6.28, sq: rnd(.45, .75), o: Math.min(.95, q.o + .2), in: q.in || 0 });
  function land(q, l) {
    if (snowy) { const c = Math.round((q.x - l.x) / COL), n = 3; for (let k = -n; k <= n; k++) { const i = c + k; if (i >= 0 && i < l.p.cols) l.p.h[i] += (q.s * .22) * (1 - Math.abs(k) / (n + 1)) * Math.max(0, 1 - l.p.h[i] / (l.max * l.p.top[i])); } }
    else if (l.p.bits.length < room(l)) lay(l, q, q.x); else return false;
    dirty = true; return true;
  }
  function grow(dt) {   // it gathers a little faster than what you see fall: about two minutes to a full edge
    const now = performance.now();
    for (const l of ledges) { const p = l.p; if (now < p.rest) continue;
      if (snowy) { for (let i = 0; i < p.cols; i++) { const m = l.max * p.top[i]; if (p.h[i] < m) p.h[i] += (m - p.h[i]) * dt / 45 * rnd(.6, 1.4); } for (let i = 1; i < p.cols - 1; i++) p.h[i] += ((p.h[i - 1] + p.h[i + 1]) / 2 - p.h[i]) * .12; dirty = true; }
      else if (p.bits.length < room(l) && Math.random() < dt * room(l) / 90) { const q = born(true); q.in = 1; lay(l, q, l.x + rnd(0, l.w)); dirty = true; } }
  }
  function drawPiles() {
    dirty = false; pg.setTransform(d, 0, 0, d, 0, 0); pg.clearRect(0, 0, W, PH);
    for (const l of ledges) { const p = l.p;
      if (snowy) {
        const end = i => l.floor ? 1 : Math.min(1, Math.min(i, p.cols - 1 - i) * COL / 16), Y = i => l.y - p.h[i] * Math.sqrt(end(i)), X = i => l.x + Math.min(l.w, i * COL);
        pg.beginPath(); pg.moveTo(l.x, l.y + 1); pg.lineTo(l.x, Y(0)); for (let i = 0; i < p.cols - 1; i++) pg.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); pg.lineTo(l.x + l.w, Y(p.cols - 1)); pg.lineTo(l.x + l.w, l.y + 1); pg.closePath();
        const gr = pg.createLinearGradient(0, l.y - l.max, 0, l.y + 1); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, dark ? "#d6e2f0" : "#b4c9e0"); pg.fillStyle = gr; pg.globalAlpha = (dark ? .95 : 1) * l.o; pg.fill();
        if (!dark) { pg.strokeStyle = "#a9c0d9"; pg.lineWidth = .8; pg.globalAlpha = .7 * l.o; pg.stroke(); }
      } else for (const b of p.bits) { const u = b.s * d, c = Math.cos(b.a), s = Math.sin(b.a);
        pg.setTransform(c * u, s * b.sq * u, -s * u, c * b.sq * u, (l.x + b.x) * d, (l.y - b.up - b.s * b.sq * .3) * d); pg.globalAlpha = b.o * (1 - b.in) * l.o; pg.drawImage(pics[b.i % pics.length], -.5, -.5, 1, 1); pg.setTransform(d, 0, 0, d, 0, 0); if (b.in > 0) { b.in = Math.max(0, b.in - .06); dirty = true; } }
      pg.globalAlpha = 1; }
  }

  // ---- the pointer sweeps: whatever lies near its path flies off the way it is moving
  function sweep(x0, y0, x1, y1, vx, vy) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16)), up = oy(), kx = clampN(vx * .35, -420, 420), ky = clampN(vy * .25, -260, 120);
    for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
      for (const l0 of ledges) { const l = up ? { ...l0, y: l0.y + up } : l0; if (x < l.x - R || x > l.x + l.w + R || y > l.y + R * .7 || y < l.y - l.max - R * .7) continue; const p = l.p; let hit = false;
        if (snowy) { const c = (x - l.x) / COL, r = R / COL; for (let i = Math.max(0, Math.ceil(c - r)); i <= Math.min(p.cols - 1, c + r); i++) { const q = Math.abs(i - c) / r, left = p.h[i] * (q < .7 ? 0 : (q - .7) / .3), off = p.h[i] - left; if (off < .15) continue; p.h[i] = left; hit = true;
          if (fly.length < 220 && Math.random() < off * .13) fly.push({ snow: true, i: 0, s: rnd(2.5, 7), x: l.x + i * COL, y: l.y - rnd(0, off), vx: kx * rnd(.4, 1) + rnd(-45, 45), vy: ky * .6 - rnd(50, 150), o: .95, life: 1, a: 0, va: 0, f: 0, vf: 0 }); } }
        else p.bits = p.bits.filter(b => { if (Math.abs(l.x + b.x - x) > R) return true; hit = true; fly.push({ i: b.i, s: b.s, x: l.x + b.x, y: l.y - b.up, vx: kx * rnd(.5, 1.1) + rnd(-60, 60), vy: ky - rnd(70, 210), o: b.o, life: 1, a: b.a, va: rnd(-7, 7), f: 1, vf: rnd(3, 8) }); return false; });
        if (hit) { p.rest = performance.now() + 7000; dirty = true; } }
      for (const q of list) { const dx = q.x - x, dy = q.y - y; if (dx * dx + dy * dy < R * R) q.bx = clampN(q.bx + kx * .25, -260, 260); } }   // and pushes what is still falling
    wake();
  }
  const move = e => { const t = e.timeStamp, x = e.clientX, y = e.clientY, o = ptr; ptr = { x, y, t }; if (!o || away() || t - o.t > 200 || t <= o.t) return; const s = 1000 / Math.max(8, t - o.t); sweep(o.x, o.y, x, y, (x - o.x) * s, (y - o.y) * s); };
  const touch = e => { const f = e.touches[0]; if (f) move({ timeStamp: e.timeStamp, clientX: f.clientX, clientY: f.clientY }); };

  function size() {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    W = w; H = h; d = Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2); 
    const phone = !!$("tabs").offsetWidth; if (phone !== inside) { inside = phone; (phone ? $("views") : document.body).appendChild(pcv); if (!phone) document.body.appendChild(cv); }
    const bar = document.querySelector(".top"); if (inside && bar && bar.offsetHeight) topH = bar.getBoundingClientRect().bottom;
    PH = inside ? Math.ceil(low() + 60) : H; pcv.style.cssText = inside ? `position:absolute;height:${PH}px` : ""; for (const c of [cv, pcv]) { c.width = Math.round(W * d); c.height = Math.round((c === cv ? H : PH) * d); } was = [];
    const want = Math.round(K.n * Math.min(1.4, Math.max(.5, W / 1280)) * (inside ? .55 : 1));   // on a phone a shorter fall, so fewer at a time
    list.length = Math.min(list.length, want); while (list.length < want) list.push(born(true));
    measure(); drawPiles(); paint(0);
  }
  function paint(dt) {
    g.setTransform(1, 0, 0, 1, 0, 0); for (const [x, y, s] of was) g.clearRect(x, y, s, s); was = [];   // only where something was: the rest of the screen isn't touched
    const wind = Math.sin(performance.now() / 5200) * 9 + 5, up = oy();
    const put = (p, al) => { const u = p.s * d, b = Math.ceil(u * 1.5) + 4, X = p.x * d, Y = p.y * d; was.push([Math.floor(X - b / 2), Math.floor(Y - b / 2), b, b]); g.globalAlpha = al;
      const pic = pics[p.i % pics.length]; if (snowy) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pic, X - u / 2, Y - u / 2, u, u); return; }
      const r = p.a + (p.sw || 0), c = Math.cos(r), s = Math.sin(r), k = Math.cos(p.f), tip = (k < 0 ? -1 : 1) * Math.max(.16, Math.abs(k));   // tipping over: narrow, never a gap
      g.setTransform(c * tip * u, s * tip * u, -s * u, c * u, X, Y); g.drawImage(pic, -.5, -.5, 1, 1); };
    for (let i = 0; i < list.length; i++) {
      let p = list[i]; const y0 = p.y; p.t += p.vt * dt; p.a += p.va * dt; p.f += p.vf * dt; p.bx *= Math.exp(-1.8 * dt);
      const sway = Math.cos(p.t); p.sw = sway * .5; p.x += (sway * K.sway + wind + p.bx) * dt; p.y += p.vy * (1 - .35 * Math.abs(sway)) * dt;   // slower at the wide ends of a swing, as a leaf is
      let gone = p.y > low() + p.s || p.x > W + 60 || p.x < -60;
      if (!gone && dt) for (const l of ledges) if (y0 < l.y + up - 2 && p.y >= l.y + up - 2 && p.x > l.x && p.x < l.x + l.w && (l.floor || Math.random() < .4)) { gone = land(p, l); break; }
      if (gone) p = list[i] = born(false);
      const al = p.o * fade(p.y); if (al > .02) put(p, al);
    }
    for (let i = fly.length; i--;) { const p = fly[i]; p.life -= dt / 1.3; if (p.life <= 0) { fly.splice(i, 1); continue; } p.vy += (p.snow ? 420 : 300) * dt; p.vx *= Math.exp(-1.5 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.f += p.vf * dt; put(p, p.o * Math.min(1, p.life * 2)); }
    g.globalAlpha = 1;
  }
  const step = now => { raf = 0; if (!alive || away()) { last = 0; return; } const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    if (now - tick > 400) { const q = Math.min(1, (now - tick) / 1000); tick = now; if (now > hold) { if (hold) { hold = 0; pcv.classList.remove("wait"); } measure(); grow(q); } }
    paint(dt); if (dirty && !hold) drawPiles(); raf = requestAnimationFrame(step); };
  const wake = () => { if (!alive) return; art(); if (!away() && !raf) raf = requestAnimationFrame(step); };
  const scroll = () => { if (!hold && !inside) measure(); };
  const page = () => { hold = performance.now() + 750; ledges = []; pcv.classList.add("wait"); };   // a page is sliding in: settle again once it stands still
  const mo = new MutationObserver(wake); mo.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
  const on = [[window, "resize", size], [document, "visibilitychange", wake], [window, "focus", wake], [window, "pointermove", move], [window, "touchmove", touch], [document, "scroll", scroll, true], [window, "hashchange", page]];
  on.forEach(([t, k, f, c]) => t.addEventListener(k, f, { passive: true, capture: !!c }));
  art(); size(); for (const c of [cv, pcv]) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1600, easing: "ease-out" }); wake();
  return () => { if (!alive) return; alive = false; skyStop(); cancelAnimationFrame(raf); mo.disconnect(); on.forEach(([t, k, f, c]) => t.removeEventListener(k, f, { capture: !!c }));
    for (const c of [cv, pcv]) c.animate([{ opacity: 0 }], { duration: 500, fill: "forwards" }).onfinish = () => c.remove(); };
}
// New Year's Eve and New Year's Day, all day: confetti (it settles and sweeps like the leaves) and fireworks. Each time you
// come in (after the greeting, if there is one) they go off sharp in front of the page for 10 seconds; from then on they go off
// behind it, out of focus. The far ones are drawn at a quarter of the size, so blurring them is cheap.
function startFireworks() {
  const root = document.documentElement, FAR = .25;
  const layers = [false, true].map(far => { const cv = document.createElement("canvas"); cv.className = far ? "season back" : "season"; cv.dataset.season = far ? "fireworks-far" : "fireworks"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); return { cv, g: cv.getContext("2d"), far, d: 1, used: false }; });
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0], timers = new Set();
  const away = () => document.hidden || root.classList.contains("away") || root.classList.contains("cele-open");
  const COLS = { dark: [["#ffd166", "#fff3c4"], ["#ff8a2a", "#ffd9a0"], ["#ff5d73", "#ffc2cb"], ["#5ec8ff", "#d6f1ff"], ["#8be28b", "#e2ffd9"], ["#c79bff", "#eedfff"]], light: [["#e08a00", "#f4b740"], ["#f06a10", "#ff9d4d"], ["#dc2f4b", "#f47388"], ["#1684c9", "#58b4ea"], ["#2f9a4a", "#6cc981"], ["#7d4bd0", "#ac86ec"]] };
  let W = 0, H = 0, raf = 0, last = 0, alive = true, want = true, soon = 0, nearTill = 0, rockets = [], bits = [], glow = [];
  const size = () => { W = innerWidth; H = innerHeight; for (const l of layers) { l.d = l.far ? FAR : Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2); l.cv.width = Math.round(W * l.d); l.cv.height = Math.round(H * l.d); } };
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) f(); }, ms); timers.add(t); };
  function shoot(far) {
    if (away()) return; const y = rnd(.12, far ? .5 : .4) * H, up = rnd(.55, .8), x = rnd(.1, .9) * W;   // rises for `up` seconds and stops where it bursts
    rockets.push({ x: x + rnd(-40, 40), x1: x, y: Math.min(H, y + H * .5), y1: y, t: 0, up, c: any(COLS[root.getAttribute("data-theme") === "dark" ? "dark" : "light"]), kind: any(["ball", "ball", "ring", "willow"]), far });
    if (!raf) { last = 0; raf = requestAnimationFrame(step); }
  }
  function burst(r) {
    const R = clamp(Math.min(W, H) * rnd(.16, .27), 70, 230) * (r.far ? 1.25 : 1), n = r.kind === "ring" ? 48 : r.kind === "willow" ? 66 : 105, tilt = rnd(.35, 1), turn = rnd(0, 6.28);
    glow.push({ x: r.x1, y: r.y1, r: R * .9, c: r.c[0], t: 0, far: r.far });
    for (let i = 0; i < n; i++) { let vx, vy; if (r.kind === "ring") { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a) * tilt; vx = c * Math.cos(turn) - s * Math.sin(turn); vy = c * Math.sin(turn) + s * Math.cos(turn); }
      else { const z = rnd(-1, 1), a = rnd(0, 6.283), q = Math.sqrt(1 - z * z) * rnd(.86, 1); vx = Math.cos(a) * q; vy = Math.sin(a) * q; }   // a ball seen from the front, not a flat disc
      const w = r.kind === "willow", v = R * 2.9 * (r.kind !== "ring" && i % 3 === 0 ? .55 : 1);   // a smaller ball inside the big one
      bits.push({ x: r.x1, y: r.y1, vx: vx * v, vy: vy * v, t: 0, life: w ? rnd(2, 2.7) : rnd(1.3, 1.9), c: r.c[i % 3 === 0 ? 1 : 0], w: w ? 1.6 : 2.2, fall: w ? 46 : 30, tail: w ? .5 : .24, tw: Math.random() < .35, far: r.far }); }
  }
  // where a spark is `t` seconds after the burst: quick at first, slowed by the air, then sinking
  const at = (p, t) => { const k = (1 - Math.exp(-2.9 * t)) / 2.9; return [p.x + p.vx * k, p.y + p.vy * k + p.fall * t * t]; };
  function step(now) {
    raf = 0; const dt = last ? Math.min(.25, (now - last) / 1000) : 0; last = now; const stop = !alive || away(); if (stop) { rockets = []; bits = []; glow = []; }
    rockets = rockets.filter(r => (r.t += dt / r.up) < 1 || (burst(r), false)); glow = glow.filter(f => (f.t += dt / .55) < 1); bits = bits.filter(p => (p.t += dt / p.life) < 1);
    const dark = root.getAttribute("data-theme") === "dark";
    for (const l of layers) { const any = rockets.concat(glow, bits).some(p => p.far === l.far); if (any || l.used) draw(l, dark); l.used = any; }
    if (!stop && (rockets.length || bits.length || glow.length)) raf = requestAnimationFrame(step);
  }
  function draw({ g, d, far }, dark) {
    const mine = p => p.far === far, fat = far ? 2.6 : 1; g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W + 9, H + 9); g.globalCompositeOperation = dark ? "lighter" : "source-over"; g.lineCap = "round";
    for (const f of glow.filter(mine)) { const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, f.c + "66"); gr.addColorStop(1, f.c + "00"); g.globalAlpha = (1 - f.t) * (1 - f.t) * (dark ? .55 : .35); g.fillStyle = gr; g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
    for (const r of rockets.filter(mine)) { const pos = t => { const e = 1 - Math.pow(1 - Math.max(0, t), 2.2); return [r.x + (r.x1 - r.x) * e, r.y + (r.y1 - r.y) * e]; }, a = pos(r.t), b = pos(r.t - .08);
      g.globalAlpha = .75 * (1 - r.t * .5); g.strokeStyle = r.c[1]; g.lineWidth = 1.8 * fat; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1] + .1); g.stroke(); }
    for (const p of bits) { if (p.far !== far) continue; const t = p.t * p.life, a = at(p, t), m = at(p, Math.max(0, t - p.tail * .45)), b = at(p, Math.max(0, t - p.tail));
      const al = (p.t < .5 ? 1 : (1 - p.t) * 2) * (p.tw && p.t > .5 ? .35 + .65 * Math.abs(Math.sin(p.t * 34)) : 1), w = p.w * fat * (1 - p.t * .4); g.strokeStyle = p.c;
      g.globalAlpha = al * .4; g.lineWidth = w * .6; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(m[0], m[1]); g.stroke();   // a trail that thins out behind the spark
      g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(a[0], a[1] + .1); g.stroke(); }
    g.globalAlpha = 1;
  }
  const behind = () => later(() => { shoot(true); if (Math.random() < .4) later(() => shoot(true), rnd(250, 700)); behind(); }, rnd(2500, 6000));
  function enter() {   // 10 seconds in front, then behind
    if (!alive) return; if (away()) { want = true; return; }
    want = false; timers.forEach(clearTimeout); timers.clear(); nearTill = performance.now() + 10000;
    for (let i = 0; i < 13; i++) later(() => shoot(false), i * 620 + rnd(0, 250)); later(() => shoot(true), 10300); later(behind, 10300);
  }
  // coming in = signing in, opening the app again, or the greeting closing. Clicking away to another window and back isn't.
  const look = () => { if (!alive) return; if (document.hidden || root.classList.contains("cele-open") || (away() && performance.now() < nearTill)) { want = true; nearTill = 0; }
    clearTimeout(soon); if (want && !away()) soon = setTimeout(() => { if (want) enter(); }, 700); };
  const mo = new MutationObserver(look); mo.observe(root, { attributes: true, attributeFilter: ["class"] }); document.addEventListener("visibilitychange", look);
  FX.fireworks = enter;
  size(); addEventListener("resize", size); look();
  return () => { alive = false; FX.fireworks = null; clearTimeout(soon); timers.forEach(clearTimeout); mo.disconnect(); document.removeEventListener("visibilitychange", look); removeEventListener("resize", size);
    for (const { cv } of layers) cv.animate([{ opacity: 0 }], { duration: 500, fill: "forwards" }).onfinish = () => { cancelAnimationFrame(raf); cv.remove(); }; };
}
// one season at a time; on a festival's own day its particles have the sky, in the days before it they go first (8 s). Christmas
// snow is the season's own, so it settles too, and so are New Year's confetti and fireworks.
let seasonStop = () => {}, seasonOn = "", seasonT = 0;
const festKind = s => { const t = s && s.theme, T = window.XiaoMFestTheme; return t && T && T.KIND && T.KIND[t.id] || ""; };
const ownSky = s => { const n = STILL ? "off" : seasonNow(); return n === "newyear" || n === "winter" && festKind(s) === "snow"; };
function drawSeason(s) {
  clearTimeout(seasonT); const lv = festKind(s) && !ownSky(s) ? window.XiaoMFestTheme.level(s.theme) : 0, name = !session || lv === 3 ? "off" : seasonNow();
  const go = () => { if (name === seasonOn) return; seasonStop(); seasonOn = name === "off" ? "" : name; seasonStop = name === "off" ? () => {} : startSeason(name); };
  if (name !== "off" && !seasonOn && lv) seasonT = setTimeout(go, 9000); else go();
}
function drawSeasonSet() {
  const v = seasonSet(); $("seasonSeg").querySelectorAll("button").forEach(b => { b.hidden = !isDev() && SEASONS.includes(b.dataset.v); b.classList.toggle("on", b.dataset.v === v); });
  $("seasonMsg").textContent = STILL ? "Off while this device asks for less motion." : "Petals, leaves or snow by the month, confetti and fireworks for New Year. They settle on the cards; sweep them off with the pointer.";
}
function scenes(on, replay) {
  try { scenesRun(on, replay); }
  catch (e) { festErrOf(on ? "greeting" : "greeting off", e); if (route.name === "settings") drawFest(); if (replay) toast("Couldn't play it: " + festErr); }
}
function scenesRun(on, replay) {
  clearTimeout(FX.wait); FX.stop(); FX.stop = () => {}; clearTimeout(FX.t);
  const T = window.XiaoMFestTheme;
  if (!on) { drawSeason(null); if (T) T.clear(); celeClose(true); if (window.XiaoMSfx && XiaoMSfx.stop) XiaoMSfx.stop(); if (X) { Pet.wear(face(false)); $("mpAv").innerHTML = face(false); } return; }
  const s = festStatus(); drawSeason(s); if (!s || !T) return;
  T.apply(s);
  if (!ownSky(s)) FX.stop = startFestParticles(s, 15);   // above the page, below menus (20), 小M (26) and sheets
  const [hat, hold] = T.outfit(s);
  if (X) Pet.wear(hat || hold ? (MC && MC.supports(hat, hold) ? MC.html(false, "M", hat, hold) : X.camSVG(hat, hold, "M")) : face(false));
  // 1.1: the Ask M avatar is the same 小M as the button, so he wears the same festival outfit (one 小M everywhere, and the one
  // that flies into a 2D scene arrives already dressed for it)
  if (X && MC && MC.supports(hat, hold)) $("mpAv").innerHTML = hat || hold ? MC.html(false, "M", hat, hold) : face(false);
  drawFest(s);
  const C = window.XiaoMCelebrate, c = C && C.pick(s, { me: session.name });
  // a festival with a teammate's birthday on the same day: the festival plays, and the birthday is said under it
  if (c && c.type === "festival") { const n = (s.birthdays || []).filter(b => !b.isMe).map(b => b.name); if (n.length) c.text = `And happy birthday, ${n.join(" and ")}! 🎂`; }
  if (c && (replay || !celeSeen.has(c.key))) { celeSeen.add(c.key); celeShow(c); }   // every open plays today's greeting once (1.0.3)
  else if (replay && FX.fireworks) FX.fireworks();   // New Year's Eve has no greeting: "Play today again" plays its fireworks
}
function celeOptimize(stage) {
  if (!stage) return;
  const zOf = s => { const m = (s.style.transform || "").match(/translateZ\(([-0-9.]+)px\)/); return m ? parseFloat(m[1]) : 0; };
  const outerZOf = el => {
    const tr = el.style.transform || "";
    const m3 = tr.match(/translate3d\([^,]+,[^,]+,\s*([-0-9.]+)px\)/);
    if (m3) return parseFloat(m3[1]);
    return zOf(el);
  };
  const kOf = s => { const m = (s.style.transform || "").match(/scale[XY]\(([0-9.]+)\)/); return m ? parseFloat(m[1]) : 1; };
  const isRim = sib => {
    if (!sib) return false;
    const ch = [...sib.children].filter(c => c.classList.contains("slice"));
    return ch.length >= 8 && ch.every(c => (c.style.transform || "").includes("rotateY(90deg)"));
  };
  const rebuildStack = (container, zSlices, zs, useFrontIndex) => {
    const frontSlice = zSlices[useFrontIndex];
    const frontSvg = frontSlice.querySelector("svg");
    const litEl = zSlices[zSlices.length - 1].querySelector(".m25lit");
    const sideSlice = zSlices.length > 2 ? zSlices[1] : zSlices[0];
    const sideSvg = sideSlice.querySelector("svg") || frontSvg;
    const { left = "0", top = "0", width = "", height = "", transformOrigin = "" } = zSlices[0].style;
    zSlices.forEach(s => s.remove());
    zs.forEach((z, idx) => {
      const s = document.createElement("div");
      s.className = "slice";
      s.style.cssText = `left:${left};top:${top};width:${width};height:${height};${transformOrigin ? `transform-origin:${transformOrigin};` : ""}transform:translateZ(${z.toFixed(1)}px)`;
      if (idx === zs.length - 1) {
        if (frontSvg) s.appendChild(frontSvg.cloneNode(true));
        if (litEl) s.appendChild(litEl.cloneNode(true));
      } else if (sideSvg) {
        s.appendChild(sideSvg.cloneNode(true));
      }
      container.appendChild(s);
    });
  };
  // Pass 1: Optimize every 小M (.cm-body) — eliminate stripy feet, tapered hat/hold blades, and forehead/coplanar clipping
  stage.querySelectorAll(".cm-body").forEach(body => {
    let hatIdx = 0, lastHatFrontZ = 50, holdIdx = 0;
    [...body.children].forEach(el => {
      const slices = [...el.children].filter(ch => ch.classList.contains("slice"));
      const plainSlab = slices.length >= 4 && slices.every(s => { const tr = s.style.transform || ""; return tr.includes("translateZ(") && !/rotateY\(|scale[XY]\(/.test(tr); });
      if (plainSlab && (isRim(el.nextElementSibling) || isRim(el.previousElementSibling))) {
        slices.slice(1, -1).forEach(s => s.remove());
        return;
      }
      if (slices.length >= 4 && (slices[0].style.transform || "").includes("rotateX(90deg)")) {
        slices.forEach(s => s.remove());
        const footBg = "radial-gradient(120% 110% at 32% 24%, #ffb266, #f48020 48%, #a64d08 100%)";
        const footShadow = "inset 0 -3px 4px rgba(0,0,0,.35)";
        [-9, 0, 9].forEach(z => {
          const s = document.createElement("div");
          s.className = "slice";
          s.style.cssText = `left:-20px;top:-11px;width:40px;height:22px;border-radius:50%;transform:translateZ(${z}px);background:${z === 0 ? "#cf6612" : footBg}${z === 0 ? "" : `;box-shadow:${footShadow}`}`;
          el.appendChild(s);
        });
        return;
      }
      if (/^translateZ\(/.test(el.style.transform || "")) {
        const host = el.firstElementChild && !el.firstElementChild.classList.contains("slice") ? el.firstElementChild : el;
        [...host.children].forEach(c => { if (c.classList.contains("slice") && (c.style.transform || "").includes("rotateY(")) c.remove(); });
        const zSlices = [...host.children].filter(c => c.classList.contains("slice"));
        if (!zSlices.length || zSlices[0].style.width !== "260px") return;
        const oz = zOf(el);
        if (zSlices.length === 1) {
          if (oz > 0 && oz < 45) el.style.transform = `translateZ(${Math.max(52, lastHatFrontZ + 2).toFixed(1)}px)`;
        } else {
          const mid = Math.round((zSlices.length - 1) / 2);
          rebuildStack(host, zSlices, [-4, 0, 4], mid);
          if (oz === 0) {
            const nz = 46 + hatIdx * 1.5;
            hatIdx++;
            lastHatFrontZ = nz + 4;
            el.style.transform = `translateZ(${nz.toFixed(1)}px)`;
          } else if (oz >= 50) {
            const nz = Math.max(oz, 64) + holdIdx * 0.6;
            holdIdx++;
            el.style.transform = `translateZ(${nz.toFixed(1)}px)`;
          }
        }
      }
    });
  });
  // Pass 2: Optimize every scene prop() outside .cm-body — eliminate tapered center blades and Z-intersections
  stage.querySelectorAll("div").forEach(el => {
    if (el.closest(".cm-body")) return;
    const zSlices = [...el.children].filter(ch => ch.classList.contains("slice") && (ch.style.transform || "").includes("translateZ(") && !(ch.style.transform || "").includes("rotateY("));
    if (zSlices.length < 3) return;
    zSlices.forEach(s => { if (s.style.filter) s.style.filter = ""; });
    const last = zSlices.length - 1, mid = Math.round(last / 2);
    const zMin = zOf(zSlices[0]), zMax = zOf(zSlices[last]), depth = zMax - zMin;
    const tapered = kOf(zSlices[0]) < .9 || kOf(zSlices[last]) < .9;
    const outer = el.parentElement, oz = outer ? outerZOf(outer) : 0;
    let zFront, step, useIdx;
    if (!tapered && oz + zMax >= 70) {
      zFront = zMax; step = 5; useIdx = last;
    } else if (tapered && oz === 30 && depth >= 120 && stage.querySelector(".k11")) {
      zFront = 48; step = 5; useIdx = mid;
    } else if (tapered && (el.closest(".s-row") || el.closest(".h-boat"))) {
      zFront = 68 - oz; step = 4; useIdx = mid;
    } else if (tapered && oz >= 140 && depth >= 120 && stage.querySelector(".s-peek")) {
      zFront = 10; step = 5; useIdx = mid;
      if (outer) outer.style.transform = outer.style.transform.replace(/translate3d\(([^,]+),\s*([-0-9.]+)px/, (_, x, y) => `translate3d(${x},${(parseFloat(y) + 16).toFixed(1)}px`);
    } else if (tapered) {
      zFront = oz > 0 ? Math.min(8, depth / 2) : 0;
      step = Math.min(4, Math.max(1.5, depth / 6));
      useIdx = mid;
    } else {
      zFront = zMax;
      step = depth > 20 ? 6 : Math.max(1, depth / 2);
      useIdx = last;
    }
    rebuildStack(el, zSlices, [zFront - step * 2, zFront - step, zFront], useIdx);
  });
}
function celeResumeBg() {
  clearTimeout(FX.cover); document.documentElement.classList.remove("cele-cover", "cele-open");
  if (!AWAY.on) {
    space.away(false);
    if (graph && session && !$("shell").hidden && !PHONE.matches && parse(location.hash).name === "home") graph.start();
  }
}
function celebrate(c) {
  clearTimeout(FX.out);
  // 1.1: a festival with a 2D scene (cele2d.js, the Backup page's scenes, 小M drawn on canvas) plays that one, and the 小M on
  // screen flies into it and back out; the rest still play the 1.0 scenes
  if (window.Cele2D && Cele2D.active()) Cele2D.done();
  const two = window.Cele2D && Cele2D.pick(c);
  if (two) c = Object.assign({}, c, { html: two.html(session && session.name), duration: two.theatre ? 8800 + Cele2D.H : two.dur || c.duration, sfx: two.sfx || c.sfx });
  $("cele").classList.toggle("c2d", !!two);
  $("celeStage").innerHTML = c.html || "";
  if (!two) celeOptimize($("celeStage"));
  $("celeT").textContent = c.title; $("celeS").textContent = c.text || ""; $("celeT").style.setProperty("--n", [...String(c.title || "")].length || 1); celeSize(true);
  // 1.0 mini-theatres (Dongzhi, Christmas): an 8 s short, so the greeting types on in the last beat; the Christmas gift
  // carries the name of whoever is signed in
  const theatre = c.type === "festival" && !!$("celeStage").querySelector(".dz-me, .xm-me");
  $("cele").classList.toggle("theatre", theatre);
  $("celeStage").querySelectorAll(".xm-name").forEach(n => n.textContent = String(session && session.name || "you").toUpperCase());
  // 1.0: the scene opens like a film: letterbox bars, a cue label over the greeting, and for Christmas and Dongzhi the lens's
  // snow or steam drifting in front of 小M
  const fs = festStatus(), th = fs && fs.theme;
  $("celeCue").textContent = /birthday/.test(c.type || "") ? "CUE · HAPPY BIRTHDAY" : th && th.en ? "CUE · " + String(th.en).toUpperCase() : "CUE";
  document.documentElement.classList.add("cele-open"); space.away(true); if (graph) graph.stop();
  // 1.0.7: once the scene covers the whole screen, the app under it stops being drawn (its glass panels, ambient lights and
  // grid were still composited behind it every frame on a phone); it's shown again the moment the scene starts to close
  clearTimeout(FX.cover); document.documentElement.classList.remove("cele-cover");
  FX.cover = setTimeout(() => { if (!$("cele").hidden && !$("cele").classList.contains("out")) document.documentElement.classList.add("cele-cover"); }, 900);
  const el = $("cele"); el.classList.remove("out"); el.hidden = false;
  // Safari's engine (the Mac app, iPhone) doesn't play the greeting's own animations a second time: the title stood there
  // whole from the first frame of the next scene. Switched off and on again, they start from the beginning
  if (FX.again) { el.classList.add("again"); void el.offsetWidth; el.classList.remove("again"); } FX.again = true;
  FX.celeStop(); FX.celeStop = () => {};
  if (!STILL && th && (th.id === "christmas" || th.id === "dongzhi") && document.documentElement.classList.contains("ui1"))
    FX.celeStop = startFestParticles(fs, 2, { host: el, full: true });
  if (two) Cele2D.open($("celeStage"), { k: parseFloat(getComputedStyle($("celeStage").parentElement).getPropertyValue("--k")) || 1, start: () => { if (window.XiaoMSfx) XiaoMSfx.play(c.sfx); } });
  else if (window.XiaoMSfx) XiaoMSfx.play(c.sfx);
  celeTone();
  if (two) Cele2D.fade(false);   // after celeTone: it leaves layers that are being animated alone
  if (!c.html) mood("happy");
  FX.t = setTimeout(() => celeClose(), c.duration || (theatre ? 8800 : c.html ? 6500 : 4000));
}
// the scene's size on this screen: the full width of a phone, most of the height of a computer
function celeSize(opening) {
  const k = Math.min(innerWidth / 229, innerHeight * .62 / 200);
  $("celeStage").parentElement.style.setProperty("--k", k.toFixed(3));
  // 1.0.8: when a scene opens, celebrate() reads its colours itself, before the first frame (the scene is laid out then
  // anyway), not two frames in, where the read landed in the middle of 小M's flight in and he stuttered (Hang's birthday)
  if (!opening) requestAnimationFrame(() => requestAnimationFrame(celeTone));
}
// Past the edges of the scene's own picture, the screen takes the picture's own colours: the sky's above, the ground's or
// the sea's below, so the scene's top and bottom edges meet the same colour and don't show. Read from the scene itself
// (its widest painted layers), so it fits every scene, new ones too.
function celeTone() {
  const el = $("cele"), st = $("celeStage"); el.style.removeProperty("--cele-bg"); if (el.hidden || !st.firstChild) return;
  const W = innerWidth, H = innerHeight, cols = v => (v.match(/rgba?\([^)]+\)/g) || []).filter(c => !/,\s*0\)$/.test(c));
  let hi = null, lo = null;
  const box = n => window.Cele2D && Cele2D.rect ? Cele2D.rect(n) : n.getBoundingClientRect();   // in screen px, zoomed scene or not (1.0.11)
  st.querySelectorAll(".flat").forEach(n => {
    const r = box(n); if (r.width < W * .8 || r.height < 8) return;
    const cs = getComputedStyle(n), img = cs.backgroundImage, c = /linear-gradient/.test(img) ? cols(img) : cs.backgroundColor && !/rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor) ? [cs.backgroundColor] : [];
    if (!c.length) return;
    if (!hi || r.top < hi.y) hi = { y: r.top, c: c[0], n };
    if (!lo || r.bottom > lo.y) lo = { y: r.bottom, c: c[c.length - 1], n };
  });
  if (!hi || !lo) return;
  // and the scenery's own outer edges melt into it, so not even a hairline shows: the top and bottom of those two layers, and
  // the sides of any backdrop wider than the old window that stops short of the screen's sides (a computer's wide screen)
  const boxW = 229 * parseFloat(getComputedStyle(st.parentElement).getPropertyValue("--k") || 1), X = "linear-gradient(to right, transparent 0, #000 9%, #000 91%, transparent 100%)";
  const vert = n => n === hi.n && n === lo.n ? "linear-gradient(transparent 0, #000 7%, #000 93%, transparent 100%)" : n === hi.n ? "linear-gradient(transparent 0, #000 9%)" : n === lo.n ? "linear-gradient(#000 91%, transparent 100%)" : "";
  // only still layers: a mask on a layer that moves (or sits in one that moves, or on 小M himself) is redrawn on every frame,
  // and that made Hang's boat scene stutter on the phone. A phone gets none at all: there the scene's sky and sea already
  // reach past the screen's sides, and its top and bottom meet the same colour
  const moving = n => n.closest(".m25") || (() => { for (let e = n; e && e !== st; e = e.parentElement) if (e.getAnimations().length) return true; return false; })();
  st.querySelectorAll(".flat").forEach(n => { const r = box(n), side = r.width > boxW * 1.02 && r.height > 8 && (r.left > 1 || r.right < W - 1), v = vert(n);
    if (TOUCH || (!side && !v) || !(n.style.background || n.style.backgroundImage || /background/.test(n.getAttribute("style") || "")) || moving(n)) return;
    const m = [side ? X : "", v].filter(Boolean);
    n.style.webkitMaskImage = n.style.maskImage = m.join(", ");
    if (m.length > 1) { n.style.webkitMaskComposite = "source-in"; n.style.maskComposite = "intersect"; } });
  const at = y => Math.max(0, Math.min(100, y / H * 100)).toFixed(1) + "%";
  el.style.setProperty("--cele-bg", `linear-gradient(${hi.c} 0, ${hi.c} ${at(hi.y + 2)}, ${lo.c} ${at(lo.y - 2)}, ${lo.c} 100%)`);
}
addEventListener("resize", () => { if (!$("cele").hidden) celeSize(); });
function celeClose(now) {
  const el = $("cele"); clearTimeout(FX.t);
  if (now) clearTimeout(FX.out);
  if (el.hidden) return;
  clearTimeout(FX.cover); document.documentElement.classList.remove("cele-cover");   // the app is back under it before 小M flies home
  if (window.XiaoMSfx && XiaoMSfx.stop) XiaoMSfx.stop();
  const C2 = window.Cele2D && Cele2D.active() ? Cele2D : null;
  if (now || STILL) { if (C2) C2.done(); el.hidden = true; $("celeStage").innerHTML = ""; FX.celeStop(); FX.celeStop = () => {}; celeResumeBg(); return; }
  const back = C2 ? C2.close() || 350 : 350;   // a 2D scene: 小M flies back to his spot first
  if (C2) C2.fade(true);
  el.classList.add("out"); clearTimeout(FX.out); FX.out = setTimeout(() => { if (C2) C2.done(); el.hidden = true; el.classList.remove("out"); $("celeStage").innerHTML = ""; FX.celeStop(); FX.celeStop = () => {}; celeResumeBg(); }, back);
}
$("cele").addEventListener("click", () => celeClose());
addEventListener("keydown", e => { if (e.key === "Escape") celeClose(); });
// birthdays arrive with the first refresh: run once more then (it only plays what hasn't played since this open)
// 1.0.3: the greeting plays every time the app is opened that day, not once a day. "Opened" = a sign-in (launch or
// unlock), or coming back to the app from the background (a phone keeps the web app in memory, so that is how you
// open it again there; on the Mac, back from minimised, hidden or another desktop). celeSeen holds what has played
// since then; a refresh that brings the same day doesn't replay it.
let festKey = "";
const celeSeen = new Set();
const festKeyNow = () => JSON.stringify(birthdays || {}) + (simDate() || ymd(new Date()));   // real date in the key: a new day re-runs while unlocked
function festAfterData() {
  const k = festKeyNow();
  if (!session || k === festKey) return;
  const first = !festKey; festKey = k;
  if (!first) { scenes(true); return; }
  // the first run after sign-in waits until Home has drawn and the phone is idle, so it never competes with the first screen
  clearTimeout(FX.wait);
  FX.wait = setTimeout(() => (window.requestIdleCallback || (g => g()))(() => { if (session && festKey === k) scenes(true); }, { timeout: 2500 }), 1800);
}
function drawFest(s) {
  const el = $("festNow"); if (!el) return;
  try {
    s = s || festStatus(); const t = s && s.theme;
    el.textContent = (simDate() && s ? "Pretending today is " + (isoToDmyPad(s.date) || s.date) + ". " : "") + (!t ? "No festival coming up in the next 14 days." : t.daysLeft ? t.en + " in " + t.daysLeft + " day" + (t.daysLeft > 1 ? "s" : "") + "." : "Today: " + t.en + "!");
    drawSeasonSet();
    $("simBox").hidden = $("simClear").hidden = !isDev();
    $("simDate").value = simDate(); syncDmy($("simDate"));
  } catch (e) { festErrOf("festival card", e); }
  // what went wrong, in words (a screenshot of this card is all it takes to find the cause)
  if (festErr) el.textContent = (el.textContent ? el.textContent + " " : "") + "Problem: " + festErr;
}
$("simDate").addEventListener("change", e => { store.set("mSimDate", e.target.value || ""); festKey = festKeyNow(); scenes(true, true); });
$("simClear").addEventListener("click", () => { store.set("mSimDate", ""); festKey = festKeyNow(); scenes(true); });
$("seasonSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; store.set("mSeason", b.dataset.v); drawSeasonSet(); scenes(true); });
$("festReplay").addEventListener("click", () => scenes(true, true));
// a new day while the app stays open (left open past midnight): look at the date every minute, not only when data changes
setInterval(() => { if (session && festKey && !document.hidden) festAfterData(); }, 60000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !session || !festKey) return;
  celeSeen.clear(); festKey = festKeyNow(); scenes(true);   // opened again from the background: play today's greeting
});

// ---------------------------------------------------------------- settings
function drawFx() {
  const F = window.UIFx; if (!F) return;
  const on = (id, v) => document.querySelectorAll(`#${id} button`).forEach(b => b.classList.toggle("on", b.dataset.v === (v ? "1" : "0")));
  on("sndSeg", F.sound()); on("hapSeg", F.haptics());
  $("hapSeg").hidden = $("hapLbl").hidden = !F.canFeel;
}
["sndSeg", "hapSeg"].forEach(id => $(id).addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || !window.UIFx) return; const v = b.dataset.v === "1";
  if (id === "sndSeg") UIFx.sound(v); else UIFx.haptics(v);
  drawFx(); if (v) UIFx(id === "sndSeg" ? "ok" : "toggle");
}));
// Animations: follow the phone's "reduce motion" (battery saver can turn it on), or always animate. Takes effect on reload.
const phoneStill = () => { try { return document.documentElement.classList.contains("motion-on") ? null : STILL; } catch (e) { return STILL; } };
function drawMotion() {
  let v = "on"; try { v = localStorage.getItem("mMotion") === "auto" ? "auto" : "on"; } catch (e) {}
  document.querySelectorAll("#motionSeg button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  $("motionMsg").textContent = v === "on" ? "Always on: 小M, birthdays and festivals move even when the phone asks for less motion (battery saver)." :
    phoneStill() ? "Your phone asks for less motion (battery saver or \"remove animations\"), so 小M stands still. Pick Always on to bring him back." : "Follows the phone: when it asks for less motion (battery saver), 小M stands still.";
}
$("motionSeg").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  let cur = "on"; try { cur = localStorage.getItem("mMotion") === "auto" ? "auto" : "on"; } catch (err) {}
  if (b.dataset.v === cur) return;
  try { localStorage.setItem("mMotion", b.dataset.v); } catch (err) {}
  drawMotion(); toast("Restarting to apply…"); setTimeout(() => location.reload(), 700);
});
function drawTheme() { const t = document.documentElement.getAttribute("data-theme"); document.querySelectorAll("#themeSeg button").forEach(b => b.classList.toggle("on", b.dataset.t === t)); }
$("themeSeg").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const go = () => { document.documentElement.setAttribute("data-theme", b.dataset.t); drawTheme(); themeBar(); };
  try { localStorage.setItem("theme", b.dataset.t); } catch (x) {}
  if (!STILL && document.startViewTransition) document.startViewTransition(go); else go();
  if (graph) graph.theme();
  if (backupLoaded) { backupLoaded = false; $("backupFrame").removeAttribute("src"); if (route.name === "backup" || route.name === "classic" || jf) loadBackup(); }
});
function drawVoice() { document.querySelectorAll("#voiceSeg button").forEach(b => b.classList.toggle("on", b.dataset.l === voiceLang())); }
$("voiceSeg").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { store.set("mVoice", b.dataset.l); drawVoice(); } });
$("pinForm").addEventListener("submit", async e => {
  e.preventDefault(); const n = $("pfNew").value;
  if (!sixOk(n, $("pfNew2").value, $("pfMsg"))) return;
  try { session = await M.api("setMyPin", [session.name, $("pfOld").value, n]); keepPin(n, session.name); store.set("mLen4", false); newPin(n); drawBioSet(); e.target.reset(); $("pfMsg").textContent = ""; fx("ok"); toast("PIN changed"); }
  catch (err) { $("pfMsg").textContent = err.message; }
});
$("aiProv").innerHTML = Object.entries(AI_PROVIDERS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join("");
function drawAI() {
  const c = aiCfg(); $("aiProv").value = c.prov || "custom"; $("aiHint").textContent = (AI_PROVIDERS[c.prov] || AI_PROVIDERS.custom).hint;
  $("aiUrl").value = c.url; $("aiName").value = c.model; $("aiKey").value = c.key; aiFields();
  $("modelChip").textContent = (AI_PROVIDERS[c.prov] || AI_PROVIDERS.custom).label.replace(/ \(.*\)$/, "") + (c.model ? " · " + c.model : "");
}
$("aiProv").addEventListener("change", () => {   // a preset fills address + model; the key field is cleared
  const p = AI_PROVIDERS[$("aiProv").value]; $("aiHint").textContent = p.hint;
  if (p.url) $("aiUrl").value = p.url; $("aiName").value = p.model; $("aiKey").value = ""; aiFields();
});
// the studio's DeepSeek needs no address, model or key: those fields step aside
function aiFields() { const st = $("aiProv").value === "studio" || $("aiProv").value === "off"; ["aiUrl", "aiName", "aiKey"].forEach(id => { const l = $(id).closest("label"); if (l) l.hidden = st; $(id).required = !st && id !== "aiKey"; }); }
const aiForm = () => ({ prov: $("aiProv").value, url: $("aiUrl").value.trim(), model: $("aiName").value.trim(), key: $("aiKey").value.trim() });
$("aiSet").addEventListener("submit", e => {
  e.preventDefault(); store.set("mAI", aiForm());
  drawAI(); $("aiMsg").textContent = ""; toast("AI model saved");
});
$("aiTest").addEventListener("click", async () => {
  if ($("aiProv").value === "off") { $("aiMsg").textContent = "M only: works on this device, nothing to connect."; return; }
  const keep = aiCfg(); store.set("mAI", aiForm());
  $("aiMsg").textContent = "Testing…";
  try { await callModel([{ role: "user", content: 'Reply with {"action":"reply","text":"ok"}' }]); $("aiMsg").textContent = "Connected."; }
  catch (err) { $("aiMsg").textContent = "Not connected: " + err.message; }
  store.set("mAI", keep);
});

// demo only: make today the person's birthday and play it again, to see the birthday scene
$("demoCard").hidden = !DEMO;
$("demoBday").addEventListener("click", () => {
  const db = store.get("mDemo6", null); if (!db || !session) return;
  const t = new Date(); db.birthdays = Object.assign({}, db.birthdays, { [session.name]: `1997-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}` });
  db.rev++; store.set("mDemo6", db);
  try { localStorage.removeItem("bdaySeen"); localStorage.removeItem("xiaom-celebrated"); } catch (e) {}
  location.hash = "#/home"; refresh();   // the new birthday changes festKey, so refresh plays it once
});
$("ver").textContent = "M Workspace v" + APP_VER + (DEMO ? " (demo)" : "");

// ---------------------------------------------------------------- Mac app: updates
// The Mac app updates itself from GitHub Releases (latest.json, signed: an update that isn't signed with the studio's key
// is refused). It looks once a few seconds after opening, and again on Settings → Check for updates. A new version is
// offered, not forced: Update downloads it, installs it and restarts the app.
const UPD = window.__TAURI__ && window.__TAURI__.updater;
let updFound = null;
async function updInstall() {
  const u = updFound; if (!u) return;
  $("updBtn").classList.add("busy"); $("updMsg").textContent = `Downloading ${u.version}…`;
  try { await u.downloadAndInstall(); $("updMsg").textContent = "Installed. Restarting…"; await window.__TAURI__.process.relaunch(); }
  catch (e) { $("updMsg").textContent = "Couldn't update: " + (e && e.message || e); $("updBtn").classList.remove("busy"); }
}
async function updCheck(manual) {
  if (!UPD) return;
  if (manual) $("updMsg").textContent = "Checking…";
  try {
    const u = await UPD.check();
    if (!u) { if (manual) $("updMsg").textContent = `You have the newest version (v${APP_VER}).`; return; }
    updFound = u; $("updMsg").textContent = `Version ${u.version} is ready (you have v${APP_VER}).`; $("updBtn").textContent = `Update to ${u.version}`;
    if (!manual) toast(`M Workspace ${u.version} is ready`, "Update", updInstall, true);
  } catch (e) { if (manual) $("updMsg").textContent = "Couldn't check for updates: " + (e && e.message || e); }
}
if (UPD) { $("updCard").hidden = false; $("updBtn").addEventListener("click", () => updFound ? updInstall() : updCheck(true)); setTimeout(() => updCheck(false), 8000); }

// ---------------------------------------------------------------- 小M's hooks for the Classic Backup page and the scenes layer
// The Backup page's own 小M is hidden; its moods and moves (worried about unbacked jobs, hops, shrugs…) show on this one,
// and birthday / festival outfits come from the scenes layer.
const Pet = {
  busy: false,
  mirror(list) {
    const m = $("mSvg").querySelector(".m25"); if (!m) return;
    const MIR = ["hop", "cheer", "shrug", "squish", "yawn", "worried", "sleepy", "wiggle", "fret", "nod", "puzzled", "t-shy", "t-spin", "t-sneeze", "t-ha", "t-photo"];
    (m._mir || []).forEach(c => m.classList.remove(c));
    m._mir = list.filter(c => MIR.includes(c)); m._mir.forEach(c => m.classList.add(c));
  },
  wear(html) { const m = $("mSvg").querySelector(".m25"), keep = m && m._mir; $("mSvg").innerHTML = html; if (keep) this.mirror(keep); },
};
window.Pet = Pet;

// ---------------------------------------------------------------- success: 小M is happy, with the "ok" sound, then says so
// (the lines of light round the window went in 1.0.12)
function saved() {
  if (document.hidden) return;
  mood("happy"); fx("ok"); clearTimeout(saved.t); saved.t = setTimeout(() => mSay(pickOf(SAY.done)), 900);
}
document.addEventListener("pointerdown", e => {   // a finger can't hover: the light sweeps on press
  if (e.pointerType === "mouse") return;
  const b = e.target.closest(".btn:not(.stop), .seg button, .chips button, .fchip, .jf-mark"); if (!b || b.disabled) return;
  b.classList.remove("swept"); void b.offsetWidth; b.classList.add("swept"); setTimeout(() => b.classList.remove("swept"), 700);
});

addEventListener("resize", () => { if (session) markNav(); });

function themeBar() { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = document.documentElement.getAttribute("data-theme") === "light" ? "#f1f1ef" : "#08080a"; }
// the phone app's offline shell (not inside the Mac app, which has its files already)
if ("serviceWorker" in navigator && !window.__TAURI__ && (location.protocol === "https:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)))
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").then(reg => {
    // a new version: it takes over as soon as it's downloaded, and the app reloads into it unless you're in the middle of something
    let had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!had) { had = true; return; }
      const busy = !$("jobScrim").hidden || !$("shootScrim").hidden || (mOpen && $("aiIn").value.trim());
      // reloading in front of you is a white flash: right at start (still on the loading screen) it's fine; later it waits
      // until the app goes to the background, and the next time you open it it is the new version
      // only before the start-up logo has gone (1.2 s): reloading on the PIN screen showed the logo a second time
      if (busy || performance.now() > 1000) { addEventListener("visibilitychange", () => { if (document.hidden) location.reload(); }); if (busy) toast("A new version is ready. It opens next time."); }
      else location.reload();
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });   // back from the background: look for one
  }).catch(() => {}));
drawTheme(); themeBar(); drawAI(); drawVoice(); enhanceDates(document);
// Studio M loading: the beam sweeps the logo, it breathes out, then the PIN screen
lock();
setTimeout(() => bootOut($("boot")), 1200);   // one sweep of the beam, then the PIN pad
// while the beam sweeps (a compositor animation, so a busy main thread doesn't show), get the celebration sound ready: an
// AudioContext costs up to ~0.2 s on a slow phone, and made at the moment a festival or birthday scene opens it froze that
// scene's first frames. It stays suspended (no sound device held) until a scene plays. (1.0.2)
setTimeout(() => { if (window.XiaoMSfx && XiaoMSfx.warm) XiaoMSfx.warm(); }, 300);
// and this year's lunar and Islamic calendars (festivals.js keeps them), which the first festival check after sign-in needs
setTimeout(() => { try { if (window.XiaoMFestivals) XiaoMFestivals.status(new Date(), { people: [] }); } catch (e) {} }, 600);

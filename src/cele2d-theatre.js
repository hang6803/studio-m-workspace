// 8-second mini-theatres for the festivals (1.1), like Dongzhi's and Christmas': each one a little story with a set-up, a
// turn and a pay-off, then the greeting. Flat layers on the 229×200 card, in the Backup page's style; 小M is the canvas one
// (the first .c2m), who flies in from his spot during the first 0.9 s (cele2d.js steers him), so every story starts calm.
// Words on screen are English. Timings are % of 8 s (1% = 80 ms) for the actors; one-off effects use --dl (s) and --d.
// lib: { cam(hat, hold) → canvas 小M html, P (xiaom.js prop drawings), FW(x, y, colour, delay) fireworks, esc }
window.Cele2DTheatre = function (lib) {
  "use strict";
  const { cam, camHH, P, FW, esc } = lib;
  const svg = (p, extra = "") => `<svg viewBox="${p.vb.join(" ")}" aria-hidden="true">${p.mk}${extra}</svg>`;
  const ab = (cls, st, h = "") => `<span class="ab ${cls}" style="${st}">${h}</span>`;
  const bg = css => `<i class="bg" style="background:${css}"></i>`;
  const gnd = (top, css) => `<i class="gnd" style="top:${top}px;background:${css}"></i>`;
  const W = (text, x, y, dl, more = "") => `<span class="w" style="left:${x}px;top:${y}px;--dl:${dl}s;${more}">${esc(text)}</span>`;
  const BAN = (text, dl) => `<div class="ban" style="--dl:${dl}s"><div class="fs-gban">${esc(text)}</div></div>`;
  const FL = (dl, more = "") => `<i class="flx" style="--dl:${dl}s;${more}"></i>`;
  const SP = (x, y, dl, n = 10, r = 40, cols = ["#f48020", "#fff", "#ffd166"], up = 0) => `<span class="spr" style="left:${x}px;top:${y}px">${Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + .3, k = .6 + (i % 3) * .2;
    return `<i style="--c:${cols[i % cols.length]};--x:${(Math.cos(a) * r * k).toFixed(1)}px;--y:${(Math.sin(a) * r * k - up).toFixed(1)}px;--dl:${dl}s;--rt:${i % 2 ? 300 : -260}deg"></i>`;
  }).join("")}</span>`;
  const STARS = pts => pts.map(([x, y], i) => `<i class="ab tw" style="left:${x}px;top:${y}px;animation-delay:${(i * .37).toFixed(2)}s"></i>`).join("");
  // decals that ride on 小M (box 100×100; lens ≈ 28–72 × 33–78, head top ≈ 22)
  const D = {
    bang: (cls, x = 78, y = -4) => `<span class="ab dc ${cls}" style="left:${x}px;top:${y}px;font:900 22px/1 var(--font-display,system-ui);color:#fff;-webkit-text-stroke:1.5px #141414;paint-order:stroke">!!</span>`,
    q: (cls, x = 80, y = -4) => `<span class="ab dc ${cls}" style="left:${x}px;top:${y}px;font:900 22px/1 var(--font-display,system-ui);color:#f48020;-webkit-text-stroke:1.5px #141414;paint-order:stroke">?</span>`,
    sweat: (cls, x = 86, y = 18) => `<span class="ab dc ${cls}" style="left:${x}px;top:${y}px;width:8px"><svg viewBox="0 0 8 12"><path d="M4 0 Q8 6 4 11 Q0 6 4 0 Z" fill="#cfe8ff" stroke="#141414" stroke-width=".8"/></svg></span>`,
    soot: cls => `<span class="ab dc ${cls}" style="left:22px;top:30px;width:56px;height:50px;border-radius:50%;background:radial-gradient(closest-side,rgba(30,30,30,.75),rgba(30,30,30,.45) 60%,transparent)"></span>`,
    hearts: cls => [[10, 0, 0], [80, 4, .15], [46, -14, .3]].map(([x, y, d]) => `<span class="ab dc ${cls}" style="left:${x}px;top:${y}px;width:12px;animation-delay:${(6.1 + d).toFixed(2)}s"><svg viewBox="0 0 12 11"><path d="M6 10 C-2 4 1 -1 6 3 C11 -1 14 4 6 10 Z" fill="#ff5a7a" stroke="#141414" stroke-width=".8"/></svg></span>`).join(""),
  };
  const wide = (x, y, w, inner) => [-1, 0, 1].map(i => `<span class="ab" style="left:${x + i * w}px;top:${y}px;width:${w + 1}px">${inner}</span>`).join("");
  const me = (id, cls, extra = "") => `<div class="c2m m ${cls}">${cam(id)}${extra}</div>`;
  const ORANGE = '<svg viewBox="0 0 20 20"><circle cx="10" cy="11" r="8" fill="#f48020" stroke="#141414" stroke-width="1.4"/><path d="M10 3 C11 1 13 0 15 1 C14 3 12 4 10 3 Z" fill="#2f7d4f"/><circle cx="7" cy="9" r="1.6" fill="#fff" opacity=".6"/></svg>';
  const ANGPAO = '<svg viewBox="0 0 20 28"><rect x="1" y="1" width="18" height="26" rx="2" fill="#d2232a" stroke="#141414" stroke-width="1.4"/><path d="M1 8 L10 14 L19 8" fill="none" stroke="#ffd166" stroke-width="1.4"/><circle cx="10" cy="14" r="3" fill="#ffd166" stroke="#141414" stroke-width=".8"/></svg>';
  const MOONCAKE = '<svg viewBox="0 0 30 24"><ellipse cx="15" cy="15" rx="14" ry="8" fill="#b8762e" stroke="#141414" stroke-width="1.4"/><ellipse cx="15" cy="12" rx="13" ry="7" fill="#d9954a" stroke="#141414" stroke-width="1.2"/><path d="M9 12 Q15 7 21 12 Q15 16 9 12 Z" fill="none" stroke="#8a5320" stroke-width="1.2"/></svg>';
  const DOOR = '<svg viewBox="0 0 50 90"><rect x="0" y="0" width="50" height="90" fill="#3a2a1e" stroke="#141414" stroke-width="2"/></svg>';

  const S = {};
  const CSS = [];

  // ---------- New Year: 3, 2, 1… he pulls his party popper: nothing. He peeks in. BANG — in his face. Then the sky goes off.
  S.newyear = id => `${bg("linear-gradient(#060a1c 300px,#141a3e 420px,#2a2552 500px)")}
    ${STARS([[16, 14], [60, 30], [100, 8], [150, 24], [200, 12], [40, 60], [180, 56]])}
    ${wide(-60, 112, 350, `<svg viewBox="0 0 350 72" aria-hidden="true"><path d="M0 72 V40 H22 V24 H40 V44 H58 V14 H76 V38 H96 V30 H110 V6 H124 V30 H144 V46 H164 V20 H184 V36 H204 V10 H220 V42 H240 V28 H262 V48 H280 V18 H300 V40 H320 V30 H350 V72 Z" fill="#0d1230"/><g fill="#ffd166" opacity=".8"><rect x="62" y="20" width="3" height="3"/><rect x="68" y="28" width="3" height="3"/><rect x="114" y="14" width="3" height="3"/><rect x="114" y="22" width="3" height="3"/><rect x="168" y="28" width="3" height="3"/><rect x="208" y="18" width="3" height="3"/><rect x="284" y="26" width="3" height="3"/><rect x="290" y="34" width="3" height="3"/></g></svg>`)}
    ${gnd(180, "#0a0d22")}
    ${["3", "2", "1"].map((n, i) => `<span class="ab c2-count" style="left:64px;top:16px;--dl:${(1.1 + i * .8).toFixed(1)}s">${n}</span>`).join("")}
    ${me(id, "ny-me", `<span class="ab dc ny-pop" style="left:84px;top:36px;width:22px"><svg viewBox="0 0 22 30"><path d="M4 28 L18 2 L22 6 Z" fill="#3d5afe" stroke="#141414" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 20 L19 4" stroke="#ffd166" stroke-width="2"/><path d="M4 28 Q1 30 2 26" stroke="#fff" stroke-width="1.4" fill="none"/></svg></span>${D.q("ny-q")}${D.soot("ny-soot")}`)}
    ${W("pff", 168, 92, 3.7, "--d:.7s;font-size:12px")}
    ${SP(160, 112, 5.0, 14, 70, ["#f48020", "#fff", "#ffd166", "#3d5afe"])}${W("BANG!", 126, 70, 5.0, "font-size:26px;--r:8deg")}${FL(5.0, "--o:.85")}
    ${FW(40, 34, "#f48020", 5.8)}${FW(180, 26, "#fff", 6.0)}${FW(110, 10, "#ffd166", 6.3)}${FW(26, 84, "#3d5afe", 6.6)}${FW(200, 76, "#f48020", 6.9)}
    ${BAN("HAPPY NEW YEAR", 6.0)}`;
  CSS.push(`
.c2t .ny-me { animation: nyMe 8s ease-in-out both }
@keyframes nyMe { 0%, 13% { transform: none } 15% { transform: translateY(-8px) } 18%, 23% { transform: none } 25% { transform: translateY(-8px) } 28%, 33% { transform: none } 35% { transform: translateY(-8px) } 38%, 44% { transform: none }
  46% { transform: rotate(-5deg) } 48%, 55% { transform: none } 58%, 62% { transform: translateX(6px) rotate(14deg) } 63% { transform: translate(-14px, -18px) rotate(-22deg) scale(1.1, .9) }
  67% { transform: translateY(2px) scale(1.08, .92) } 71%, 74% { transform: none } 77% { transform: translateY(-14px) } 80%, 82% { transform: none } 85% { transform: translateY(-14px) } 88%, 90% { transform: none } 93% { transform: translateY(-14px) } 96%, 100% { transform: none } }
.c2t .ny-pop { opacity: 1; transform-origin: 20% 90%; animation: nyPop 8s ease-in-out both }
@keyframes nyPop { 0%, 44% { transform: none } 46% { transform: rotate(10deg) } 48%, 56% { transform: none } 58%, 62% { transform: rotate(-60deg) translate(-4px, 4px) } 63% { transform: rotate(-60deg) translate(-4px, 4px) scale(1.3) } 66%, 100% { transform: none } }
.c2t .ny-q { animation: dcOn 8s linear both; --a: 48%; --b: 57% }
.c2t .ny-soot { animation: dcOn 8s linear both; --a: 63%; --b: 101% }
`);

  // ---------- Chinese New Year: he bows (gong xi). Firecrackers: he hops at every POP. Smoke. A red packet floats down onto his head.
  S.cny = id => `${bg("linear-gradient(#3a0d10 300px,#6e1a1a 430px,#8a2a1a 500px)")}
    ${[[22, 0], [186, .2]].map(([x, d]) => ab("cy-lant", `left:${x}px;top:-6px;width:22px;animation-delay:${d}s`, svg(P.LANT))).join("")}
    ${gnd(180, "#2a0a0c")}
    <span class="ab cy-fc" style="left:16px;top:40px;width:22px;height:120px"><svg viewBox="0 0 22 120" aria-hidden="true"><path d="M11 0 V118" stroke="#a3a3a3" stroke-width="1"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${i % 2 ? 12 : 2}" y="${10 + i * 12}" width="8" height="12" rx="2" fill="#d2232a" stroke="#141414" stroke-width="1"/>`).join("")}</svg></span>
    <i class="ab cy-spark" style="left:24px;top:156px"></i>
    ${me(id, "cy-me", D.bang("cy-bang", 6, -6))}
    ${[[30, 60, 2.6], [14, 96, 2.95], [34, 120, 3.3], [10, 80, 3.65], [28, 140, 4.0]].map(([x, y, d], i) => W("POP!", x, y, d, `font-size:${14 + (i % 2) * 4}px;--d:.5s;--r:${i % 2 ? 8 : -8}deg`) + SP(x + 10, y + 8, d, 6, 22)).join("")}
    <i class="ab cy-smoke" style="left:-30px;top:40px"></i>
    ${ab("cy-ang", "left:104px;top:-40px;width:20px", ANGPAO)}
    ${SP(114, 60, 6.0, 12, 50, ["#ffd166", "#d2232a", "#fff"])}
    ${BAN("GONG XI FA CAI", 5.9)}`;
  CSS.push(`
.c2t .cy-lant { transform-origin: 50% 0; animation: sway 2.4s ease-in-out infinite }
@keyframes sway { 50% { transform: rotate(5deg) } 0%, 100% { transform: rotate(-5deg) } }
.c2t .cy-me { animation: cyMe 8s ease-in-out both }
@keyframes cyMe { 0%, 13% { transform: none } 16%, 20% { transform: rotate(8deg) translateY(4px) } 23%, 29% { transform: none } 31% { transform: translateX(8px) rotate(6deg) } 33%, 34% { transform: translateX(10px) }
  36% { transform: translate(10px, -14px) } 38% { transform: translateX(10px) } 41% { transform: translate(10px, -14px) } 43% { transform: translateX(10px) } 45% { transform: translate(10px, -14px) } 47% { transform: translateX(10px) } 50% { transform: translate(10px, -14px) } 52%, 72% { transform: translateX(10px) }
  74% { transform: translateX(10px) scale(1.06, .9) } 77% { transform: translateX(10px) } 80% { transform: translate(10px, -12px) rotate(360deg) } 84%, 100% { transform: translateX(10px) } }
.c2t .cy-bang { animation: dcOn 8s linear both; --a: 29%; --b: 33% }
.c2t .cy-fc { transform-origin: 50% 0; animation: cyFc 8s linear both }
@keyframes cyFc { 0%, 31% { opacity: 1; transform: none } 33% { transform: rotate(4deg) } 35% { transform: rotate(-4deg) } 37% { transform: rotate(4deg) } 40% { transform: rotate(-4deg) } 44% { transform: rotate(3deg) } 50%, 53% { opacity: 1; transform: none } 56%, 100% { opacity: 0 } }
.c2t .cy-spark { width: 6px; height: 6px; border-radius: 50%; background: #ffd166; box-shadow: 0 0 8px 3px #f48020; opacity: 0; animation: cySpark 8s linear both }
@keyframes cySpark { 0%, 26% { opacity: 0; transform: none } 27% { opacity: 1 } 32% { opacity: 1; transform: translateY(-110px) } 33%, 100% { opacity: 0; transform: translateY(-110px) } }
.c2t .cy-smoke { width: 290px; height: 160px; border-radius: 50%; background: radial-gradient(closest-side, rgba(235,230,230,.98), rgba(220,215,215,.9) 55%, rgba(220,215,215,0)); opacity: 0; z-index: 5; animation: cySmoke 8s ease-out both }
@keyframes cySmoke { 0%, 49% { opacity: 0; transform: scale(.3) translateX(-60px) } 54%, 62% { opacity: 1; transform: none } 72%, 100% { opacity: 0; transform: translateX(40px) scale(1.2) } }
.c2t .cy-ang { z-index: 6; animation: cyAng 8s ease-in-out both }
@keyframes cyAng { 0%, 59% { opacity: 0; transform: translate(-20px, 0) rotate(-20deg) } 60% { opacity: 1; transform: translate(-20px, 0) rotate(-20deg) } 64% { transform: translate(16px, 40px) rotate(18deg) } 68% { transform: translate(-12px, 70px) rotate(-14deg) } 72% { transform: translate(14px, 92px) rotate(10deg) }
  75% { transform: translate(10px, 108px) rotate(0) } 76% { transform: translate(10px, 104px) } 78%, 100% { transform: translate(10px, 108px) } }
`);

  // ---------- Chap Goh Mei: he throws a wish orange into the river… a fish throws it back. BONK. Hearts: the wish came true.
  S.chapgohmei = id => `${bg("linear-gradient(#0b1430 300px,#1c2a55 440px,#24365e 500px)")}
    ${ab("", "left:166px;top:10px;width:40px", svg(P.MOON))}${STARS([[20, 16], [64, 34], [120, 10], [146, 44], [36, 70]])}
    ${[[10, 0], [196, .3]].map(([x, d]) => ab("cy-lant", `left:${x}px;top:-6px;width:20px;animation-delay:${d}s`, svg(P.LANT))).join("")}
    ${gnd(150, "linear-gradient(#1d3a66 0,#12284a 40px,#0e1f3a)")}
    ${gnd(176, "#1a1410")}
    <span class="ab cg-or" style="left:96px;top:120px;width:14px">${ORANGE}</span>
    <i class="ab cg-spl" style="left:188px;top:148px"></i><i class="ab cg-spl b" style="left:188px;top:148px"></i>
    <span class="ab cg-fish" style="left:178px;top:156px;width:26px"><svg viewBox="0 0 26 14" aria-hidden="true"><path d="M2 7 Q8 0 16 3 L24 0 L22 7 L24 14 L16 11 Q8 14 2 7 Z" fill="#f48020" stroke="#141414" stroke-width="1.2"/><circle cx="7" cy="6" r="1.2" fill="#141414"/></svg></span>
    ${me(id, "cg-me", D.bang("cg-bang") + D.hearts("cg-h"))}
    ${W("SPLASH", 160, 120, 2.6, "font-size:12px")}${W("BONK!", 70, 40, 5.0, "font-size:20px;--r:-10deg")}
    ${BAN("HAPPY CHAP GOH MEI", 6.0)}`;
  CSS.push(`
.c2t .cg-me { animation: cgMe 8s ease-in-out both }
@keyframes cgMe { 0%, 13% { transform: none } 17% { transform: translateX(-4px) rotate(-8deg) } 21% { transform: translateX(4px) rotate(10deg) } 25%, 48% { transform: none } 51% { transform: rotate(6deg) } 54%, 60% { transform: none }
  63% { transform: translateY(6px) scale(1.1, .86) } 66% { transform: rotate(-8deg) } 69% { transform: rotate(8deg) } 72% { transform: rotate(-4deg) } 75%, 79% { transform: none } 82% { transform: translateY(-12px) } 86%, 100% { transform: none } }
.c2t .cg-or { opacity: 0; animation: cgOr 8s linear both; z-index: 4 }
@keyframes cgOr { 0%, 18% { opacity: 0; transform: none } 19% { opacity: 1; transform: none } 25% { transform: translate(46px, -70px) rotate(200deg) } 32% { opacity: 1; transform: translate(92px, 30px) rotate(400deg) } 33%, 49% { opacity: 0; transform: translate(92px, 30px) }
  50% { opacity: 1; transform: translate(92px, 24px) } 56% { transform: translate(40px, -80px) rotate(-300deg) } 62% { opacity: 1; transform: translate(10px, -44px) rotate(-520deg) } 66% { transform: translate(-30px, -70px) rotate(-640deg) } 72% { opacity: 1; transform: translate(-60px, 40px) rotate(-760deg) } 73%, 100% { opacity: 0; transform: translate(-60px, 40px) } }
.c2t .cg-spl { width: 30px; height: 8px; margin-left: -15px; border: 2px solid #cfe8ff; border-radius: 50%; opacity: 0; animation: cgSpl 1.2s ease-out 2.6s both }
.c2t .cg-spl.b { animation-delay: 2.85s }
@keyframes cgSpl { 0% { opacity: 0; transform: scale(.3) } 5% { opacity: 1 } 100% { opacity: 0; transform: scale(2.4) } }
.c2t .cg-fish { opacity: 0; animation: cgFish 8s ease-in-out both }
@keyframes cgFish { 0%, 44% { opacity: 0; transform: translateY(10px) } 46% { opacity: 1; transform: translateY(-24px) rotate(-30deg) } 50% { opacity: 1; transform: translate(-6px, -30px) rotate(20deg) } 54% { opacity: 1; transform: translateY(4px) rotate(60deg) } 56%, 100% { opacity: 0; transform: translateY(10px) } }
.c2t .cg-bang { animation: dcOn 8s linear both; --a: 46%; --b: 52% }
.c2t .cg-h { animation: dcHeart 8s ease-out both; --a: 76% }
`);

  // ---------- Hari Raya: the pelita light one by one… a gust blows them all out. He blows on his own, nothing. Fireworks light them again; salam.
  const PELITA = (x, i) => `<span class="ab ry-pel" style="left:${x}px;top:150px;width:10px"><svg viewBox="0 0 10 34" aria-hidden="true"><path d="M4 8 H6 V34 H4 Z" fill="#7a4a24"/><rect x="2" y="6" width="6" height="5" rx="1" fill="#2f7d4f" stroke="#141414" stroke-width=".8"/></svg><i class="ab ry-fl" style="--dl:${(1.2 + i * .3).toFixed(1)}s"></i></span>`;
  S.aidilfitri = id => `${bg("linear-gradient(#1a1240 300px,#5b2d5e 420px,#c76b4a 500px)")}
    ${[[30, 0], [190, .4]].map(([x, d]) => ab("cy-lant", `left:${x}px;top:-6px;width:18px;animation-delay:${d}s`, svg(P.KETU))).join("")}
    ${wide(-40, 110, 310, `<svg viewBox="0 0 310 70" aria-hidden="true"><path d="M0 70 V44 L30 28 L60 44 V70 Z M200 70 V40 L236 18 L272 40 V70 Z" fill="#2a1a2e"/><path d="M110 70 V30 Q130 8 150 30 V70 Z" fill="#2a1a2e"/><circle cx="130" cy="8" r="3" fill="#ffd166"/></svg>`)}
    ${gnd(180, "#1c1220")}
    ${[14, 40, 178, 204].map(PELITA).join("")}
    <i class="ab ry-wind" style="left:-20px;top:120px"></i>
    ${me(id, "ry-me", D.sweat("ry-sw"))}
    ${W("WHOOSH", 150, 104, 3.0, "font-size:14px;--r:4deg")}${W("pff…", 150, 86, 4.0, "font-size:12px")}
    ${FW(60, 30, "#ffd166", 4.9)}${FW(170, 22, "#fff", 5.1)}${FW(112, 6, "#f48020", 5.4)}
    ${FL(5.0, "--o:.35;background:#ffd9a0")}
    ${BAN("SELAMAT HARI RAYA", 6.0)}`;
  CSS.push(`
.c2t .ry-fl { left: 2px; top: -6px; width: 6px; height: 9px; border-radius: 50% 50% 50% 50% / 70% 70% 30% 30%; background: radial-gradient(#fff6c8, #f48020); box-shadow: 0 0 8px 3px rgba(255,180,80,.6); opacity: 0; animation: ryFl 8s linear both; animation-delay: calc(var(--dl) - 1.2s) }
@keyframes ryFl { 0%, 15% { opacity: 0; transform: scale(.2) } 17%, 36% { opacity: 1; transform: none } 38% { opacity: 1; transform: skewX(-30deg) translateX(3px) } 40%, 61% { opacity: 0; transform: scale(.2) } 63%, 100% { opacity: 1; transform: none } }
.c2t .ry-wind { width: 270px; height: 40px; opacity: 0; background: repeating-linear-gradient(transparent 0 8px, rgba(255,255,255,.5) 8px 10px); -webkit-mask: linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent); mask: linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent); animation: ryWind 8s linear both }
@keyframes ryWind { 0%, 34% { opacity: 0; transform: translateX(-120px) } 36% { opacity: 1 } 42% { opacity: 1; transform: translateX(120px) } 44%, 100% { opacity: 0; transform: translateX(160px) } }
.c2t .ry-me { animation: ryMe 8s ease-in-out both }
@keyframes ryMe { 0%, 13% { transform: none } 17%, 30% { transform: translateY(-4px) } 33%, 36% { transform: none } 38% { transform: rotate(-10deg) translateX(-6px) } 42% { transform: rotate(6deg) } 45%, 47% { transform: none }
  50%, 54% { transform: translateX(-10px) rotate(-14deg) scale(1.04, .96) } 57%, 61% { transform: none } 64% { transform: translateY(-12px) } 67%, 72% { transform: none } 76%, 84% { transform: rotate(12deg) translateY(5px) } 88%, 100% { transform: none } }
.c2t .ry-sw { animation: dcOn 8s linear both; --a: 44%; --b: 61% }
`);
  S.raya = S.aidilfitri;

  // ---------- Hari Raya Haji: a quiet night. The crescent rises over the dunes, a shooting star; he follows it, then gives salam.
  S.haji = id => `${bg("linear-gradient(#060b22 300px,#132048 430px,#2b2d5a 500px)")}
    ${STARS([[16, 20], [44, 8], [80, 34], [140, 14], [200, 30], [180, 60], [30, 64], [110, 50]])}
    <span class="ab hj-cres" style="left:150px;top:96px;width:40px">${svg(P.CRES)}</span>
    <i class="ab hj-star" style="left:220px;top:10px"></i>
    ${wide(-60, 118, 350, `<svg viewBox="0 0 350 80" aria-hidden="true"><path d="M0 80 V50 Q60 20 130 46 Q190 20 260 40 Q310 26 350 44 V80 Z" fill="#c69a5a"/><path d="M0 80 V62 Q90 40 180 60 Q270 42 350 60 V80 Z" fill="#a87c44"/></svg>`)}
    ${gnd(190, "#8a6436")}
    ${[[34, 0], [180, .3]].map(([x, d]) => ab("hj-ket", `left:${x}px;top:-50px;width:16px;--dl:${d}s`, svg(P.KETU))).join("")}
    ${me(id, "hj-me")}
    ${[40, 90, 150, 196].map((x, i) => `<i class="ab c2-glow" style="left:${x}px;top:150px;--dl:${(5.6 + i * .3).toFixed(1)}s"></i>`).join("")}
    ${BAN("SELAMAT HARI RAYA HAJI", 6.0)}`;
  CSS.push(`
.c2t .hj-cres { animation: hjCres 8s cubic-bezier(.3,0,.3,1) both }
@keyframes hjCres { 0%, 18% { opacity: 0; transform: translateY(20px) } 25% { opacity: 1 } 48%, 100% { opacity: 1; transform: translateY(-80px) } }
.c2t .hj-cres svg { filter: drop-shadow(0 0 8px rgba(255,230,160,.7)) }
.c2t .hj-star { width: 30px; height: 2px; background: linear-gradient(90deg, #fff, transparent); border-radius: 2px; opacity: 0; animation: hjStar 8s linear both }
@keyframes hjStar { 0%, 52% { opacity: 0; transform: rotate(-24deg) translateX(0) } 53% { opacity: 1 } 60% { opacity: 1; transform: rotate(-24deg) translateX(-200px) } 61%, 100% { opacity: 0; transform: rotate(-24deg) translateX(-210px) } }
.c2t .hj-ket { transform-origin: 50% 0; animation: hjKet 8s ease-out both }
@keyframes hjKet { 0%, 58% { transform: none } 66%, 100% { transform: translateY(54px) } }
.c2t .hj-me { animation: hjMe 8s ease-in-out both }
@keyframes hjMe { 0%, 14% { transform: none } 20%, 46% { transform: rotate(6deg) } 52% { transform: rotate(-4deg) } 56% { transform: translateX(-12px) rotate(-10deg) } 60% { transform: translate(-14px, -10px) } 63%, 68% { transform: translateX(-10px) }
  72%, 82% { transform: translateX(-6px) rotate(14deg) translateY(5px) } 86%, 100% { transform: none } }
`);

  // ---------- Dragon Boat: the drum, the race; a zongzi flies over and he catches it; the boat breaks the finish ribbon. WIN!
  S.duanwu = id => `${bg("linear-gradient(#6fb6e8 300px,#a8d8f0 450px,#d6eef6 500px)")}
    ${wide(-40, 96, 310, `<svg viewBox="0 0 310 50" aria-hidden="true"><path d="M0 50 L40 18 L70 34 L120 4 L170 36 L210 20 L260 40 L310 22 V50 Z" fill="#7fa8b8"/></svg>`)}
    ${gnd(150, "linear-gradient(#2f7fb0,#1e5a86)")}
    <i class="ab dw-rib" style="left:200px;top:96px"></i>
    <span class="ab dw-boat" style="left:0;top:0;width:229px;height:200px">
      ${me(id, "dw-me", `<span class="ab dc dw-pad" style="left:80px;top:46px;width:10px;height:74px;opacity:1"><svg viewBox="0 0 10 74"><path d="M5 0 V56" stroke="#7a4a24" stroke-width="3"/><path d="M1 54 H9 L7 74 H3 Z" fill="#f48020" stroke="#141414" stroke-width="1"/></svg></span>`)}
      <span class="ab dw-hull" style="left:24px;top:128px;width:180px">${svg(P.BOAT)}</span>
    </span>
    <i class="ab dw-wv" style="left:-400px;top:184px"></i>
    <span class="ab dw-zz" style="left:240px;top:40px;width:16px"><svg viewBox="0 0 20 18" aria-hidden="true"><path d="M2 16 L10 2 L18 16 Z" fill="#2f7d4f" stroke="#141414" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 11 H15" stroke="#fff" stroke-width="1.4"/></svg></span>
    ${W("DUM", 14, 40, 1.1, "--d:.45s;font-size:14px")}${W("DUM", 34, 56, 1.6, "--d:.45s;font-size:14px")}${W("DUM DUM", 10, 44, 2.1, "--d:.6s;font-size:16px")}
    ${W("CHOMP!", 140, 54, 3.9, "font-size:16px")}${W("WIN!", 150, 40, 5.1, "font-size:30px;--d:1.2s")}${SP(200, 110, 5.1, 14, 60)}
    ${BAN("HAPPY DRAGON BOAT", 6.0)}`;
  CSS.push(`
.c2t .dw-hull { z-index: 2 }
.c2t .dw-boat { animation: dwBoat 8s cubic-bezier(.5,0,.5,1) both }
@keyframes dwBoat { 0%, 14% { transform: translateX(-30px) } 20%, 25% { transform: translate(-24px, -2px) } 30% { transform: translate(-16px, 1px) } 40% { transform: translate(-2px, -2px) } 50% { transform: translate(14px, 1px) } 63% { transform: translate(34px, -2px) } 70%, 100% { transform: translate(40px, 0) } }
.c2t .dw-me { top: 62px; animation: dwMe .5s ease-in-out infinite alternate; animation-delay: 1s }
@keyframes dwMe { from { transform: rotate(-4deg) } to { transform: rotate(4deg) translateY(2px) } }
.c2t .dw-pad { transform-origin: 50% 0; animation: dwPad .5s ease-in-out 1s infinite alternate }
@keyframes dwPad { from { transform: rotate(30deg) } to { transform: rotate(-40deg) } }
.c2t .dw-wv { width: 1029px; height: 16px; background: repeating-linear-gradient(90deg, rgba(255,255,255,.7) 0 20px, transparent 20px 40px); border-radius: 8px; animation: dwWv 1s linear infinite }
@keyframes dwWv { to { transform: translateX(-40px) } }
.c2t .dw-zz { animation: dwZz 8s linear both; z-index: 4 }
@keyframes dwZz { 0%, 40% { opacity: 0; transform: none } 41% { opacity: 1 } 46% { transform: translate(-60px, -30px) rotate(-200deg) } 49% { opacity: 1; transform: translate(-102px, 70px) rotate(-360deg) } 50%, 100% { opacity: 0; transform: translate(-102px, 70px) } }
.c2t .dw-rib { width: 4px; height: 60px; background: repeating-linear-gradient(#fff 0 6px, #d2232a 6px 12px); transform-origin: 50% 0; animation: dwRib 8s ease-out both }
@keyframes dwRib { 0%, 62% { transform: none; opacity: 1 } 66% { transform: rotate(-70deg) scaleY(.6); opacity: 1 } 80%, 100% { transform: rotate(-80deg) scaleY(.5); opacity: 0 } }
`);

  // ---------- Mid-Autumn: mooncake or moon? He holds the cake up to the moon: the same. He takes a bite… and the moon has a bite gone. Oops.
  S.midautumn = id => `${bg("linear-gradient(#071028 300px,#16224a 440px,#22305a 500px)")}
    ${STARS([[16, 16], [60, 40], [110, 8], [26, 70], [90, 60]])}
    <span class="ab ma-moon" style="left:150px;top:14px;width:52px"><svg viewBox="0 0 52 52" aria-hidden="true"><defs><mask id="maBite"><rect width="52" height="52" fill="#fff"/><circle class="ma-bm" cx="46" cy="12" r="11" fill="#000"/></mask></defs><g mask="url(#maBite)"><circle cx="26" cy="26" r="24" fill="#f6e7c8"/><circle cx="18" cy="20" r="4" fill="#e6d2a8"/><circle cx="32" cy="34" r="5" fill="#e6d2a8"/></g><g class="ma-face" opacity="0"><path d="M16 26 Q19 22 22 26 M30 26 Q33 22 36 26" stroke="#8a6a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M20 34 Q26 39 32 34" stroke="#8a6a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></svg></span>
    ${gnd(176, "#14201a")}
    <span class="ab ma-cake" style="left:52px;top:120px;width:24px">${MOONCAKE}</span>
    ${me(id, "ma-me", D.bang("ma-bang") + D.sweat("ma-sw"))}
    <span class="ab ma-rab" style="left:-30px;top:160px;width:20px"><svg viewBox="0 0 20 18" aria-hidden="true"><ellipse cx="10" cy="12" rx="8" ry="5" fill="#fff" stroke="#141414" stroke-width="1"/><ellipse cx="15" cy="6" rx="2" ry="6" fill="#fff" stroke="#141414" stroke-width="1"/><circle cx="16" cy="11" r="1" fill="#141414"/></svg></span>
    ${W("CHOMP!", 120, 70, 4.1, "font-size:16px")}
    ${[30, 80, 170, 206].map((x, i) => `<i class="ab c2-glow" style="left:${x}px;top:150px;--dl:${(5.7 + i * .3).toFixed(1)}s"></i>`).join("")}
    ${BAN("HAPPY MID-AUTUMN", 6.0)}`;
  CSS.push(`
.c2t .ma-cake { opacity: 0; z-index: 4; animation: maCake 8s ease-in-out both }
@keyframes maCake { 0%, 18% { opacity: 0; transform: scale(.2) } 22% { opacity: 1; transform: scale(1.2) } 25%, 30% { opacity: 1; transform: none } 40%, 48% { opacity: 1; transform: translate(110px, -94px) scale(2.1) } 52% { opacity: 1; transform: translate(14px, -16px) } 53% { clip-path: none } 54%, 100% { opacity: 1; transform: translate(14px, -16px); clip-path: circle(46% at 70% 60%) } }
.c2t .ma-bm { transform: translate(14px, -14px); animation: maBm 8s step-end both }
@keyframes maBm { 0%, 52% { transform: translate(14px, -14px) } 53%, 100% { transform: none } }
.c2t .ma-face { animation: maFace 8s linear both }
@keyframes maFace { 0%, 70% { opacity: 0 } 72%, 100% { opacity: 1 } }
.c2t .ma-moon { animation: maMoon 8s ease-in-out both }
@keyframes maMoon { 0%, 52% { transform: none } 54% { transform: translate(2px, 1px) } 56% { transform: translate(-2px, -1px) } 58%, 70% { transform: none } 74% { transform: rotate(-8deg) } 78% { transform: rotate(6deg) } 82%, 100% { transform: none } }
.c2t .ma-me { animation: maMe 8s ease-in-out both }
@keyframes maMe { 0%, 13% { transform: none } 18%, 26% { transform: rotate(6deg) } 30%, 48% { transform: rotate(-8deg) translateY(-6px) } 51% { transform: rotate(6deg) scale(1.04, .96) } 53% { transform: scale(.96, 1.04) } 56%, 60% { transform: none } 63%, 70% { transform: translateY(-4px) rotate(-10deg) } 74%, 80% { transform: none } 83% { transform: translateY(-12px) } 87%, 100% { transform: none } }
.c2t .ma-bang { animation: dcOn 8s linear both; --a: 56%; --b: 63% }
.c2t .ma-sw { animation: dcOn 8s linear both; --a: 60%; --b: 72% }
.c2t .ma-rab { animation: maRab 8s linear both }
@keyframes maRab { 0%, 64% { transform: none } 68% { transform: translate(40px, -14px) } 72% { transform: translate(80px, 0) } 76% { transform: translate(120px, -14px) } 80% { transform: translate(160px, 0) } 84% { transform: translate(200px, -14px) } 88%, 100% { transform: translate(280px, 0) } }
`);

  // ---------- Deepavali: the diyas light one by one; the last one won't. Pfft. Pfft. He shakes his own diya — WHOOSH, everything blazes, the rangoli blooms.
  S.deepavali = id => `${bg("linear-gradient(#120818 300px,#2a1030 440px,#3a1630 500px)")}
    ${gnd(170, "#1e0c18")}
    <span class="ab dv-rng" style="left:44px;top:166px;width:140px"><svg viewBox="0 0 140 30" aria-hidden="true"><g fill="none" stroke-width="2.4"><ellipse cx="70" cy="15" rx="66" ry="13" stroke="#f48020"/><ellipse cx="70" cy="15" rx="46" ry="9" stroke="#d2232a"/><ellipse cx="70" cy="15" rx="26" ry="5" stroke="#ffd166"/></g><g fill="#3d5afe"><circle cx="8" cy="15" r="3"/><circle cx="132" cy="15" r="3"/><circle cx="70" cy="2" r="3"/><circle cx="70" cy="28" r="3"/></g></svg></span>
    ${[14, 50, 160, 196, 104].map((x, i) => `<span class="ab dv-diya${i === 4 ? " last" : ""}" style="left:${i === 4 ? 142 : x}px;top:${i === 4 ? 180 : 176}px;width:22px">${svg(P.DIYA)}<i class="ab dv-fl" style="--dl:${(1.2 + i * .45).toFixed(2)}s"></i></span>`).join("")}
    ${me(id, "dv-me", D.q("dv-q"))}
    ${W("pfft", 130, 150, 3.3, "--d:.5s;font-size:11px")}${W("pfft", 136, 140, 3.8, "--d:.5s;font-size:11px")}
    ${FL(4.9, "--o:.5;background:#ffb85c")}${SP(150, 120, 4.9, 16, 80, ["#ffd166", "#f48020", "#fff", "#d2232a"])}
    ${FW(40, 30, "#ffd166", 5.2)}${FW(186, 24, "#f48020", 5.4)}${FW(112, 6, "#fff", 5.7)}
    ${BAN("HAPPY DEEPAVALI", 6.0)}`;
  CSS.push(`
.c2t .dv-diya { z-index: 3 }
.c2t .dv-fl { left: 7px; top: -9px; width: 8px; height: 11px; border-radius: 50% 50% 50% 50% / 70% 70% 30% 30%; background: radial-gradient(#fff6c8, #f48020); box-shadow: 0 0 12px 5px rgba(255,170,60,.5); opacity: 0; animation: c2tLit .5s ease-out var(--dl) both }
.c2t .dv-diya.last .dv-fl { animation: dvLast 8s linear both }
@keyframes c2tLit { from { opacity: 0; transform: scale(.2) } to { opacity: 1; transform: none } }
@keyframes dvLast { 0%, 40% { opacity: 0; transform: scale(.2) } 41% { opacity: .8; transform: scale(.5) } 43%, 46% { opacity: 0 } 47% { opacity: .8; transform: scale(.5) } 49%, 61% { opacity: 0; transform: scale(.2) } 63%, 100% { opacity: 1; transform: scale(1.3) } }
.c2t .dv-rng { opacity: .25; animation: dvRng 8s ease-out both }
@keyframes dvRng { 0%, 61% { opacity: .25; transform: none; filter: saturate(.2) } 66%, 100% { opacity: 1; transform: scale(1.06); filter: none } }
.c2t .dv-me { animation: dvMe 8s ease-in-out both }
@keyframes dvMe { 0%, 14% { transform: none } 18% { transform: rotate(-8deg) } 24% { transform: rotate(8deg) } 30%, 38% { transform: none } 42%, 50% { transform: translateX(8px) rotate(12deg) } 53%, 55% { transform: none } 57% { transform: rotate(-10deg) } 59% { transform: rotate(10deg) } 61% { transform: translateY(-20px) scale(1.06) } 64% { transform: translateY(2px) scale(1.06, .94) } 68%, 74% { transform: none } 78% { transform: translateY(-12px) } 82%, 100% { transform: none } }
.c2t .dv-q { animation: dcOn 8s linear both; --a: 44%; --b: 54% }
`);

  // ---------- Wesak: lotus lanterns drift across the pond; he gives the last one a gentle push; the lights rise into the night. He bows.
  S.wesak = id => `${bg("linear-gradient(#08122a 300px,#16244a 440px,#1e2e52 500px)")}
    ${STARS([[20, 16], [70, 34], [120, 10], [176, 26], [206, 60], [40, 64]])}
    ${gnd(158, "linear-gradient(#1a3460,#0e1f3a)")}
    ${[[0, 1.0], [1, 1.7], [2, 2.4], [3, 3.1]].map(([i, d]) => `<span class="ab ws-lot" style="left:-40px;top:${160 + (i % 2) * 8}px;width:26px;--dl:${d}s;--to:${[150, 40, 196, 96][i]}px">${svg(P.LOTUS)}<i class="ab ws-fl"></i></span>`).join("")}
    ${me(id, "ws-me")}
    ${[30, 70, 110, 150, 196].map((x, i) => `<i class="ab ws-orb" style="left:${x}px;top:150px;--dl:${(4.8 + i * .2).toFixed(1)}s"></i>`).join("")}
    ${BAN("HAPPY WESAK DAY", 6.0)}`;
  CSS.push(`
.c2t .ws-lot { opacity: 0; animation: wsLot 3.6s ease-out var(--dl) both }
@keyframes wsLot { 0% { opacity: 0; transform: none } 10% { opacity: 1 } 100% { opacity: 1; transform: translateX(calc(var(--to) + 40px)) } }
.c2t .ws-fl { left: 11px; top: -6px; width: 4px; height: 7px; border-radius: 50%; background: #ffd9a0; box-shadow: 0 0 10px 4px rgba(255,210,140,.55) }
.c2t .ws-orb { width: 8px; height: 8px; border-radius: 50%; background: #ffe6b0; box-shadow: 0 0 12px 4px rgba(255,214,150,.6); opacity: 0; animation: wsOrb 3s ease-out var(--dl) both }
@keyframes wsOrb { 0% { opacity: 0; transform: none } 15% { opacity: 1 } 100% { opacity: 0; transform: translate(8px, -150px) scale(.5) } }
.c2t .ws-me { animation: wsMe 8s ease-in-out both }
@keyframes wsMe { 0%, 14% { transform: none } 20%, 32% { transform: rotate(-6deg) } 38% { transform: rotate(6deg) } 42%, 46% { transform: translateX(6px) rotate(16deg) translateY(4px) } 50%, 56% { transform: none } 60%, 70% { transform: rotate(-8deg) translateY(-4px) } 74%, 84% { transform: rotate(14deg) translateY(5px) } 88%, 100% { transform: none } }
`);

  // ---------- Merdeka / Malaysia Day: he raises the Jalur Gemilang; it sticks halfway. Tug, tug. He jumps on the rope — up it flies. Salute.
  const raise = (label, ban) => id => `${bg("linear-gradient(#3d8fd9 300px,#8cc4ee 440px,#cfe8f8 500px)")}
    <i class="ab mk-cl" style="left:10px;top:20px"></i><i class="ab mk-cl b" style="left:130px;top:40px"></i>
    ${gnd(180, "#5a9a4a")}
    <i class="ab" style="left:190px;top:6px;width:4px;height:176px;background:#e8e8e8;border:1px solid #141414;border-radius:2px"></i><i class="ab" style="left:187px;top:2px;width:10px;height:10px;border-radius:50%;background:#ffd166;border:1px solid #141414"></i>
    <i class="ab mk-rope" style="left:184px;top:10px"></i>
    <span class="ab mk-flag" style="left:194px;top:150px;width:34px">${svg(P.FLAG)}</span>
    ${me(id, "mk-me", D.q("mk-q"))}
    ${FW(40, 34, "#cc0001", 5.6)}${FW(120, 20, "#ffcc00", 5.9)}${FW(70, 70, "#fff", 6.2)}${FW(20, 90, "#010066", 6.5)}
    ${W(label, 20, 40, 5.4, "font-size:22px;--d:.8s;--r:-6deg")}${W(label, 60, 60, 6.3, "font-size:22px;--d:.8s;--r:5deg")}${W(label, 30, 50, 7.2, "font-size:26px;--d:.8s;--r:-4deg")}
    ${BAN(ban, 6.0)}`;
  S.merdeka = raise("MERDEKA!", "SELAMAT HARI MERDEKA");
  S.malaysiaday = raise("MALAYSIA!", "SELAMAT HARI MALAYSIA");
  CSS.push(`
.c2t .mk-cl { width: 70px; height: 22px; border-radius: 20px; background: #fff; opacity: .85; box-shadow: 20px -8px 0 2px #fff; animation: mkCl 8s linear both }
.c2t .mk-cl.b { width: 50px; animation-duration: 10s }
@keyframes mkCl { to { transform: translateX(60px) } }
.c2t .mk-rope { width: 1px; height: 172px; background: #555 }
.c2t .mk-flag { transform-origin: 0 50%; animation: mkFlag 8s ease-in-out both }
@keyframes mkFlag { 0%, 15% { transform: scaleX(.4) } 34%, 50% { transform: translateY(-70px) scaleX(.45) } 52% { transform: translateY(-74px) scaleX(.45) } 54%, 57% { transform: translateY(-70px) scaleX(.45) } 62% { transform: translateY(-146px) scaleX(.5) } 66% { transform: translateY(-146px) scaleX(1.05) skewY(-4deg) } 70% { transform: translateY(-146px) skewY(3deg) } 74% { transform: translateY(-146px) skewY(-2deg) } 78%, 100% { transform: translateY(-146px) } }
.c2t .mk-me { animation: mkMe 8s ease-in-out both }
@keyframes mkMe { 0%, 13% { transform: none } 16% { transform: translateX(40px) } 18% { transform: translate(40px, 6px) scale(1.04, .95) } 21% { transform: translateX(40px) } 23% { transform: translate(40px, 6px) scale(1.04, .95) } 26% { transform: translateX(40px) } 28% { transform: translate(40px, 6px) scale(1.04, .95) } 31%, 36% { transform: translateX(40px) }
  40% { transform: translate(36px, 4px) rotate(-12deg) scale(1.06, .9) } 43% { transform: translateX(40px) } 46% { transform: translate(36px, 4px) rotate(-14deg) scale(1.08, .88) } 49%, 54% { transform: translateX(40px) } 58% { transform: translate(52px, -60px) } 62% { transform: translate(52px, 30px) } 64% { transform: translate(40px, 0) scale(1.08, .92) }
  67%, 70% { transform: translateX(40px) } 72%, 100% { transform: translateX(40px) rotate(-6deg) } }
.c2t .mk-q { animation: dcOn 8s linear both; --a: 36%; --b: 49% }
`);

  const COMMON = (`
.c2t .bg { position: absolute; left: -400px; top: -300px; width: 1029px; height: 800px }
.c2t .gnd { position: absolute; left: -400px; width: 1029px; height: 400px }
.c2t .m { transform-origin: 50% 100% }
.c2t .tw { width: 3px; height: 3px; border-radius: 50%; background: #fff; animation: twk 1.6s ease-in-out infinite }
.c2t .w { position: absolute; z-index: 6; font: 900 18px/1 var(--font-display, system-ui); color: #fff; -webkit-text-stroke: 1.5px #141414; paint-order: stroke; white-space: nowrap; opacity: 0; animation: c2tW var(--d, .9s) ease-out var(--dl) both }
@keyframes c2tW { 0% { opacity: 0; transform: scale(.3) rotate(var(--r, -6deg)) } 18% { opacity: 1; transform: scale(1.2) rotate(var(--r, -6deg)) } 30%, 75% { opacity: 1; transform: rotate(var(--r, -6deg)) } 100% { opacity: 0; transform: translateY(-6px) rotate(var(--r, -6deg)) } }
.c2t .ban { position: absolute; left: 0; top: 4px; width: 229px; display: flex; justify-content: center; opacity: 0; z-index: 8; animation: c2tBan .6s cubic-bezier(.34, 1.56, .64, 1) var(--dl) both }
.c2t .ban .fs-gban { animation: none; font-size: 11px }
@keyframes c2tBan { from { opacity: 0; transform: translateY(-30px) scale(.4) } to { opacity: 1; transform: none } }
.c2t .flx { position: absolute; left: -400px; top: -300px; width: 1029px; height: 800px; background: #fff; opacity: 0; z-index: 7; pointer-events: none; animation: c2tFl var(--d, .5s) ease-out var(--dl) both }
@keyframes c2tFl { 0% { opacity: 0 } 15% { opacity: var(--o, .9) } 100% { opacity: 0 } }
.c2t .spr { position: absolute; width: 0; height: 0; z-index: 6 }
.c2t .spr i { position: absolute; left: -3px; top: -2px; width: 6px; height: 4px; border-radius: 1px; background: var(--c); opacity: 0; animation: c2tSp var(--d, 1s) cubic-bezier(.2, .7, .3, 1) var(--dl) both }
@keyframes c2tSp { 0% { opacity: 0; transform: none } 3% { opacity: 1 } 70% { opacity: 1 } 100% { opacity: 0; transform: translate(var(--x), var(--y)) rotate(var(--rt, 300deg)) } }
.c2t .dc { opacity: 0; z-index: 2 }
.c2t .dc svg { display: block; width: 100%; height: auto }
/* a decal on 小M shows from --a to --b of the 8 s */
@keyframes dcOn { 0% { opacity: 0 } 100% { opacity: 0 } }
.c2t .c2-count { z-index: 6 }
`);
  // dcOn can't read --a/--b inside @keyframes in every browser, so each decal gets its own keyframes from its --a/--b
  const DC = { "ny-q": [48, 57], "ny-soot": [63, 101], "cy-bang": [29, 33], "cg-bang": [46, 52], "ry-sw": [44, 61], "ma-bang": [56, 63], "ma-sw": [60, 72], "dv-q": [44, 54], "mk-q": [36, 49] };
  const dcRule = (k, a, b) => CSS.push(`.c2t .${k} { animation: dc_${k.replace(/-/g, "_")} 8s linear both }
@keyframes dc_${k.replace(/-/g, "_")} { 0%, ${a - .5}% { opacity: 0; transform: scale(.4) } ${a}% { opacity: 1; transform: scale(1.2) } ${a + 1.5}%, ${Math.min(b - .5, 99.5)}% { opacity: 1; transform: none } ${Math.min(b, 100)}%, 100% { opacity: ${b > 100 ? 1 : 0} } }`);
  Object.entries(DC).forEach(([k, [a, b]]) => dcRule(k, a, b));
  CSS.push(`.c2t .cg-h { animation: dcHeart 1.4s ease-out both }
@keyframes dcHeart { 0% { opacity: 0; transform: scale(.3) } 25% { opacity: 1; transform: scale(1.2) } 100% { opacity: 0; transform: translateY(-30px) } }`);

  // ---------- Michael's birthday (he's the boss: the grandest one, 10 s): the premiere of MICHAEL: THE MOVIE.
  // Searchlights sweep the sky, 小M walks up the red carpet through the paparazzi's flashes, the marquee lights chase, the
  // curtains open on the big screen: a film countdown 3-2-1, then the title in gold. A trophy, BOSS OF THE YEAR, comes down
  // in a beam of light; gold confetti, fireworks over the theatre, HAPPY BIRTHDAY MICHAEL.
  const PZ = (x, flip, d) => `<span class="ab mi-pz" style="left:${x}px;top:138px;width:56px;${flip ? "transform:scaleX(-1)" : ""}"><svg viewBox="0 0 46 60" aria-hidden="true"><g fill="#0b0816"><circle cx="18" cy="14" r="8"/><path d="M4 60 C4 36 10 26 18 26 C26 26 32 34 34 44 L40 40 L46 46 L36 56 L32 60 Z"/><rect x="26" y="8" width="16" height="12" rx="2"/><rect x="40" y="10" width="5" height="8" rx="1"/></g><circle cx="34" cy="14" r="3.4" fill="#1c1830" stroke="#3a3458" stroke-width="1"/></svg>${d.map(t => `<i class="ab mi-fl" style="left:${flip ? 4 : 34}px;top:6px;--dl:${t}s"></i>`).join("")}</span>`;
  const POST = (x, y, h) => `<span class="ab mi-post" style="left:${x}px;top:${y}px;width:${h * .28}px;height:${h}px"></span>`;
  const TROPHY = `<svg viewBox="0 0 60 84" aria-hidden="true"><defs><linearGradient id="miG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a4741a"/><stop offset=".35" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#f2c14e"/><stop offset="1" stop-color="#8a5f12"/></linearGradient><linearGradient id="miB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2236"/><stop offset="1" stop-color="#120e1a"/></linearGradient></defs>
    <path d="M14 6 H46 V22 C46 36 38 44 30 44 C22 44 14 36 14 22 Z" fill="url(#miG)" stroke="#6b4a10" stroke-width="1.2"/>
    <path d="M14 10 C4 10 4 26 16 30 M46 10 C56 10 56 26 44 30" fill="none" stroke="url(#miG)" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M27 44 H33 L34 54 H26 Z" fill="url(#miG)" stroke="#6b4a10" stroke-width="1"/><rect x="20" y="54" width="20" height="5" rx="1.5" fill="url(#miG)" stroke="#6b4a10" stroke-width="1"/>
    <rect x="8" y="59" width="44" height="24" rx="2.5" fill="url(#miB)" stroke="#f2c14e" stroke-width="1.2"/>
    <text x="30" y="68.5" text-anchor="middle" font-size="6.2" font-weight="800" fill="#f2c14e" font-family="Georgia, 'Times New Roman', serif" textLength="36" lengthAdjust="spacingAndGlyphs">BOSS OF</text><text x="30" y="77.5" text-anchor="middle" font-size="6.2" font-weight="800" fill="#f2c14e" font-family="Georgia, 'Times New Roman', serif" textLength="36" lengthAdjust="spacingAndGlyphs">THE YEAR</text>
    <path d="M30 12 L32 18 L38 18 L33 22 L35 28 L30 24 L25 28 L27 22 L22 18 L28 18 Z" fill="#fff6d6" opacity=".9"/><path d="M19 10 C19 24 22 34 27 40" fill="none" stroke="#fff" stroke-width="1.6" opacity=".55" stroke-linecap="round"/></svg>`;
  S.michael = id => `${bg("radial-gradient(ellipse 60% 40% at 50% 46%, #3a2350 0, #1c1230 45%, #0a0714 100%)")}
    <i class="ab mi-beam l" style="left:-20px;top:200px"></i><i class="ab mi-beam r" style="left:249px;top:200px"></i>
    ${STARS([[10, 10], [216, 14], [30, 40], [200, 48]])}
    <span class="ab" style="left:14px;top:-6px;width:201px;height:110px;border-radius:4px;background:linear-gradient(#2a1838,#1a0f26);box-shadow:0 0 0 2px #5a3a1a, 0 10px 30px rgba(0,0,0,.6)"></span>
    <span class="ab mi-marq" style="left:40px;top:-2px;width:149px;height:16px"><svg class="mi-mt" viewBox="0 0 149 16" aria-hidden="true"><text x="74.5" y="10.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="7.4" font-weight="800" fill="#ffe9a3" textLength="104" lengthAdjust="spacingAndGlyphs">STUDIO M PREMIERE</text></svg>${[0, 1, 2].map(ph => `<span class="mi-bulbs" style="animation-delay:${ph * .2}s">${Array.from({ length: 22 }, (_, i) => (i % 3 === ph ? `<i style="left:${2 + i * 6.7}px;top:1px"></i>` : "") + ((i + 1) % 3 === ph ? `<i style="left:${2 + i * 6.7}px;top:13px"></i>` : "")).join("")}</span>`).join("")}</span>
    <span class="ab mi-scr" style="left:40px;top:18px;width:149px;height:78px">
      <span class="ab mi-lead"><i class="mi-sweep"></i><i class="mi-x"></i>${["3", "2", "1"].map((n, i) => `<b style="animation-delay:${(4.5 + i * .5).toFixed(1)}s">${n}</b>`).join("")}</span>
      <span class="ab mi-title"><svg viewBox="0 0 149 78" aria-hidden="true"><defs><linearGradient id="miT" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#fff6d0"/><stop offset=".55" stop-color="#f2c14e"/><stop offset=".9" stop-color="#a4741a"/></linearGradient></defs><g font-family="Georgia, 'Times New Roman', serif" text-anchor="middle" font-weight="700"><text x="74.5" y="19" font-size="5.4" fill="#b99a62" textLength="72" lengthAdjust="spacingAndGlyphs">STUDIO M PRESENTS</text><text class="mi-big" x="74.5" y="45" font-size="25" font-weight="900" fill="url(#miT)" textLength="112" lengthAdjust="spacingAndGlyphs">MICHAEL</text><text x="74.5" y="57" font-size="8.6" font-style="italic" fill="#ffe9a3" textLength="66" lengthAdjust="spacingAndGlyphs">THE MOVIE</text><text class="mi-st" x="74.5" y="69" font-size="5.4" fill="#b99a62" textLength="70" lengthAdjust="spacingAndGlyphs">STARRING MICHAEL</text></g></svg><i class="mi-shine"></i></span>
      <i class="ab mi-grain"></i>
    </span>
    <span class="ab mi-cur l" style="left:36px;top:14px;width:79px;height:86px"></span><span class="ab mi-cur r" style="left:114px;top:14px;width:79px;height:86px"></span>
    <span class="ab" style="left:28px;top:96px;width:173px;height:8px;border-radius:2px;background:linear-gradient(#f2c14e,#8a5f12);box-shadow:0 2px 6px rgba(0,0,0,.6)"></span>
    ${gnd(150, "linear-gradient(#120c1c, #0a0712)")}
    <span class="ab" style="left:-60px;top:104px;width:349px;height:110px"><svg viewBox="0 0 349 110" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="miC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a0f1e"/><stop offset="1" stop-color="#c81c34"/></linearGradient></defs><path d="M156 0 H194 L300 110 H50 Z" fill="url(#miC)"/><path d="M156 0 L50 110 M194 0 L300 110" stroke="#f2c14e" stroke-width="2.2"/><path d="M165 0 L110 110 M185 0 L240 110" stroke="#000" stroke-width=".8" opacity=".18"/></svg></span>
    ${POST(80, 120, 26)}${POST(64, 140, 36)}${POST(44, 164, 46)}${POST(142, 120, 26)}${POST(154, 140, 36)}${POST(170, 164, 46)}
    <span class="ab" style="left:0;top:0;width:229px;height:200px"><svg viewBox="0 0 229 200" aria-hidden="true"><path d="M84 124 Q76 136 68 144 M68 146 Q58 160 50 168 M146 124 Q154 136 160 144 M160 146 Q170 160 176 168" fill="none" stroke="#8a0f22" stroke-width="2.6" stroke-linecap="round"/></svg></span>
    ${bm("mi-me")}
    <span class="ab mi-tro" style="left:150px;top:104px;width:40px">${TROPHY}</span><i class="ab mi-tbeam" style="left:136px;top:-10px"></i>
    ${PZ(-14, false, [1.0, 1.7, 2.4, 3.1, 6.2, 7.7])}${PZ(197, true, [1.3, 2.0, 2.8, 6.4, 7.8, 8.4])}
    ${W("WOW!", 22, 110, 6.1, "font-size:16px;--r:-10deg")}${W("BOSS OF THE YEAR", 50, 176, 7.6, "font-size:15px;--d:.65s;--r:-3deg;color:#ffe9a3")}
    ${FL(7.55, "--o:.6;background:#fff3c8")}${FL(6.0, "--o:.35")}
    ${FW(30, 20, "#f2c14e", 8.1)}${FW(200, 14, "#fff", 8.4)}${FW(114, -10, "#ff6a8a", 8.7)}${FW(16, 70, "#ffd166", 9.0)}${FW(214, 60, "#f2c14e", 9.2)}
    ${Array.from({ length: 22 }, (_, i) => `<i class="ab mi-cf" style="left:${(i * 10.7) % 229}px;top:-24px;--dl:${(8.0 + (i % 7) * .12).toFixed(2)}s;--sw:${i % 2 ? 12 : -12}px;background:${["#f2c14e", "#fff3c8", "#e8a33d", "#fff"][i % 4]}"></i>`).join("")}
    ${BAN("HAPPY BIRTHDAY MICHAEL", 8.2)}`;
  CSS.push(`
.c2t-michael .mi-beam { width: 90px; height: 420px; margin-left: -45px; transform-origin: 50% 100%; top: -220px !important; background: linear-gradient(to top, rgba(255,240,200,.55), rgba(255,240,200,0)); clip-path: polygon(40% 100%, 60% 100%, 100% 0, 0 0); filter: blur(2px); mix-blend-mode: screen; z-index: 0 }
.c2t-michael .mi-beam.l { animation: miBeamL 10s ease-in-out both } .c2t-michael .mi-beam.r { animation: miBeamR 10s ease-in-out both }
@keyframes miBeamL { 0% { transform: rotate(-30deg) } 15% { transform: rotate(10deg) } 30% { transform: rotate(-20deg) } 45% { transform: rotate(15deg) } 60%, 75% { transform: rotate(26deg) } 85% { transform: rotate(-10deg) } 100% { transform: rotate(14deg) } }
@keyframes miBeamR { 0% { transform: rotate(30deg) } 15% { transform: rotate(-10deg) } 30% { transform: rotate(20deg) } 45% { transform: rotate(-15deg) } 60%, 75% { transform: rotate(-26deg) } 85% { transform: rotate(10deg) } 100% { transform: rotate(-14deg) } }
.c2t-michael .mi-marq { z-index: 2; border-radius: 3px; background: linear-gradient(#3a1a08, #1a0a04); box-shadow: 0 0 0 1.5px #f2c14e, 0 0 12px rgba(242,193,78,.5) }
.c2t-michael .mi-mt { filter: drop-shadow(0 0 2px #f2c14e) }
.c2t-michael .mi-marq i { position: absolute; width: 2.4px; height: 2.4px; border-radius: 50%; background: #fff6d6; box-shadow: 0 0 3px #ffd166 }
/* the chasing lights: three sets that blink in turn (one animation each, not one per bulb) */
.c2t-michael .mi-bulbs { position: absolute; inset: 0; animation: miBulb .6s steps(1) infinite }
@keyframes miBulb { 50% { opacity: .25 } }
.c2t-michael .mi-scr { overflow: hidden; border-radius: 2px; background: #0b0b0e; box-shadow: inset 0 0 18px rgba(0,0,0,.9), 0 0 0 2px #2a2020; z-index: 1 }
.c2t-michael .mi-lead { inset: 0; opacity: 0; background: radial-gradient(circle, #7a7a7a 0 30%, #4a4a4a 31% 60%, #2a2a2a 61%); animation: miLead 10s linear both }
@keyframes miLead { 0%, 44% { opacity: 0 } 45%, 59% { opacity: 1 } 60%, 100% { opacity: 0 } }
.c2t-michael .mi-sweep { position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; background: conic-gradient(rgba(255,255,255,.35) 0 60deg, transparent 60deg); animation: miSweep .5s linear infinite }
@keyframes miSweep { to { transform: rotate(360deg) } }
.c2t-michael .mi-x { position: absolute; inset: 0; background: linear-gradient(transparent calc(50% - .5px), rgba(0,0,0,.6) 50%, transparent calc(50% + .5px)), linear-gradient(90deg, transparent calc(50% - .5px), rgba(0,0,0,.6) 50%, transparent calc(50% + .5px)) }
.c2t-michael .mi-lead b { position: absolute; inset: 0; display: grid; place-items: center; font: 900 40px/1 Georgia, serif; color: #fff; text-shadow: 0 0 6px #000; opacity: 0; animation: miNum .5s steps(1) none }
@keyframes miNum { 0%, 99% { opacity: 1 } 100% { opacity: 0 } }
.c2t-michael .mi-title { inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; opacity: 0; background: radial-gradient(ellipse at 50% 40%, #1c1410, #050403 75%); animation: miTitle 10s ease-out both }
@keyframes miTitle { 0%, 59% { opacity: 0; transform: scale(1.15) } 63%, 100% { opacity: 1; transform: none } }
.c2t-michael .mi-title svg, .c2t-michael .mi-mt { position: absolute; inset: 0; width: 100%; height: 100% }
.c2t-michael .mi-big { filter: drop-shadow(0 0 3px rgba(242,193,78,.6)) }
.c2t-michael .mi-st { opacity: 0; animation: miSt 10s ease-out both }
@keyframes miSt { 0%, 68% { opacity: 0 } 72%, 100% { opacity: 1 } }
.c2t-michael .mi-shine { position: absolute; top: 0; bottom: 0; left: -40%; width: 30%; background: linear-gradient(100deg, transparent, rgba(255,246,208,.35), transparent); animation: miShine 10s ease-in-out both }
@keyframes miShine { 0%, 64% { transform: translateX(0) } 74%, 100% { transform: translateX(560px) } }
.c2t-michael .mi-grain { inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, rgba(255,255,255,.03) 0 1px, transparent 1px 3px); animation: miGrain .12s steps(2) infinite }
@keyframes miGrain { 50% { transform: translateY(1px); opacity: .6 } }
.c2t-michael .mi-cur { z-index: 2; background: repeating-linear-gradient(90deg, #6a0a18 0 6px, #a3172c 6px 10px, #8a1022 10px 14px); box-shadow: inset 0 -8px 10px rgba(0,0,0,.4), 0 4px 12px rgba(0,0,0,.6) }
.c2t-michael .mi-cur.l { transform-origin: 0 0; animation: miCurL 10s cubic-bezier(.6,0,.3,1) both } .c2t-michael .mi-cur.r { transform-origin: 100% 0; animation: miCurR 10s cubic-bezier(.6,0,.3,1) both }
@keyframes miCurL { 0%, 34% { transform: none } 44%, 100% { transform: scaleX(.14) } }
@keyframes miCurR { 0%, 34% { transform: none } 44%, 100% { transform: scaleX(.14) } }
.c2t-michael .mi-post { z-index: 3; border-radius: 40% 40% 2px 2px / 12% 12% 2px 2px; background: linear-gradient(90deg, #8a5f12, #ffe9a3 40%, #c99a2e 60%, #6b4a10); box-shadow: 0 2px 3px rgba(0,0,0,.5) }
.c2t-michael .mi-me { z-index: 4; animation: miMe 10s ease-in-out both }
@keyframes miMe { 0%, 10% { transform: none } 12% { transform: translateY(-6px) scale(.95) rotate(-4deg) } 14% { transform: translateY(-6px) scale(.91) } 16% { transform: translateY(-12px) scale(.86) rotate(4deg) } 18% { transform: translateY(-12px) scale(.82) } 20% { transform: translateY(-18px) scale(.77) rotate(-4deg) } 22% { transform: translateY(-18px) scale(.73) }
  25%, 30% { transform: translateY(-20px) scale(.7) } 31.5% { transform: translateY(-20px) scale(.7) rotate(-8deg) } 33%, 58% { transform: translateY(-20px) scale(.7) } 60% { transform: translateY(-24px) scale(.7) } 62%, 74% { transform: translateY(-20px) scale(.7) }
  77% { transform: translate(-8px, -34px) scale(.74) } 80% { transform: translate(-8px, -18px) scale(.76, .64) } 83%, 100% { transform: translate(-8px, -20px) scale(.7) } }
.c2t-michael .mi-tro { z-index: 5; opacity: 0; filter: drop-shadow(0 0 8px rgba(255,214,102,.8)); animation: miTro 10s cubic-bezier(.2,.8,.3,1) both }
@keyframes miTro { 0%, 70% { opacity: 0; transform: translateY(-150px) rotate(-10deg) } 71% { opacity: 1 } 76% { opacity: 1; transform: translateY(6px) rotate(4deg) } 78% { transform: translateY(-3px) } 80%, 100% { opacity: 1; transform: none } }
.c2t-michael .mi-tbeam { width: 68px; height: 176px; z-index: 4; clip-path: polygon(38% 0, 62% 0, 100% 100%, 0 100%); background: linear-gradient(rgba(255,240,190,0), rgba(255,240,190,.55) 70%, rgba(255,240,190,.2)); filter: blur(1.5px); mix-blend-mode: screen; opacity: 0; animation: miTbeam 10s ease-out both }
@keyframes miTbeam { 0%, 68% { opacity: 0 } 72%, 78% { opacity: 1 } 88%, 100% { opacity: 0 } }
.c2t-michael .mi-pz { z-index: 6 }
.c2t-michael .mi-fl { width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; opacity: 0; background: radial-gradient(circle, #fff 0 20%, rgba(255,255,255,.6) 35%, transparent 70%); animation: miFl .35s ease-out var(--dl) both }
.c2t-michael .mi-fl::after { content: ""; position: absolute; left: -16px; right: -16px; top: 8px; height: 2px; background: linear-gradient(90deg, transparent, #fff, transparent) }
@keyframes miFl { 0% { opacity: 0; transform: scale(.3) } 20% { opacity: 1; transform: scale(1.6) } 100% { opacity: 0; transform: scale(2.2) } }
.c2t-michael .mi-cf { z-index: 7; width: 5px; height: 8px; border-radius: 1px; opacity: 0; animation: miCf 2.6s cubic-bezier(.3,.1,.6,1) var(--dl) both }
@keyframes miCf { 0% { opacity: 0; transform: none } 5% { opacity: 1 } 50% { transform: translate(var(--sw), 120px) rotate(300deg) rotateY(180deg) } 100% { opacity: 1; transform: translate(calc(var(--sw) * -1), 250px) rotate(620deg) rotateY(360deg) } }
.c2t-michael .ban { top: 178px }
`);

  // ---------- birthdays: the Backup page's 12 birthday gags, each grown into an 8 s story (same props), and birthday-on-a-festival
  const ROOM = `${bg("linear-gradient(#2a1a33 300px,#3d2548 430px,#4a2c4a 500px)")}<span class="ab" style="left:0;top:-2px;width:229px">${P.BUNT}</span>${gnd(180, "#24162a")}`;
  const SKY = `${bg("linear-gradient(#4fa3e0 300px,#9fd0f2 440px,#d8eef8 500px)")}<i class="ab mk-cl" style="left:10px;top:30px"></i><i class="ab mk-cl b" style="left:140px;top:70px"></i>`;
  const bm = (cls, hold = "", extra = "") => `<div class="c2m m ${cls}">${camHH("party", hold)}${extra}</div>`;
  const BD = "HAPPY BIRTHDAY";
  const CAKE = (cls, st) => `<span class="ab ${cls}" style="${st}"><svg viewBox="0 -6 112 72" aria-hidden="true"><rect x="4" y="32" width="104" height="34" rx="4" fill="#fff" stroke="#141414" stroke-width="1.5"/><path d="M4 36 Q4 32 8 32 H104 Q108 32 108 36 Q100 42 92 36 Q84 42 76 36 Q68 42 60 36 Q52 42 44 36 Q36 42 28 36 Q20 42 12 36 Q8 40 4 36 Z" fill="#f48020" stroke="#141414" stroke-width="1.2"/><rect x="22" y="14" width="68" height="20" rx="4" fill="#fff" stroke="#141414" stroke-width="1.5"/><path d="M22 18 Q22 14 26 14 H86 Q90 14 90 18 Q84 23 78 18 Q72 23 66 18 Q60 23 54 18 Q48 23 42 18 Q36 23 30 18 Q26 21 22 18 Z" fill="#f48020" stroke="#141414" stroke-width="1.2"/><rect x="38" y="4" width="4" height="10" rx="1" fill="#fff" stroke="#141414" stroke-width="1"/><rect x="54" y="4" width="4" height="10" rx="1" fill="#fff" stroke="#141414" stroke-width="1"/><rect x="70" y="4" width="4" height="10" rx="1" fill="#fff" stroke="#141414" stroke-width="1"/><g class="flm"><path d="M40 -4 C37 0 37 2.5 40 4 C43 2.5 43 0 40 -4 Z M56 -4 C53 0 53 2.5 56 4 C59 2.5 59 0 56 -4 Z M72 -4 C69 0 69 2.5 72 4 C75 2.5 75 0 72 -4 Z" fill="#f48020"/></g></svg></span>`;
  CSS.push(`
.c2t .flm { transform-box: fill-box; transform-origin: 50% 100% }
.c2t .bdc { z-index: 3 }
`);

  // 01 the little plane: it sputters, dips, he pats it, it loops the loop, the banner flies.
  S.bd01 = () => `${SKY}${gnd(186, "#6aa860")}
    <div class="ab b1g" style="left:8px;top:0;width:229px;height:200px">
      <div class="ab" style="left:-6px;top:161px;width:50px;height:20px;background:#f48020;border:1.5px solid #141414;border-radius:2px;display:grid;place-items:center;white-space:nowrap;font-size:6.4px;font-weight:800;color:#141414;letter-spacing:.05em">HAPPY B-DAY</div><div class="ab" style="left:44px;top:170px;width:6px;height:2px;background:#a3a3a3"></div>
      ${bm("b1-me", "", D.bang("b1-bang"))}
      <span class="ab" style="left:40px;top:156px;width:150px"><svg viewBox="0 0 150 40" aria-hidden="true"><path d="M6 6 L22 20 L6 26 Z" fill="#f48020" stroke="#141414" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="76" cy="25" rx="64" ry="11" fill="#fff" stroke="#141414" stroke-width="1.5"/><path d="M60 27 L94 27 L80 39 L56 39 Z" fill="#f48020" stroke="#141414" stroke-width="1.5" stroke-linejoin="round"/><circle cx="112" cy="23" r="3" fill="#262626"/><circle cx="122" cy="23" r="3" fill="#262626"/><rect class="b1-prop" x="140" y="11" width="4" height="28" rx="2" fill="#a3a3a3"/></svg></span>
      ${[0, 1, 2].map(i => `<i class="ab b1-puff" style="left:196px;top:166px;animation-delay:${(2.5 + i * .35).toFixed(2)}s"></i>`).join("")}
    </div>
    ${W("putt putt", 150, 120, 2.5, "font-size:11px;--d:1.2s")}${W("WHEEE!", 80, 30, 4.6, "font-size:18px")}
    ${SP(114, 90, 5.9, 14, 60)}${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b1g { transform-origin: 114px 150px; animation: b1g 8s ease-in-out both }
@keyframes b1g { 0%, 12% { transform: translateY(-50px) } 20% { transform: translateY(-58px) } 28% { transform: translateY(-48px) } 32% { transform: translateY(-50px) }
  36% { transform: translate(6px, -36px) rotate(10deg) } 42% { transform: translate(10px, -20px) rotate(16deg) } 46%, 50% { transform: translate(8px, -24px) rotate(8deg) } 54% { transform: translateY(-46px) }
  58% { transform: translateY(-80px) rotate(-120deg) } 63% { transform: translateY(-96px) rotate(-240deg) } 68% { transform: translateY(-60px) rotate(-360deg) } 72%, 100% { transform: translateY(-50px) rotate(-360deg) } }
.c2t .b1-prop { transform-box: fill-box; transform-origin: center; animation: b1p .1s linear infinite }
@keyframes b1p { 50% { transform: scaleY(.2) } }
.c2t .b1-puff { width: 14px; height: 14px; border-radius: 50%; background: #666; opacity: 0; animation: b1puff .9s ease-out both }
@keyframes b1puff { 0% { opacity: 0; transform: scale(.4) } 5% { opacity: .9 } 100% { opacity: 0; transform: translate(30px, -10px) scale(2) } }
.c2t .b1-me { animation: b1me 8s ease-in-out both }
@keyframes b1me { 0%, 44% { transform: none } 46% { transform: translateY(-4px) rotate(10deg) } 48% { transform: rotate(-4deg) } 50% { transform: translateY(-4px) rotate(10deg) } 52%, 100% { transform: none } }
`);
  dcRule("b1-bang", 36, 46);

  // 02 surfing: cruising, a huge wave rises behind him, WIPEOUT, he shoots out of the water — POP!
  S.bd02 = () => `${bg("linear-gradient(#5fb2e6 300px,#a6daf4 440px,#e2f4fa 500px)")}
    <i class="ab b2-big" style="left:-40px;top:212px"></i>
    <div class="ab b2g" style="left:0;top:0;width:229px;height:200px">
      <span class="ab" style="left:72px;top:174px;width:86px"><svg viewBox="0 0 86 14" aria-hidden="true"><path d="M2 8 Q10 2 43 2 Q76 2 84 8 Q76 13 43 13 Q10 13 2 8 Z" fill="#f48020" stroke="#141414" stroke-width="1.5"/><path d="M12 8 H74" stroke="#fff" stroke-width="2"/></svg></span>
      ${bm("b2-me", "", D.bang("b2-bang"))}
    </div>
    <i class="ab b2-sea" style="left:-400px;top:184px"></i>
    <i class="ab b2-spl" style="left:114px;top:166px"></i>
    ${W("WIPEOUT!", 40, 70, 4.1, "font-size:20px")}${W("POP!", 120, 40, 5.0, "font-size:24px;--r:8deg")}${SP(114, 120, 5.0, 14, 60, ["#fff", "#f48020", "#cfe8ff"])}
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b2-sea { width: 1029px; height: 330px; background: linear-gradient(#2f7fb0, #1e5a86 60px); border-top: 3px solid #cfe8ff; z-index: 3; animation: b2sea 1.6s ease-in-out infinite alternate }
@keyframes b2sea { to { transform: translate(-20px, 4px) } }
.c2t .b2g { transform: translateY(-6px); animation: b2g 8s ease-in-out both }
@keyframes b2g { 0%, 12% { transform: none } 18% { transform: translate(-8px, -4px) rotate(-3deg) } 24% { transform: translate(8px, 2px) rotate(3deg) } 30% { transform: translate(-6px, -3px) rotate(-2deg) } 36%, 44% { transform: none } 48% { transform: translate(10px, -30px) rotate(20deg) }
  52%, 61% { transform: translate(20px, 70px) rotate(60deg) } 66% { transform: translate(0, -60px) rotate(-10deg) } 72% { transform: none } 75% { transform: translateY(4px) scale(1.04, .96) } 78%, 100% { transform: none } }
.c2t .b2-big { width: 310px; height: 140px; border-radius: 60% 60% 0 0 / 100% 100% 0 0; background: linear-gradient(#3a8fc4, #2f7fb0); border-top: 6px solid #fff; z-index: 2; animation: b2big 8s ease-in both }
@keyframes b2big { 0%, 34% { transform: none } 46% { transform: translateY(-130px) } 52% { transform: translate(40px, -100px) skewX(-20deg) } 60%, 100% { transform: translateY(0) } }
.c2t .b2-spl { width: 0; height: 0; z-index: 4 }
.c2t .b2-spl::before, .c2t .b2-spl::after { content: ""; position: absolute; left: -40px; top: -40px; width: 80px; height: 80px; border-radius: 50%; border: 4px solid #fff; opacity: 0; animation: b2spl 1s ease-out 4.1s both }
.c2t .b2-spl::after { animation-delay: 4.3s }
@keyframes b2spl { 0% { opacity: 0; transform: scale(.2) } 5% { opacity: 1 } 100% { opacity: 0; transform: scale(1.8, .7) } }
.c2t .b2-me { animation: b2me 8s ease-in-out both }
@keyframes b2me { 0%, 40% { transform: none } 43% { transform: rotate(-12deg) } 46%, 100% { transform: none } }
`);
  dcRule("b2-bang", 41, 50);

  // 03 the portrait: 3-2-1 FLASH — ACHOO, a ruined photo. Again, with the cake: CLICK, perfect.
  S.bd03 = () => `${ROOM}
    <span class="ab" style="left:12px;top:6px;width:26px"><svg viewBox="0 0 26 22" aria-hidden="true"><path d="M2 20 L13 3 L24 20" fill="none" stroke="#a3a3a3" stroke-width="1.5"/><circle cx="13" cy="3" r="2.5" fill="#a3a3a3"/></svg></span>
    <div class="ab" style="left:52px;top:60px;width:124px;height:126px;box-sizing:border-box;border:6px solid #fff;border-radius:2px;background:#262626;box-shadow:inset 0 0 0 2px #f48020"></div>
    ${bm("b3-me", "cake", D.sweat("b3-sw"))}
    <span class="ab b3-cam" style="left:186px;top:120px;width:36px"><svg viewBox="0 0 36 64" aria-hidden="true"><path d="M18 30 L6 64 M18 30 L30 64 M18 30 V64" stroke="#a3a3a3" stroke-width="2"/><rect x="2" y="6" width="32" height="24" rx="3" fill="#262626" stroke="#141414" stroke-width="1.5"/><circle cx="18" cy="18" r="7" fill="#3d5afe" stroke="#fff" stroke-width="1.5"/><rect x="22" y="2" width="8" height="5" fill="#fff"/></svg></span>
    ${["3", "2", "1"].map((n, i) => W(n, 196, 92, 1.0 + i * .45, "font-size:14px;--d:.4s")).join("")}
    ${FL(2.4, "--o:.95")}${W("ACHOO!", 60, 44, 2.45, "font-size:20px;--r:-8deg")}
    ${W("again…", 160, 92, 3.4, "font-size:12px")}${["3", "2", "1"].map((n, i) => W(n, 196, 92, 3.9 + i * .4, "font-size:14px;--d:.4s")).join("")}
    ${FL(5.2, "--o:.95")}${W("CLICK!", 150, 70, 5.25, "font-size:18px;--r:6deg")}${SP(114, 90, 5.3, 12, 60)}
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b3-me { animation: b3me 8s ease-in-out both }
@keyframes b3me { 0%, 12% { transform: none } 15%, 27% { transform: scale(1.04) translateY(-2px) } 29% { transform: translate(-6px, 6px) rotate(-14deg) scale(1.1, .9) } 31% { transform: translate(4px, -10px) rotate(10deg) } 35%, 46% { transform: rotate(-4deg) }
  50%, 64% { transform: translateY(-6px) scale(1.05) } 66% { transform: translateY(-14px) } 70%, 100% { transform: none } }
`);
  dcRule("b3-sw", 32, 46);

  // 04 the hot-air balloon: up he goes; a bird lands on top and pecks… he flaps it away; confetti rains down on you.
  S.bd04 = () => `${SKY}
    <div class="ab b4g" style="left:0;top:0;width:229px;height:200px">
      <span class="ab" style="left:64px;top:-2px;width:100px"><svg viewBox="0 0 100 76" aria-hidden="true"><path d="M50 74 C16 56 4 30 10 18 C18 2 82 2 90 18 C96 30 84 56 50 74 Z" fill="#f48020" stroke="#141414" stroke-width="1.5"/><path d="M50 4 C38 20 38 54 50 74 C62 54 62 20 50 4 Z" fill="#fff" stroke="#141414" stroke-width="1"/></svg></span>
      <span class="ab" style="left:0;top:0;width:229px"><svg viewBox="0 0 229 200" aria-hidden="true"><path d="M96 66 L80 160 M132 66 L148 160" stroke="#a3a3a3" stroke-width="1.5"/></svg></span>
      ${bm("b4-me", "", D.bang("b4-bang"))}
      <div class="ab" style="left:76px;top:156px;width:76px;height:28px;box-sizing:border-box;background:#f48020;border:2px solid #141414;border-radius:3px 3px 8px 8px;background-image:repeating-linear-gradient(90deg,transparent 0 10px,rgba(20,20,20,.35) 10px 12px)"></div>
      <span class="ab b4-bird" style="left:104px;top:-30px;width:20px"><svg viewBox="0 0 20 14" aria-hidden="true"><ellipse cx="10" cy="9" rx="7" ry="5" fill="#fff" stroke="#141414" stroke-width="1"/><path d="M16 8 L20 7 L16 10 Z" fill="#f48020"/><circle cx="13" cy="7" r="1" fill="#141414"/><path class="b4-wing" d="M6 8 Q2 2 9 4 Z" fill="#ddd" stroke="#141414" stroke-width=".8"/></svg></span>
    </div>
    ${W("peck peck", 130, 10, 3.6, "font-size:11px;--d:1s")}${W("SHOO!", 30, 60, 4.5, "font-size:18px")}
    ${[20, 60, 100, 140, 180, 210].map((x, i) => `<span class="ab b4-cf" style="left:${x}px;top:-20px;background:${i % 2 ? "#fff" : "#f48020"};animation-delay:${(5.4 + i * .12).toFixed(2)}s"></span>`).join("")}
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b4g { animation: b4g 8s ease-out both }
@keyframes b4g { 0%, 12% { transform: translateY(20px) } 40% { transform: translateY(0) } 50% { transform: translateY(-4px) } 60%, 100% { transform: translateY(0) } }
.c2t .b4-bird { opacity: 0; animation: b4bird 8s ease-in-out both }
@keyframes b4bird { 0%, 36% { opacity: 0; transform: translate(80px, -40px) } 40% { opacity: 1; transform: translate(0, 28px) } 44% { transform: translate(0, 28px) rotate(20deg) } 46% { transform: translate(0, 28px) } 48% { transform: translate(0, 28px) rotate(20deg) } 50%, 56% { transform: translate(0, 28px) }
  62% { opacity: 1; transform: translate(-120px, -60px) } 63%, 100% { opacity: 0; transform: translate(-130px, -70px) } }
.c2t .b4-wing { transform-box: fill-box; transform-origin: 100% 100%; animation: b4w .15s linear infinite alternate }
@keyframes b4w { to { transform: rotate(-40deg) } }
.c2t .b4-me { animation: b4me 8s ease-in-out both }
@keyframes b4me { 0%, 44% { transform: none } 46% { transform: rotate(-8deg) } 56% { transform: translateY(-8px) rotate(8deg) } 58% { transform: translateY(-8px) rotate(-8deg) } 60% { transform: translateY(-8px) rotate(8deg) } 62%, 66% { transform: none } 70% { transform: translateY(-8px) } 74%, 100% { transform: none } }
.c2t .b4-cf { width: 6px; height: 4px; border-radius: 1px; opacity: 0; animation: b4cf 2.2s linear both }
@keyframes b4cf { 0% { opacity: 0; transform: none } 2% { opacity: 1 } 100% { opacity: 1; transform: translate(10px, 240px) rotate(720deg) } }
`);
  dcRule("b4-bang", 46, 62);

  // 05 the bike: wobble, a wheelie, BUMP — he flies off the seat… and lands right back on it, cake safe.
  S.bd05 = () => `${ROOM}<i class="ab b5-road" style="left:-400px;top:184px"></i>
    <div class="ab b5g" style="left:0;top:0;width:229px;height:200px">
      ${bm("b5-me", "cake", D.bang("b5-bang"))}
      <span class="ab" style="left:50px;top:168px;width:130px"><svg viewBox="0 0 130 46" aria-hidden="true"><g class="b5w"><circle cx="22" cy="30" r="14" fill="none" stroke="#fff" stroke-width="3"/><path d="M22 16 V44 M8 30 H36" stroke="#fff" stroke-width="1.2" opacity=".6"/></g><g class="b5w"><circle cx="108" cy="30" r="14" fill="none" stroke="#fff" stroke-width="3"/><path d="M108 16 V44 M94 30 H122" stroke="#fff" stroke-width="1.2" opacity=".6"/></g><path d="M22 30 L50 14 L80 30 L108 30 L102 6 L112 4" fill="none" stroke="#f48020" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    </div>
    <i class="ab b5-bump" style="left:150px;top:180px"></i>
    ${W("wobble", 30, 70, 1.8, "font-size:12px;--d:1.2s")}${W("BUMP!", 120, 120, 4.4, "font-size:18px")}${W("PHEW", 140, 60, 5.4, "font-size:14px")}
    ${SP(114, 100, 5.5, 12, 60)}${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b5-road { width: 1029px; height: 4px; background: repeating-linear-gradient(90deg, #fff 0 20px, transparent 20px 40px); opacity: .5; animation: b5road .5s linear infinite }
@keyframes b5road { to { transform: translateX(-40px) } }
.c2t .b5w { transform-box: fill-box; transform-origin: center; animation: b5w .4s linear infinite }
@keyframes b5w { to { transform: rotate(360deg) } }
.c2t .b5g { transform-origin: 72px 198px; animation: b5g 8s ease-in-out both }
@keyframes b5g { 0%, 14% { transform: none } 20% { transform: rotate(-4deg) } 25% { transform: rotate(4deg) } 30% { transform: rotate(-3deg) } 34%, 38% { transform: none } 44%, 50% { transform: rotate(-18deg) } 54%, 100% { transform: none } }
.c2t .b5-bump { width: 20px; height: 6px; border-radius: 6px 6px 0 0; background: #8a6436; animation: b5bump 8s linear both }
@keyframes b5bump { 0%, 40% { transform: translateX(120px) } 56%, 100% { transform: translateX(-220px) } }
.c2t .b5-me { animation: b5me 8s ease-in-out both }
@keyframes b5me { 0%, 54% { transform: none } 58% { transform: translateY(-70px) rotate(-30deg) } 62% { transform: translateY(-80px) rotate(-200deg) } 66% { transform: translateY(-30px) rotate(-360deg) } 68% { transform: translateY(4px) rotate(-360deg) scale(1.08, .92) } 72%, 100% { transform: rotate(-360deg) } }
`);
  dcRule("b5-bang", 55, 62);

  // 06 the present: he hops into the box, the lid shuts, the box wiggles… POP, out he springs. SURPRISE!
  S.bd06 = () => `${ROOM}
    ${bm("b6-me")}
    <div class="ab" style="left:58px;top:118px;width:112px;height:82px;box-sizing:border-box;background:#fff;border:2px solid #141414;border-bottom:0;z-index:3"><div class="ab" style="left:48px;top:0;width:14px;height:82px;background:#f48020"></div></div>
    <div class="ab b6-lid" style="left:52px;top:104px;width:124px;height:16px;box-sizing:border-box;background:#fff;border:2px solid #141414;border-radius:3px;z-index:4"><div class="ab" style="left:53px;top:0;width:14px;height:12px;background:#f48020"></div><span class="ab" style="left:42px;top:-14px;width:36px"><svg viewBox="0 0 36 16" aria-hidden="true"><path d="M18 14 C10 2 2 4 4 10 C6 14 14 14 18 14 C22 14 30 14 32 10 C34 4 26 2 18 14 Z" fill="#f48020" stroke="#141414" stroke-width="1.2"/></svg></span></div>
    ${W("knock knock?", 150, 110, 2.6, "font-size:11px;--d:1.4s")}${W("SURPRISE!", 50, 34, 4.6, "font-size:22px;--d:1.2s")}${SP(114, 120, 4.5, 16, 80)}
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b6-me { animation: b6me 8s ease-in-out both }
@keyframes b6me { 0%, 12% { transform: none } 16% { transform: translate(0, -60px) } 20%, 54% { transform: translateY(16px) scale(.74) } 58% { transform: translateY(-120px) rotate(-10deg) scale(1.08) } 63% { transform: translateY(-70px) rotate(6deg) } 67%, 100% { transform: translateY(-66px) } }
.c2t .b6-lid { transform-origin: 50% 100%; animation: b6lid 8s ease-in-out both }
@keyframes b6lid { 0%, 12% { transform: translateY(-120px) rotate(-30deg); opacity: 0 } 18% { opacity: 1 } 21%, 30% { transform: none } 32% { transform: translateY(-6px) rotate(4deg) } 34% { transform: none } 40% { transform: translateY(-8px) rotate(-5deg) } 42%, 46% { transform: none } 48% { transform: translateY(-10px) rotate(6deg) } 50%, 54% { transform: none }
  58% { transform: translate(60px, -120px) rotate(160deg) } 66%, 100% { opacity: 0; transform: translate(120px, -200px) rotate(300deg) } }
`);

  // 07 three balloons lift him up. POP — he drops. POP — he drops more. The last one sets him down softly, cake and all.
  S.bd07 = () => `${SKY}${gnd(186, "#6aa860")}
    <div class="ab b7g" style="left:0;top:0;width:229px;height:200px">
      <span class="ab" style="left:0;top:0;width:229px"><svg viewBox="0 0 229 200" aria-hidden="true"><path class="b7a" d="M96 36 Q104 70 114 98" fill="none" stroke="#a3a3a3" stroke-width="1.2"/><path d="M116 28 Q112 64 114 98" fill="none" stroke="#a3a3a3" stroke-width="1.2"/><path class="b7b" d="M134 40 Q124 70 114 98" fill="none" stroke="#a3a3a3" stroke-width="1.2"/><ellipse class="b7a" cx="96" cy="20" rx="14" ry="17" fill="#f48020" stroke="#141414" stroke-width="1.5"/><ellipse class="b7b" cx="134" cy="24" rx="14" ry="17" fill="#f48020" stroke="#141414" stroke-width="1.5"/><ellipse cx="116" cy="12" rx="14" ry="17" fill="#fff" stroke="#141414" stroke-width="1.5"/></svg></span>
      ${bm("b7-me", "cake", D.bang("b7-bang"))}
    </div>
    ${W("POP!", 70, 0, 3.4, "font-size:16px")}${W("POP!", 140, 6, 4.4, "font-size:16px")}${SP(96, 30, 3.4, 8, 30)}${SP(134, 34, 4.4, 8, 30)}
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b7g { animation: b7g 8s ease-in-out both }
@keyframes b7g { 0%, 12% { transform: none } 38%, 42% { transform: translateY(-70px) } 46% { transform: translateY(-40px) } 48%, 54% { transform: translateY(-46px) } 58% { transform: translateY(-14px) } 60%, 62% { transform: translateY(-20px) } 74% { transform: translateY(0) } 76% { transform: translateY(3px) } 78%, 100% { transform: none } }
.c2t .b7a { animation: b7pop 8s step-end both } .c2t .b7b { animation: b7pop2 8s step-end both }
@keyframes b7pop { 0%, 42% { opacity: 1 } 43%, 100% { opacity: 0 } }
@keyframes b7pop2 { 0%, 54% { opacity: 1 } 55%, 100% { opacity: 0 } }
.c2t .b7-me { animation: b7me 8s ease-in-out both }
@keyframes b7me { 0%, 42% { transform: none } 44% { transform: rotate(-12deg) } 48% { transform: rotate(8deg) } 52% { transform: none } 56% { transform: rotate(12deg) } 60% { transform: rotate(-8deg) } 64%, 100% { transform: none } }
`);
  dcRule("b7-bang", 43, 62);

  // 08 the parachute: he falls… pulls the cord: nothing. Falls faster. It opens with a jerk; he floats down — and it drapes over him.
  S.bd08 = () => `${SKY}${gnd(186, "#6aa860")}
    <div class="ab b8g" style="left:0;top:0;width:229px;height:200px">
      <span class="ab b8-can" style="left:54px;top:0;width:120px"><svg viewBox="54 4 120 100" aria-hidden="true"><path d="M56 40 L96 104 M172 40 L132 104 M114 40 L114 96" stroke="#a3a3a3" stroke-width="1.2"/><path d="M54 40 C54 4 174 4 174 40 Q159 32 144 40 Q129 32 114 40 Q99 32 84 40 Q69 32 54 40 Z" fill="#f48020" stroke="#141414" stroke-width="1.5" stroke-linejoin="round"/><path d="M99 37 C99 12 129 12 129 37 Q114 30 99 37 Z" fill="#fff" stroke="#141414" stroke-width="1"/></svg></span>
      ${bm("b8-me", "", D.bang("b8-bang") + D.q("b8-q"))}
    </div>
    ${W("tug", 150, 90, 2.4, "font-size:12px;--d:.6s")}${W("tug!", 156, 100, 2.9, "font-size:14px;--d:.6s")}${W("FWOOMP", 40, 20, 3.4, "font-size:18px")}
    ${SP(114, 150, 6.6, 12, 50)}${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b8g { animation: b8g 8s cubic-bezier(.4,0,.6,1) both }
@keyframes b8g { 0%, 13% { transform: translateY(-60px) } 28% { transform: translateY(-40px) } 40% { transform: translateY(-10px) } 43% { transform: translateY(-34px) } 46% { transform: translateY(-26px) } 74% { transform: translateY(0) } 100% { transform: none } }
.c2t .b8-can { transform-origin: 50% 100%; animation: b8can 8s ease-out both }
@keyframes b8can { 0%, 41% { transform: translateY(50px) scale(.15, .3); opacity: 0 } 42% { opacity: 1 } 46% { transform: scale(1.1, .9) } 48%, 74% { transform: none } 80% { transform: translateY(64px) scale(1, .6) } 86% { transform: translateY(70px) scale(.9, .5) } 90%, 100% { transform: translate(40px, 70px) scale(.8, .4) rotate(20deg); opacity: 1 } }
.c2t .b8-me { animation: b8me 8s ease-in-out both }
@keyframes b8me { 0%, 14% { transform: none } 18% { transform: rotate(10deg) } 24% { transform: rotate(-10deg) } 28% { transform: rotate(12deg) } 32% { transform: translateY(-4px) } 34% { transform: rotate(-12deg) } 38% { transform: rotate(14deg) } 42% { transform: translateY(8px) scale(1.06, .9) } 46%, 74% { transform: none } 76% { transform: scale(1.06, .94) } 80%, 86% { transform: none } 90% { transform: translateY(-12px) } 94%, 100% { transform: none } }
`);
  dcRule("b8-q", 15, 28); dcRule("b8-bang", 30, 42);

  // 09 the rocket: 3-2-1… pfft. He kicks it. BLAST OFF — gone. Fireworks. He comes back down holding the cake.
  S.bd09 = () => `${bg("linear-gradient(#0a0f2a 300px,#1b2350 440px,#2a2c5a 500px)")}${STARS([[20, 20], [70, 40], [120, 8], [180, 30], [200, 70]])}${gnd(186, "#141a33")}
    <div class="ab b9g" style="left:0;top:0;width:229px;height:200px">
      ${bm("b9-me", "", D.q("b9-q"))}
      <span class="ab" style="left:30px;top:158px;width:160px"><svg viewBox="0 0 160 36" aria-hidden="true"><path class="b9-fl" d="M30 10 C16 11 4 16 0 18 C4 20 16 25 30 26 Z" fill="#f48020"/><path class="b9-fl" d="M30 13 C22 14 14 17 12 18 C14 19 22 22 30 23 Z" fill="#fff"/><path d="M40 6 L28 0 L52 6 Z M40 30 L28 36 L52 30 Z" fill="#f48020" stroke="#141414" stroke-width="1.2" stroke-linejoin="round"/><path d="M30 6 H128 C144 6 156 14 158 18 C156 22 144 30 128 30 H30 Z" fill="#fff" stroke="#141414" stroke-width="1.5" stroke-linejoin="round"/><path d="M128 6 C144 6 156 14 158 18 C156 22 144 30 128 30 Z" fill="#f48020" stroke="#141414" stroke-width="1.5" stroke-linejoin="round"/><circle cx="112" cy="18" r="5" fill="#262626" stroke="#141414" stroke-width="1.2"/></svg></span>
    </div>
    ${["3", "2", "1"].map((n, i) => `<span class="ab c2-count" style="left:64px;top:16px;--dl:${(1.0 + i * .6).toFixed(1)}s">${n}</span>`).join("")}
    ${W("pfft", 20, 150, 2.9, "font-size:12px;--d:.6s")}${W("BLAST OFF!", 40, 100, 3.7, "font-size:20px")}
    ${FW(40, 30, "#f48020", 4.4)}${FW(180, 26, "#fff", 4.6)}${FW(110, 8, "#ffd166", 4.8)}${FW(60, 70, "#3d5afe", 5.0)}
    <div class="c2m m b9-cake" style="left:64px;top:-160px">${camHH("party", "cake")}</div>
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b9g { animation: b9g 8s ease-in both }
@keyframes b9g { 0%, 38% { transform: none } 40% { transform: translateY(4px) } 42% { transform: translate(-2px, 2px) } 44% { transform: translate(2px, 4px) } 46% { transform: translateY(-30px) rotate(-30deg) } 52%, 100% { transform: translate(120px, -400px) rotate(-30deg) } }
.c2t .b9-fl { transform-box: fill-box; transform-origin: 100% 50%; opacity: 0; animation: b9fl 8s linear both }
@keyframes b9fl { 0%, 35% { opacity: 0 } 36% { opacity: .6; transform: scaleX(.3) } 38% { opacity: 0 } 45%, 100% { opacity: 1; transform: scaleX(1.6) } }
.c2t .b9-me { animation: b9me 8s ease-in-out both }
@keyframes b9me { 0%, 37% { transform: none } 39% { transform: rotate(-10deg) } 41% { transform: rotate(14deg) translateY(-6px) } 43%, 100% { transform: none } }
.c2t .b9-cake { opacity: 0; animation: b9cake 8s cubic-bezier(.5,0,.8,.6) both }
@keyframes b9cake { 0%, 64% { opacity: 0; transform: none } 65% { opacity: 1 } 74% { transform: translateY(240px) } 77% { transform: translateY(240px) scale(1.1, .88) } 81%, 100% { opacity: 1; transform: translateY(244px) } }
`);
  dcRule("b9-q", 36, 42);

  // 10 the skateboard: a kickflip — he lands wobbly. A 360 — NAILED IT.
  S.bd10 = () => `${ROOM}
    <div class="ab b10g" style="left:0;top:0;width:229px;height:200px">
      ${bm("b10-me", "", D.sweat("b10-sw"))}
      <span class="ab b10-bd" style="left:60px;top:176px;width:108px"><svg viewBox="0 0 108 20" aria-hidden="true"><path d="M4 4 H104 Q108 4 106 8 Q104 11 98 11 H10 Q4 11 2 8 Q0 4 4 4 Z" fill="#f48020" stroke="#141414" stroke-width="1.5"/><circle cx="24" cy="15" r="4" fill="#fff" stroke="#141414" stroke-width="1.2"/><circle cx="84" cy="15" r="4" fill="#fff" stroke="#141414" stroke-width="1.2"/></svg></span>
    </div>
    ${W("NAILED IT!", 40, 40, 5.0, "font-size:20px;--d:1.2s")}${SP(114, 120, 5.0, 14, 60)}
    ${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b10g { animation: b10g 8s ease-in-out both }
@keyframes b10g { 0%, 12% { transform: none } 20% { transform: translateX(-30px) } 30% { transform: translateX(30px) } 36%, 100% { transform: none } }
.c2t .b10-bd { transform-origin: 50% 50%; animation: b10bd 8s ease-in-out both }
@keyframes b10bd { 0%, 36% { transform: none } 39% { transform: translateY(-40px) rotateX(0) } 42% { transform: translateY(-50px) scaleY(-1) rotate(10deg) } 45% { transform: translateY(-20px) } 47%, 55% { transform: none } 58% { transform: translateY(-60px) rotate(-20deg) } 64% { transform: translateY(-40px) rotate(-340deg) } 67%, 100% { transform: rotate(-360deg) } }
.c2t .b10-me { animation: b10me 8s ease-in-out both }
@keyframes b10me { 0%, 36% { transform: none } 40% { transform: translateY(-60px) } 45% { transform: translateY(-20px) } 47% { transform: translateY(2px) rotate(-14deg) } 49% { transform: rotate(12deg) } 51% { transform: rotate(-8deg) } 53%, 55% { transform: none }
  58% { transform: translateY(-80px) } 62% { transform: translateY(-90px) rotate(-200deg) } 66% { transform: translateY(-20px) rotate(-360deg) } 68% { transform: translateY(3px) rotate(-360deg) scale(1.08, .92) } 72%, 100% { transform: rotate(-360deg) } }
`);
  dcRule("b10-sw", 48, 56);

  // 11 the big cake: he blows the candles out… they light again (trick candles). Again. A huge breath — ACHOO! Out, and icing everywhere.
  S.bd11 = () => `${ROOM}
    ${bm("b11-me", "", D.bang("b11-bang") + `<span class="ab dc b11-ic" style="left:16px;top:24px;width:70px;height:60px"><svg viewBox="0 0 70 60"><g fill="#fff" stroke="#141414" stroke-width=".8"><circle cx="14" cy="14" r="7"/><circle cx="52" cy="10" r="6"/><circle cx="60" cy="40" r="5"/><circle cx="10" cy="44" r="6"/><circle cx="34" cy="4" r="4"/></g></svg></span>`)}
    ${CAKE("bdc b11-cake", "left:58px;top:132px;width:112px")}
    ${W("WHOOSH", 150, 100, 1.8, "font-size:13px;--d:.7s")}${W("?!", 70, 70, 2.6, "font-size:18px;--d:.7s")}${W("WHOOSH!!", 140, 96, 3.3, "font-size:15px;--d:.7s")}${W("ACHOO!", 120, 70, 4.9, "font-size:24px")}
    ${SP(114, 130, 4.9, 16, 70, ["#fff", "#f48020"])}${BAN(BD, 6.0)}`;
  CSS.push(`
.c2t .b11-me { animation: b11me 8s ease-in-out both }
@keyframes b11me { 0%, 12% { transform: none } 18% { transform: translateY(-4px) scale(1.08) } 22%, 25% { transform: translateY(6px) rotate(8deg) scale(.96) } 28%, 34% { transform: none } 38% { transform: translateY(-6px) scale(1.12) } 41%, 44% { transform: translateY(6px) rotate(10deg) scale(.94) } 47%, 52% { transform: none }
  56%, 60% { transform: translateY(-10px) scale(1.2) rotate(-6deg) } 62% { transform: translateY(8px) rotate(14deg) scale(.9) } 66%, 70% { transform: none } 74% { transform: translateY(-10px) } 78%, 100% { transform: none } }
.c2t .b11-cake .flm { animation: b11fl 8s linear both }
@keyframes b11fl { 0%, 22% { opacity: 1; transform: none } 23% { opacity: 1; transform: skewX(30deg) scaleY(.6) } 24%, 31% { opacity: 0 } 32%, 41% { opacity: 1; transform: none } 42% { transform: skewX(40deg) scaleY(.5) } 43%, 49% { opacity: 0 } 50%, 61% { opacity: 1; transform: none } 62%, 100% { opacity: 0 } }
`);
  dcRule("b11-bang", 50, 56); dcRule("b11-ic", 62, 101);

  // 12 the film shoot: TAKE 1 — he trips. CUT! TAKE 2 — a spin and a bow. THAT'S A WRAP!
  const CLAP = (cls, st) => `<span class="ab ${cls}" style="${st}"><svg viewBox="0 0 108 92" aria-hidden="true"><rect x="2" y="30" width="100" height="60" rx="4" fill="#262626" stroke="#fff" stroke-width="1.5"/><text class="b12-t1" x="52" y="66" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="Century Gothic, system-ui, sans-serif">TAKE 1</text><text class="b12-t2" x="52" y="66" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="Century Gothic, system-ui, sans-serif">TAKE 2</text><rect x="2" y="20" width="100" height="10" fill="#fff" stroke="#141414" stroke-width="1"/><path d="M12 20 H24 L18 30 H6 Z M36 20 H48 L42 30 H30 Z M60 20 H72 L66 30 H54 Z M84 20 H96 L90 30 H78 Z" fill="#141414"/><g class="b12-arm"><rect x="2" y="8" width="100" height="10" fill="#fff" stroke="#141414" stroke-width="1"/><path d="M6 18 H18 L24 8 H12 Z M30 18 H42 L48 8 H36 Z M54 18 H66 L72 8 H60 Z M78 18 H90 L96 8 H84 Z" fill="#141414"/></g></svg></span>`;
  S.bd12 = () => `${ROOM}
    ${bm("b12-me", "cake", D.sweat("b12-sw"))}
    ${CLAP("b12-clap", "left:8px;top:100px;width:52px")}
    ${W("CLAP", 20, 84, 1.3, "font-size:11px;--d:.5s")}${W("CUT!", 150, 70, 2.9, "font-size:22px")}${W("CLAP", 20, 84, 3.6, "font-size:11px;--d:.5s")}${W("THAT'S A WRAP!", 30, 40, 5.4, "font-size:18px;--d:1.4s")}
    ${FL(5.4, "--o:.7")}${SP(114, 100, 5.5, 14, 60)}${BAN(BD, 6.2)}`;
  CSS.push(`
.c2t .b12-arm { transform-box: fill-box; transform-origin: 2% 100%; animation: b12arm 8s ease-in both }
@keyframes b12arm { 0%, 12% { transform: rotate(-24deg) } 16% { transform: none } 20%, 40% { transform: rotate(-24deg) } 45% { transform: none } 50%, 64% { transform: rotate(-24deg) } 68%, 100% { transform: none } }
.c2t .b12-t2 { opacity: 0; animation: b12t 8s step-end both } .c2t .b12-t1 { animation: b12t1 8s step-end both }
@keyframes b12t { 0%, 40% { opacity: 0 } 41%, 100% { opacity: 1 } } @keyframes b12t1 { 0%, 40% { opacity: 1 } 41%, 100% { opacity: 0 } }
.c2t .b12-me { animation: b12me 8s ease-in-out both }
@keyframes b12me { 0%, 17% { transform: none } 22% { transform: translateX(20px) translateY(-6px) } 26% { transform: translateX(34px) } 29% { transform: translate(44px, 6px) rotate(70deg) } 33%, 38% { transform: translate(44px, 10px) rotate(90deg) } 42% { transform: none }
  47% { transform: translateY(-20px) } 52% { transform: translateY(-24px) rotate(360deg) } 55% { transform: rotate(360deg) scale(1.06, .94) } 58%, 62% { transform: rotate(380deg) translateY(4px) } 65%, 100% { transform: rotate(360deg) } }
`);
  dcRule("b12-sw", 33, 42);

  // birthday on a festival day: he carries the cake in, in the festival's outfit; it wobbles, he trips, the cake flies — and lands back in his paws.
  const FESTBG = { cny: "linear-gradient(#3a0d10 300px,#6e1a1a 430px,#8a2a1a 500px)", raya: "linear-gradient(#1a1240 300px,#5b2d5e 420px,#c76b4a 500px)", deepavali: "linear-gradient(#120818 300px,#2a1030 440px,#3a1630 500px)", midautumn: "linear-gradient(#071028 300px,#16224a 440px,#22305a 500px)", duanwu: "linear-gradient(#6fb6e8 300px,#a8d8f0 450px,#d6eef6 500px)", halloween: "linear-gradient(#0a0a14 300px,#1a1428 440px,#24182e 500px)" };
  const FESTPROP = { cny: P.LANT, raya: P.KETU, deepavali: P.DIYA, midautumn: P.LANT, duanwu: P.LANT, halloween: null };
  S.bdfest = (_, fest, label, rid) => `${bg(FESTBG[fest] || FESTBG.cny)}${gnd(180, "rgba(0,0,0,.35)")}
    ${FESTPROP[fest] ? [[20, 0], [190, .3]].map(([x, d]) => ab("cy-lant", `left:${x}px;top:-6px;width:20px;animation-delay:${d}s`, svg(FESTPROP[fest]))).join("") : ""}
    <div class="c2m m bf-me">${cam(rid || fest)}${D.bang("bf-bang")}</div>
    ${CAKE("bdc bf-cake", "left:88px;top:146px;width:52px")}
    ${W("wobble", 150, 100, 1.6, "font-size:12px;--d:1.4s")}${W("WHOA!", 140, 60, 3.2, "font-size:18px")}${W("PHEW", 150, 70, 4.6, "font-size:14px")}
    ${SP(114, 100, 5.0, 14, 60)}${BAN(BD, 5.6)}
    <div class="ab c2-pop" style="left:14px;top:30px;width:200px;--dl:6.4s"><div class="fs-gban">${esc(String(label || "").toUpperCase())}</div></div>`;
  CSS.push(`
.c2t .bf-me { animation: bfme 8s ease-in-out both }
@keyframes bfme { 0%, 12% { transform: none } 18% { transform: rotate(-6deg) } 24% { transform: rotate(6deg) } 30% { transform: rotate(-8deg) } 36% { transform: translateX(6px) rotate(14deg) } 40% { transform: translate(10px, 4px) rotate(24deg) } 46% { transform: rotate(-6deg) } 52%, 54% { transform: translateY(-6px) } 58%, 100% { transform: none } }
.c2t .bf-cake { animation: bfcake 8s ease-in-out both }
@keyframes bfcake { 0%, 12% { opacity: 0; transform: scale(.3) } 15% { opacity: 1; transform: none } 18% { transform: translateX(-4px) rotate(-6deg) } 24% { transform: translateX(4px) rotate(6deg) } 30% { transform: rotate(-8deg) } 36% { transform: translateX(10px) rotate(14deg) }
  40% { transform: translate(30px, -60px) rotate(120deg) } 48% { transform: translate(10px, -90px) rotate(300deg) } 56% { transform: translate(0, -6px) rotate(360deg) } 58% { transform: translateY(2px) rotate(360deg) scale(1.08, .9) } 62%, 100% { transform: rotate(360deg) } }
`);
  dcRule("bf-bang", 40, 52);

  // the shared block goes first, so a scene's own rules win
  return { has: id => !!S[id], html: (id, ...a) => S[id](id, ...a), CSS: [COMMON].concat(CSS).join("\n") };
};

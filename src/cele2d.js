// 2D festival scenes (1.1). The Studio M Backup page draws its festival mini-theatres as flat layers (shapes, SVG and CSS 2D
// moves on a 229×200 stage); the 1.0 scenes here were built from hundreds of CSS-3D slices. These are the Backup page's scenes
// (studio-m-backup claude/index.html v3.2.06: same layers, same keyframes, same timing), with 小M in them drawn by the same
// canvas renderer as the 小M on the button (m-canvas.js), so it is one 小M everywhere, not a second, different-looking one.
//
// The hand-off: when a scene opens, the 小M you were looking at (the 小M button, the PIN screen's, the avatar) does not vanish
// and reappear. He leaves his spot at the same size, in the same pose and at the same point of his breathing and blinking,
// and flies into the scene while the scene fades in round him (H ms, then the theatre starts). When it closes (time up or a
// tap) he flies back from wherever he is and lands on his spot; the one on the button takes over in that same frame.
// Only one 小M is ever on screen.
//
// API: Cele2D.pick(c) → { html } for a celebration this file draws, else null; open(stage, opt) after the html is in;
// close() → ms the fly-back takes; done() when the scene is taken down. null when there is no canvas 小M (MCanvas).
window.Cele2D = (function () {
  "use strict";
  const MC = window.MCanvas;
  if (!MC || !MC.supports) return null;
  const H = 900, BACK = 650;   // fly in (ms, before the theatre starts), fly back
  const OUT = "cubic-bezier(.16, 1, .3, 1)", FALL = "cubic-bezier(.5, 0, .9, .4)";
  // 1.0.11: on a Mac (and Safari, iPhone: WebKit) the scene is enlarged with CSS zoom, not transform. WebKit paints every
  // moving layer at the screen's own density and only then scales it up with its parent's transform (GraphicsLayerCA: the
  // contents scale is device scale × page scale; a parent's transform is not counted), so a scene shown 2-3× its size came out
  // blurry on the Mac. With zoom it is laid out at the size it is shown and every layer is painted sharp. Chrome (Android,
  // Windows) already paints a transformed layer at the size it is shown, so it keeps transform, as before.
  const UA = navigator.userAgent, ZOOM = /AppleWebKit/.test(UA) && !/Chrome\/|Chromium|Edg\//.test(UA) && window.CSS && window.CSS.supports("zoom", "2");
  if (ZOOM) document.documentElement.classList.add("cele-zoom");
  // a box in the zoomed scene, in screen px. Newer WebKit gives that from getBoundingClientRect, as Chrome does; older WebKit
  // gives it divided by the zoom (the scene's own px), so that is multiplied back here (tested once, on a box of its own)
  let legacy = null;
  function rect(el) {
    const r = el.getBoundingClientRect(), st = ZOOM && el.closest ? el.closest(".cele-stage") : null;
    if (!st) return r;
    if (legacy == null) { const t = document.createElement("div"); t.style.cssText = "position:fixed;left:0;top:0;width:10px;height:10px;zoom:2;visibility:hidden;pointer-events:none"; document.body.appendChild(t); legacy = t.getBoundingClientRect().width < 15; t.remove(); }
    const f = legacy ? parseFloat(st.parentElement.style.getPropertyValue("--k") || getComputedStyle(st.parentElement).getPropertyValue("--k")) || 1 : 1;
    return f === 1 ? r : { left: r.left * f, top: r.top * f, right: r.right * f, bottom: r.bottom * f, width: r.width * f, height: r.height * f };
  }

  const CSS = `
#cele.c2d, #cele.c2d .cele-card, :root.ui1 #cele.c2d .cele-box { animation: none }
/* 1.0.13: no black behind the scene's own layers: it hid the app while they fade in and out, so a scene cut in and out hard */
#cele.c2d { background: none }
#cele.c2d::before { animation: c2In .5s ease-out both }
#cele.c2d.out { animation: none }
#cele.c2d.out::before, #cele.c2d.out .c2-back, #cele.c2d.out .c2-front, #cele.c2d.out > .fest-particles, #cele.c2d.out .cele-t, #cele.c2d.out .cele-s,
#cele.c2d.out .v1-ccue, #cele.c2d.out .cele-card::after { animation: c2Out ${BACK - 100}ms ease-in both }
:root:root #cele.c2d.out.out :is(.cele-t, .cele-s, .v1-ccue) { animation-delay: 0s }
@media (prefers-reduced-motion: no-preference) {
  :root.ui1 #cele.c2d.theatre .cele-t { animation-delay: ${6.3 + H / 1000}s }
  :root.ui1 #cele.c2d.theatre .cele-s { animation-delay: ${7.2 + H / 1000}s }
}
@keyframes c2In { from { opacity: 0 } }
@keyframes c2Out { to { opacity: 0 } }
.c2s { --h: ${H / 1000}s; position: absolute; left: 0; top: 0; width: 229px; height: 200px }
.c2s .c2-back, .c2s .c2-front, .c2s .gr { position: absolute; left: 0; top: 0; width: 229px; height: 200px }
.c2s .c2-back, .c2s .c2-front { animation: c2In .7s ease-out both }
.c2s .ab { position: absolute }
.c2s .ab > svg { width: 100%; display: block; overflow: visible }
.c2-fly, .c2-sh { position: absolute; left: 0; top: 0; width: 0; height: 0; transform-origin: 0 0 }
.c2-fly.c2-over { z-index: 7 }
.c2m { position: absolute; left: 64px; top: 84px; width: 100px; height: 100px }
.c2m .m25 { display: block; width: 100%; height: 100% }
.c2s .fs-tw { width: 4px; height: 4px; border-radius: 50%; background: #fff; animation: twk 1.6s ease-in-out infinite }
@keyframes twk { 50% { opacity: .15 } }
.c2s .fs-steam { width: 10px; height: 16px; border-radius: 50%; background: #fff; filter: blur(3px); opacity: 0; animation: c2puff 2s ease-out infinite }
@keyframes c2puff { 25% { opacity: .35 } 100% { transform: translateY(-40px) scaleX(2.4); opacity: 0 } }
.c2s .fs-snow { position: absolute; top: -8px; width: var(--s); height: var(--s); border-radius: 50%; background: #fff; animation: fsSnow var(--d) linear var(--dl) infinite; opacity: 0 }
@keyframes fsSnow { 10% { opacity: .9 } 100% { transform: translate(8px, 210px); opacity: .4 } }
.c2s .th-warm { left: 0; top: 0; width: 229px; height: 200px; z-index: 3; background: radial-gradient(ellipse at 50% 70%, rgba(244, 128, 32, .45), transparent 65%); animation: thWarm 8s ease-out var(--h) both }
@keyframes thWarm { 0%, 74% { opacity: 0 } 80%, 100% { opacity: 1 } }

/* Dongzhi, "HOT!": fogged window wiped open -> blows on one -> eats it -> too hot, breath fogs the lens -> hands you the pink one */
.c2s .dz-bg { left: -400px; top: -300px; width: 1029px; height: 800px; background: radial-gradient(ellipse 137.4px 110px at 514.5px 380px, #c8784a 0%, #7a4030 45%, #3b2230 80%, #24161c 100%) #24161c }
.c2s .dz-lamp { left: 150px; top: 10px; width: 60px; height: 60px; border-radius: 50%; background: radial-gradient(circle, rgba(255, 214, 150, .75), transparent 70%) }
.c2s .dz-table { left: -400px; width: 1029px; top: 176px; height: 424px; background: linear-gradient(#a8693f, #6a3e26 9.6px, #3e2417 24px); border-top: 2px solid #c88a5c }
.c2s .dz-me { transform-origin: 50% 100%; animation: dzMe 8s ${OUT} var(--h) both }
@keyframes dzMe { 0%, 28% { transform: none } 33%, 37% { transform: translateY(2px) scale(1.02, .95) } 40% { transform: none }
  45% { transform: translateY(-20px) scale(.95, 1.06) } 48% { transform: translateY(2px) scale(1.07, .93) } 51% { transform: translateY(-13px) rotate(-5deg) } 54% { transform: translateY(1px) rotate(4deg) } 57% { transform: translateY(-5px) } 60%, 100% { transform: none } }
.c2s .dz-blow { left: 120px; top: 126px; width: 12px; height: 8px; border-radius: 50%; background: #fff; filter: blur(1px); opacity: 0; animation: dzBlow 8s ${OUT} var(--h) both }
@keyframes dzBlow { 0%, 29% { opacity: 0; transform: none } 31% { opacity: .85; transform: none } 38%, 100% { opacity: 0; transform: translate(-4px, 18px) scale(2.2, 1.4) } }
.c2s .dz-ty { left: 106px; top: 150px; width: 13px; height: 13px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff 0 18%, #ffb3c4 40%, #f08ca6); border: 1.5px solid #141414; opacity: 0; animation: dzTy 8s cubic-bezier(.34, 1.56, .64, 1) var(--h) both }
@keyframes dzTy { 0%, 38% { opacity: 0; transform: none } 39% { opacity: 1; transform: none } 43% { opacity: 1; transform: translateY(-32px) scale(.7) } 44%, 100% { opacity: 0; transform: translateY(-32px) scale(.2) } }
.c2s .dz-fx { opacity: 0; animation: dzFx 8s linear var(--h) both, shiver .2s linear calc(3.6s + var(--h)) 7 }
@keyframes dzFx { 0%, 44% { opacity: 0 } 45%, 62% { opacity: 1 } 66%, 100% { opacity: 0 } }
@keyframes shiver { 50% { translate: 1px 0 } }
.c2s .dz-hot { left: 136px; top: 70px; font-weight: 900; font-size: 16px; color: #ff8aa6; text-shadow: 0 1.5px 0 #141414; white-space: nowrap; opacity: 0; animation: dzHot 8s cubic-bezier(.34, 1.56, .64, 1) var(--h) both }
@keyframes dzHot { 0%, 44% { opacity: 0; transform: scale(.3) } 48% { opacity: 1; transform: scale(1.12) } 51%, 60% { opacity: 1; transform: none } 64%, 100% { opacity: 0; transform: translateY(-8px) } }
.c2s .dz-breath { left: 0; top: 0; width: 229px; height: 200px; z-index: 4; opacity: 0; background: radial-gradient(closest-side at 50% 50%, rgba(255, 255, 255, .97), rgba(240, 240, 248, .86) 45%, rgba(232, 234, 246, 0) 100%); animation: dzBreath 8s ${OUT} var(--h) both }
@keyframes dzBreath { 0%, 47% { opacity: 0 } 51% { opacity: .92 } 58% { opacity: .6 } 66%, 100% { opacity: 0 } }
.c2s .dz-gift { left: 106px; top: 148px; width: 16px; height: 16px; z-index: 5; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff 0 16%, #ffc2cf 38%, #f08ca6); border: 1.5px solid #141414; box-shadow: 0 0 12px 4px rgba(255, 179, 196, .55); animation: dzGift 8s ${OUT} var(--h) both }
@keyframes dzGift { 0%, 64% { opacity: 0; transform: scale(.4) } 67% { opacity: 1; transform: scale(1) } 84%, 100% { opacity: 1; transform: translate(0, -58px) scale(3.6) } }
@property --dzr { syntax: "<length>"; inherits: false; initial-value: 0px }
.c2s .dz-fog { left: -400px; top: -300px; width: 1029px; height: 800px; z-index: 6; --dzr: 155px; background: radial-gradient(circle at 514px 410px, transparent calc(var(--dzr) - 6.5px), rgba(214, 224, 242, .92) calc(var(--dzr) + 6.5px)); opacity: 0; animation: dzFog 8s cubic-bezier(.2, .9, .2, 1) var(--h) both }
@keyframes dzFog { 0%, 11% { --dzr: 0px; opacity: 1 } 17% { --dzr: 27.5px; opacity: 1 } 19% { --dzr: 25px; opacity: 1 } 27% { --dzr: 82.5px; opacity: 1 } 34%, 100% { --dzr: 155px; opacity: 0 } }

/* Christmas, "Stuck!": hat peeks out of the chimney -> out, glances both ways -> dives in head first, stuck -> soot blows him out (snap + shake) -> gifts in slow motion, one with your name -> lands in the snow */
.c2s .xm-shake { animation: xmShake 8s linear var(--h) both }
@keyframes xmShake { 0%, 57% { transform: none } 58% { transform: translate(6px, -5px) } 59% { transform: translate(-6px, 4px) } 60% { transform: translate(4px, 3px) } 61% { transform: translate(-2px, -2px) } 62%, 100% { transform: none } }
.c2s .xm-sky { left: -400px; top: -300px; width: 1029px; height: 800px; background: linear-gradient(#070b18 300px, #111a33 410px, #1c2a48 500px) }
.c2s .xm-moon { left: 178px; top: 14px; width: 28px; height: 28px; border-radius: 50%; background: #fff6e0; box-shadow: 0 0 14px 4px rgba(255, 246, 224, .3) }
.c2s .xm-roof { left: -400px; width: 1029px; top: 176px; height: 424px; background: linear-gradient(#f3f3f5 0 5px, #d9dbe4 5px 6px, #5a2e24 6px, #3a1d17 24px) }
.c2s .xm-roof.f { top: 180px; height: 420px; z-index: 2; background: linear-gradient(#4a2620, #2e1712 20px) }
.c2s .xm-me { left: 130px; top: 100px; width: 80px; height: 80px; transform-origin: 50% 100%; animation: xmMe 8s ${OUT} var(--h) both }
@keyframes xmMe { 0%, 4% { transform: translate(-111px, 40px) } 9% { transform: translate(-111px, -14px) } 11% { transform: translate(-111px, -14px) rotate(-9deg) } 13% { transform: translate(-111px, -14px) rotate(9deg) } 15% { transform: translate(-111px, -14px) }
  20% { transform: translate(-62px, -58px) rotate(10deg); animation-timing-function: ${FALL} } 25% { transform: translate(0, 2px) scale(1.08, .92) } 27%, 36% { transform: none }
  41% { transform: translate(-62px, -110px) rotate(110deg); animation-timing-function: ${FALL} } 45% { transform: translate(-111px, -96px) rotate(180deg) }
  47% { transform: translate(-111px, -94px) rotate(170deg) } 49% { transform: translate(-111px, -94px) rotate(190deg) } 51% { transform: translate(-111px, -94px) rotate(170deg) } 53% { transform: translate(-111px, -94px) rotate(190deg) } 55%, 57% { transform: translate(-111px, -96px) rotate(180deg) }
  58% { transform: translate(-111px, -99px) rotate(180deg) scale(1.1, .9) } 64%, 79% { transform: translate(-92px, -400px) rotate(560deg) }
  80% { transform: translate(0, -400px) rotate(720deg); animation-timing-function: ${FALL} } 88% { transform: translate(0, 14px) rotate(720deg) scale(1.12, .88) } 92%, 100% { transform: translate(0, 9px) rotate(720deg) } }
/* the glance both ways is his own head turn (the canvas 小M turns in 2.5D), not the whole picture squashed */
.c2s .xm-me .m25r { animation: xmLook 8s ${OUT} var(--h) both }
@keyframes xmLook { 0%, 28% { transform: none } 30% { transform: rotateY(34deg) } 33% { transform: rotateY(-34deg) } 36%, 100% { transform: none } }
.c2s .xm-chim { left: 16px; top: 110px; width: 86px; z-index: 1 }
.c2s .xm-sack { left: 176px; top: 138px; width: 46px; z-index: 1; animation: xmSack 8s cubic-bezier(.34, 1.56, .64, 1) var(--h) both }
@keyframes xmSack { 0%, 26% { opacity: 0; transform: translateY(-154px) } 31% { opacity: 1; transform: none } 38% { opacity: 1; transform: none } 44%, 100% { opacity: 0; transform: translate(-115px, -23px) scale(.3) rotate(-90deg) } }
.c2s .xm-lump { left: 52px; top: 82px; width: 18px; height: 12px; z-index: 2; border-radius: 50% 50% 40% 40%; background: #fff; border: 1.5px solid #141414; opacity: 0; animation: xmLump 8s ${FALL} var(--h) both }
@keyframes xmLump { 0%, 48% { opacity: 0; transform: translateY(-115px) } 49% { opacity: 1; transform: translateY(-115px) } 53% { opacity: 1; transform: none } 55% { opacity: 1; transform: scale(1.3, .6) } 57%, 100% { opacity: 0; transform: scale(1.3, .6) } }
.c2s .xm-puff { left: 14px; top: 48px; width: 90px; height: 90px; z-index: 3; border-radius: 50%; background: radial-gradient(circle, #6a6a72 0 30%, #3a3a42 55%, transparent 70%); opacity: 0; animation: xmPuff 8s ${OUT} var(--h) both }
@keyframes xmPuff { 0%, 57% { opacity: 0; transform: scale(.2) } 59% { opacity: 1; transform: scale(1.3) } 70%, 100% { opacity: 0; transform: translateY(-46px) scale(2.6) } }
.c2s .xm-word { left: 78px; top: 36px; z-index: 4; font-weight: 900; font-size: 18px; color: #fff; text-shadow: 0 2px 0 #141414; white-space: nowrap; opacity: 0; animation: xmWord 8s cubic-bezier(.34, 1.56, .64, 1) var(--h) both }
@keyframes xmWord { 0%, 57% { opacity: 0; transform: scale(.3) } 60% { opacity: 1; transform: scale(1.15) } 63%, 70% { opacity: 1; transform: none } 74%, 100% { opacity: 0 } }
.c2s .xm-gift { top: 0; width: 22px; z-index: 3; opacity: 0; animation: xmGift 8s linear both; animation-delay: calc(var(--h) + var(--gd, 0s)) }
@keyframes xmGift { 0%, 61% { opacity: 0; transform: translateY(-90px) rotate(0) } 63% { opacity: 1 } 86% { opacity: 1; transform: translate(var(--dx), 115px) rotate(var(--r)) scale(var(--sc)) } 90%, 100% { opacity: 0; transform: translate(var(--dx), 138px) rotate(var(--r)) scale(var(--sc)) } }
.c2s .xm-mine { left: 96px; top: 70px; width: 40px; z-index: 5; animation: xmMine 8s ${OUT} var(--h) both }
@keyframes xmMine { 0%, 63% { opacity: 0; transform: translateY(-240px) rotate(-30deg) } 66% { opacity: 1 } 84%, 100% { opacity: 1; transform: translate(0, -4px) scale(1.9) rotate(-6deg) } }
.c2s .xm-tag { position: absolute; left: 50%; bottom: 100%; margin-bottom: 1px; transform: translateX(-50%) rotate(-8deg); padding: 1px 4px; background: #fff; border: 1.5px solid #141414; border-radius: 3px; color: #141414; font-weight: 900; font-size: 8px; line-height: 1.2; white-space: nowrap }
.c2s .xm-drift { left: 110px; top: 160px; width: 120px; height: 40px; z-index: 2; border-radius: 50% 50% 0 0 / 70% 70% 0 0; background: radial-gradient(ellipse at 50% 20%, #fff, #e4e6ee); border-top: 1.5px solid #c8cad6; animation: xmDrift 8s cubic-bezier(.34, 1.56, .64, 1) var(--h) both }
@keyframes xmDrift { 0%, 82% { opacity: 0; transform: translateY(24px) } 86%, 100% { opacity: 1; transform: none } }
.c2s .xm-chim svg, .c2s .xm-sack svg, .c2s .xm-gift svg, .c2s .xm-mine svg { display: block; width: 100%; height: auto }
/* the festivals the Backup page has no scene for (New Year, Wesak, Merdeka, Malaysia Day), in its style */
#cele .c2-conf { position: absolute; left: 0; right: 0; top: 0; height: 70%; overflow: hidden; pointer-events: none; z-index: 1 }
#cele.c2d.out .c2-conf { animation: c2Out ${BACK - 100}ms ease-in both }
.c2s .c2-count { width: 100px; text-align: center; font: 800 64px/1 var(--font-display, system-ui); color: #fff; text-shadow: 0 3px 0 #141414; opacity: 0; animation: c2count .8s ease-out var(--dl) both }
@keyframes c2count { 0% { opacity: 0; transform: scale(2) } 20% { opacity: 1; transform: none } 75% { opacity: 1 } 100% { opacity: 0; transform: scale(.6) } }
.c2s .c2-fw { width: 0; height: 0 }
.c2s .c2-fw i { position: absolute; left: -2px; top: -2px; width: 4px; height: 4px; border-radius: 50%; background: var(--c); box-shadow: 0 0 6px var(--c); opacity: 0; animation: c2fw 1.3s cubic-bezier(.16, 1, .3, 1) var(--dl) both }
@keyframes c2fw { 0% { opacity: 0; transform: rotate(var(--a)) translateX(0) scale(.5) } 8% { opacity: 1 } 100% { opacity: 0; transform: rotate(var(--a)) translateX(30px) scale(1) } }
.c2s .c2-pop { display: flex; justify-content: center; opacity: 0; animation: c2pop .5s cubic-bezier(.34, 1.56, .64, 1) var(--dl) both; z-index: 2 }
.c2s .c2-pop .fs-gban { animation: none; font-size: 11px }
@keyframes c2pop { from { opacity: 0; transform: scale(.3) } to { opacity: 1; transform: none } }
.c2s .c2-glow { width: 8px; height: 8px; border-radius: 50%; background: #ffd9a0; box-shadow: 0 0 10px 3px rgba(255, 200, 120, .6); opacity: 0; animation: c2glow 2.6s ease-out var(--dl) both }
@keyframes c2glow { 0% { opacity: 0; transform: none } 15% { opacity: 1 } 100% { opacity: 0; transform: translate(6px, -120px) scale(.6) } }
.c2s .c2-march { transform-origin: 50% 100%; animation: c2march 4s ease-out both }
@keyframes c2march { 0% { transform: translateX(-190px) } 8% { transform: translate(-140px, -7px) } 16% { transform: translate(-90px, 0) } 24% { transform: translate(-40px, -7px) } 30% { transform: none }
  40% { transform: translateY(-16px) scale(.96, 1.05) } 46% { transform: translateY(2px) scale(1.06, .94) } 52%, 100% { transform: none } }
/* the three people's own birthday scenes (Hang, Mun, Michael): xiaom.js' scenes and classes, drawn flat. Its world is 2.6x the
   card, so it is scaled back down from the card's middle; depth is gone (each layer is drawn at the size the old 3D showed) */
.c2s .c2p-storm { position: absolute; left: -400px; top: -300px; width: 1029px; height: 420px; z-index: 1; pointer-events: none; -webkit-mask: linear-gradient(#000 70%, transparent); mask: linear-gradient(#000 70%, transparent);
  background: radial-gradient(ellipse 30% 40% at 30% 85%, rgba(40,44,70,.9), transparent 70%), radial-gradient(ellipse 35% 45% at 60% 90%, rgba(34,36,60,.92), transparent 70%), radial-gradient(ellipse 30% 40% at 82% 85%, rgba(44,40,66,.9), transparent 70%), linear-gradient(rgba(20,22,40,.85), rgba(30,32,56,.5));
  animation: c2pStorm 8s ease-in both }
@keyframes c2pStorm { 0%, 48% { opacity: 1; transform: none } 58%, 100% { opacity: 0; transform: translateY(-60px) } }
.c2s .c2p-rain { position: absolute; left: -400px; top: -300px; width: 1029px; height: 800px; z-index: 1; pointer-events: none; opacity: .5;
  background: repeating-linear-gradient(105deg, transparent 0 14px, rgba(200,215,255,.55) 14px 15px, transparent 15px 34px); background-size: 34px 40px;
  animation: c2pRain .5s linear infinite, c2pRainOff 8s linear both }
@keyframes c2pRain { to { background-position: -10px 40px } }
@keyframes c2pRainOff { 0%, 50% { opacity: .5 } 58%, 100% { opacity: 0 } }
.c2s .c2p-fill { position: absolute; left: -400px; top: -300px; width: 1029px; height: 800px; z-index: -1 }
.c2pw { position: absolute; left: 114px; top: 146px; width: 0; height: 0; transform: scale(.384615); transform-origin: 0 0; z-index: 0 }
.c2pw.c2pw div { transform-style: flat }
.c2pw .c2pu { position: absolute; left: -130px; top: -159.9px; width: 100px; height: 100px; transform: scale(2.6); transform-origin: 0 0 }
.c2pw .c2pu .c2m { left: 0; top: 0 }
.c2pw .c2pb { width: 16px; height: 10px; border-radius: 2px; opacity: 0; animation: x5bpP 5.6s ease-out .5s both }
/* Hang turns round on his boat: his back while the camera comes in, then caught, he turns to you (a canvas each way) */
.c2pw .c2p-tf, .c2pw .c2p-tb { transform-origin: 50% 100% }
.c2pw .c2p-tf { animation: c2pTf 8s ease-in-out both }
.c2pw .c2p-tb { transform: scaleX(0); animation: c2pTb 8s ease-in-out both }
#cele.c2d.out .c2p-tb { visibility: hidden }
@keyframes c2pTf { 0%, 12.5% { transform: none } 14.5% { transform: translateY(-12px) scaleX(0) } 14.6%, 42% { transform: scaleX(0) } 46% { transform: translateY(-15px) scaleX(0) } 50% { transform: translateY(2px) scale(1.06, .94) } 54%, 100% { transform: none } }
@keyframes c2pTb { 0%, 14.5% { transform: translateY(-12px) scaleX(0) } 17% { transform: translateY(2px) scale(1.06, .94) } 19%, 34% { transform: none } 37% { transform: rotate(-3deg) } 40% { transform: rotate(3deg) } 42% { transform: none } 46%, 100% { transform: translateY(-15px) scaleX(0) } }
/* his cake flies at you (the old one came 1900 px towards the camera) */
.c2pw .c2p-hcake { opacity: 0; animation: c2pHCake 8s cubic-bezier(.5, 0, .8, .4) both }
@keyframes c2pHCake { 0%, 64% { opacity: 0; transform: scale(0) } 67% { opacity: 1; transform: scale(1.15) } 70% { opacity: 1; transform: translateY(-20px) } 73% { opacity: 1; transform: translateY(-60px) rotate(-8deg) scale(1.4) } 80% { opacity: 1; transform: translateY(-40px) rotate(14deg) scale(16) } 81%, 100% { opacity: 0; transform: translateY(-40px) scale(16) } }
@media (prefers-reduced-motion: reduce) { .c2s, .c2s * { animation-duration: .001s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important } }
`;
  const st = document.createElement("style"); st.id = "cele2d-css"; st.textContent = CSS; document.head.appendChild(st);

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // the Backup page's own drawings (v3.2.06)
  const CHIM = '<svg viewBox="0 0 70 70" aria-hidden="true"><rect x="8" y="12" width="54" height="58" fill="#7a3b1c" stroke="#141414" stroke-width="2"/><path d="M8 26 H62 M8 40 H62 M8 54 H62 M26 12 V26 M44 26 V40 M26 40 V54 M44 54 V70" stroke="#141414" stroke-width="1.2" opacity=".55"/><rect x="2" y="2" width="66" height="12" rx="2" fill="#fff" stroke="#141414" stroke-width="2"/></svg>';
  const SNOW = n => { let s = ""; for (let i = 0; i < n; i++) s += `<i class="fs-snow" style="left:${(i * 23 + 7) % 220}px;--d:${2.4 + (i % 4) * .5}s;--dl:${(i * .31) % 1.6}s;--s:${3 + i % 3}px"></i>`; return s; };
  const GIFT = (c, b) => `<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="2" y="9" width="26" height="19" rx="2" fill="${c}" stroke="#141414" stroke-width="2"/><rect x="1" y="5" width="28" height="7" rx="2" fill="${c}" stroke="#141414" stroke-width="2"/><path d="M15 5 V28" stroke="${b}" stroke-width="4"/><path d="M15 5 C9 -2 4 3 15 5 C26 3 21 -2 15 5 Z" fill="${b}" stroke="#141414" stroke-width="1.4"/></svg>`;
  const STARS = pts => pts.map(([x, y], i) => `<i class="ab fs-tw" style="left:${x}px;top:${y}px;animation-delay:${(i * .37).toFixed(2)}s"></i>`).join("");

  // id → [hat, hold, fly on top of the scene while he comes in, scene]
  const SCENES = {
    dongzhi: ["", "bowl", true, me => ({
      back: `<i class="ab dz-bg"></i><i class="ab dz-lamp"></i><i class="ab dz-table"></i>
        <span class="ab" style="left:4px;top:132px;width:54px"><svg viewBox="0 0 54 44" width="54" height="44" aria-hidden="true"><path d="M4 12 H50 L46 40 Q45 43 41 43 H13 Q9 43 8 40 Z" fill="#3a3a42" stroke="#141414" stroke-width="2"/><rect x="2" y="8" width="50" height="6" rx="3" fill="#55555e" stroke="#141414" stroke-width="2"/><path d="M0 16 H4 M50 16 H54" stroke="#141414" stroke-width="3" stroke-linecap="round"/></svg></span>
        ${[0, 1, 2].map(i => `<i class="ab fs-steam" style="left:${14 + i * 12}px;top:112px;animation-delay:${(i * .6).toFixed(1)}s"></i>`).join("")}`,
      me: "dz-me",
      front: `<i class="ab dz-blow"></i><i class="ab dz-ty"></i>
        <span class="ab dz-fx" style="left:90px;top:117px;width:16px"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 1 V13 M8 1 V15 M13 1 V12" stroke="#3d5afe" stroke-width="2.2" stroke-linecap="round"/></svg></span>
        <span class="ab dz-fx" style="left:134px;top:122px;width:7px"><svg viewBox="0 0 8 12" width="7" height="10" aria-hidden="true"><path d="M4 0 Q8 6 4 11 Q0 6 4 0 Z" fill="#cfe8ff" stroke="#141414" stroke-width=".8"/></svg></span>
        <span class="ab dz-hot">Hah! Hot!</span><i class="ab dz-breath"></i><i class="ab th-warm"></i><i class="ab dz-gift"></i><i class="ab dz-fog"></i>`
    })],
    christmas: ["santa", "", false, me => ({
      shake: true,
      back: `<i class="ab xm-sky"></i><i class="ab xm-moon"></i>${STARS([[20, 20], [60, 8], [96, 30], [140, 12], [30, 60], [120, 50]])}${SNOW(12)}<i class="ab xm-roof"></i>`,
      me: "xm-me",
      front: `<span class="ab xm-chim">${CHIM}</span><i class="ab xm-roof f"></i>
        <span class="ab xm-sack"><svg viewBox="0 0 46 44" aria-hidden="true"><path d="M23 6 C8 6 2 22 4 34 Q6 43 23 43 Q40 43 42 34 C44 22 38 6 23 6 Z" fill="#8a5a2e" stroke="#141414" stroke-width="2"/><path d="M15 6 Q23 12 31 6" fill="none" stroke="#d2232a" stroke-width="3"/><path d="M14 24 Q23 30 32 24" fill="none" stroke="#141414" stroke-width="1.2" opacity=".5"/></svg></span>
        <i class="ab xm-lump"></i><i class="ab xm-puff"></i><span class="ab xm-word">POOF!</span>
        ${[["#d2232a", "#ffd9a0", -70, 1.3, "200deg", 20], ["#2f7d4f", "#fff", 60, 1.45, "-160deg", 70], ["#ffd9a0", "#d2232a", -24, 1.55, "120deg", 120], ["#3d5afe", "#fff", 84, 1.2, "-220deg", 40], ["#d2232a", "#fff", 16, 1.35, "260deg", 150]].map(([c, b, dx, sc, r, x], i) => `<span class="ab xm-gift" style="left:${x}px;--dx:${dx}px;--sc:${sc};--r:${r};--gd:${(i * .12).toFixed(2)}s">${GIFT(c, b)}</span>`).join("")}
        <span class="ab xm-mine">${GIFT("#d2232a", "#ffd9a0")}<b class="xm-tag">${esc(String(me || "you").toUpperCase())}</b></span>
        <i class="ab xm-drift"></i><i class="ab th-warm"></i>`
    })]
  };
  // ---------- every other scene: the Backup page's own (cele2d-backup.js, ported from it as it is) ----------
  // Its 小M is the canvas one; the first 小M of a scene is the one that flies in from his spot and back.
  const X = window.XiaoM, OUTFIT = (X && X.OUTFIT) || {};
  const CAM = (hat, hold) => MC.html(false, "M", MC.supports(hat, "") ? hat : "", MC.supports("", hold) ? hold : "");
  const B = window.Cele2DBackup ? window.Cele2DBackup(CAM, "") : null;
  if (B) {
    const st2 = document.createElement("style"); st2.id = "cele2d-backup-css"; st2.textContent = window.Cele2DBackup.CSS; document.head.insertBefore(st2, st);
    Object.assign(B.FSHORT, { newyear: "New Year", chapgohmei: "Chap Goh Mei", aidilfitri: "Hari Raya", haji: "Hari Raya Haji", wesak: "Wesak Day", merdeka: "Merdeka", malaysiaday: "Malaysia Day" });
  }
  // the festivals the Backup page has no scene for: drawn here the same way (flat layers, its classes, its drawings)
  const FW = (x, y, c, dl) => `<span class="ab c2-fw" style="left:${x}px;top:${y}px;--c:${c};--dl:${dl}s">${[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map(a => `<i style="--a:${a}deg"></i>`).join("")}</span>`;
  const POP = (x, y, w, dl, text) => `<div class="ab c2-pop" style="left:${x}px;top:${y}px;width:${w}px;--dl:${dl}s"><div class="fs-gban">${esc(text)}</div></div>`;
  const LOTUS = '<svg viewBox="0 0 32 24" aria-hidden="true"><path class="dl" d="M16 0 C13 5 13 8 16 9 C19 8 19 5 16 0 Z" fill="#f48020"/><path d="M16 22 C9 20 4 15 3 10 C8 11 12 14 16 22 Z M16 22 C23 20 28 15 29 10 C24 11 20 14 16 22 Z" fill="#ffd6e0" stroke="#141414" stroke-width="1.2" stroke-linejoin="round"/><path d="M16 22 C12 17 12 12 16 8 C20 12 20 17 16 22 Z" fill="#fff" stroke="#141414" stroke-width="1.2"/></svg>';
  const OWN = {
    newyear: () => `${["3", "2", "1"].map((n, i) => `<span class="ab c2-count" style="left:64px;top:24px;--dl:${(i * .8).toFixed(1)}s">${n}</span>`).join("")}
      ${FW(40, 34, "#f48020", 2.4)}${FW(176, 24, "#fff", 2.7)}${FW(110, 6, "#ffd166", 3.0)}${FW(28, 80, "#fff", 3.3)}${FW(196, 70, "#f48020", 3.5)}
      ${POP(14, 8, 200, 2.4, "HAPPY NEW YEAR")}<div class="c2m fs-bounce">${CAM("party", "")}</div>${B.BITS("bpL fs-burst", 112, 80)}`,
    wesak: () => `${[[24, 168], [80, 176], [146, 172], [200, 166]].map(([x, y], i) => `<span class="ab fs-diya" style="left:${x - 14}px;top:${y}px;width:30px;animation-delay:${(.3 + i * .3).toFixed(1)}s">${LOTUS}</span>`).join("")}
      ${[20, 62, 110, 160, 204].map((x, i) => `<i class="ab c2-glow" style="left:${x}px;top:150px;--dl:${(1 + i * .45).toFixed(2)}s"></i>`).join("")}
      <div class="c2m fs-rise">${CAM("", "lotus")}</div><i class="ab fs-ring"></i>`,
    merdeka: label => `<span class="ab" style="left:0;top:-2px;width:229px">${B.BUNT}</span>
      ${FW(50, 40, "#cc0001", 2.2)}${FW(180, 30, "#ffcc00", 2.5)}${FW(110, 14, "#fff", 2.9)}${FW(20, 90, "#3d5afe", 3.2)}
      ${POP(14, 34, 200, 1.6, label || "MERDEKA!")}<div class="c2m c2-march">${CAM("", "flag")}</div>`,
  };
  OWN.malaysiaday = () => OWN.merdeka("HARI MALAYSIA");
  // which scene plays for each of the calendar's festivals (festivals.js ids)
  const FEST = { cny: "cny", lantern: "cny", chapgohmei: "cny", raya: "raya", aidilfitri: "raya", haji: "raya", duanwu: "duanwu", midautumn: "midautumn", deepavali: "deepavali", halloween: "halloween" };
  // the festival's 小M wears what the 小M on the button wears that day (festival-theme.js → XiaoM.OUTFIT), so he lands dressed
  const dressed = id => { const o = OUTFIT[id] || ["", ""]; return () => CAM(o[0], o[1]); };
  // every festival is a mini-theatre (cele2d-theatre.js): a little 8 s story, then the greeting
  const TH = window.Cele2DTheatre && window.Cele2DPeople && window.Cele2DPeople.P
    ? window.Cele2DTheatre({ cam: id => dressed(id)(), camHH: CAM, P: window.Cele2DPeople.P, FW, esc }) : null;
  if (TH) { const st3 = document.createElement("style"); st3.id = "cele2d-theatre-css"; st3.textContent = TH.CSS; document.head.appendChild(st3); }
  const genFest = id => OWN[id] ? (B && OWN[id]()) : B && FEST[id] ? window.Cele2DBackup(dressed(id), "").festAct(FEST[id]) : null;
  const flyWrap = h => {   // the first 小M of a scene goes in a fly box of its own (at his group's corner), which carries him in and back
    const t = document.createElement("template"); t.innerHTML = h;
    const m = t.content.querySelector(".c2m"); if (m) { const f = document.createElement("div"); f.className = "c2-fly"; m.replaceWith(f); f.appendChild(m); }
    return t.innerHTML;
  };
  const gen = (cls, h) => `<div class="c2s c2s-gen ${cls}">${flyWrap(h)}</div>`;

  // ---------- the people's own birthday scenes (cele2d-people.js: xiaom.js' PERSON code as it is) ----------
  // Flat stand-ins for xiaom.js' helpers: the same world (2.6x the card, origin at the card's 114, 146), each layer placed in 2D
  // where the old perspective showed it, at that size, and stacked by its depth; props are their front drawing; 小M is the canvas one.
  const PPL = window.Cele2DPeople ? window.Cele2DPeople((() => {
    const U = 2.6, X = sx => (sx - 114) * U, Y = sy => (sy - 146) * U, F = 44, OY = Y(118);
    const proj = (x, y, z) => { const f = z ? 2184 / (2184 - z) : 1; return `translate(${(x * f).toFixed(1)}px, ${(OY + (y - OY) * f).toFixed(1)}px)` + (f !== 1 ? ` scale(${f.toFixed(4)})` : ""); };
    const el = (cls, css, parent) => {
      const d = document.createElement("div"); d.className = cls || ""; d.dataset.g = "1";
      css = (css || "").replace(/translate3d\(([-\d.]+)px,\s*([-\d.]+)px,\s*([-\d.]+)px\)/, (_, x, y, z) => { d.dataset.z = z; return proj(+x, +y, +z); })
        .replace(/scale3d\(([-\d.]+),\s*([-\d.]+),\s*[-\d.]+\)/, "scale($1, $2)");
      if (css) d.style.cssText = css;
      if (d.dataset.z != null) d.style.zIndex = Math.round(+d.dataset.z);
      parent.appendChild(d); return d;
    };
    const place = (parent, at, z) => {   // the outer box of a layer; on 小M (his face, his cake) no perspective, just above him
      const o = document.createElement("div"); o.className = "abs";
      o.style.transform = parent.closest(".c2p-act") ? `translate(${X(at[0])}px, ${Y(at[1])}px)` : proj(X(at[0]), Y(at[1]), z);
      o.dataset.z = z; o.style.zIndex = Math.round(z); parent.appendChild(o); return o;
    };
    function flat(parent, { at, z = 0, cls = "", css = "", html = "" }) {
      const w = at[2] * U, h = (at[3] || at[2]) * U;
      const f = document.createElement("div"); f.className = "flat " + cls.replace(/\bh-cake\b/, "c2p-hcake");
      f.style.cssText = `left:0;top:0;width:${w}px;height:${h}px;${css}`; f.innerHTML = html; place(parent, at, z).appendChild(f); return f;
    }
    function prop(parent, { mk, vb, at, z = 0, cls = "", o = [.5, .5], delay }) {
      const w = at[2] * U, h = (at[3] || at[2] * vb[3] / vb[2]) * U;
      const g = document.createElement("div"); g.className = "abs " + cls;
      g.style.cssText = `transform-origin:${o[0] * w}px ${o[1] * h}px` + (delay != null ? `;animation-delay:${delay}s` : "");
      g.innerHTML = `<svg width="${w}" height="${h}" viewBox="${vb.join(" ")}" style="position:absolute;left:0;top:0;overflow:visible" aria-hidden="true">${mk}</svg>`;
      place(parent, at, z).appendChild(g); return g;
    }
    function M(parent, { hat = "", hold = "", left = 64, top = 84, size = 100, cls = "", delay }) {
      const s = size / 100, cx = left + size * .5, cy = top + size * .615, turn = /\bh-turn\b/.test(cls);
      const pos = document.createElement("div"); pos.className = "abs"; pos.dataset.z = 0; pos.style.cssText = `transform:translate(${X(cx)}px, ${Y(cy)}px) scale(${s});z-index:0`;
      parent.appendChild(pos);
      const act = document.createElement("div"); act.className = "abs c2p-act " + cls.replace(/\bh-turn\b/, "");
      act.style.cssText = "transform-origin:0 99px" + (delay != null ? `;animation-delay:${delay}s` : ""); pos.appendChild(act);
      const u = document.createElement("div"); u.className = "c2pu"; act.appendChild(u);
      u.innerHTML = `<div class="c2m${turn ? " c2p-tf" : ""}">${CAM(hat, hold)}</div>` + (turn ? `<div class="c2m c2p-tb">${MC.html(true, "M, seen from behind", MC.supports(hat, "") ? hat : "", "")}</div>` : "");
      return act;
    }
    const BITS = (parent, cls, l, t, z = F + 40) => [[-30, -28, "#f48020"], [28, -30, "#fff"], [-38, 4, "#f48020"], [38, 2, "#fff"], [-16, -40, "#f48020"], [18, -42, "#fff"], [-24, 24, "#f48020"], [26, 22, "#fff"]]
      .forEach(([x, y, c]) => flat(parent, { at: [l, t, 6, 4], z, cls: "c2pb", css: `--bx:${x * U}px;--by:${y * U}px;background:${c}` }));
    // Michael's dragon: an illustrated Chinese long dragon (green scales, gold belly and mane, antlers, whiskers, glowing eyes, a
    // glowing pearl), facing left like the 1.0 one; segments that bob one after another make the body ripple
    let dn = 0;
    const DG = "#0f2e25", GOLD = "#d9b25c", GOLDD = "#7a5a1e";
    const seg = id => `<svg viewBox="-2 -9 28 36" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e7a5e"/><stop offset=".55" stop-color="#1d5444"/><stop offset="1" stop-color="#143c31"/></linearGradient></defs>
      <path d="M1 7 L4 -5 L7 4 L10 -8 L13 3 L16 -6 L19 4 L22 -4 L24 7 Z" fill="${GOLD}" stroke="${GOLDD}" stroke-width=".7" stroke-linejoin="round"/>
      <ellipse cx="12" cy="13" rx="13" ry="11" fill="url(#${id})" stroke="${DG}" stroke-width="1"/>
      <g fill="none" stroke="#7fc8a6" stroke-width=".6" opacity=".55">${[5, 9, 13].map((y, r) => Array.from({ length: 6 }, (_, k) => `<path d="M${(r % 2 ? 2 : 0) + k * 4} ${y} q2 -2.6 4 0"/>`).join("")).join("")}</g>
      <path d="M0 15 Q12 22 24 15" fill="none" stroke="#8a2a2a" stroke-width="1"/>
      <path d="M0.5 16.5 Q12 24 23.5 16.5 L22.5 20 Q12 27 1.5 20 Z" fill="#e3c784" stroke="${GOLDD}" stroke-width=".6"/>
      <path d="M6 19.5 L6.5 23 M12 20.8 L12 24.8 M18 19.5 L17.5 23" stroke="${GOLDD}" stroke-width=".5" opacity=".7"/></svg>`;
    const head = id => `<svg viewBox="-6 -14 70 64" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#357f63"/><stop offset="1" stop-color="#173f33"/></linearGradient><radialGradient id="${id}e"><stop offset="0" stop-color="#fff4b0"/><stop offset=".5" stop-color="#ffb52e"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient></defs>
      <g transform="translate(58 0) scale(-1 1)">
        <path d="M22 2 L10 -10 L14 2 L-2 -6 L8 8 L-8 8 L4 16 L-10 20 L4 24 L-6 34 L8 30 L2 42 L14 34 L16 46 L22 34 L26 40 L26 28 Z" fill="${GOLD}" stroke="${GOLDD}" stroke-width=".8" stroke-linejoin="round"/>
        <path d="M28 10 C24 2 22 -4 16 -10 M22 -2 L15 -2 M24 2 L18 4 M34 9 C32 0 32 -6 28 -12 M31 -4 L25 -6" fill="none" stroke="#c9a24e" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M14 14 C22 6 38 6 46 14 C52 16 57 20 57 25 C57 29 53 31 47 31 L42 35 C32 39 18 38 12 31 C8 25 9 18 14 14 Z" fill="url(#${id}h)" stroke="${DG}" stroke-width="1.2"/>
        <path d="M30 13 C35 10 41 11 44 15" fill="none" stroke="${DG}" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="38" cy="18" r="5" fill="url(#${id}e)" opacity=".9"/><ellipse cx="38" cy="18" rx="2.6" ry="2" fill="#ffcf4a" stroke="${DG}" stroke-width=".7"/><path d="M38 16.4 V19.6" stroke="#141414" stroke-width=".9"/>
        <circle cx="53" cy="23" r="1.2" fill="${DG}"/>
        <path d="M40 31 L42 34 L44 31 L46 34 L48 31 L50 33.5 L52 30.6" fill="#fff" stroke="${DG}" stroke-width=".6" stroke-linejoin="round"/>
        <path d="M24 34 C26 40 30 44 28 50 C32 46 34 42 36 36 Z" fill="${GOLD}" stroke="${GOLDD}" stroke-width=".7"/>
        <g fill="none" stroke="#7fc8a6" stroke-width=".6" opacity=".5"><path d="M18 22 q2 -2.5 4 0 M22 22 q2 -2.5 4 0 M20 26 q2 -2.5 4 0 M16 26 q2 -2.5 4 0"/></g>
        <path class="m-wh" d="M52 25 C62 26 68 34 64 44 M51 23 C60 16 70 18 72 26" fill="none" stroke="${GOLD}" stroke-width="1.1" stroke-linecap="round"/>
      </g></svg>`;
    const tail = id => `<svg viewBox="0 0 62 44" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e7a5e"/><stop offset="1" stop-color="#143c31"/></linearGradient></defs>
      <path d="M30 14 C44 10 52 4 60 2 C54 10 58 14 62 20 C54 20 52 26 58 34 C48 30 42 32 36 30 Z" fill="${GOLD}" stroke="${GOLDD}" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M0 16 C12 14 22 14 32 18 C30 22 26 26 18 27 C10 28 4 28 0 30 Z" fill="url(#${id}t)" stroke="${DG}" stroke-width="1"/>
      <path d="M0 26 C10 25 20 26 28 22" fill="none" stroke="#e3c784" stroke-width="2.4"/></svg>`;
    const leg = (id, pearl) => `<svg viewBox="0 0 24 26" width="100%" height="100%" aria-hidden="true"><path d="M14 0 C16 6 14 12 10 16 L4 18" fill="none" stroke="#1d5444" stroke-width="6" stroke-linecap="round"/><path d="M14 0 C16 6 14 12 10 16" fill="none" stroke="#7fc8a6" stroke-width="1" opacity=".5"/>
      <path d="M5 15 L0 13 M4 18 L-1 20 M6 20 L3 24" stroke="#f3e2b0" stroke-width="1.6" stroke-linecap="round"/>${pearl ? "" : ""}</svg>`;
    function dragon(parent, big) {
      const k = "dg" + (++dn) + (big ? "b" : "r"), N = 11;
      // the body hangs in a long curve from the raised head (left) down under 小M and up to the tail (right), thinning as it goes
      const P = Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return { x: 62 + t * 146, y: 150 + 28 * Math.sin(Math.PI * t) - 10 * t * t, s: 42 - 18 * t }; });
      const L = P[N - 1];
      flat(parent, { at: [L.x - 4, L.y - 34, 64, 46], z: -20, cls: "m-seg", css: "--dl:-1.7s", html: tail(k) });
      for (let i = N - 1; i >= 0; i--) { const q = P[i]; flat(parent, { at: [q.x - q.s / 2, q.y - q.s * .62, q.s, q.s * 36 / 28], z: -i, cls: "m-seg", css: `--dl:${(-i * .15).toFixed(2)}s`, html: seg(k + "s" + i) }); }
      flat(parent, { at: [P[1].x - 12, P[1].y + 10, 20, 22], z: 2, cls: "m-seg", css: "--dl:-.15s", html: leg(k) });
      flat(parent, { at: [P[8].x - 6, P[8].y + 6, 16, 18], z: -9, cls: "m-seg", css: "--dl:-1.2s", html: leg(k) });
      flat(parent, { at: [P[1].x - 26, P[1].y + 26, 18, 18], z: 3, cls: "m-seg", css: "--dl:-.15s;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fffbe0,#ffd75e 45%,#e0901c 80%);box-shadow:0 0 16px 7px rgba(255,200,80,.55)" });
      flat(parent, { at: [-12, 88, 92, 84], z: 4, cls: "m-seg", css: "--dl:.15s", html: head(k) });
    }
    return { el, flat, prop, M, BITS, esc, X, Y, U, F, dragon };
  })()) : null;
  // a group is stacked by the nearest thing in it, as the old 3D had it
  function zfix(n) {
    let m = -Infinity;
    for (const ch of n.children) { const z = ch.dataset.z != null ? +ch.dataset.z : ch.dataset.g ? zfix(ch) : 0; if (z > m) m = z; }
    if (m === -Infinity) m = 0;
    if (n.dataset.g && n.dataset.z == null) n.style.zIndex = Math.round(m);
    return n.dataset.z != null ? +n.dataset.z : m;
  }
  const PFILL = { hang: ["#141a2e", "#16233a"], mun: ["#070b18", "#0f1912"], michael: ["#141d36", "#f3d9b8"] };
  function person(key, name) {
    const { scene, light, ov } = PPL.make(key, name); zfix(scene);
    const [top, bottom] = PFILL[key] || ["#000", "#000"];   // the sky and the ground carry on to the screen's edges
    const storm = key === "michael" ? `<i class="c2p-storm"></i><i class="c2p-rain"></i>` : "";
    return `<i class="c2p-fill" style="background:linear-gradient(${top} 300px, ${bottom} 520px)"></i><div class="c2pw m25s">${scene.outerHTML}</div>${storm}<div class="m25-light${light ? " " + light : ""}"></div>` + (ov.length ? `<div class="m25s m25-ov">${ov.join("")}</div>` : "");
  }

  const has = id => !!SCENES[id] && MC.supports(SCENES[id][0], SCENES[id][1]);
  function html(id, me) {
    const [hat, hold, top, make] = SCENES[id], s = make(me), wrap = x => s.shake ? `<div class="gr xm-shake">${x}</div>` : x;
    const m = `<div class="c2m ${s.me}">${MC.html(false, "M", hat, hold)}</div>`;
    return `<div class="c2s c2s-${id}"><div class="c2-back">${wrap(s.back)}</div><div class="c2-fly${top ? " c2-over" : ""}">${s.shake ? `<div class="c2-sh xm-shake">${m}</div>` : m}</div><div class="c2-front">${wrap(s.front)}</div></div>`;
  }
  // a celebration this file draws → { html(me), theatre }. c carries what celebrate.js picked: c.fest (festival id), c.act
  // (birthday scene 01–12), c.person / c.pname (someone with a scene of their own, and the name on it)
  function pick(c) {
    if (!c) return null;
    if (c.person === "michael" && TH && TH.has("michael")) return { dur: 10500, sfx: "th:michael", html: () => gen("c2t c2t-michael", TH.html("michael")) };   // the boss: his own premiere
    if (c.person) return PPL && PPL.PEOPLE.indexOf(c.person) >= 0 ? { dur: 8500, html: () => gen("c2s-p c2s-p-" + c.person, person(c.person, c.pname || c.person)) } : null;
    const id = c.fest || (c.type === "festival" ? String(c.key || "").split(":").pop() : "");
    if (c.type === "festival") {
      if (has(id)) return { theatre: true, html: me => html(id, me) };
      if (TH && TH.has(id)) return { dur: 8500, sfx: "th:" + id, html: () => gen("c2t c2t-" + id, TH.html(id)) };
      const h = genFest(id); return h ? { html: () => gen("c2s-" + id, h) } : null;
    }
    if (!B) return null;
    if (TH && c.type === "birthday-festival" && id) { const k = FEST[id] || "cny"; return { dur: 8500, sfx: "th:bdfest", html: () => gen("c2t c2t-bdfest", TH.html("bdfest", k, B.FSHORT[id] || B.FSHORT[k] || "", id)) }; }
    if (TH && (c.type === "birthday" || c.type === "others-birthday") && c.act && TH.has("bd" + c.act)) return { dur: 8500, sfx: "th:bd" + c.act, html: () => gen("c2t c2t-bd" + c.act, TH.html("bd" + c.act)) };
    if (c.type === "birthday-festival" && id) return { html: () => gen("c2s-bdfest", B.bdFestAct(B.FSHORT[id] ? id : "cny", "party")) };
    if ((c.type === "birthday" || c.type === "others-birthday") && c.act) return { html: () => gen("c2s-bd", B.BUNT + B.actHtml(c.act, "party")) };
    return null;
  }

  // the 小M on screen right now, outside the scene: the biggest one you can see
  function resident() {
    let best = null, bw = 0;
    document.querySelectorAll(".m25.mc").forEach(r => {
      if (r.closest("#cele")) return;
      const b = rect(r);
      if (b.width < 8 || b.bottom < 0 || b.right < 0 || b.top > innerHeight || b.left > innerWidth) return;
      if (getComputedStyle(r).visibility === "hidden" || !r.offsetParent) return;
      if (b.width > bw) { best = r; bw = b.width; }
    });
    return best;
  }
  // the same moment of his breathing, blinking and looking round: every CSS animation of one 小M's skeleton set to the other's
  function sync(from, to) {
    if (!from.getAnimations || !to.getAnimations) return;
    const key = a => (a.effect && a.effect.target ? a.effect.target.className : "") + "|" + (a.animationName || "");
    const t = new Map(); from.getAnimations({ subtree: true }).forEach(a => { if (a.animationName) t.set(key(a), a.currentTime); });
    to.getAnimations({ subtree: true }).forEach(a => { const v = t.get(key(a)); if (a.animationName && v != null) try { a.currentTime = v; } catch (e) {} });
  }
  // where the box `el` (in stage px, at `at`) has to move and scale to sit exactly on the screen rect R
  function onto(stage, at, R) {
    const S = rect(stage), k = S.width / 229 || 1, s = R.width / (at.w * k);
    return { s, x: (R.left - S.left) / k - at.x * s, y: (R.top - S.top) / k - at.y * s };
  }
  const tr = d => `translate(${d.x.toFixed(2)}px, ${d.y.toFixed(2)}px)${d.r ? ` rotate(${d.r.toFixed(4)}rad)` : ""} scale(${d.s.toFixed(4)})`;

  // ---------- the hand-off in a Backup scene: his scene moves on while he flies, so he is steered to it frame by frame ----------
  // Three still points in his group give its place, size and turn on screen right now (the group may itself be moving); each
  // frame the fly box puts him at the point between his spot (p = 0) and where the scene has him (p = 1), at the size between.
  function probes(par) {
    return [[0, 0], [100, 0], [0, 100]].map(([x, y]) => { const i = document.createElement("i"); i.className = "c2-probe"; i.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:0;height:0`; par.appendChild(i); return i; });
  }
  function place(c, p) {
    const [a, b, d] = c.pr.map(i => rect(i)), ax = (b.left - a.left) / 100, ay = (b.top - a.top) / 100, bx = (d.left - a.left) / 100, by = (d.top - a.top) / 100;
    const det = ax * by - bx * ay || 1, toL = (X, Y) => { const dx = X - a.left, dy = Y - a.top; return [(dx * by - dy * bx) / det, (ax * dy - ay * dx) / det]; };
    const sc = Math.hypot(ax, ay) || 1, f = c.f, r = rect(c.inner), [lx, ly] = toL(r.left + r.width / 2, r.top + r.height / 2);
    // where the scene has him, with no fly, and how big: his box times the scene's own scale on him (a pop-up starts small)
    let k = 1; try { const m = new DOMMatrix(getComputedStyle(c.inner).transform); k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; } catch (e) {}
    const r0 = f.r || 0, ux = (lx - f.x) / f.s, uy = (ly - f.y) / f.s, cx = Math.cos(r0) * ux + Math.sin(r0) * uy, cy = -Math.sin(r0) * ux + Math.cos(r0) * uy, wn = (c.inner.offsetWidth || 1) * k;
    const R = c.R, [rx, ry] = toL(R.left + R.width / 2, R.top + R.height / 2), rw = R.width / sc;
    const lift = c.lift * Math.sin(Math.PI * p), dx = rx + (cx - rx) * p, dy = ry + (cy - ry) * p - lift, s = (rw + (wn - rw) * p) / wn;
    // his group may be turned (riding a diving dragon): he leaves his spot upright and takes on its turn as he arrives
    let q = -Math.atan2(ay, ax) * (1 - p); q = Math.abs(q) < 1e-4 ? 0 : q;
    const cs = Math.cos(q), sn = Math.sin(q);
    c.f = { s, r: q, x: dx - s * (cs * cx - sn * cy), y: dy - s * (sn * cx + cs * cy) };
    c.fly.style.transform = p >= 1 ? "" : tr(c.f);
  }
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function steer(c, ms, from, to, ease, then) {
    const t0 = performance.now();
    const step = now => { const t = Math.min(1, (now - t0) / ms); place(c, from + (to - from) * ease(t)); if (t < 1) c.raf = requestAnimationFrame(step); else { c.raf = 0; if (then) then(); } };
    c.raf = requestAnimationFrame(step);
  }
  const outfitOf = r => r ? [r.dataset.hat || "", r.dataset.hold || ""] : ["", ""];
  function confetti(host) {
    const d = document.createElement("div"); d.className = "c2-conf"; d.setAttribute("aria-hidden", "true");
    let h = ""; for (let i = 0; i < 14; i++) h += `<i class="c2-cf" style="left:${(i * 7.1 + 3) % 100}%;--w:${i % 2 ? 6 : 8}px;--h:${i % 2 ? 10 : 5}px;background:${i % 3 === 1 ? "#fff" : "#f48020"};--dx:${(i % 2 ? 1 : -1) * (4 + i % 4 * 4)}px;--fall:${Math.round(innerHeight * .6 + (i * 37) % 140)}px;--rot:${i % 2 ? 340 : -280}deg;--d:${2.4 + (i % 5) * .3}s;--dl:${(1 + (i * .23) % 1.6).toFixed(2)}s"></i>`;
    d.innerHTML = h; host.appendChild(d); return d;
  }

  let cur = null;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // opt.k: the stage's scale; opt.start(): called when the scene starts (after the fly-in for a theatre), e.g. its sound
  function open(stage, opt) {
    opt = opt || {};
    const fly = stage.querySelector(".c2-fly"), inner = fly && fly.querySelector(".c2m"), root = inner && inner.querySelector(".m25");
    if (!fly || !root) return;
    root.dataset.zoom = String(opt.k || 1);
    const res = resident(), T = [], gen = !!stage.querySelector(".c2s-gen");
    cur = { stage, fly, inner, root, res, T, gen };
    if (res) sync(res, root);
    const cele = stage.closest("#cele"); if (gen && cele && !still() && !stage.querySelector(".c2s-p, .c2t")) cur.conf = confetti(cele);
    if (gen) return openGen(cur, opt);
    let d = null;
    if (!still()) {
      const S = rect(stage), k = S.width / 229 || 1, b = rect(inner);
      const at = { x: (b.left - S.left) / k, y: (b.top - S.top) / k, w: b.width / k };
      // no 小M on screen (a page without him): he comes up from below the screen's bottom edge
      const R = res ? rect(res) : { left: innerWidth / 2 - b.width / 2, top: innerHeight + 24, width: b.width };
      d = onto(stage, at, R);
      fly.style.transform = tr(d);
    }
    // the hand-over happens on the frame his canvas in the scene has his picture: one frame, not a blank and not two of him
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!cur || cur.root !== root) return;
      MC.redraw(root);
      if (res) res.style.visibility = "hidden";
      fly.style.transform = "";
      if (d) {
        const chim = stage.querySelector(".c2s-christmas");   // into the chimney: up over the roof, then down into it
        const kf = chim ? [{ transform: tr(d), easing: OUT }, { transform: `translate(${(d.x * .25).toFixed(1)}px, -84px)`, offset: .62, easing: FALL }, { transform: "none" }]
          : [{ transform: tr(d), easing: OUT }, { transform: `translate(${(d.x * .4).toFixed(1)}px, ${(d.y * .4 - 22).toFixed(1)}px) scale(${((d.s + 1) / 2).toFixed(3)})`, offset: .55, easing: "cubic-bezier(.3, 0, .2, 1)" }, { transform: "none" }];
        fly.animate(kf, { duration: H, fill: "backwards" });
      }
    }));
    if (opt.start) T.push(setTimeout(opt.start, H));
    // Dongzhi: he comes in over the fogged window; once it is wiped open round him he is back in the room, behind the breath and the gift
    if (fly.classList.contains("c2-over")) T.push(setTimeout(() => fly.classList.remove("c2-over"), H + 2500));
  }
  function openGen(c, opt) {
    const { fly, inner, root, res, T } = c;
    // he arrives in what he wears on his spot, and changes into the scene's outfit as he lands (a little hop)
    const want = outfitOf(root), had = outfitOf(res);
    if (res && (want[0] !== had[0] || want[1] !== had[1])) { root.dataset.hat = had[0]; root.dataset.hold = had[1]; }
    if (opt.start) opt.start();
    if (still()) { requestAnimationFrame(() => requestAnimationFrame(() => { if (cur !== c) return; MC.redraw(root); if (res) res.style.visibility = "hidden"; root.dataset.hat = want[0]; root.dataset.hold = want[1]; })); return; }
    c.pr = probes(fly.parentElement); c.f = { x: 0, y: 0, s: 1 }; c.lift = 26;
    const b = rect(inner);
    c.R = res ? rect(res) : { left: innerWidth / 2 - b.width / 2, top: innerHeight + 24, width: b.width, height: b.height };
    place(c, 0);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (cur !== c) return;
      place(c, 0); MC.redraw(root);
      if (res) res.style.visibility = "hidden";
      steer(c, H, 0, 1, easeOut, () => {
        if (root.dataset.hat !== want[0] || root.dataset.hold !== want[1]) {
          root.dataset.hat = want[0]; root.dataset.hold = want[1];
          root.classList.remove("hop"); requestAnimationFrame(() => { if (cur === c) root.classList.add("hop"); }); T.push(setTimeout(() => root.classList.remove("hop"), 800));   // restarted a frame later, not by forcing a layout mid-flight
        }
      });
    }));
  }
  // 1.0.13: the scene's layers that aren't in .c2-back / .c2-front (sky, ground, props) come and go with the rest; 小M himself
  // never fades. Only one end of each fade is given, so a layer's own opacity and movement carry on underneath
  // Layers near him turn solid first and go last, the ones far behind the other way round, so nothing behind the sea or the
  // ground shows through it on the way
  function fade(out) {
    if (!cur || still()) return;
    const L = [];
    for (let e = cur.root; e && e !== cur.stage; e = e.parentElement) {
      const ns = [...e.parentElement.children].filter(n => n !== e && !n.matches(".c2-back, .c2-front, .c2-probe, style")); if (ns.length) L.push(ns);
    }
    const D = out ? BACK - 100 : 500, one = L.length < 2;
    L.forEach((ns, i) => { const far = one ? 0 : i / (L.length - 1), late = out ? 1 - far : far, dur = one ? D : D * .5;
      ns.forEach(n => n.animate(out ? [{ offset: 1, opacity: 0 }] : [{ offset: 0, opacity: 0 }], { delay: one ? 0 : late * D * .5, duration: dur, easing: out ? "ease-in" : "ease-out", fill: out ? "forwards" : "backwards" })); });
  }
  // flies back to his spot from wherever the scene has him; returns how long that takes
  function close() {
    if (!cur) return 0;
    const c = cur, { stage, fly, inner, root, T } = c; T.forEach(clearTimeout); T.length = 0;
    if (c.raf) { cancelAnimationFrame(c.raf); c.raf = 0; }
    if (still()) return 0;
    const res = c.res && c.res.isConnected ? c.res : resident();
    c.res = res;
    if (c.gen) {
      // the scene stops where it is (his breathing and blinking go on); he straightens up and flies home in his own outfit
      stage.getAnimations({ subtree: true }).forEach(a => { const t = a.effect && a.effect.target; if (t && t.closest && t.closest(".m25")) return; a.pause(); });
      const from = getComputedStyle(inner).transform; inner.style.animation = "none"; inner.style.transform = from;
      inner.animate([{ transform: from }, { transform: "none" }], { duration: BACK, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "forwards" });
      const b = rect(inner);
      c.R = res ? rect(res) : { left: innerWidth / 2 - b.width / 2, top: innerHeight + 24, width: b.width, height: b.height };
      if (!c.pr) { c.pr = probes(fly.parentElement); c.f = { x: 0, y: 0, s: 1 }; c.lift = 26; }
      const back = outfitOf(res); if (res) { root.dataset.hat = back[0]; root.dataset.hold = back[1]; }
      steer(c, BACK, 1, 0, easeInOut);
      return BACK;
    }
    const fromFly = getComputedStyle(fly).transform, fromMe = getComputedStyle(inner).transform, fromLook = (root.querySelector(".m25r") ? getComputedStyle(root.querySelector(".m25r")).transform : "none");
    fly.getAnimations().forEach(a => a.cancel());
    inner.style.animation = "none"; inner.style.transform = fromMe;
    const r = root.querySelector(".m25r"); if (r) { r.style.animation = "none"; r.style.transform = fromLook; }
    fly.classList.add("c2-over");
    const at = { x: inner.offsetLeft, y: inner.offsetTop, w: inner.offsetWidth };
    const R = res ? rect(res) : { left: innerWidth / 2 - at.w, top: innerHeight + 24, width: rect(inner).width };
    const d = onto(stage, at, R);
    const o = { duration: BACK, easing: "cubic-bezier(.3, 0, .2, 1)", fill: "forwards" };
    fly.animate([{ transform: fromFly === "none" ? "none" : fromFly }, { transform: `translate(${(d.x * .6).toFixed(1)}px, ${(d.y * .6 - 26).toFixed(1)}px) scale(${((d.s + 1) / 2).toFixed(3)})`, offset: .45 }, { transform: tr(d) }], o);
    inner.animate([{ transform: fromMe }, { transform: "none" }], o);
    if (r) r.animate([{ transform: fromLook }, { transform: "none" }], o);
    return BACK;
  }
  // the scene is being taken down: the 小M on his spot is back, in the same frame
  function done() {
    if (!cur) return;
    const { res, root, T, conf } = cur; T.forEach(clearTimeout); if (cur.raf) cancelAnimationFrame(cur.raf); cur = null;
    if (conf) conf.remove();
    if (res) { sync(root, res); res.style.visibility = ""; MC.redraw(res); }
  }
  return { pick, open, close, done, fade, active: () => !!cur, H, rect };
})();

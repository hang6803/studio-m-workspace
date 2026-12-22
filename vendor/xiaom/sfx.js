/* 小M 音效 — 用 Web Audio 现场合成，不需要音频文件
 *   XiaoMSfx.play('person:hang')      // 跟动画同时调用，音效按时间点自动排好
 *   XiaoMSfx.play(c.sfx)              // XiaoMCelebrate.pick() 返回的 sfx
 *   XiaoMSfx.stop()                   // 立即停掉（锁屏/关闭祝福）
 *   XiaoMSfx.muted = true             // 静音（记在 localStorage）
 *   XiaoMSfx.render('person:mun')     // 离线渲染成 AudioBuffer（录屏配音用）
 * key：person:hang / person:michael / person:mun / fest:<节日 id> / bd（通用生日）/ others（别人生日，一声提示）
 *     / th:<小剧场 id>（1.1 的 8 秒小剧场：th:newyear…、th:bd01…th:bd12、th:bdfest）
 * 浏览器禁止自动播放时（没有任何点击过），play() 什么也不做，不报错。
 */
(function (root) {
  'use strict';
  var KEY = 'xiaom-sfx-muted';

  /* ---------- 合成积木：每个都是 (ctx, out, t[, ...]) ---------- */
  function noiseBuf(ctx) {
    if (ctx._xn) return ctx._xn;
    var b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (ctx._xn = b);
  }
  function env(ctx, g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function tone(ctx, out, t, o) {
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || o.dur));
    if (o.vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibAmt || 8; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + o.dur); }
    env(ctx, g, t, o.a || 0.005, o.g || 0.3, o.dur);
    osc.connect(g).connect(out); osc.start(t); osc.stop(t + o.dur + 0.05);
  }
  function noise(ctx, out, t, o) {
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf(ctx); src.loop = true;
    f.type = o.filter || 'lowpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    env(ctx, g, t, o.a || 0.005, o.g || 0.3, o.dur);
    src.connect(f).connect(g).connect(out); src.start(t, Math.random()); src.stop(t + o.dur + 0.05);
  }

  var S = {
    whoosh: function (c, o, t) { noise(c, o, t, { filter: 'bandpass', f: 300, to: 2600, q: 1.2, a: 0.25, g: 0.35, dur: 0.7 }); },
    boom: function (c, o, t) { tone(c, o, t, { f: 120, to: 35, dur: 0.8, g: 0.8 }); noise(c, o, t, { f: 900, to: 80, dur: 0.9, g: 0.5 }); },
    thud: function (c, o, t) { tone(c, o, t, { f: 160, to: 50, dur: 0.3, g: 0.6 }); noise(c, o, t, { f: 500, to: 100, dur: 0.25, g: 0.3 }); },
    thunder: function (c, o, t) {
      noise(c, o, t, { f: 3000, to: 200, dur: 0.25, g: 0.6 });
      noise(c, o, t + 0.05, { f: 600, to: 60, a: 0.1, dur: 2.2, g: 0.7 });
      [0.3, 0.55, 0.9].forEach(function (d) { noise(c, o, t + d, { f: 400, to: 80, a: 0.05, dur: 0.6, g: 0.4 }); });
    },
    pop: function (c, o, t) { tone(c, o, t, { f: 500, to: 1300, dur: 0.1, g: 0.35 }); },
    sparkle: function (c, o, t) { for (var i = 0; i < 7; i++) tone(c, o, t + i * 0.05, { f: 2000 + Math.random() * 2500, dur: 0.18, g: 0.08, type: 'triangle' }); },
    chime: function (c, o, t) { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(c, o, t + i * 0.09, { f: f, dur: 0.9, g: 0.14, type: 'triangle' }); }); },
    fanfare: function (c, o, t) {
      [[784, 0, 0.12], [1047, 0.13, 0.12], [1319, 0.26, 0.12], [1568, 0.39, 0.5]].forEach(function (n) {
        tone(c, o, t + n[1], { f: n[0], dur: n[2] + 0.15, g: 0.14, type: 'square', a: 0.01 });
        tone(c, o, t + n[1], { f: n[0] / 2, dur: n[2] + 0.15, g: 0.1, type: 'sawtooth', a: 0.01 });
      });
    },
    firework: function (c, o, t) {
      tone(c, o, t, { f: 700, to: 2200, dur: 0.45, g: 0.08 });
      noise(c, o, t + 0.45, { f: 2500, to: 300, dur: 0.5, g: 0.45 });
      for (var i = 0; i < 10; i++) noise(c, o, t + 0.55 + Math.random() * 0.6, { filter: 'highpass', f: 3000, dur: 0.04, g: 0.25 });
    },
    splat: function (c, o, t) { noise(c, o, t, { f: 1400, to: 200, dur: 0.35, g: 0.7 }); tone(c, o, t, { f: 220, to: 60, dur: 0.25, g: 0.5 }); },
    boing: function (c, o, t) { tone(c, o, t, { f: 220, to: 880, slide: 0.15, dur: 0.4, g: 0.25, vib: 18, vibAmt: 40 }); },
    awkward: function (c, o, t) { tone(c, o, t, { f: 392, dur: 0.22, g: 0.18, type: 'triangle' }); tone(c, o, t + 0.25, { f: 370, dur: 0.22, g: 0.18, type: 'triangle' }); tone(c, o, t + 0.5, { f: 349, to: 330, dur: 0.6, g: 0.18, type: 'triangle', vib: 6, vibAmt: 6 }); },
    roar: function (c, o, t) {
      tone(c, o, t, { f: 110, to: 60, dur: 1.2, g: 0.35, type: 'sawtooth', vib: 22, vibAmt: 12, a: 0.08 });
      noise(c, o, t, { filter: 'bandpass', f: 400, to: 200, q: 2, a: 0.1, dur: 1.2, g: 0.4 });
    },
    click: function (c, o, t) { noise(c, o, t, { filter: 'highpass', f: 2000, dur: 0.03, g: 0.4 }); },
    sting: function (c, o, t) {
      [220, 233, 311, 466].forEach(function (f) { tone(c, o, t, { f: f, dur: 0.9, g: 0.16, type: 'sawtooth', a: 0.003 }); });
      noise(c, o, t, { f: 5000, to: 400, dur: 0.6, g: 0.5 });
    },
    vacuum: function (c, o, t) {
      noise(c, o, t, { filter: 'bandpass', f: 400, to: 1800, q: 3, a: 0.2, dur: 1.4, g: 0.35 });
      tone(c, o, t, { f: 110, to: 180, dur: 1.4, g: 0.12, type: 'sawtooth', a: 0.2 });
    },
    shloop: function (c, o, t) { tone(c, o, t, { f: 1200, to: 90, dur: 0.4, g: 0.35 }); },
    waves: function (c, o, t) { noise(c, o, t, { f: 500, to: 300, a: 1, dur: 3.2, g: 0.12 }); noise(c, o, t + 2, { f: 450, to: 250, a: 0.9, dur: 2.6, g: 0.1 }); },
    horn: function (c, o, t) { tone(c, o, t, { f: 420, to: 470, dur: 0.6, g: 0.2, type: 'sawtooth', a: 0.02, vib: 9, vibAmt: 5 }); },
    gong: function (c, o, t) { [98, 147, 233, 311].forEach(function (f, i) { tone(c, o, t, { f: f, dur: 2.4 - i * 0.4, g: 0.22 / (i + 1), a: 0.01 }); }); },
    crackers: function (c, o, t) { for (var i = 0; i < 16; i++) noise(c, o, t + i * 0.07 + Math.random() * 0.04, { filter: 'highpass', f: 1500, dur: 0.05, g: 0.4 }); },
    beep: function (c, o, t) { tone(c, o, t, { f: 880, dur: 0.15, g: 0.2 }); },
    beepHi: function (c, o, t) { tone(c, o, t, { f: 1760, dur: 0.35, g: 0.2 }); },
    // 1.1 小剧场用的几个
    splash: function (c, o, t) { noise(c, o, t, { filter: 'bandpass', f: 1800, to: 500, q: 0.8, a: 0.01, dur: 0.6, g: 0.5 }); noise(c, o, t + 0.08, { filter: 'highpass', f: 3000, dur: 0.35, g: 0.2 }); },
    bonk: function (c, o, t) { tone(c, o, t, { f: 600, to: 300, dur: 0.18, g: 0.4, type: 'triangle' }); tone(c, o, t, { f: 180, to: 90, dur: 0.15, g: 0.4 }); },
    chomp: function (c, o, t) { [0, 0.12].forEach(function (d) { noise(c, o, t + d, { filter: 'bandpass', f: 900, q: 2, dur: 0.07, g: 0.5 }); tone(c, o, t + d, { f: 140, to: 80, dur: 0.07, g: 0.3 }); }); },
    drum: function (c, o, t) { tone(c, o, t, { f: 90, to: 45, dur: 0.35, g: 0.8 }); noise(c, o, t, { f: 300, to: 80, dur: 0.12, g: 0.3 }); },
    pfft: function (c, o, t) { noise(c, o, t, { filter: 'bandpass', f: 700, to: 300, q: 1.5, a: 0.02, dur: 0.3, g: 0.25 }); },
    knock: function (c, o, t) { [0, 0.16].forEach(function (d) { tone(c, o, t + d, { f: 220, to: 160, dur: 0.08, g: 0.5, type: 'triangle' }); noise(c, o, t + d, { f: 800, dur: 0.05, g: 0.3 }); }); },
    tweet: function (c, o, t) { [0, 0.14].forEach(function (d) { tone(c, o, t + d, { f: 2400, to: 3600, dur: 0.09, g: 0.12 }); }); },
    putt: function (c, o, t) { for (var i = 0; i < 4; i++) { tone(c, o, t + i * 0.18, { f: 70, to: 50, dur: 0.1, g: 0.4, type: 'square' }); noise(c, o, t + i * 0.18, { f: 400, dur: 0.08, g: 0.2 }); } },
    clap: function (c, o, t) { noise(c, o, t, { filter: 'bandpass', f: 1500, q: 1, dur: 0.08, g: 0.7 }); tone(c, o, t, { f: 300, to: 150, dur: 0.06, g: 0.3, type: 'triangle' }); },
    shutter: function (c, o, t) { noise(c, o, t, { filter: 'highpass', f: 2500, dur: 0.025, g: 0.5 }); noise(c, o, t + 0.06, { filter: 'highpass', f: 2000, dur: 0.03, g: 0.35 }); },
    cheer: function (c, o, t) { for (var i = 0; i < 4; i++) noise(c, o, t + i * 0.05, { filter: 'bandpass', f: 900 + i * 300, q: 0.8, a: 0.25, dur: 1.6, g: 0.12 }); },
        achoo: function (c, o, t) { tone(c, o, t, { f: 300, to: 520, slide: 0.35, dur: 0.4, g: 0.15, type: 'triangle', a: 0.2 }); noise(c, o, t + 0.4, { filter: 'bandpass', f: 1200, to: 400, q: 0.7, dur: 0.35, g: 0.6 }); }
  };

  /* ---------- 每段动画的音效时间表（秒），和 xiaom.js 的动画对齐 ---------- */
  var FESTIVAL = {
    newyear: [['beep', 0], ['beep', 0.8], ['beep', 1.6], ['beepHi', 2.4], ['firework', 2.2], ['firework', 2.9], ['horn', 2.7], ['fanfare', 3.0]],
    cny: [['gong', 0.1], ['crackers', 0.8], ['pop', 2.3], ['sparkle', 2.4]],
    chapgohmei: [['chime', 0.2], ['whoosh', 1.0], ['pop', 1.2], ['pop', 1.9], ['pop', 2.6]],
    aidilfitri: [['chime', 0.3], ['sparkle', 1.6], ['chime', 2.6]],
    haji: [['chime', 0.3], ['sparkle', 1.4], ['chime', 2.6]],
    wesak: [['chime', 0.4], ['sparkle', 1.2], ['sparkle', 2.2]],
    duanwu: [['whoosh', 0.2], ['thud', 1.9], ['chime', 2.4]],
    merdeka: [['horn', 0.2], ['thud', 0.6], ['thud', 1.2], ['thud', 1.8], ['firework', 2.2], ['fanfare', 2.7], ['firework', 3.0]],
    malaysiaday: [['horn', 0.2], ['thud', 0.6], ['thud', 1.2], ['thud', 1.8], ['firework', 2.2], ['fanfare', 2.7], ['firework', 3.0]],
    midautumn: [['whoosh', 0.1], ['chime', 0.9], ['sparkle', 1.8]],
    deepavali: [['chime', 0.4], ['pop', 0.5], ['pop', 0.85], ['pop', 1.2], ['pop', 1.55], ['pop', 1.9], ['sparkle', 2.3]],
    dongzhi: [['pop', 0.6], ['boing', 0.9], ['boing', 1.45], ['chime', 2.2]],
    christmas: [['chime', 0.2], ['whoosh', 1.4], ['boing', 1.7], ['sparkle', 2.2]]
  };
  var CUES = {
    'person:hang': [['waves', 0], ['boing', 3.6], ['awkward', 4.1], ['pop', 5.15], ['whoosh', 5.7], ['splat', 6.4], ['fanfare', 6.9]],
    'person:michael': [['thunder', 0.35], ['roar', 0.9], ['whoosh', 1.0], ['whoosh', 2.5], ['boom', 3.8], ['chime', 4.6], ['sparkle', 5.0], ['thud', 5.65], ['firework', 5.8], ['firework', 6.1], ['fanfare', 6.0], ['firework', 6.4]],
    'person:mun': [['click', 0.8], ['click', 0.9], ['click', 1.05], ['click', 1.25], ['thud', 1.4], ['sting', 1.82], ['boing', 2.05], ['pop', 3.25], ['vacuum', 3.8], ['shloop', 4.75], ['boom', 5.5], ['whoosh', 5.75], ['thud', 6.05], ['fanfare', 6.25], ['firework', 6.2], ['firework', 6.5], ['firework', 6.8]],
    bd: [['horn', 0.4], ['pop', 2.3], ['sparkle', 2.4], ['chime', 2.9]],
    others: [['chime', 0]]
  };
  // 1.1 小剧场（cele2d-theatre.js，8 秒的小故事）：跟每个故事的节点对齐（秒，从场景开始算）
  var FW = function (dl) { return ['firework', Math.max(0, dl - 0.45)]; };
  var THEATRE = {
    newyear: [['beep', 1.1], ['beep', 1.9], ['beepHi', 2.7], ['pfft', 3.7], ['awkward', 4.1], ['boom', 5.0], ['crackers', 5.05], FW(5.8), FW(6.0), FW(6.3), FW(6.6), FW(6.9), ['fanfare', 6.0]],
    cny: [['gong', 1.0], ['pfft', 2.2], ['pop', 2.6], ['crackers', 2.62], ['pop', 2.95], ['pop', 3.3], ['crackers', 3.32], ['pop', 3.65], ['pop', 4.0], ['crackers', 4.0], ['whoosh', 4.1], ['sparkle', 5.6], ['boing', 6.0], ['fanfare', 6.1]],
    chapgohmei: [['chime', 0.3], ['whoosh', 1.5], ['splash', 2.6], ['boing', 3.6], ['whoosh', 4.0], ['bonk', 5.0], ['awkward', 5.2], ['chime', 6.0], ['sparkle', 6.1]],
    raya: [['pop', 1.2], ['pop', 1.5], ['pop', 1.8], ['pop', 2.1], ['whoosh', 2.9], ['pfft', 4.0], FW(4.9), FW(5.1), FW(5.4), ['sparkle', 5.0], ['chime', 6.0]],
    haji: [['chime', 0.4], ['chime', 2.2], ['sparkle', 4.2], ['whoosh', 4.25], ['chime', 5.8], ['sparkle', 6.0]],
    duanwu: [['waves', 0], ['drum', 1.1], ['drum', 1.6], ['drum', 2.1], ['drum', 2.35], ['drum', 2.6], ['drum', 2.85], ['whoosh', 3.3], ['chomp', 3.9], ['splash', 5.0], ['fanfare', 5.15], ['sparkle', 5.2]],
    midautumn: [['chime', 0.3], ['pop', 1.6], ['whoosh', 2.4], ['chomp', 4.1], ['awkward', 4.5], ['boing', 5.7], ['pop', 5.4], ['pop', 5.75], ['pop', 6.05], ['chime', 6.0]],
    deepavali: [['pop', 1.2], ['pop', 1.65], ['pop', 2.1], ['pop', 2.55], ['pfft', 3.3], ['pfft', 3.8], ['awkward', 3.9], ['whoosh', 4.8], ['sparkle', 4.95], FW(5.2), FW(5.4), FW(5.7), ['fanfare', 6.0]],
    wesak: [['chime', 1.0], ['chime', 2.4], ['sparkle', 3.5], ['sparkle', 4.8], ['chime', 6.0]],
    merdeka: [['thud', 1.44], ['thud', 1.84], ['thud', 2.24], ['awkward', 2.9], ['thud', 3.2], ['thud', 3.7], ['boing', 4.6], ['whoosh', 4.9], ['horn', 5.4], FW(5.6), FW(5.9), ['fanfare', 6.0], FW(6.2), ['horn', 6.3], FW(6.5), ['horn', 7.2]],
    bd01: [['putt', 2.5], ['awkward', 2.9], ['whoosh', 4.6], ['sparkle', 5.9], ['fanfare', 6.0]],
    bd02: [['waves', 0], ['whoosh', 3.0], ['splash', 4.1], ['pop', 5.0], ['boing', 5.05], ['fanfare', 6.0]],
    bd03: [['beep', 1.0], ['beep', 1.45], ['beepHi', 1.9], ['achoo', 2.0], ['click', 2.4], ['awkward', 2.8], ['beep', 3.9], ['beep', 4.3], ['beepHi', 4.7], ['click', 5.2], ['sparkle', 5.3], ['fanfare', 6.0]],
    bd04: [['chime', 0.3], ['tweet', 3.2], ['click', 3.6], ['click', 3.9], ['whoosh', 4.5], ['tweet', 4.7], ['sparkle', 5.4], ['fanfare', 6.0]],
    bd05: [['awkward', 1.8], ['bonk', 4.4], ['boing', 4.5], ['thud', 5.4], ['sparkle', 5.5], ['fanfare', 6.0]],
    bd06: [['boing', 1.3], ['thud', 1.7], ['knock', 2.56], ['knock', 3.2], ['knock', 3.84], ['pop', 4.6], ['sparkle', 4.6], ['fanfare', 6.0]],
    bd07: [['whoosh', 1.0], ['pop', 3.4], ['pop', 4.4], ['thud', 5.9], ['fanfare', 6.0]],
    bd08: [['whoosh', 1.2], ['click', 2.4], ['click', 2.9], ['whoosh', 3.4], ['boing', 3.45], ['thud', 5.9], ['sparkle', 6.6], ['fanfare', 6.0]],
    bd09: [['beep', 1.0], ['beep', 1.6], ['beepHi', 2.2], ['pfft', 2.9], ['bonk', 3.2], ['boom', 3.7], ['whoosh', 3.7], FW(4.4), FW(4.6), FW(4.8), FW(5.0), ['boing', 5.9], ['fanfare', 6.0]],
    bd10: [['whoosh', 3.1], ['thud', 3.75], ['awkward', 3.9], ['whoosh', 4.6], ['thud', 5.4], ['sparkle', 5.0], ['fanfare', 6.0]],
    bd11: [['whoosh', 1.8], ['boing', 2.6], ['whoosh', 3.3], ['pop', 3.95], ['awkward', 4.0], ['achoo', 4.6], ['splat', 5.0], ['fanfare', 6.0]],
    bd12: [['clap', 1.3], ['thud', 2.4], ['sting', 2.9], ['clap', 3.6], ['whoosh', 4.0], ['clap', 5.4], ['sparkle', 5.5], ['fanfare', 6.2]],
    michael: [['sparkle', 0.4], ['shutter', 1.0], ['shutter', 1.3], ['shutter', 1.7], ['shutter', 2.0], ['shutter', 2.4], ['shutter', 2.8], ['shutter', 3.1], ['chime', 2.6], ['whoosh', 3.5], ['beep', 4.5], ['beep', 5.0], ['beepHi', 5.5], ['gong', 6.0], ['fanfare', 6.05], ['cheer', 6.1], ['shutter', 6.2], ['shutter', 6.4], ['chime', 7.0], ['thud', 7.6], ['sparkle', 7.6], ['shutter', 7.7], ['shutter', 7.8], ['cheer', 8.0], FW(8.1), FW(8.4), FW(8.7), FW(9.0), ['fanfare', 8.2], ['shutter', 8.4]],
        bdfest: [['awkward', 1.6], ['whoosh', 3.2], ['boing', 4.4], ['thud', 4.5], ['sparkle', 5.0], ['fanfare', 5.6], ['chime', 6.4]]
  };
  THEATRE.aidilfitri = THEATRE.raya; THEATRE.malaysiaday = THEATRE.merdeka;
  function cues(key) {
    if (CUES[key]) return CUES[key];
    if (key && key.indexOf('th:') === 0) return THEATRE[key.slice(3)] || null;
    if (key && key.indexOf('fest:') === 0) return FESTIVAL[key.slice(5)] || [['chime', 0.3], ['sparkle', 1.5]];
    if (key && key.indexOf('bdfest:') === 0) return [['horn', 0.4], ['chime', 2.0], ['sparkle', 3.0]];
    return null;
  }
  function schedule(ctx, out, key, t0) {
    var list = cues(key);
    if (!list) return 0;
    var end = 0;
    list.forEach(function (c) { S[c[0]](ctx, out, t0 + c[1]); end = Math.max(end, c[1] + 2.5); });
    return end;
  }
  function master(ctx) {
    var comp = ctx.createDynamicsCompressor(), g = ctx.createGain();
    g.gain.value = 0.8; comp.connect(g).connect(ctx.destination);
    comp._out = g;
    return comp;
  }

  var ctx = null, live = [];
  var api = {
    get muted() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } },
    set muted(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} },
    play: function (key) {
      if (!key || api.muted || !cues(key)) return false;
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = ctx || new AC();
        if (ctx.state === 'suspended') ctx.resume();
        if (ctx.state !== 'running' && ctx.state !== 'suspended') return false;
        api.stop();   // 一次只播一段，不叠加
        var m = master(ctx); live.push(m);
        schedule(ctx, m, key, ctx.currentTime + 0.05);
        return true;
      } catch (e) { return false; }
    },
    // 提前准备：新建 AudioContext（慢设备上要 30–200 ms）和噪声缓冲，然后马上挂起，不占声卡。
    // 之后 play() 只是排时间点，庆祝场景开场那一帧不会再因为音效卡住。声音完全一样。
    warm: function () {
      if (ctx || api.muted) return;
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      try { ctx = new AC(); noiseBuf(ctx); if (ctx.state === 'running' && ctx.suspend) ctx.suspend(); } catch (e) { ctx = null; }
    },
    // 在一次点击/按键里调用：让提前建好的 AudioContext 被浏览器「允许发声」（Safari/WebKit 只认手势里的 resume），
    // 然后再挂起；之后庆祝场景里 play() 的 resume 才一定有声音
    unlock: function () {
      if (!ctx || ctx.state !== 'suspended' || api._ok) return;
      api._ok = true;
      try { ctx.resume().then(function () { if (!live.length && ctx.suspend) ctx.suspend(); }, function () { api._ok = false; }); } catch (e) { api._ok = false; }
    },
    stop: function () {   // 立即停掉正在播的音效（锁屏、关闭祝福时）
      live.forEach(function (m) { try { m._out.disconnect(); } catch (e) {} });
      live = [];
    },
    render: function (key, seconds, rate) {
      rate = rate || 44100;
      var OC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
      var c = new OC(2, Math.ceil(rate * (seconds || 9)), rate);
      schedule(c, master(c), key, 0.05);
      return c.startRendering();
    },
    keys: function () { return Object.keys(CUES).concat(Object.keys(FESTIVAL).map(function (k) { return 'fest:' + k; })); },
    SOUNDS: S
  };
  root.XiaoMSfx = api;
})(typeof self !== 'undefined' ? self : this);

/* ==========================================================
   おと：効果音はその場で合成。BGM（music.js）と声（voice.js・names.js）は録音を鳴らす
   ========================================================== */
const Snd = (() => {
  let ac, out, mus, vox, bus = null, on = true, bgm = true, step_ = 0, song = null, want = '', talk = [], said = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const wake = () => {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ac = new A(); out = ac.createGain(); out.gain.value = .5;
      const lim = ac.createDynamicsCompressor();
      out.connect(lim); lim.connect(ac.destination); mus = ac.createGain(); mus.gain.value = .3; mus.connect(lim); vox = ac.createGain(); vox.gain.value = 1.15; vox.connect(lim);
      /* 広い部屋のような ひびき */
      const n = ac.sampleRate * 1.7 | 0, ir = ac.createBuffer(2, n, ac.sampleRate), rv = ac.createConvolver(), wet = ac.createGain(); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } rv.buffer = ir; wet.gain.value = .22; out.connect(rv); rv.connect(wet); wet.connect(lim);
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* 古い端末 */ }   // マナーモードでも鳴るようにする
      try { const a = new Audio('data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA'); a.loop = true; a.playsInline = true; a.play().catch(() => {}); } catch { /* 鳴らせなくてもよい */ }
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
  };
  const ok = () => ac && on;
  /* 録音した音 */
  const bufs = new Map(), load = (k, b64) => { if (!bufs.has(k)) bufs.set(k, new Promise((y, n) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); ac.decodeAudioData(a.buffer, y, n); })); return bufs.get(k); };
  const fade = (g, v, d) => { const T = ac.currentTime; g.gain.cancelScheduledValues(T); g.gain.setValueAtTime(g.gain.value, T); g.gain.linearRampToValueAtTime(v, T + d); };
  const drop = (d = .7) => { const s = song; song = null; if (s && ac) { fade(s.g, 0, d); try { s.o.stop(ac.currentTime + d + .05); } catch { /* もう止まっている */ } } };
  const play = async (name, { vol = 1, loop = true, late = 0 } = {}) => { if (!window.MUSIC || !MUSIC[name]) return; const [d, L] = MUSIC[name]; let b; try { b = await load('m' + name, d); } catch { return; } if (loop && want !== name || !ok()) return; const o = ac.createBufferSource(), g = ac.createGain(); o.buffer = b; g.gain.value = loop ? 0 : vol; o.connect(g); g.connect(mus); if (loop) { o.loop = true; o.loopStart = .25; o.loopEnd = .25 + L; drop(); song = { name, o, g }; fade(g, vol, .9); } o.start(ac.currentTime + late, loop ? .25 : 0); };
  /* オルゴールの音 */
  const bell = (n, t = 0, v = .26, d = 1.1) => {
    if (!ok()) return;
    const T = ac.currentTime + t;
    [[1, 1], [2, .3], [4.02, .13]].forEach(([m, a]) => {
      const o = ac.createOscillator(), q = ac.createGain();
      o.frequency.value = hz(n) * m;
      q.gain.setValueAtTime(0, T); q.gain.linearRampToValueAtTime(v * a, T + .006); q.gain.exponentialRampToValueAtTime(.0004, T + d / Math.sqrt(m));
      o.connect(q); q.connect(bus || out); o.start(T); o.stop(T + d + .05);
    });
  };
  /* 高さがすべる音 */
  const slide = (pts, v, type = 'sine', t = 0, tone = 0) => {
    if (!ok()) return;
    const T = ac.currentTime + t, end = T + pts[pts.length - 1][0], o = ac.createOscillator(), q = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(pts[0][1], T);
    pts.slice(1).forEach(([s, f]) => o.frequency.exponentialRampToValueAtTime(f, T + s));
    q.gain.setValueAtTime(0, T); q.gain.linearRampToValueAtTime(v, T + .03); q.gain.setValueAtTime(v, T + (end - T) * .6); q.gain.exponentialRampToValueAtTime(.0004, end);
    if (tone) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 1.4; b.frequency.setValueAtTime(tone, T); b.frequency.linearRampToValueAtTime(tone * 1.9, T + (end - T) * .4); b.frequency.linearRampToValueAtTime(tone * .8, end); o.connect(b); b.connect(q); } else o.connect(q);
    q.connect(bus || out); o.start(T); o.stop(end + .05);
  };
  const hiss = (d, v, f0, f1, t = 0) => {
    if (!ok()) return;
    const T = ac.currentTime + t, len = Math.ceil(ac.sampleRate * d), b = ac.createBuffer(1, len, ac.sampleRate), z = b.getChannelData(0);
    for (let i = 0; i < len; i++) z[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), q = ac.createGain();
    s.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(f1, T + d);
    q.gain.setValueAtTime(0, T); q.gain.linearRampToValueAtTime(v, T + d * .3); q.gain.linearRampToValueAtTime(0, T + d);
    s.connect(f); f.connect(q); q.connect(bus || out); s.start(T);
  };
  const ROOT = { dress: 72, hair: 74, head: 79, neck: 76, shoes: 71, hand: 77 };
  const TUNE = [76, 79, 74, 79, 72, 76, 81, 81, 77, 79, 76, 72, 74, 77, 71, 74, 79, 77, 74, 71];   // ピアノをさわるたびに 1音ずつ進む曲
  return {
    wake, set: v => { on = v; if (!v) { drop(.1); } else Snd.again(); }, setBgm: v => { bgm = v; if (v) Snd.again(); else drop(.3); },
    /* BGM：場面ごとの曲。同じ曲なら そのまま続ける */
    music: (n, vol = 1) => { want = n; Snd.vol = vol; if (!ok() || !bgm || song && song.name === n) return; play(n, { vol }); }, again: () => { const n = want; if (n && !song) Snd.music(n, Snd.vol); },
    stop: () => { want = ''; drop(.5); }, jingle: n => { if (ok() && bgm) play(n, { loop: false, vol: 1.25 }); },
    /* 声：録音を順につなげて話す。話すあいだは BGMを小さくする。録音がないときは false */
    hush_: () => { said++; talk.forEach(o => { try { o.stop(); } catch { /* 終わっている */ } }); talk = []; },
    speak: async L => { if (!ac) return; Snd.hush_(); const id = said; let B; try { B = await Promise.all(L.map(([k, d]) => load(k, d))); } catch { return; } if (id !== said || !ac) return; let t = ac.currentTime + .02; fade(mus, .13, .12); B.forEach(b => { const o = ac.createBufferSource(); o.buffer = b; o.connect(vox); o.start(t); talk.push(o); t += b.duration - .05; }); setTimeout(() => { if (id === said) fade(mus, .3, .6); }, (t - ac.currentTime) * 1000); },
    foot: g => { hiss(.07, g ? .07 : .05, g ? 1500 : 420, g ? 900 : 260); if (!g) slide([[0, 150], [.06, 90]], .07); },
    bird: () => { const f = 2300 + Math.random() * 900; for (let i = 0; i < 2 + Math.random() * 3; i++) slide([[0, f], [.05, f * 1.28], [.11, f * .92]], .025, 'sine', i * .16); },
    pop: () => slide([[0, 420], [.09, 860]], .2),
    off: () => slide([[0, 760], [.13, 330]], .2),
    soft: (r = Math.random()) => bell([72, 74, 76, 79, 81, 84][Math.floor(r * 5.99)], 0, .1, .7),
    wear: (s, k) => { const r = ROOT[s] + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][k]; bell(r); bell(r + 7, .07, .2); bell(r + 12, .14, .2); },
    step: (i = 0) => { bell([72, 74, 76, 79, 81, 84][i], 0, .24); bell([72, 74, 76, 79, 81, 84][i] + 12, .05, .12); },
    meow: () => slide([[0, 520], [.14, 900], [.34, 780], [.55, 470]], .3, 'sawtooth', 0, 900),
    fan: () => { [[67, 0], [72, .13], [76, .26], [79, .39], [84, .56], [88, .56], [91, .56]].forEach(([n, t]) => bell(n, t, .24, 1.7)); },
    snap: () => { hiss(.07, .5, 3200, 1800); hiss(.09, .4, 1500, 900, .1); bell(88, .16, .14); bell(93, .22, .12); },
    drape: () => { hiss(.55, .16, 500, 1500); [84, 79, 76].forEach((n, i) => bell(n, i * .06, .05, .6)); },
    bloom: (r = Math.random()) => { const n = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93][Math.floor(r * 9.99)]; bell(n, 0, .24); },
    /* お城の中のもの */
    note: () => { bell(TUNE[step_++ % TUNE.length], 0, .3, 1.6); },
    tone: (i = 0) => bell([72, 74, 76, 79, 81, 84, 86, 88][i % 8], 0, .26, 1.5),
    harp: () => [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91].forEach((n, i) => bell(n, i * .055, .16, 1.8)),
    chime: () => [84, 88, 91, 96].forEach((n, i) => bell(n, i * .09, .13, 1.6)),
    splash: () => { hiss(.7, .2, 900, 2600); [79, 83, 86].forEach((n, i) => bell(n, .1 + i * .08, .1, .8)); },
    rustle: () => { hiss(.35, .12, 2600, 1500); hiss(.3, .1, 2200, 3400, .22); },
    pon: () => slide([[0, 260], [.1, 620], [.2, 480]], .22, 'triangle'),
    open: () => { slide([[0, 180], [.35, 330]], .1, 'triangle'); [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => bell(n, .25 + i * .07, .2, 1.5)); },
    door: () => { hiss(.5, .14, 300, 900); bell(76, .3, .16); bell(83, .42, .14); },
    /* あそびの音 */
    fly: () => { slide([[0, 520], [.45, 1500]], .05, 'sine'); hiss(.45, .05, 1600, 5200); [88, 91, 95].forEach((n, i) => bell(n, .12 + i * .07, .06, .7)); },
    pour: () => { for (let i = 0; i < 12; i++) slide([[0, 420 + i * 26 + Math.random() * 90], [.07, 620 + i * 34 + Math.random() * 120]], .075, 'sine', i * .12); hiss(1.5, .12, 900, 2100); },
    sip: () => { hiss(.5, .10, 1800, 4200); slide([[0, 300], [.4, 620]], .03, 'sine', .05); slide([[0, 240], [.1, 170]], .12, 'sine', .62); },
    munch: () => { hiss(.09, .46, 1500, 700); hiss(.07, .36, 1900, 900, .1); slide([[0, 210], [.06, 140]], .1, 'triangle'); },
    blow: () => { hiss(.95, .3, 700, 1500); hiss(.8, .12, 2400, 3600, .05); },
    water: () => { hiss(2.7, .12, 1900, 3300); for (let i = 0; i < 26; i++) slide([[0, 700 + Math.random() * 900], [.05, 1300 + Math.random() * 900]], .03, 'sine', i * .1 + Math.random() * .06); },
    sniff: () => { hiss(.35, .1, 2600, 1500); hiss(.45, .12, 2900, 1700, .45); },
    swish: () => hiss(.8, .22, 500, 1300),
    boing: () => { slide([[0, 170], [.09, 420], [.2, 260], [.32, 380], [.46, 300]], .2, 'triangle'); },
    tada: () => { [[67, 0], [72, .1], [76, .2], [79, .3], [84, .42], [88, .42], [91, .42], [96, .55]].forEach(([n, t]) => bell(n, t, .2, 2.2)); hiss(.9, .07, 1500, 7000, .3); },
    key: (n, v = .7) => { if (!ok()) return; const T = ac.currentTime, f = hz(n), q = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, T); lp.frequency.exponentialRampToValueAtTime(f * 2.4, T + 1.2); q.gain.setValueAtTime(0, T); q.gain.linearRampToValueAtTime(.34 * v, T + .005); q.gain.exponentialRampToValueAtTime(.12 * v, T + .22); q.gain.exponentialRampToValueAtTime(.0005, T + 2.2); [[1, 1], [2.001, .5], [3.003, .26], [4.01, .16], [5.02, .08]].forEach(([m, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.value = a; o.connect(g); g.connect(lp); o.start(T); o.stop(T + 2.3); }); lp.connect(q); q.connect(bus || out); hiss(.02, .08 * v, 3000, 1500); },
    orgel: () => [[84, 0], [88, .3], [91, .6], [88, .9], [86, 1.2], [89, 1.5], [93, 1.8], [89, 2.1], [84, 2.4], [88, 2.7], [91, 3.0], [96, 3.3]].forEach(([n, t]) => { bell(n, t, .17, 1.8); bell(n - 24, t, .07, 1.2); }),
    drum: (i = 0) => { const f = [92, 132, 184][i % 3]; slide([[0, f * 1.9], [.05, f], [.3, f * .8]], .5, 'sine'); hiss(.12, .22, 900, 300); },
    skate: () => { hiss(.7, .10, 3800, 2300); hiss(.35, .05, 5200, 4200, .1); },
    roll: () => { hiss(1.05, .24, 500, 900); for (let i = 0; i < 7; i++) hiss(.06, .16, 1400, 800, i * .15); },
    trot: () => { [0, .13].forEach(t => { slide([[0, 620], [.05, 420]], .2, 'triangle', t); hiss(.04, .13, 1500, 900, t); }); },
    quack: () => { [0, .22, .5].forEach(t => slide([[0, 640], [.05, 760], [.15, 520]], .16, 'sawtooth', t, 1100)); },
    /* どうぶつの声など */
    wan: () => { [0, .2].forEach(t => slide([[0, 340], [.04, 640], [.12, 300]], .26, 'sawtooth', t, 1500)); },
    hihin: () => { slide([[0, 760], [.07, 1180], [.13, 960], [.20, 1230], [.27, 930], [.34, 1120], [.42, 840], [.50, 1000], [.60, 720], [.74, 520]], .20, 'sawtooth', 0, 1700); hiss(.35, .07, 900, 500, .62); },
    ryu: () => { [[0, 0], [.26, 120]].forEach(([t, u]) => slide([[0, 560 + u], [.07, 980 + u], [.16, 1240 + u], [.24, 1020 + u]], .15, 'triangle', t)); },
    pen: () => { [0, .16, .34].forEach(t => slide([[0, 520], [.05, 760], [.12, 560]], .14, 'triangle', t)); },
    poppo: () => { [[0, .5], [.62, .9]].forEach(([t, d]) => { [523, 659, 784].forEach(f => slide([[0, f * .97], [.06, f], [d, f * .985]], .085, 'triangle', t)); hiss(d, .05, 1800, 2400, t); }); },
    gatan: () => { [0, .11].forEach(t => { slide([[0, 170], [.05, 95]], .22, 'triangle', t); hiss(.05, .12, 900, 400, t); }); },
    awa: () => { const f = 380 + Math.random() * 260; slide([[0, f], [.05, f * 1.55], [.09, f * 2.1]], .07, 'sine', 0); if (Math.random() < .6) slide([[0, f * 1.3], [.06, f * 2.5]], .05, 'sine', .09); },   // ぷくっ
    iruka: () => { [[0, 0], [.13, 180], [.26, 60], [.42, 320]].forEach(([t, u]) => slide([[0, 1250 + u], [.045, 2050 + u], [.10, 1500 + u]], .085, 'sine', t)); },   // きゅいきゅい
    kata: () => { hiss(.035, .16, 2600, 1500); slide([[0, 210], [.03, 130]], .12, 'triangle', 0); hiss(.03, .07, 1400, 900, .05); },   // ミシン
    choki: () => { hiss(.05, .28, 5200, 3000); hiss(.06, .32, 6800, 4200, .07); bell(100, .07, .05, .2); },   // はさみ
    ding: () => { bell(91, 0, .30, 1.8); bell(96, .16, .28, 2.0); },
    bubble: () => slide([[0, 700], [.06, 1250]], .09),
    whoosh: () => { hiss(1.2, .20, 500, 2600); slide([[0, 300], [.9, 900]], .05, 'sine'); },
    quietBgm: v => { if (ac) fade(mus, v ? .05 : .3, .5); },
    /* へんしん：和音が1つずつ高くなる */
    charge: () => { slide([[0, 260], [.85, 1250]], .08, 'triangle'); hiss(.9, .1, 500, 4600); [67, 71, 74, 79, 83, 86].forEach((n, k) => bell(n, k * .12, .15, .9)); },
    pulse: () => Snd.music('henshin', 1.15),
    quiet: () => { if (want === 'henshin') Snd.stop(); },
    beam: (i = 0) => { const r = [72, 74, 76, 79, 81, 84][i % 6]; [0, 4, 7, 12, 16].forEach((n, k) => bell(r + n, k * .05, .17, .9)); hiss(.45, .06, 2600, 7200); },
    burst: () => { hiss(.75, .17, 700, 5600); [60, 64, 67, 72, 76, 79, 84].forEach((n, k) => bell(n, k * .03, .2, 1.8)); },
    finale: () => { Snd.jingle('tada'); hiss(1.1, .12, 1200, 7000); [[60, 0], [67, 0], [72, 0], [76, .14], [79, .28], [84, .42], [88, .6], [91, .6], [96, .6], [72, .6], [64, .6]].forEach(([n, t]) => bell(n, t, .2, 2.6)); },
    night: () => [[79, 0], [76, .5], [72, 1], [74, 1.5], [71, 2], [67, 2.5], [72, 3.1]].forEach(([n, t]) => bell(n, t, .17, 2)),
    state: () => [want, song && song.name, talk.length, ac && ac.state],
    hush: () => { drop(.05); if (ac) ac.suspend().catch(() => {}); }
  };
})();

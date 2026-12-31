/* ==========================================================
   あそびの しくみ
   ========================================================== */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms)), rand = n => Math.floor(Math.random() * n), pick = a => a[rand(a.length)], frame = () => new Promise(r => requestAnimationFrame(r));
  const app = $('#app'), gl = $('#gl'), KEY = 'henshin-hime-v1', PICS = 'henshin-hime-p1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ORDER = ['dress', 'hair', 'head', 'neck', 'shoes', 'hand', 'megane'], CATS = [...ORDER, 'eye'];
  const KANA = { dress: 'どれす', hair: 'かみ', head: 'かんむり', neck: 'くびかざり', shoes: 'くつ', hand: 'もちもの', megane: 'めがね', eye: 'めの いろ' };
  const NAME = { dress: 'ドレス', hair: '髪', head: 'かんむり', neck: '首飾り', shoes: 'くつ', hand: '持ち物', megane: 'めがね' };
  const FREE = ['head', 'neck', 'hand', 'megane'];            // はずしてもよいもの
  const SPOT = { dress: [0, 6, 3.4], hair: [0, 15.4, 3.4], head: [0, 18.6, 1.4], neck: [0, 11.6, 1.5], shoes: [0, .8, 1.6], hand: [HOLD.x, HOLD.y + .5, HOLD.z + .4], megane: [0, 14.4, 2.9], eye: [0, 14.4, 2.9] };

  /* ---- おぼえておくこと ---- */
  const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0;
  const cleanLook = o => {
    o = o && typeof o === 'object' ? o : {};
    const L = { skin: int(o.skin, SKIN.length), eye: int(o.eye, EYES.length) };
    for (const s of ORDER) { if (Array.isArray(o[s])) { const i = int(o[s][0], SLOTS[s].length); L[s] = [i, int(o[s][1], colsOf(s, i).length)]; } else L[s] = FREE.includes(s) ? null : [0, 0]; }
    return L;
  };
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { mem = {}; }
  const set = Object.assign({ limit: 10, sound: true, music: true, voice: true, name: '', light: false, wide: false }, mem.set);
  let look = cleanLook(mem.look || { head: [0, 0], neck: [0, 0] }), used = Date.now() - (mem.last || 0) > 30 * 60000 ? 0 : +mem.used || 0, counts = mem.counts && typeof mem.counts === 'object' ? mem.counts : {};
  if (!mem.uchi) Object.assign(look, { skin: 4, eye: 4, hair: [12, 10] });   // はじめの1回は、この子の姿にする
  let here = Array.isArray(mem.photos) ? mem.photos : [];   // 保存先につながるまで、この端末に置く写真
  /* げんてい品：見つけたものだけ えらべる */
  const TK = TAKARA(ORDER), got = new Set((Array.isArray(mem.got) ? mem.got : []).filter(k => TK.some(t => t.s + t.i === k))), shut_ = (s, i) => !!SLOTS[s][i].heya && !got.has(s + i), openOf = s => SLOTS[s].map((_, i) => i).filter(i => !shut_(s, i));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ uchi: 1, got: [...got], set, look, used, last: Date.now(), counts, photos: here.slice(0, 60) })); } catch { /* 保存できなくても遊べる */ } };
  let cat_ = 'dress', scene = 'room', place = 6, moving = true, asleep = false, lastTouch = Date.now();
  const shades = Object.fromEntries(ORDER.map(s => [s, SLOTS[s].map((_, i) => look[s] && look[s][0] === i ? look[s][1] : 0)])), shadeOf = (s, i) => s === 'hair' ? look.hair[1] : s === 'eye' ? 0 : shades[s][i], cur = s => s === 'eye' ? [look.eye, 0] : look[s];   // 目の色は 番号だけを おぼえる

  /* ---- こえ ---- */
  const NARROW = { 8: .16, 9: .24 };   // すその せまい ドレス（にんぎょひめ・きもの）は 小またで歩く
  let unlocked = false, waiting = null; const sound = f => unlocked ? f() : (waiting = f);
  const unlock = () => { Snd.wake(); if (!unlocked) { unlocked = true; if (waiting) waiting(); waiting = null; setTimeout(tune, 60); } }; ['pointerup', 'touchend', 'click', 'keydown'].forEach(n => document.addEventListener(n, unlock, { passive: true }));
  /* 話す：言葉（録音のキー）か、その並び。'@' は「〇〇ひめ」。録音がない言葉は、端末の読み上げ機能で話す */
  const hira = t => t.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)), title = () => set.name + 'ひめ';
  const device = text => {
    const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) return; const vs = S.getVoices().filter(v => /^ja/i.test(v.lang)); if (S.getVoices().length && !vs.length) return; const rank = v => (/enhanced|premium|拡張|プレミアム|natural|online/i.test(v.name) ? 4 : 0) + (/siri|o-ren|kyoko|google|nanami/i.test(v.name) ? 2 : 0), ja = vs.sort((a, b) => rank(b) - rank(a))[0];
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ja-JP'; if (ja) u.voice = ja; u.rate = .98; u.pitch = 1.08; if (S.speaking || S.pending) S.cancel(); S.speak(u);
  };
  const say = x => {
    if (!set.voice) return; const L = [].concat(x), clip = k => { const v = k === '@' ? (window.NAMES || {})[hira(set.name)] : (window.VOICE || {})[k]; return v && [k === '@' ? 'n' + hira(set.name) : 'v' + k, v]; }, C = L.map(clip); if (window.speechSynthesis) speechSynthesis.cancel();
    if (C.every(Boolean)) { Snd.speak(C); return; } Snd.hush_(); device(L.map(k => k === '@' ? set.name + '姫、' : /^f\d/.test(k) ? 'こんにちは。' : k.replace(/^o:/, '')).join(''));
  };
  if (window.speechSynthesis) speechSynthesis.getVoices();
  const extra = f => new Promise(y => { const s = document.createElement('script'); s.src = f + '.js' + (self.VER || ''); s.onload = s.onerror = () => y(); document.body.append(s); }); let namesIn = null; const names = () => namesIn || (namesIn = extra('names'));
  const praise = () => { const w = pick(['すてき！', 'わあ、かわいい！', 'きらきらだね！', 'とってもにあうよ！']); say(set.name && Math.random() < .6 ? ['@', w] : w); };
  /* 場面に合う曲 */
  const tune = () => { if (scene === 'castle') place === 6 ? Snd.music('town', .8) : place === 2 || place === 5 ? Snd.music('night', 1.1) : Snd.music('castle', 1.1); else if (scene === 'sleep') Snd.music('night', .7); else if (scene === 'room' || scene === 'album') Snd.music('room', .95); };

  /* ==== 3D ==== */
  let R, env, mirror, cam, kira, hime, neko, hen = null, world = null, post = null, keyL, fillL, play = null, dpr = 1, dprC = 1, now = 0, last = 0, lost = false; const worlds = new Map(), making = new Map();
  const PLACE = ['hiroma', 'hana', 'hoshi', 'tea', 'ongaku', 'yuki', 'machi', 'ouji'], ROOM = [{ n: 'おおひろま', v: 'おおひろま' }, { n: 'おはなの おんしつ', v: 'おはなのおんしつ' }, { n: 'ほしの とう', v: 'ほしのとう' }, { n: 'おちゃかい', v: 'おちゃかいのへや' }, { n: 'おんがくしつ', v: 'おんがくのへや' }, { n: 'ゆきの にわ', v: 'ゆきのにわ' }, { n: 'おひさまの まち', v: 'おひさまのまち', town: true }, { n: 'おうじさまの へや', v: 'おうじさまのへや' }], ORDER_ = [6, 7, 1, 3, 0, 4, 2, 5];
  /* ---- 画面の向き ----
     端末が横なら そのまま広く使う。端末が縦のまま「よこ」にしたときは、アプリの箱ごと90度回す。size は回したあとの大きさ、free はボタンに隠れない部分の形 */
  const size = { W: 1, H: 1, rot: false }, free = { a: 1 };
  const layout = () => {
    const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight, tall = w < h, rot = set.wide && tall && $('#panel').hidden && $('#naming').hidden, W = rot ? h : w, H = rot ? w : h, st = app.style; if (!w || !h) return;
    Object.assign(size, { W, H, rot }); st.width = rot ? W + 'px' : ''; st.height = rot ? H + 'px' : ''; st.right = st.bottom = rot ? 'auto' : ''; st.transformOrigin = '0 0'; st.transform = rot ? `translateX(${w}px) rotate(90deg)` : ''; st.setProperty('--vw', W / 100 + 'px'); st.setProperty('--vh', H / 100 + 'px');
    const wide = W >= H; [['wide', wide], ['short', wide && H <= 460], ['big', W >= 600], ['slim', W <= 420], ['free', !tall]].forEach(([k, v]) => app.classList.toggle(k, v)); $('#turnBtn').setAttribute('aria-label', rot ? 'たてむきに もどす' : 'よこむきに する'); fit();
  };
  const pt = e => size.rot ? [e.clientY, document.documentElement.clientWidth - e.clientX] : [e.clientX, e.clientY];   // さわった場所を、アプリの箱の中の位置に
  const tan = () => Math.tan(cam.fov * PI / 360), see = (w, h, x, y, z, yaw = 0, pit = 0) => { const d = Math.max(h / 2 / tan(), w / 2 / (tan() * free.a)); return [V(x + Math.sin(yaw) * Math.cos(pit) * d, y + Math.sin(pit) * d, z + Math.cos(yaw) * Math.cos(pit) * d), V(x, y, z)]; };
  const eye = { p: V(0, 9, 50), l: V(0, 9, 0) }, look3 = (g, f, dt) => { const e = 1 - Math.exp(-f * dt); eye.p.lerp(g[0], e); eye.l.lerp(g[1], e); }, aim = () => { cam.position.copy(eye.p); cam.lookAt(eye.l); cam.updateMatrixWorld(); }, snapTo = g => { eye.p.copy(g[0]); eye.l.copy(g[1]); };
  const fit = () => {
    if (!R) return; const wide = size.W >= size.H, inRoom = scene === 'room', el = inRoom && !wide ? $('#scene') : app, W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
    gl.style.cssText = `width:${W}px;height:${H}px`; R.setPixelRatio(post && post.ok ? dprC : dpr); R.setSize(W, H, false); HEYA.px.value = H * dpr / 2 / Math.tan(cam.fov * PI / 360); cam.aspect = free.a = W / H; cam.clearViewOffset();
    if (inRoom && wide) { const l = $('.side.r'), a = l.offsetLeft + l.offsetWidth, b = $('#tray').offsetLeft, m = (a + b) / 2; free.a = (b - a) / H; cam.setViewOffset(W, H, W / 2 - m, 0, W, H); app.style.setProperty('--mid', m + 'px'); }   // 左のボタンと右の棚の まん中に立たせる
    cam.updateProjectionMatrix(); kira.sparks.m.uniforms.uPx.value = H * dpr / 2 / tan(); SUN.line.value = 2 * tan() / H * 1.15;
  };
  const roomShot = (yaw = 0, pit = .115) => see(15.6, 23.6, 0, 9.9, 0, yaw, pit);

  /* ---- 部屋を読みこんで、舞台にする ---- */
  const imgs = {}, viewTex = f => imgs[f] || (imgs[f] = (() => { const t = new T.Texture(); t.colorSpace = T.SRGBColorSpace; t.ready = picture(f).then(i => { t.image = i; t.needsUpdate = true; }, () => {}); return t; })());
  const domes = {}, dome = kind => domes[kind] || (domes[kind] = (() => {
    const c = document.createElement('canvas'), w = c.width = kind === 'day' ? 64 : 2048, h = c.height = kind === 'day' ? 512 : 1024, g = c.getContext('2d'), S = { day: ['#4ba6ee', '#8fcdf8', '#d8f0ff', '#e6f5ff'], night: ['#0e1244', '#28307e', '#5a4fa8', '#8a72c4'], dusk: ['#5a63b4', '#9d8bcb', '#eeb0c4', '#ffd6c4'] }[kind], G_ = g.createLinearGradient(0, 0, 0, h * .56); [0, .42, .84, 1].forEach((p, i) => G_.addColorStop(p, S[i])); g.fillStyle = G_; g.fillRect(0, 0, w, h);
    if (kind !== 'day') { const r = seeded(9); if (kind === 'night') for (let i = 0; i < 90; i++) { const t = i / 90, x = t * w, y = h * (.2 + .1 * Math.sin(t * 6.28)) + (r() - .5) * 90, q = 60 + r() * 120, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(${r() < .5 ? '210,170,255' : '150,190,255'},.10)`); d.addColorStop(1, 'rgba(160,160,255,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); } for (let i = 0; i < (kind === 'night' ? 1500 : 260); i++) { const y = r() ** 1.2 * h * .5, s = .5 + r() ** 5 * 3.2; g.fillStyle = `rgba(255,${245 - r() * 30 | 0},${225 + r() * 30 | 0},${(.35 + r() * .65) * (kind === 'dusk' ? .7 * (1 - y / h * 2) : 1)})`; g.beginPath(); g.arc(r() * w, y, s, 0, 7); g.fill(); } }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.SphereGeometry(520, 40, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide, depthWrite: false, toneMapped: false })); m.material.color.setScalar(kind === 'night' ? 1.5 : 1.12); m.renderOrder = -9; m.raycast = () => {}; return m;
  })());
  const N = n => world.u.nodes[n], at = n => { const o = typeof n === 'string' ? N(n) : n; o.updateWorldMatrix(true, false); return V().setFromMatrixPosition(o.matrixWorld); };
  const make = async key => {
    const P0 = play[key] || {}; if (P0.need) await P0.need(); if (P0.pets) await Promise.all([...new Set(P0.pets.map(q => q[0]))].filter(k => k !== 'neko').map(k => DOBU.need(k))); const g = await loadHeya(R, key), D = g.userData, i = D.info, s = new T.Scene(), i3 = PLACE.indexOf(key), P = play[key] || {}, w = { s, key, kind: '', u: { nodes: D.nodes, meta: D.meta, info: i, X: P.X || i.X, Z: P.Z || i.Z, H: i.H, solid: P.solid || i.solid || [], h: P.h || (() => 0), P, floor: D.floor, mats: D.mats }, env: D.env, env2: D.envTex, flash: 0, glow(k) { this.flash = k; }, free() { D.free(); } };
    s.add(g); w.shaft = shafts(i, { k: i.shaftK }); s.add(w.shaft); if (key === 'heya') { w.kagami = kagami(); s.add(w.kagami); } s.environment = D.env; s.add(dome(i.night === 1 ? 'night' : i.night ? 'dusk' : 'day').clone()); await Promise.all((i.view || []).map(v => { const t = viewTex(v.img || 'view-day.webp'), m = new T.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true, depthWrite: false, fog: false }), o = new T.Mesh(new T.PlaneGeometry(v.w, v.h), m); m.color.setScalar(v.k || 1.12); w.views = (w.views || []).concat(m); o.position.set(...v.p); o.rotation.y = v.ry || 0; if (v.flip) o.scale.x = -1; o.renderOrder = -8; o.raycast = () => {}; s.add(o); return t.ready; }));
    { const a = (self.ATARI || {})[key]; if (a) w.u.at = { X: a[0], Z: a[1], nx: a[2], nz: a[3], n: a[2] * a[3], d: await unzip(a[4]), pets: a[5] }; if (w.u.at) { const b0 = w.u.h, m = w.u.at; w.u.h = (x, z, y) => b0(x, z, y) + yuka(m, x, z); } } for (const [n, o] of Object.entries(D.nodes)) Object.assign(o.userData, { x0: o.position.x, y0: o.position.y, z0: o.position.z, home: { parent: o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() } });
    const keep = world; world = w; try { if (P.pets) w.pets = play.petsIn(P, w); if (P.setup) P.setup(w.u); } finally { world = keep; } w.list = (P.spots || []).map((q, k) => ({ ...q, i: k })); [0, 1].forEach(j => { if (i3 >= 0) w.list.push({ k: 'otakara', i: w.list.length, live: 1, hide: true, pri: 500, j, n: [], at: () => { const t = w.tre && w.tre[j]; return t ? [t.x, t.y + 5.6, t.z] : [0, 0, 0]; }, html: () => { const t = w.tre && w.tre[j]; return t ? `<b class="tp">${UI.pic(t.s, t.i, t.k)}</b>` : ''; }, go: () => getTre(w, j) }); }); w.hits = []; w.list.forEach(q => (q.n || []).forEach(n => D.nodes[n] && w.hits.push([D.nodes[n], q]))); Object.entries(P.also || {}).forEach(([n, f]) => D.nodes[n] && w.hits.push([D.nodes[n], { also: f }])); return w;
  };
  /* つくった部屋は いくつか取っておく（着替えの部屋は ずっと） */
  const load = key => { if (worlds.has(key)) { const w = worlds.get(key); worlds.delete(key); worlds.set(key, w); return Promise.resolve(w); } if (making.has(key)) return making.get(key); const p = make(key).then(w => { worlds.set(key, w); trim(key); return w; }).finally(() => making.delete(key)); making.set(key, p); return p; };
  const trim = now_ => { const L = [...worlds.keys()].filter(k => k !== 'heya' && k !== now_ && worlds.get(k) !== world); while (L.length > 1) { const k = L.shift(), w = worlds.get(k); worlds.delete(k); common.forEach(o => { if (o.parent === w.s) o.removeFromParent(); }); w.free(); } };
  let common = [];
  const SKY = { room: '#ffffff', show: '#ffffff', sleep: '#efecff', castle: ['#fffdfa', '#ffffff', '#f0ecff', '#ffffff', '#fffaf6', '#fff2f2', '#fffdf4', '#fbfcff'] };   // その部屋の明るさの色を、肌と髪にもうつす
  const use = (w, kind) => {
    world = w; w.kind = kind; const s = w.s, i = w.u && w.u.info; SUN.tint.value.set(kind === 'castle' ? SKY.castle[place] : SKY[kind]); if (kind !== 'sleep') s.add(hime.g); if (kind === 'room' || kind === 'castle') s.add(neko); s.add(kira.sparks.o, kira.ribbons.o, kira.rings.o); if (!i) return;
    s.add(keyL, keyL.target, fillL, fillL.target, extras.g); keyL.color.set(i.key ? i.key[0] : '#fff0dc'); keyL.intensity = (i.key ? i.key[1] : 2.2); fillL.color.set(i.fill ? i.fill[0] : '#ffe9f0'); fillL.intensity = i.fill ? i.fill[1] * .6 : .35; w.dir = V(...i.sun).normalize(); HEYA.shD.value.copy(w.dir); HEYA.shK.value = 0; HEYA.shM.value = keyL.shadow.matrix; sun.k0 = keyL.intensity;
  }, sun = { k0: 2 };
  const lamp = () => { const p = hime.g.position; keyL.position.copy(p).addScaledVector(world.dir, 60); keyL.target.position.set(p.x, p.y + 8, p.z); const b = HEYA.blob.value; b[0].set(p.x, world.u.h ? Math.min(p.y, world.u.h(p.x, p.z, p.y) + .2) : p.y, p.z, 5.6 * (1 + Math.max(0, p.y - (me.by || 0)) * .06)); b[1].set(neko.position.x, neko.position.y, neko.position.z, 2.2); for (let i = 0; i < 6; i++) { const q = world.pets && world.pets[i]; if (q && q.o.visible) b[2 + i].set(q.o.position.x, q.o.position.y, q.o.position.z, q.kind === 'uma' ? 5.2 : 2.5 * (q.s || 1)); else b[2 + i].y = -99; }   /* 動物の足もとの影は、いつも同じに（近づいたときだけ 出たり消えたり しないように） */ if (world.kind === 'sleep') b.forEach(q => { q.y = -99; }); };

  const spark = (p, n, o) => kira.sparks.burst(p, n, o), at3 = s => { const [x, y, z] = SPOT[s], a = hime.g.rotation.y; return V(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)).add(hime.g.position); };
  /* 動きの部品：f(進み具合0〜1) */
  const anims = new Set(), anim = (d, f, end) => { const a = { t: 0, d, f, end }; anims.add(a); return a; };
  const busy = new WeakSet(), once1 = (o, d, f, end) => { if (busy.has(o)) return; busy.add(o); const p = o.position.clone(), r = o.rotation.clone(), s = o.scale.clone(); anim(d, q => f(q, p, r, s), () => { o.position.copy(p); o.rotation.copy(r); o.scale.copy(s); busy.delete(o); if (end) end(); }); };
  const hop3 = (o, h = 1.6, n = 2) => once1(o, .3 * n, (q, p, r, s) => { const w = Math.abs(Math.sin(q * PI * n)); o.position.y = p.y + w * h * (1 - q * .5); o.scale.set(s.x * (1.04 - w * .06), s.y * (.95 + w * .08), s.z * (1.04 - w * .06)); }), wag = (o, a = .07, d = 1) => once1(o, d, (q, p, r) => { o.rotation.z = r.z + Math.sin(q * PI * 6) * a * (1 - q); });

  /* お姫さまの しぐさ */
  const me = { yaw: 0, spin: 0, hop: 0, happy: 0, blink: 3, mood: 'open', mood_: null, x: 0, z: 0, tx: 0, tz: 0, v: 0, ph: 0, still: 0, stuck: 0, then: null, by: 0, hold: false, skip: false, look: null, way: null, head: [0, 0, 0], hn: [0, 0, 0] };
  const smile = (s = 1.5) => { me.happy = Math.max(me.happy, s); }, spin = () => { if (Math.abs(me.spin) < 2) { me.spin = TAU; hime.kick(2.4); } }, hop = () => { me.hop = 1; hime.kick(2); };
  const flashes = {};
  const toneOf = s => { const v = cur(s), c = v ? tint(colsOf(s, v[0])[v[1]]) : '#ffb3cd'; const h = {}; new T.Color(c).getHSL(h, T.SRGBColorSpace); return new T.Color().setHSL(h.s < .12 ? .93 : h.h, Math.max(.75, h.s), .84, T.SRGBColorSpace); };   // 暗い色の品でも、光は明るく
  const pops = dt => { for (const k of Object.keys(flashes)) { const a = flashes[k] += dt, u = hime.fx[k], p = cl01(a / .8), o = hime.part[k]; u.uGlow.value = 1 - step(.12, .9, p); const b = 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2; if (k === 'dress') u.uBloom.value = mix(.6, 1, b); if (k === 'hand' && o) o.scale.setScalar(Math.max(.05, b)); if (p >= 1) { delete flashes[k]; u.uGlow.value = 0; u.uBloom.value = 1; } } };
  const flashSlot = s => { flashes[s] = 0; hime.fx[s].uTone.value.copy(toneOf(s)); hime.fx[s].uGlow.value = 1; };
  let pend = 0; const dress3 = () => { pend = 0; hime.set(look); if (world && world.kagami) world.kagami.userData.pop.value = 1; neko.userData.ribbon(ribbonOf(DRESS[look.dress[0]].cols[look.dress[1]])); }, flush = () => { if (pend) { clearTimeout(pend); dress3(); } };
  const Y = { dress: [1, 11, 6.2, 2.4], hair: [19, 10, 4.4, 5], head: [17, 20, 3.4, 2.2], neck: [10.6, 12.8, 2.4, 1.7], shoes: [0, 3, 2.4, 2], hand: [8.6, 12.4, 5, 4], megane: [12.6, 16, 3.6, 3.2] };
  /* 選んだものを 光といっしょに 着せる */
  const change = slot => {
    hime.fx[slot].uTone.value.copy(toneOf(slot)); hime.fx[slot].uGlow.value = 1; const t = '#' + toneOf(slot).getHexString(), [a, b, c, d] = Y[slot], y = hime.g.position.y; kira.ribbons.colors(t, '#ffe08a'); kira.ribbons.u.uOrg.value.copy(hime.g.position); kira.ribbons.run({ y: [a, b], r: [c, d, .3], d: .75, turn: 1.7, w: slot === 'dress' ? .9 : .42 });
    spark(at3(slot), slot === 'dress' ? 34 : 20, { v: slot === 'dress' ? 10 : 5.5, cols: ['#fff3b0', t, '#ffffff', '#ff8fb8'], size: slot === 'dress' ? [.5, 1.2] : [.3, .8], wide: slot === 'dress' ? [2.5, 2.5, 1] : .5 }); if (slot === 'dress' || slot === 'shoes') kira.rings.add(V(hime.g.position.x, y + .12, hime.g.position.z), { r: slot === 'dress' ? 11 : 6, d: .7 });
    clearTimeout(pend); pend = setTimeout(() => { dress3(); flashSlot(slot); if (slot === 'dress') { hime.kick(3); if (!calm) spin(); } else me.hop = Math.max(me.hop, .55); }, 50); smile(1.6);
  };

  /* ==== あそびの 台本を 動かす ==== */
  let act = null, shot = null, bye = false; const STOP = Symbol('stop'), kept = {};
  const live = a => { if (act !== a) throw STOP; };
  const tw = (d, f) => { const a = act; return new Promise((y, n) => { anim(d, q => { if (act === a && f) f(q); }, () => act === a ? y() : n(STOP)); }); }, zzz = d => tw(d);
  const every = (k, f) => { if (act) act.ev = f ? { k, f, a: 0, T: 0 } : null; };
  const until = async (max, min) => { const a = act; let t = 0; me.skip = false; while (t < max && !(me.skip && t >= min)) { await zzz(.1); live(a); t += .1; } };
  const arm = (side, p, o = {}) => hime.arms.reach(side, p, o), nod = (x, y, z) => { me.head = [x, y, z]; };
  const rest = () => { arm('r', null); arm('l', null); };
  /* ジャンプ：ぐっと しゃがんで、ぴょーん。空中で もう一度おすと、くるっと回って もっと高く */
  const jump = () => {
    if (moving || scene !== 'castle' || !world || act) return; if (me.sit) { if (!me.rise) getUp(() => jump()); return; } if (me.hold) return; lastTouch = Date.now(); poseEnd(); const g = hime.g;
    if (!me.j) { me.j = { y: 0, v: 0, n: 0, w: .10, up: 0 }; hime.kick(1.4); if (!busy.has(neko)) setTimeout(() => hop3(neko, 2.6, 1), 130); }
    else if (me.j.n === 1 && me.j.y > .8) { const j = me.j; j.n = 2; j.v = 24; me.spin = TAU; hime.kick(3.4); sound(() => { Snd.fly(); Snd.chime(); }); spark(g.position.clone().add(V(0, 5, 0)), 34, { kinds: [6, 0, 2], cols: STAR_, v: 9, up: 1, size: [.4, 1.1], life: [.7, 1.4] }); kira.rings.add(g.position.clone().add(V(0, 1, 0)), { r: 6, d: .6 }); }
  };
  const STAR_ = ['#fff3b0', '#ffffff', '#ff9ec4', '#a9d8ff', '#cdb0ff'];
  const jumpTick = dt => {   // 高さを かえす
    const j = me.j; if (!j) return 0; if (j.w > 0) { j.w -= dt; me.dip = .75 * Math.min(1, (.10 - j.w) / .07); if (j.w > 0) return 0; j.v = 27; j.n = 1; me.dip = 0; sound(() => { Snd.boing(); if (Math.random() < .5) say('ぴょーん！'); }); smile(1.3); spark(hime.g.position.clone().add(V(0, .4, 0)), 12, { v: 5, up: 1.5, flat: .4, cols: ['#ffffff', '#ffe9f1', '#fff3b0'], size: [.4, .9], life: [.4, .8] }); }
    j.v -= 66 * dt; j.y += j.v * dt; const h = look.hand ? ['l'] : ['r', 'l'], k = cl01(.5 + j.v / 40); h.forEach(s => { const e = s === 'r' ? 1 : -1; arm(s, [e * mix(3.7, 3.3, k), mix(10.6, 14.6, k), 1.3], { pole: [e * 1.2, -.7, -.3] }); }); nod(-.10 * k + .06, 0, 0);
    if (j.y > 0 || j.v > 0) return j.y;
    me.j = null; me.swing = false; rest(); nod(0, 0, 0); hime.kick(4.4); me.land = .22; const p = hime.g.position; kira.rings.add(V(p.x, me.by + .15, p.z), { r: j.n > 1 ? 8 : 5, d: .55 }); spark(V(p.x, me.by + .5, p.z), j.n > 1 ? 30 : 14, { kinds: j.n > 1 ? [6, 3, 0] : [0, 6], cols: STAR_, v: 7, up: 3, flat: .4, size: [.4, 1], life: [.6, 1.2] }); sound(() => { Snd.pon(); if (j.n > 1) Snd.tone(rand(8)); });
    (world.pets || []).forEach((q, i) => { if (q.o.visible && !q.y0 && !q.go && !q.held && !busy.has(q.o) && Math.hypot(q.o.position.x - p.x, q.o.position.z - p.z) < 60) setTimeout(() => { if (!busy.has(q.o)) { hop3(q.o, q.kind === 'uma' ? 1 : 2.2, 1); if (q.o.userData.glad) q.o.userData.glad(.8); } }, 60 + i * 70); }); return 0;
  };
  /* じっとしているときの、かわいいしぐさ（手をふる・ほっぺに手・おじぎ・なげキッス・くるん） */
  let quiet = 0, pose = null, poseT = 3.5, last_ = -1; const both = f => { if (!look.hand) f('r', 1); f('l', -1); }, bell = (t, d, a = .28) => step(0, a, t) * (1 - step(d - a, d, t));
  const POSE = [
    { d: 2.6, f: (t, d) => { const a = Math.sin(t * 9.5); if (t < d - .3) arm('l', [-3.05 - .22 * a, 13.3, 1.35], { pole: [-.8, -1, -.15], hand: [[-.20 - .42 * a, 1, .08], [0, 0, 1]] }); nod(-.03, .10, .10 * bell(t, d)); }, on: () => smile(2.3) },
    { d: 2.9, f: (t, d) => { if (t < d - .35) both((s, k) => arm(s, [k * 1.62, 11.62, 1.72], { pole: [k * 1.3, -.8, .1], hand: [[k * -.12, 1, -.06], [k * -.92, .05, -.38]] })); nod(.03, 0, .15 * Math.sin(t * 2.6) * bell(t, d)); }, on: () => smile(2.6), two: 1 },
    { d: 2.3, f: (t, d) => { const b = bell(t, d, .5); if (t < d - .5) both((s, k) => arm(s, [k * 3.45, 7.75 - .2 * b, .75], { pole: [k, -.5, -.5], hand: [[k * .55, -.62, .5], [k * -.35, -.6, -.65]] })); nod(.30 * b, 0, 0); me.dip = .55 * b; }, on: () => hime.kick(.8) },
    { d: 2.5, f: (t, d) => { if (t < 1.0) arm('l', [-.55, 11.55, 3.0], { pole: [-1.4, -.9, .1], hand: [[.52, .84, -.12], [.15, .10, -1]] }); else if (t < d - .35) arm('l', [-1.9, 11.9, 4.0], { pole: [-1.2, -1, .1], hand: [[-.18, .34, .95], [.10, .95, -.30]] }); nod(.02, 0, -.10 * bell(t, d)); if (t > 1.02 && !pose.k) { pose.k = 1; spark(V(-1.2, 13.2, 4.4).applyAxisAngle(V(0, 1, 0), hime.g.rotation.y).add(hime.g.position), 12, { v: 4.6, up: 2.2, kinds: [1, 1, 0], cols: ['#ff7fa8', '#ffb3cd', '#ffe08a'], size: [.35, .9], wide: .4 }); } }, on: () => smile(2.3) },
    { d: 1.9, f: (t, d) => { nod(0, 0, 0); }, on: () => { smile(1.8); if (!calm) spin(); } },
  ];
  const poseEnd = () => { if (!pose) return; pose = null; me.dip = 0; rest(); nod(0, 0, 0); poseT = 4.5 + Math.random() * 4; };
  const tickPose = dt => { quiet += dt; const k = world && world.kind, ok = !act && !moving && !anims.size && !me.hold && !me.j && !drag && (k === 'room' ? !(zoom.s && zoom.t > 0) && quiet > 1.6 : k === 'castle' && me.still > 2.4); if (!ok) { if (pose) poseEnd(); return; } if (!pose) { if ((poseT -= dt) > 0) return; let i; do { i = Math.floor(Math.random() * POSE.length); } while (i === last_ || (POSE[i].two && look.hand) || (me.sit && (i === 2 || i === 4))); last_ = i; pose = { p: POSE[i], t: 0 }; pose.p.on(); } pose.t += dt; if (pose.t > pose.p.d) poseEnd(); else pose.p.f(pose.t, pose.p.d); };
  const grip = on => hime.part.body.userData.hold(on || !!look.hand);
  /* 部品を持つ：いまの場所から手もとへ飛んでくる。p=手からのずれ（お姫さまの中の向き）, e=傾き */
  const goHome = n => { const o = N(n), h = o && o.userData.home; if (!h) return; h.parent.add(o); o.position.copy(h.p); o.quaternion.copy(h.q); o.scale.copy(h.s); for (const s of ['r', 'l']) if (kept[s] && kept[s].o === o) delete kept[s]; };
  const handAt = (side, p) => { const a = hime.arms[side], h = V().setFromMatrixPosition(a.hand); return h.add(V(...p)); };
  const take = async (n, side, { p = [0, 0, 0], e = [0, 0, 0], b: by = 0, grip: gr, s = 1, fly = .55, at: gp, rate = 9 } = {}) => {
    const o = N(n), h = o.userData.home, a = at(n), s0 = o.scale.x, q0 = o.getWorldQuaternion(new T.Quaternion()), B = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -by), k = { o, p, B, rate, gp: gp && V(...gp).multiplyScalar(h.s.x * s), e: new T.Quaternion().setFromEuler(new T.Euler(...e, 'YXZ')).multiply(B), q: new T.Quaternion(), s: h.s.x * s, on: false }; if (hime.part.hand) hime.part.hand.visible = false; grip(!!gr || true); world.s.attach(o); sound(Snd.fly); arm(side, side === 'r' ? [2.0, 10.8, 3.6] : [-2.0, 10.8, 3.6], { pole: [side === 'r' ? 1.2 : -1.2, -1, .1] });
    await tw(fly, q => { const x = ease(q), g = hime.g, b = handAt(side, p); if (k.gp) b.sub(k.gp.clone().applyQuaternion(k.e)); b.applyMatrix4(g.matrixWorld); o.position.lerpVectors(a, b, x); o.position.y += Math.sin(q * PI) * 3; o.quaternion.slerpQuaternions(q0, k.q.multiplyQuaternions(g.quaternion, k.e), x); o.scale.setScalar(mix(s0, k.s, x)); if (Math.random() < .6) spark(o.position, 1, { v: 1.4, size: [.3, .8], cols: ['#fff3b0', '#ffffff', '#ffc2d6'] }); });
    hime.g.add(o); k.q.copy(k.e); k.on = true; kept[side] = k; o.scale.setScalar(k.s); sound(Snd.pop);
  };
  const tilt = (side, e) => { const k = kept[side]; if (k) k.e.setFromEuler(new T.Euler(...e, 'YXZ')).multiply(k.B); };
  const carry = dt => { for (const s of ['r', 'l']) { const k = kept[s]; if (!k || !k.on) continue; k.q.slerp(k.e, 1 - Math.exp(-k.rate * dt)); k.o.position.copy(handAt(s, k.p)); if (k.gp) k.o.position.sub(k.gp.clone().applyQuaternion(k.q)); k.o.quaternion.copy(k.q); } };
  const put = async n => { const o = N(n), h = o.userData.home; for (const s of ['r', 'l']) if (kept[s] && kept[s].o === o) delete kept[s]; world.s.attach(o); const a = o.position.clone(), q0 = o.quaternion.clone(), s0 = o.scale.x; h.parent.updateWorldMatrix(true, false); const b = h.p.clone().applyMatrix4(h.parent.matrixWorld); sound(Snd.fly); await tw(.5, q => { const x = ease(q); o.position.lerpVectors(a, b, x); o.position.y += Math.sin(q * PI) * 2.6; o.quaternion.slerpQuaternions(q0, h.q, x); o.scale.setScalar(mix(s0, h.s.x, x)); }); goHome(n); if (hime.part.hand) hime.part.hand.visible = true; grip(false); sound(Snd.pop); };
  const face = y => { me.look = y; };
  const walk = async (x, z, yaw) => {
    const a = act, lim = 3.4 + Math.hypot(x - me.x, z - me.z) / 13; let done = false; me.look = null;
    await new Promise((y, n) => {
      walkTo(x, z, () => { done = true; act === a ? y() : n(STOP); });
      zzz(lim).then(async () => {   // 物にひっかかって なかなか着かないときは、魔法でひとっとび
        if (done) return; done = true; me.then = me.goal = null; const [gx, gz] = clear(x, z), g = hime.g, p0 = g.position.clone(), y1 = world.u.h(gx, gz, 99); me.hold = true; sound(Snd.fly);
        await tw(.8, q => { const e = ease(q); g.position.set(mix(p0.x, gx, e), mix(p0.y, y1, e) + Math.sin(q * PI) * 9, mix(p0.z, gz, e)); spark(g.position.clone().add(V(0, 4, 0)), 2, { v: 2, size: [.4, 1], cols: ['#fff3b0', '#ffffff', '#ffc2d6'] }); });
        me.x = me.tx = gx; me.z = me.tz = gz; me.by = y1; me.v = me.stuck = 0; me.hold = false; y();
      }).catch(n);
    });
    if (yaw !== undefined) { me.look = yaw; let k = 0; const o = () => Math.abs((((yaw - me.yaw + PI) % TAU) + TAU) % TAU - PI); while (o() > .12 && k++ < 14) await zzz(.05); }
  };
  const cam3 = (w, h, x, y, z, yaw = 0, pit = .1, base = null) => { shot = w === null ? null : { w, h, x, y, z, yaw, pit, base }; };
  /* 片づけ：途中でやめても、持ち物・腕・頭・カメラを元に戻す */
  const tidy = () => { getOff(); shot = null; me.focus = null; me.lock = false; me.focusY = 0; me.cap = 0; me.hold = false; me.bob = 0; me.dip = 0; if (!me.sit) hime.sitTo = hime.strTo = 0; me.mood_ = null; me.look = null; me.happy = Math.min(me.happy, 1.5); if (hime) { rest(); nod(0, 0, 0); hime.legs.forEach(l => { l.rotation.set(0, 0, 0); }); if (hime.part.hand) hime.part.hand.visible = true; grip(false); hime.g.rotation.set(0, me.yaw, 0); } for (const s of ['r', 'l']) { const k = kept[s]; if (k) { delete kept[s]; Object.entries(world.u.nodes).forEach(([n, o]) => { if (o === k.o) goHome(n); }); } } extras.off(); world.u.ride = 0; };
  const runSpot = async (q, o) => {
    if (act) { me.skip = true; return; } if (me.j) { me.j = null; me.dip = 0; rest(); } const a = act = { q }; me.skip = false; app.classList.add('acting'); lastTouch = Date.now();
    try { await q.go(world.u, o); } catch (e) { if (e !== STOP) console.error(e); } finally { if (act === a) { if (!bye) tidy(); act = null; me.tight = false; app.classList.remove('acting'); if (!bye && !me.sit && world.u.at) { const c = clear(me.x, me.z); if (Math.hypot(c[0] - me.x, c[1] - me.z) > .7) { walkTo(...c); me.look = null; } }   /* 遊びがおわったら、物から 一歩はなれる */ dirty = true; lastTouch = Date.now(); if (bye) { const f = bye; bye = false; tidy(); f(); } } }
  };
  const drop = () => { me.j = null; if (act) { act = null; tidy(); app.classList.remove('acting'); } };

  /* ---- 台本から使う 小物 ---- */
  const extras = (() => {
    const g = G(), o = { g }; let st = null, rb = null, sn = null, fl = [], tr = null, sh = [];
    o.init = () => {
      o.drops = new Drops(); g.add(o.drops.o); st = new T.Mesh(new T.CylinderGeometry(1, .7, 1, 10, 1, true), new T.MeshBasicMaterial({ color: '#b5622a', toneMapped: false })); st.visible = false; g.add(st);
      const c = document.createElement('canvas'); c.width = 4; c.height = 128; const q = c.getContext('2d'), d = q.createLinearGradient(0, 0, 0, 128); [['rgba(255,120,150,0)', 0], ['rgba(255,120,150,.85)', .12], ['rgba(255,190,110,.85)', .28], ['rgba(255,240,130,.85)', .44], ['rgba(150,230,150,.85)', .6], ['rgba(130,200,255,.85)', .76], ['rgba(190,150,255,.8)', .9], ['rgba(190,150,255,0)', 1]].forEach(([k, p]) => d.addColorStop(p, k)); q.fillStyle = d; q.fillRect(0, 0, 4, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      rb = new T.Mesh(new T.RingGeometry(10.5, 14, 60, 1, 0, PI), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, opacity: 0 })); { const P = rb.geometry.attributes.position, U = rb.geometry.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, .5, 1 - (14 - Math.hypot(P.getX(i), P.getY(i))) / 3.5); } rb.visible = false; g.add(rb);
      { const n = 420, a = new Float32Array(n * 3), r = Math.random; for (let i = 0; i < n * 3; i++) a[i] = r(); const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(a, 3)); sn = new T.Points(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: V() }, uP: { value: 900 } }, vertexShader: 'uniform float uT, uP; uniform vec3 uC; varying float vA; void main() { vec3 p = position; p.y = fract( p.y - uT * ( .045 + .03 * fract( p.x * 17. ) ) ); p.x += .02 * sin( uT * .7 + p.z * 40. ); p = ( p - vec3( .5, 0., .5 ) ) * vec3( 150., 74., 130. ) + uC; vec4 m = viewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * m; gl_PointSize = ( .34 + .4 * fract( position.x * 31. ) ) * uP / - m.z; vA = smoothstep( 8., 26., - m.z ) * .85; }', fragmentShader: 'varying float vA; void main() { float r = length( gl_PointCoord - .5 ); gl_FragColor = vec4( vec3( 1.15 ), vA * smoothstep( .5, .12, r ) ); }' })); sn.frustumCulled = false; sn.visible = false; sn.raycast = () => {}; g.add(sn); }
      { const m = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, toneMapped: false, depthWrite: false }), 150); m.frustumCulled = false; m.visible = false; m.raycast = () => {}; tr = { m, L: [], i: 0, p: null }; g.add(m); }
      const wing = document.createElement('canvas'); wing.width = wing.height = 128; const w = wing.getContext('2d'); w.fillStyle = '#fff'; w.beginPath(); w.moveTo(4, 66); w.bezierCurveTo(10, 0, 90, -10, 122, 26); w.bezierCurveTo(126, 60, 60, 70, 4, 68); w.fill(); w.beginPath(); w.moveTo(4, 66); w.bezierCurveTo(50, 62, 104, 76, 92, 108); w.bezierCurveTo(70, 134, 20, 106, 4, 68); w.fill(); w.globalCompositeOperation = 'source-atop'; const e = w.createRadialGradient(10, 66, 6, 10, 66, 120); e.addColorStop(0, 'rgba(255,255,255,1)'); e.addColorStop(.6, 'rgba(255,255,255,.55)'); e.addColorStop(1, 'rgba(120,60,140,.55)'); w.fillStyle = e; w.fillRect(0, 0, 128, 128); w.lineCap = 'round'; w.strokeStyle = 'rgba(96,44,120,.42)'; w.lineWidth = 2.2; [[118, 26, 60, 34], [122, 42, 66, 46], [96, 62, 52, 58], [92, 92, 46, 78], [74, 112, 34, 88], [84, 8, 40, 30]].forEach(([x, y, a, b]) => { w.beginPath(); w.moveTo(5, 67); w.quadraticCurveTo(a, b, x, y); w.stroke(); }); w.fillStyle = 'rgba(255,255,255,.95)'; [[112, 22, 4], [117, 36, 3.4], [114, 49, 2.8], [96, 10, 3.6], [88, 98, 3.4], [76, 112, 3], [92, 85, 2.6]].forEach(([x, y, r]) => { w.beginPath(); w.arc(x, y, r, 0, 7); w.fill(); }); o.wing = new T.CanvasTexture(wing); o.wing.colorSpace = T.SRGBColorSpace;
    };
    o.stream = col => { st.material.color.set(col); return { set: (a, b, r) => { st.visible = true; st.position.copy(a).add(b).multiplyScalar(.5); st.scale.set(r, a.distanceTo(b), r); st.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()); }, off: () => { st.visible = false; } }; };
    o.rainbow = p => { rb.visible = true; rb.position.copy(p).add(V(0, 2, -4)); anim(3.6, q => { rb.material.opacity = Math.sin(q * PI) * .9; rb.scale.setScalar(.8 + .25 * ease(cl01(q * 2.4))); }, () => { rb.visible = false; }); };
    o.butterflies = n => { for (let i = 0; i < n; i++) { const b = G(), m = new T.MeshBasicMaterial({ map: o.wing, color: new T.Color(['#ff9cc4', '#ffd36a', '#a9d8ff', '#cdb0ff', '#ffffff'][i % 5]), transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false, alphaTest: .1 }), W = [1, -1].map(s => { const w = new T.Mesh(new T.PlaneGeometry(1.5, 1.5).translate(.75, 0, 0).rotateX(-PI / 2), m); w.scale.x = s; b.add(w); return w; }); g.add(b); fl.push({ b, W, a: i / n * TAU, r: 6 + Math.random() * 12, y: 8 + Math.random() * 16, v: .5 + Math.random() * .6, t: 0, s: .8 + Math.random() * .7 }); } };
    /* いつも飛んでいる ちょうちょ：花のまわりを ふわふわ */
    const karada = once(() => { const c = new T.CapsuleGeometry(.055, .5, 3, 7).rotateX(PI / 2); return c; }), karaM = once(() => new T.MeshBasicMaterial({ color: '#6b4a5e', toneMapped: false }));
    o.sumu = (P, n) => { const n0 = fl.length; o.butterflies(n); fl.slice(n0).forEach((f, i) => { const [x, y, z] = P[i % P.length]; f.home = V(x, y, z); f.r = 3 + Math.random() * 4; f.v = .35 + Math.random() * .35; f.a = Math.random() * TAU; f.s = 1.05 + Math.random() * .45; f.W[0].material.setValues({ transparent: false, depthWrite: true, alphaTest: .45 }); const b = new T.Mesh(karada(), karaM()); b.raycast = () => {}; f.b.add(b); f.p = f.home.clone(); }); };
    const flyHome = (f, dt) => { const a = f.a + f.t * f.v, q = V(f.home.x + Math.sin(a) * f.r + Math.sin(a * 2.7) * 1.2, f.home.y + Math.sin(a * 1.9) * 1.5 + Math.sin(f.t * 5.1 + f.a) * .16, f.home.z + Math.cos(a * 1.3) * f.r * .8), d = q.clone().sub(f.p); if (d.lengthSq() > 1e-7) { const y = Math.atan2(d.x, d.z), e = (((y - f.b.rotation.y + PI) % TAU) + TAU) % TAU - PI; f.b.rotation.y += e * Math.min(1, dt * 4); } f.p.copy(q); f.b.position.copy(q); f.b.scale.setScalar(f.s * Math.min(1, f.t)); const w = .35 + Math.sin(f.t * (f.a > 3 ? 13 : 16) + f.a) * .85; f.W[0].rotation.z = w; f.W[1].rotation.z = -w; };
    o.shoot = () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uA: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform float uA; varying vec2 u; void main() { float w = 1. - abs( u.y * 2. - 1. ); float k = pow( u.x, 2.5 ) * pow( w, 2. ) + smoothstep( .1, 0., length( ( u - vec2( .96, .5 ) ) * vec2( 1., .35 ) ) ); gl_FragColor = vec4( vec3( 1.6, 1.5, 1.2 ) * k * uA, 1. ); }' })); m.raycast = () => {}; const x = (Math.random() - .5) * 200, y = 96 + Math.random() * 60, d = Math.random() < .5 ? 1 : -1; m.scale.set(46, 3.2, 1); m.rotation.z = d > 0 ? -.42 : PI + .42; g.add(m); anim(1.0, q => { m.position.set(x + d * 120 * (q - .5), y - 53 * (q - .5), -190); m.material.uniforms.uA.value = Math.sin(q * PI); }, () => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); };
    o.trail = p => { if (!p) { tr.p = null; return; } tr.m.visible = true; if (tr.p) { const d = p.clone().sub(tr.p), l = d.length(); if (l < .8) return; tr.L[tr.i++ % 150] = { p: p.clone().add(tr.p).multiplyScalar(.5), l, a: Math.atan2(d.x, d.z), t: 7 }; } tr.p = p.clone(); };
    o.off = () => { if (st) st.visible = false; };
    o.leave = () => { fl.forEach(f => { f.b.removeFromParent(); f.W[0].material.dispose(); }); fl = []; if (tr) { tr.L = []; tr.m.visible = false; } if (sn) sn.visible = false; if (rb) rb.visible = false; };
    o.snow = dt => { sn.visible = true; const u = sn.material.uniforms; u.uT.value += dt; u.uC.value.set(cam.position.x, 0, cam.position.z - 62); u.uP.value = kira.sparks.m.uniforms.uPx.value; };
    o.tick = dt => { o.drops.tick(dt); fl = fl.filter(f => { f.t += dt; if (f.home) { flyHome(f, dt); return true; } const a = f.a + f.t * f.v, k = Math.min(1, f.t), z = Math.max(0, f.t - 11); f.b.position.set(me.x + Math.sin(a) * f.r, me.by + f.y + Math.sin(f.t * 1.7 + f.a) * 2 + z * z * 3, me.z + Math.cos(a) * f.r); f.b.rotation.y = a + PI / 2 - .4; f.b.scale.setScalar(f.s * k); const w = Math.sin(f.t * 17 + f.a) * .95; f.W[0].rotation.z = w; f.W[1].rotation.z = -w; if (f.t < 15) return true; f.b.removeFromParent(); f.W[0].material.dispose(); return false; }); if (tr.m.visible) { const M = new T.Matrix4(), q = new T.Quaternion(), y = V(0, 1, 0); for (let i = 0; i < 150; i++) { const s = tr.L[i]; if (s) s.t -= dt; if (s && s.t > 0) M.compose(s.p, q.setFromAxisAngle(y, s.a), V(.2 * Math.min(1, s.t * .5), 1, s.l * 1.15)); else M.makeScale(0, 0, 0); tr.m.setMatrixAt(i, M); } tr.m.instanceMatrix.needsUpdate = true; } };
    return o;
  })();
  const glowNode = (o, k) => { o.traverse(x => { if (!x.isMesh || !x.material.uniforms) return; if (!x.userData.own) { const a = x.material, m = roomMat({ ...a.uniforms, uGlow: { value: 1.6 } }, { ...a.defines }, { transparent: a.transparent, depthWrite: a.depthWrite, side: a.side, alphaToCoverage: a.alphaToCoverage }); x.material = m; x.userData.own = true; } x.material.uniforms.uGlow.value = k; }); };
  /* 望遠鏡をのぞいた絵 */
  const scopeView = async ([name, P, L], done) => {
    const el = $('#scope'), c = $('#scope canvas'), g = c.getContext('2d'), S = c.width, r = seeded(name.length * 7 + 3), st = Array.from({ length: 130 }, () => [r() * S, r() * S, .6 + r() * 2.4, r() * 7]); el.hidden = false; again(el, 'in'); const xy = p => [S / 2 + p[0] * S * .52, S / 2 + p[1] * S * .52]; let told = false;
    await tw(4.6, q => { const t = q * 4.6, k = cl01((t - .7) / 2.1) * L.length; const d = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * .6); d.addColorStop(0, '#3f4bb0'); d.addColorStop(.6, '#232a7c'); d.addColorStop(1, '#10143f'); g.fillStyle = d; g.fillRect(0, 0, S, S); st.forEach(([x, y, s, a]) => { g.globalAlpha = .45 + .5 * Math.sin(t * 3 + a) ** 2; g.fillStyle = '#fff8e2'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }); g.globalAlpha = 1; g.lineCap = 'round'; g.shadowColor = '#ffe9a8'; g.shadowBlur = 18; g.strokeStyle = 'rgba(255,238,180,.9)'; g.lineWidth = 6; L.forEach(([a, b], i) => { const f = cl01(k - i); if (!f) return; const [x, y] = xy(P[a]), [X, Y2] = xy(P[b]); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (X - x) * f, y + (Y2 - y) * f); g.stroke(); }); P.forEach((p, i) => { const [x, y] = xy(p), z = (12 + 3 * Math.sin(t * 5 + i)) * step(.1 + i * .05, .5 + i * .05, t); g.fillStyle = '#fffbe6'; g.beginPath(); for (let j = 0; j < 10; j++) { const a = -PI / 2 + j * PI / 5, R_ = j % 2 ? z * .5 : z; g.lineTo(x + Math.cos(a) * R_, y + Math.sin(a) * R_); } g.fill(); }); g.shadowBlur = 0; if (!told && t > 2.9) { told = true; done(); } });
    el.hidden = true;
  };
  const fruits = []; const bagShow = (n, i) => { const b = $('#bag'); if (i !== undefined) fruits.push(i); while (fruits.length > n) fruits.shift(); b.hidden = !fruits.length; b.innerHTML = fruits.slice(-5).map(k => UI.ic('fruit' + k)).join(''); again(b, 'go'); };
  const present = async () => { const s = pick(['head', 'neck', 'hand', 'shoes', 'head', 'hand']), i = pick(openOf(s).filter(i => !(look[s] && look[s][0] === i))); await offer(s, i, rand(colsOf(s, i).length)); };
  const wearIt = (s, i, k) => { shades[s][i] = k; look[s] = [i, k]; change(s); sound(() => Snd.wear(s, k)); save(); };

  /* ---- おしたくべやの カメラ ---- */
  const turn = { a: 0, v: 0, hold: 0 }, zoom = { s: null, t: 0 }, SHOT = { hair: [11.4, 13.2, 13.3, .08], head: [9.6, 10.8, 15.4, .1], neck: [9, 10.2, 12.0, .08], shoes: [10.4, 10, 3.2, .16], hand: [15.5, 17.2, 11.8, .06, 2.3], megane: [8.4, 9.4, 14.2, .05], eye: [8.6, 9.6, 14.0, .04] };
  const closeUp = s => { zoom.s = SHOT[s] ? s : null; zoom.t = 4.2; };
  const tickRoom = (dt, t) => {
    zoom.t -= dt; const s = zoom.t > 0 && zoom.s && SHOT[zoom.s]; const sw = calm ? 0 : .10 * Math.sin(t * .42), f = (world.u.info.floorY || 0); look3(s ? see(s[0], s[1], s[4] || 0, s[2] + f, 0, .1 + sw, s[3] + .05) : roomShot(.05 + sw), 4.6, dt);
    if (!drag) { turn.hold -= dt; turn.a += turn.v * dt; turn.v *= Math.exp(-2.6 * dt); if (turn.hold < 0) { turn.a = ((turn.a + PI) % TAU + TAU) % TAU - PI; turn.a *= Math.exp(-3.4 * dt); } } hime.g.position.set(0, f, 0); me.by = f; me.yaw = turn.a; neko.position.set(-4.75, f, 4.1); neko.rotation.y = .32; if (world.kagami) world.kagami.userData.pop.value *= Math.exp(-2.6 * dt); const l = world.u.nodes.lamp; if (l) l.rotation.z = .01 * Math.sin(t * .8);
  };

  /* ---- おしろを あるく ---- */
  /* 近さの地図：E＝ドレスのすそから見た 物までの長さ、B＝からだと頭が物にふれない ゆとり（0より小さいと 重なる） */
  const near2 = (m, x, z, b) => { const X = Math.max(0, Math.min(m.nx - 1.001, (x + m.X) / 2)), Z = Math.max(0, Math.min(m.nz - 1.001, (z - m.Z) / 2)), i = X | 0, j = Z | 0, p = X - i, q = Z - j, k = (b ? m.n : 0) + j * m.nx + i, D = m.d; return ((D[k] * (1 - p) + D[k + 1] * p) * (1 - q) + (D[k + m.nx] * (1 - p) + D[k + m.nx + 1] * p) * q) / 255 * 16 - 4; };
  const yuka = (m, x, z) => { const X = Math.max(0, Math.min(m.nx - 1.001, (x + m.X) / 2)), Z = Math.max(0, Math.min(m.nz - 1.001, (z - m.Z) / 2)), i = X | 0, j = Z | 0, p = X - i, q = Z - j, k = m.n * 4 + j * m.nx + i, D = m.d; return ((D[k] * (1 - p) + D[k + 1] * p) * (1 - q) + (D[k + m.nx] * (1 - p) + D[k + m.nx + 1] * p) * q) / 255 * 1.8 - .6; };   // じゅうたんや 石だたみの 厚み
  /* カメラの見通し：お姫さまや動物が 家具や木に かくれない向きを さがす */
  const wall = (m, x, y, z) => { if (y < .9 || y >= 32) return 0; const i = (x + m.X) / 2, j = (z - m.Z) / 2; if (j >= m.nz) return 0; if (i < 0 || i >= m.nx || j < 0) return 1; const k = (j | 0) * m.nx + (i | 0), b = y / 2 | 0; return (b < 8 ? m.d[m.n * 2 + k] >> b : m.d[m.n * 3 + k] >> (b - 8)) & 1; };
  const hidden = (m, c, x, y, z, stop) => { const dx = c.x - x, dy = c.y - y, dz = c.z - z, d = Math.hypot(dx, dy, dz), n = Math.ceil(d / 1.1); let h = 0; for (let i = 0; i <= n; i++) { const t = i / n; if (t * d < stop) continue; if (wall(m, x + dx * t, y + dy * t, z + dz * t)) h++; } return h; };
  const off = { y: 0, p: 0, gy: 0, gp: 0, t: 0, k: null, a: null }, aimCam = (free_, w, h, x, y, z, yaw, pit) => { off.a = [free_, w, h, x, y, z, yaw, pit]; return see(w, h, x, y, z, yaw + off.y, pit + off.p); };
  const fr_ = () => !shot && !me.sit;
  const seek = (dt, snap) => {
    const m = world.u.at, A = off.a, e = 1 - Math.exp(-2.6 * dt); if (m && A) { const key = shot ? [act ? act.q.i : 0, shot.w, shot.h, shot.yaw, shot.pit].join() : me.sit ? 'sit' : '', new_ = key !== off.k && !me.hold; off.k = key; off.t -= dt; if (me.hold || me.lock) off.gy = off.gp = 0; else if (new_ || off.t <= 0) { const go_ = fr_() && me.v > 5; off.t = go_ ? .8 : .4; const [fr, w, h, x, y, z, yaw, pit] = A, g = hime.g.position, f = me.focus && me.focus.visible ? me.focus.position : null, T_ = [[g.x, g.y + 14.4, g.z, 2.6, 3], [g.x - 1.9, g.y + 14, g.z, 2.4, 1], [g.x + 1.9, g.y + 14, g.z, 2.4, 1], [g.x, g.y + 9.4, g.z, 3, 2], [g.x - 2.6, g.y + 7.5, g.z, 3.4, .8], [g.x + 2.6, g.y + 7.5, g.z, 3.4, .8], [g.x, g.y + 3.6, g.z, 4.6, fr ? .6 : 1]]; if (f) T_.push([f.x, f.y + (me.focusY || 4.6), f.z, 3.4, 3.4], [f.x, f.y + (me.focusY || 4.6) * .5, f.z, 4, 1.4]);
        const cost = (a, b) => { const [c] = see(w, h, x, y, z, yaw + a, pit + b); let s = 0; for (const q of T_) { const n = hidden(m, c, ...q); if (n) s += q[4] * (.6 + Math.min(.6, n * .1)); } if (f) { const dx = f.x - c.x, dz = f.z - c.z, L = Math.hypot(dx, dz), t = ((g.x - c.x) * dx + (g.z - c.z) * dz) / (L * L), e = Math.abs((g.x - c.x) * dz - (g.z - c.z) * dx) / L; if (t < 1 && e < 4.6) s += 3.2 * (1 - e / 4.6) + .6; }   /* 動物が お姫さまの うしろに かくれない */ return s + (fr ? 3.3 : 1.5) * Math.abs(a) + 2.2 * Math.abs(b); };
        const now_ = cost(off.gy, off.gp), Y_ = fr ? [0, .22, -.22, .45, -.45, .75, -.75, 1.1, -1.1] : [0, .22, -.22, .45, -.45, .7, -.7, .95, -.95, 1.25, -1.25, 1.6, -1.6], P_ = fr ? [0, .16, .34] : [0, .12, .28, .46]; let best = [now_ - (new_ ? 0 : go_ ? 1.5 : .6), off.gy, off.gp]; for (const b of P_) for (const a of Y_) { if (pit + b > 1.1) continue; const c = cost(a, b); if (c < best[0]) best = [c, a, b]; } off.gy = best[1]; off.gp = best[2]; } } else off.gy = off.gp = 0;
    if (snap) { off.y = off.gy; off.p = off.gp; } else { off.y += (off.gy - off.y) * e; off.p += (off.gp - off.p) * e; }
  };
  const SUSO = 4.7, room_ = (m, x, z, r, b) => { const e = near2(m, x, z) - r; return b ? Math.min(e, near2(m, x, z, 1)) : e; };
  const apart = (m, x, z, r, b) => { for (let i = 0; i < 12; i++) { const f = room_(m, x, z, r, b); if (f > -.02) break; let gx = room_(m, x + 1, z, r, b) - room_(m, x - 1, z, r, b), gz = room_(m, x, z + 1, r, b) - room_(m, x, z - 1, r, b), l = Math.hypot(gx, gz); if (l < .08) { const L = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * PI / 4; return [room_(m, x + Math.sin(a) * 5, z + Math.cos(a) * 5, r, b), Math.sin(a), Math.cos(a)]; }).sort((p, q) => q[0] - p[0])[0]; gx = L[1]; gz = L[2]; l = 1; } const d = Math.min(3, -f + .06); x += gx / l * d; z += gz / l * d; } return [x, z]; };
  const clear = (x, z, self = null, near_ = (!!act || me.tight) && !self) => { const u = world.u, map = u.at; if (self && self.top && Math.hypot(x - self.x0, z - self.z0) < self.rad * .55) return [x, z]; if (u.info.R) { const r = Math.hypot(x, z); if (r > u.info.R[0]) { x *= u.info.R[0] / r; z *= u.info.R[0] / r; } } x = Math.max(-u.X, Math.min(u.X, x)); z = Math.max(u.Z[0], Math.min(u.Z[1], z)); const push = ([cx, cz, a, b], w = 2.6) => { a += w; b += w; const p = (x - cx) / a, q = (z - cz) / b, l = Math.hypot(p, q); if (l < 1) { const k = 1 / Math.max(l, .02); x = cx + p * k * a; z = cz + q * k * b; } }; u.solid.forEach(s => push(s, map ? .6 : 2.6)); for (const p of world.pets || []) if (p !== self && p.solid && !p.held && !p.run) push(p.solid, self ? 2.2 : near_ ? 2.6 : 4.6); if (map) [x, z] = self ? apart(map, x, z, self.wide || 2.4) : apart(map, x, z, near_ ? 2.0 : SUSO, true);   /* 遊んでいるときは 物のすぐそばまで、歩くときは ドレスがふれない所まで */ return u.P.wall ? u.P.wall(x, z) : [x, z]; };
  /* 道をさがす：物をよけて歩く。見通せるところは まっすぐ、だめなら マス目の上で近道をさがす */
  let tight_ = false, ng_ = false;   // せまいすきまも通る／道が見つからなかった
  const okAt = (x, z, w) => { if (w && w.top && Math.hypot(x - w.x0, z - w.z0) < w.rad + 3.2) return true; const [a, b] = clear(x, z, w, tight_ && !w); return Math.abs(a - x) + Math.abs(b - z) < .1; };
  const seeTo = (x0, z0, x1, z1, w) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2); for (let i = 1; i < n; i++) if (i / n * L > 3 && (1 - i / n) * L > 3 && !okAt(mix(x0, x1, i / n), mix(z0, z1, i / n), w)) return false; return true; };
  const futsu = f => { const t = tight_; tight_ = false; const r = f(); tight_ = t; return r; }, semai = p => !futsu(() => okAt(...p)), mieru = (p, q, w) => futsu(() => seeTo(...p, ...q, w)) || tight_ && (semai(p) || semai(q)) && seeTo(...p, ...q, w);
  const route = (x0, z0, x1, z1, w = null) => {
    ng_ = false; if (mieru([x0, z0], [x1, z1], w)) return [[x1, z1]]; const u = world.u, C = 5, ox = -u.X, oz = u.Z[0], nx = Math.floor(2 * u.X / C) + 1, nz = Math.floor((u.Z[1] - oz) / C) + 1, F = new Uint8Array(nx * nz), G = new Float32Array(nx * nz).fill(1e9), P = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz), X = i => ox + (i % nx) * C, Z = i => oz + Math.floor(i / nx) * C, open = i => (F[i] || (F[i] = okAt(X(i), Z(i), w) ? 1 : 2)) === 1;
    const near = (x, z) => { let b = -1, d0 = 1e9; const a = Math.round((x - ox) / C), c = Math.round((z - oz) / C); for (let j = c - 4; j <= c + 4; j++) for (let i = a - 4; i <= a + 4; i++) { if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const k = j * nx + i, d = Math.hypot(X(k) - x, Z(k) - z); if (d < d0 && open(k)) { b = k; d0 = d; } } return b; };
    const a = near(x0, z0), b = near(x1, z1); if (a < 0 || b < 0) { ng_ = true; return [[x1, z1]]; } const h = i => Math.hypot(X(i) - X(b), Z(i) - Z(b)), Q = [a]; G[a] = 0;
    while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (G[Q[i]] + h(Q[i]) < G[Q[m]] + h(Q[m])) m = i; const c = Q.splice(m, 1)[0]; if (c === b) break; if (done[c]) continue; done[c] = 1; const cx = c % nx, cz = Math.floor(c / nx); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = cx + i, z = cz + j, k = z * nx + x; if (x < 0 || z < 0 || x >= nx || z >= nz || done[k] || !open(k)) continue; const g = G[c] + C * Math.hypot(i, j) * (tight_ && semai([X(k), Z(k)]) ? 3 : 1); if (g < G[k] - .01) { G[k] = g; P[k] = c; Q.push(k); } } }
    if (P[b] < 0 && a !== b) { ng_ = true; return [[x1, z1]]; } const L = [[x1, z1]]; for (let c = b; c !== a && c >= 0; c = P[c]) L.unshift([X(c), Z(c)]); const out = []; let q = [x0, z0], i = 0; while (i < L.length) { let j = L.length - 1; while (j > i && !mieru(q, L[j], w)) j--; out.push(q = L[j]); i = j + 1; } return out;
  };
  /* ふつうの広さで行けないときは、すそを おさえて せまいすきまを通る（台所のおくなどに とじこめられない） */
  const michi = (...a) => { me.tight = false; const L = route(...a); if (!ng_) return L; tight_ = true; const M = route(...a), no = ng_; tight_ = false; if (no) return L; me.tight = true; return M; };
  const getUp = done => {   // いすから立つ：ぴょんと おりる
    const s = me.sit, g = hime.g; if (!s || me.rise) return; me.rise = true; me.hold = true; hime.sitTo = 0; sound(Snd.pop); const [ox, oz] = clear(...s.out), y1 = world.u.h(ox, oz, 0), p0 = g.position.clone(); anim(.5, q => { const e = ease(q); g.position.set(mix(p0.x, ox, e), mix(p0.y, y1, e) + Math.sin(q * PI) * 2.6, mix(p0.z, oz, e)); }, () => { me.sit = null; me.rise = false; me.hold = false; me.x = me.tx = ox; me.z = me.tz = oz; me.by = y1; hime.kick(2); done(); });
  };
  const u_at = () => world.u && world.u.at;
  const walkTo = (x, z, then = null) => { if (me.sit) { me.next = [x, z, then]; getUp(() => { const n = me.next; me.next = null; if (n) walkTo(...n); }); return; } me.tight = false; const g = clear(x, z), w = world.u.P.way && world.u.P.way(...g); me.goal = w ? g : null; me.dst = w || g; me.re = !u_at() || okAt(me.x, me.z) ? 0 : 1; me.path = michi(me.x, me.z, ...me.dst); [me.tx, me.tz] = me.path.shift(); me.then = then; me.stuck = 0; me.look = null; };
  /* 物のあいだに はさまって歩き出せないとき：近くの ひろい所へ ぴょんと とんで、つづきを歩く */
  const nigeru = () => {
    const u = world.u, [dx, dz] = me.dst || u.info.seat, L = []; for (let r = 4; r <= 48; r += 4) for (let k = 0, n = Math.max(8, Math.round(r * 1.2)); k < n; k++) { const a = k / n * TAU, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; if (Math.abs(x) <= u.X && z >= u.Z[0] && z <= u.Z[1]) L.push([x, z, r + .12 * Math.hypot(dx - x, dz - z)]); }
    L.sort((p, q) => p[2] - q[2]); let n = 0; const to = L.find(([x, z]) => { if (n > 14 || !okAt(x, z) || near2(u.at || { nx: 0 }, x, z) < 5) return false; n++; michi(x, z, dx, dz); return !ng_; }); me.tight = false; if (!to) return false;
    const [x, z] = to, g = hime.g, p0 = g.position.clone(), y1 = u.h(x, z, 0), d = Math.hypot(x - me.x, z - me.z), dst = me.dst, then = me.then; me.path = []; me.tx = me.x; me.tz = me.z; me.then = null; me.hold = true; me.look = Math.atan2(x - me.x, z - me.z); hime.kick(2); sound(Snd.boing); smile(1.6);
    anim(.42 + d * .012, q => { const e = ease(q); g.position.set(mix(p0.x, x, e), mix(p0.y, y1, e) + Math.sin(q * PI) * (4 + d * .16), mix(p0.z, z, e)); }, () => { me.hold = false; me.x = me.tx = x; me.z = me.tz = z; me.by = y1; me.look = null; hime.kick(4); sound(Snd.pon); kira.rings.add(V(x, y1 + .15, z), { r: 6, d: .5 }); if (dst && !act) { walkTo(...dst, then); me.re = 2; } });
    return true;
  };
  const pet = { x: 0, z: 0, f: 0, ph: 0 };
  const castleShot = () => {
    if (shot) { const b = shot.base || hime.g.position; return aimCam(0, shot.w, shot.h, b.x + shot.x, (shot.base ? shot.base.y : me.hold ? b.y : me.by) + shot.y, b.z + shot.z, shot.yaw, shot.pit); }
    if (me.sit && me.sit.view && !me.rise) { const [w, h, y, yaw, pit] = me.sit.view, b = hime.g.position; return aimCam(0, cam.aspect > 1 ? w * 1.4 : w, h, b.x, b.y + y, b.z, yaw, pit); }   // すわる場所に合わせた 見る向き
    const wide = cam.aspect > 1, u = world.u, far = me.far = (me.far || 0) + ((me.v > 30 ? 1 : 0) - (me.far || 0)) * .03, big = u.info.p ? 1.1 + .20 * far : 1, w = (wide ? 50 : 26) * big, h = (wide ? 32 : 43) * big, lim = Math.max(6, (u.info.R ? u.info.R[0] : u.X) - (wide ? 20 : 8)); return aimCam(1, w, h, Math.max(-lim, Math.min(lim, me.x)), me.by + (wide ? 11.2 : 11.6), me.z - 2, 0, u.info.outdoor ? .25 : .2);
  };
  const NEKO_ = { wide: 1.9 };
  const soft = ([x, z], m) => { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz), L = m * 1.6 + .02; return d > L ? [me.x + dx / d * L, me.z + dz / d * L] : [x, z]; };   // 物のそばから 離れるときも、なめらかに
  /* ドレスのすそ：16方向に物までの近さを しらべて、布をおさえる */
  const lim = new Float32Array(16).fill(99), limTick = dt => {
    const U = hime.move.uLim.value, m = world.u.at, p = hime.g.position, on = m && scene === 'castle' && !me.sit && !me.hold && p.y - me.by < 7, k = Math.min(1, dt * 13);
    for (let i = 0; i < 16; i++) { let t = 99; if (on) { const a = i / 16 * TAU, sx = Math.sin(a), sz = Math.cos(a); t = .8; for (let j = 0; j < 9 && t < 6.5; j++) { const e = near2(m, p.x + sx * t, p.z + sz * t); if (e < .12) break; t += Math.max(.3, e * .92); } if (t >= 6.5) t = 99;
        const hit = (cx, cz, r) => { const dx = cx - p.x, dz = cz - p.z, b = dx * sx + dz * sz, c = dx * dx + dz * dz - r * r; if (b <= 0) return; const q = b * b - c; if (q > 0) t = Math.min(t, Math.max(.5, b - Math.sqrt(q))); }; for (const q of world.pets || []) if (q.o.visible && !q.held) q.kind === 'uma' ? [-2.6, .4, 3.0].forEach(l => hit(q.o.position.x + Math.sin(q.o.rotation.y) * l, q.o.position.z + Math.cos(q.o.rotation.y) * l, 2.5)) : hit(q.o.position.x, q.o.position.z, 2.3 * (q.s || 1)); hit(neko.position.x, neko.position.z, 1.7); }
      const v = Math.min(t, 7.5); lim[i] = lim[i] > 50 ? 7.5 : lim[i]; lim[i] += (v - lim[i]) * k; U[i] = on || lim[i] < 7.2 ? lim[i] : 99; }
  };
  const tickCastle = (dt, t) => {
    const u = world.u, g = hime.g; let go = false;
    if (me.sit && !me.rise) { const s = me.sit; me.yaw = s.yaw; me.v = 0; me.still += dt; if (!me.hold) g.position.set(s.x, s.y + (me.bob || 0), s.z); hime.legs.forEach((l, i) => { l.rotation.x = act ? 0 : .10 * Math.sin(t * 2.2 + i * PI); }); }
    else if (!me.hold) {
      while (me.path && me.path.length && Math.hypot(me.tx - me.x, me.tz - me.z) < 2.6) [me.tx, me.tz] = me.path.shift(); const dx = me.tx - me.x, dz = me.tz - me.z, d = Math.hypot(dx, dz), D = me.path && me.path.length ? d + me.path.reduce((s, p, i) => s + Math.hypot(p[0] - (i ? me.path[i - 1][0] : me.tx), p[1] - (i ? me.path[i - 1][1] : me.tz)), 0) : d; go = d > .4; me.v += ((go ? Math.min(me.cap || (D > 46 ? 40 : 27), D * 3.4 + 5) : 0) - me.v) * Math.min(1, dt * (D > 46 ? 4 : 8));
      if (go) { const m = Math.min(d, me.v * dt), [x, z] = soft(clear(me.x + dx / d * m, me.z + dz / d * m), m), got = Math.hypot(x - me.x, z - me.z); if (got < m * .3) { me.stuck += dt; const s = Math.sin(t * 2) > 0 ? 1 : -1, c = soft(clear(me.x - dz / d * m * s, me.z + dx / d * m * s), m); me.x = c[0]; me.z = c[1]; } else { me.x = x; me.z = z; me.stuck = Math.max(0, me.stuck - dt * .5); } if (me.stuck > (me.re < 3 ? .55 : 1.3)) { me.stuck = 0; if (me.re < 3 && me.dst) { me.re++; if (me.re !== 2 || act || !u.at || Math.hypot(me.x - me.dst[0], me.z - me.dst[1]) < 18 || !nigeru()) { me.path = michi(me.x, me.z, ...me.dst); [me.tx, me.tz] = me.path.shift(); } } else { me.tx = me.x; me.tz = me.z; me.path = []; } }   /* 動物などに さえぎられたら、道をさがしなおす */ me.still = 0; const st = Math.floor(me.ph / PI); me.ph += Math.min(me.v, 24) * dt * .62; if (Math.floor(me.ph / PI) !== st) sound(() => Snd.foot(u.info.outdoor || u.info.snow)); }
      else if (me.goal) { [me.tx, me.tz] = me.goal; me.goal = null; const w = u.P.way && u.P.way(me.tx, me.tz); if (w) me.goal = [me.tx, me.tz]; me.dst = w || [me.tx, me.tz]; me.re = 0; me.path = michi(me.x, me.z, ...me.dst); [me.tx, me.tz] = me.path.shift(); }
      else { me.still += dt; if (!act) me.tight = false; if (me.then) { const f = me.then; me.then = null; f(); if (!world || world.kind !== 'castle') return; } }
      const face_ = go ? Math.atan2(dx, dz) : me.look !== null ? me.look : me.still > .3 ? (act ? 0 : off.y) : me.yaw, e = (((face_ - me.yaw + PI) % TAU) + TAU) % TAU - PI; me.yaw += e * Math.min(1, dt * (go ? 9 : 6)); const y = u.h(me.x, me.z, me.by); me.by += (y - me.by) * Math.min(1, dt * 12); const w = cl01(me.v / 9); g.position.set(me.x, me.by + Math.abs(Math.sin(me.ph)) * .32 * w, me.z); hime.legs.forEach((l, i) => { l.rotation.x = Math.sin(me.ph + i * PI) * (NARROW[look.dress[0]] || .42) * w; }); hime.arms.sw = Math.sin(me.ph) * 1.15 * w; { const y = jumpTick(dt); if (y > 0) { g.position.y = me.by + y; hime.legs.forEach((l, i) => { l.rotation.x = (i ? -.42 : .34) * Math.min(1, y / 1.5); }); } }   // ジャンプ中は 足を ひらく
      if (!act && !me.j) { if (go && me.v > 6) { const s = Math.sin(me.ph); arm('r', [2.9, 8.7 + .2 * s, .9 + 1.5 * s], { pole: [1, -.6, -.6] }); arm('l', [-2.9, 8.7 - .2 * s, .9 - 1.5 * s], { pole: [-1, -.6, -.6] }); me.swing = true; } else if (me.swing) { me.swing = false; rest(); } }
    } else me.v = 0;
    /* ねこ */
    const F_ = me.focus && !go, fd = F_ ? Math.max(1, Math.hypot(me.x - me.focus.position.x, me.z - me.focus.position.z)) : 1, cx = F_ ? me.x + (me.x - me.focus.position.x) / fd * 7 : me.x - (go ? Math.cos(me.yaw) * 5.2 + Math.sin(me.yaw) * 3.4 : 7.4), cz = F_ ? me.z + (me.z - me.focus.position.z) / fd * 7 : me.z + (go ? Math.sin(me.yaw) * 5.2 - Math.cos(me.yaw) * 3.4 : 2.4), [px, pz] = clear(...(me.neko || [cx, cz]), NEKO_), qx = px - pet.x, qz = pz - pet.z, q = Math.hypot(qx, qz), run = q > .5; if (run) { const m = Math.min(q, Math.min(27, q * 3.2) * dt); { const c = clear(pet.x + qx / q * m, pet.z + qz / q * m, NEKO_), l = Math.hypot(c[0] - pet.x, c[1] - pet.z), f = l > m * 1.7 + .02 ? (m * 1.7 + .02) / l : 1; pet.x += (c[0] - pet.x) * f; pet.z += (c[1] - pet.z) * f; } { const dx = pet.x - me.x, dz = pet.z - me.z, d = Math.hypot(dx, dz); if (d < 5.4 && !me.hold && !me.sit) { const o = (5.4 - d) * Math.min(1, dt * 9) / Math.max(.3, d); pet.x += dx * o; pet.z += dz * o; } }   /* お姫さまの ドレスにも 重ならない */ pet.ph += dt * 13; } const pf = run && q > 1.4 ? Math.atan2(qx, qz) : .25, pe = (((pf - pet.f + PI) % TAU) + TAU) % TAU - PI; pet.f += pe * Math.min(1, dt * 8); if (!busy.has(neko)) neko.position.set(pet.x, u.h(pet.x, pet.z, me.by) + (run ? Math.abs(Math.sin(pet.ph)) * .7 : 0), pet.z); neko.rotation.y = pet.f;
    treTick(dt, t); if (u.P.tick) u.P.tick(u, dt, t); if (world.pets) play.petTick(dt, t); if (act && act.ev) { const e = act.ev; e.T += dt; e.a += dt; if (e.k < .03) e.f(dt, e.T); else if (e.a > e.k) { e.a = 0; e.f(dt, e.T); } } castleShot(); seek(dt); look3(castleShot(), shot ? 3.0 : 3.6, dt);
  };
  const SUMU = { hana: [[[-9, 17.5, 14], [12, 14.5, 10], [-60, 12, 52], [22, 9, 68], [0, 18, -52], [-88, 11, 0], [88, 12, 2], [70, 15, 44], [-46, 11, -50], [50, 11, -52]], 10], machi: [[[-9, 17.5, 46], [12, 14, 42], [-34, 12, -18], [40, 11, 2], [-50, 13, 62], [-66, 11, 72], [64, 12, 30], [-16, 11, 70], [96, 10, 18]], 9] };   // ちょうちょの すみか
  const enterCastle = i => { lim.fill(99); off.k = off.a = null; off.y = off.p = off.gy = off.gp = 0; me.focus = null;  place = i; use(worlds.get(PLACE[i]), 'castle'); const u = world.u, [sx, sz] = u.info.seat; me.then = me.goal = null; me.path = []; me.tight = false; me.dst = null; me.re = 0; me.v = me.stuck = 0; me.ph = 0; me.hold = false; me.sit = null; me.rise = false; me.next = null; hime.sitTo = hime.strTo = 0; hime.move.uSit.value = 0; shot = null; [me.x, me.z] = [sx, sz]; me.tx = sx; me.tz = sz; me.yaw = 0; me.look = null; me.by = u.h(me.x, me.z, 0); [pet.x, pet.z] = clear(me.x - 7.4, me.z + 2.4, NEKO_); pet.f = .25; hime.g.rotation.set(0, 0, 0); hime.g.position.set(me.x, me.by, me.z); extras.leave(); if (SUMU[PLACE[i]]) extras.sumu(...SUMU[PLACE[i]]); fruits.length = 0; bagShow(0); u.bag = 0; [0, 1].forEach(j => treNew(world, j)); dirty = true; snapTo(castleShot()); };

  /* ---- げんてい品の たからもの：しゃぼん玉の中で ふわふわ。高いところのは ジャンプで とる ---- */
  const beamTex = once(() => paint(8, 128, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(1, 'rgba(255,255,255,.55)'); g.fillStyle = d; g.fillRect(0, 0, w, h); })), ringTex = once(() => paint(128, 128, (g, w) => { const d = g.createRadialGradient(64, 64, 10, 64, 64, 62); d.addColorStop(0, 'rgba(255,255,255,.55)'); d.addColorStop(.62, 'rgba(255,255,255,.18)'); d.addColorStop(.80, 'rgba(255,255,255,.95)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); }));
  const treMake = w => { const g = G(), add_ = o => Object.assign({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, fog: false }, o), pic = new T.Mesh(new T.PlaneGeometry(5.9, 5.9), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, alphaTest: .02 })), bub = new T.Mesh(play.BUBG, play.BUBM), beam = new T.Mesh(new T.CylinderGeometry(2.3, 3.0, 1, 28, 1, true).translate(0, .5, 0), new T.MeshBasicMaterial(add_({ map: beamTex(), side: T.DoubleSide, opacity: .5 }))), ring = new T.Mesh(new T.PlaneGeometry(9, 9).rotateX(-PI / 2), new T.MeshBasicMaterial(add_({ map: ringTex(), opacity: .8 }))); bub.scale.setScalar(4.1); pic.renderOrder = 7; bub.renderOrder = 6; beam.renderOrder = 3; ring.renderOrder = 2; [pic, bub, beam, ring].forEach(o => { o.castShadow = o.receiveShadow = false; }); const c = G(pic, bub); g.add(c, beam, ring); g.visible = false; g.userData = { c, pic, bub, beam, ring }; w.s.add(g); return g; };
  const treSpot = w => {   // 何もない ひろい場所を えらぶ
    const u = w.u, m = u.at, I = u.info, [sx, sz] = I.seat, busy_ = (w.list || []).filter(q => !q.hide && !q.live).map(q => typeof q.at === 'function' ? q.at() : q.at).filter(Boolean); if (!m) return null;
    for (let n = 0; n < 300; n++) { const x = (Math.random() * 2 - 1) * u.X, z = mix(u.Z[0], u.Z[1], Math.random()); if (I.stair && z < I.stair.z0 + 12) continue; if (I.R && Math.hypot(x, z) > I.R[0] - 14) continue; if (I.ike && Math.hypot((x - I.ike[0]) / I.ike[2], (z - I.ike[1]) / I.ike[3]) < 1.2) continue; if (near2(m, x, z) < 6.4 || near2(m, x, z, 1) < 1.5) continue; const d = Math.hypot(x - me.x, z - me.z); if (d < 26 || d > 130 || Math.hypot(x - sx, z - sz) < 14) continue; const c = clear(x, z, null, false); if (Math.hypot(c[0] - x, c[1] - z) > .5) continue; if (busy_.some(q => Math.hypot(q[0] - x, q[2] - z) < 13)) continue; if ((w.tre || []).some(t => t && Math.hypot(t.x - x, t.z - z) < 44)) continue; if (!seeTo(me.x, me.z, x, z) && route(me.x, me.z, x, z).length < 2) continue; return [x, z]; }
    return null;
  };
  const treNew = (w, j) => {
    w.tre = w.tre || [null, null]; w.treO = w.treO || [0, 1].map(() => treMake(w)); const q = w.list.find(q => q.k === 'otakara' && q.j === j), o = w.treO[j], p = treSpot(w), used_ = w.tre.filter(Boolean).map(t => t.s + t.i), rest_ = TK.filter(t => !got.has(t.s + t.i) && !used_.includes(t.s + t.i)), pool = rest_.length ? rest_ : TK.filter(t => !used_.includes(t.s + t.i)), here_ = pool.filter(t => t.heya.includes(w.key)); w.tre[j] = null; o.visible = false; if (q) q.hide = true; if (!p || !q) { dirty = true; return; }
    const it = pick(here_.length && Math.random() < .75 ? here_ : pool), k = rand(SLOTS[it.s][it.i].cols.length), high = Math.random() < .4, fl = w.u.h(p[0], p[1], 0), t = { s: it.s, i: it.i, k, x: p[0], z: p[1], fl, high, y: fl + (high ? 19.5 : 7.4), a: Math.random() * 9 }, N_ = SLOTS[it.s].length, m = SLOTS[it.s][it.i].cols.length, U = o.userData, tex = viewTex(`tray-${it.s}.webp`), uv = U.pic.geometry.attributes.uv, e = .004;
    uv.setXY(0, k / m + e, 1 - it.i / N_ - e / 2); uv.setXY(1, (k + 1) / m - e, 1 - it.i / N_ - e / 2); uv.setXY(2, k / m + e, 1 - (it.i + 1) / N_ + e / 2); uv.setXY(3, (k + 1) / m - e, 1 - (it.i + 1) / N_ + e / 2); uv.needsUpdate = true; U.pic.material.map = tex; U.pic.material.needsUpdate = true; const c = new T.Color(tint(SLOTS[it.s][it.i].cols[k])).lerp(new T.Color('#fff2c4'), .45); U.beam.material.color.copy(c); U.ring.material.color.copy(c); o.position.set(t.x, fl, t.z); U.beam.scale.y = high ? 24 : 12; U.ring.position.y = .22; U.c.position.y = t.y - fl; o.scale.setScalar(1); o.visible = true; w.tre[j] = t; q.hide = false; if (!w.hits.some(h => h[0] === U.c)) w.hits.push([U.c, q]); dirty = true;
  };
  const treTick = (dt, t) => { const w = world; if (!w.tre) return; w.tre.forEach((q, j) => { const o = w.treO[j]; if (!q) { if (w.treT && w.treT[j] > 0 && !act) { w.treT[j] -= dt; if (w.treT[j] <= 0) treNew(w, j); } return; } const U = o.userData; if (q.go) return; U.c.position.y = q.y - q.fl + .55 * Math.sin(t * 1.7 + q.a); U.c.quaternion.copy(cam.quaternion); U.c.rotation.z += .10 * Math.sin(t * 1.3 + q.a); U.ring.rotation.y = t * .3; U.ring.material.opacity = .62 + .25 * Math.sin(t * 2.6 + q.a); U.beam.material.opacity = .42 + .12 * Math.sin(t * 2.1 + q.a);
    if (Math.random() < dt * 5) spark(V(q.x + (Math.random() - .5) * 6, q.fl + 1 + Math.random() * (q.high ? 20 : 9), q.z + (Math.random() - .5) * 6), 1, { kinds: [6, 0], cols: STAR_, v: .8, up: 1.6, g: .3, size: [.5, 1.1], life: [.9, 1.7] });
    if (!act && !moving && !me.hold && !me.sit && scene === 'castle' && Math.hypot(me.x - q.x, me.z - q.z) < 4.6 && (!q.high || me.j && me.j.y > 4.2)) { if (me.j && me.j.y > 1) { me.air = me.j.y; me.hold = true; } me.tx = me.x; me.tz = me.z; me.path = []; runSpot(w.list.find(l => l.k === 'otakara' && l.j === j)); } }); };
  const getShow = (s, i, k, m) => { const e = $('#get'); e.classList.remove('out'); e.innerHTML = `<i class="hikari"></i><span class="gp">${UI.pic(s, i, k)}</span><b class="kana">${m === 1 ? 'また みつけた！' : 'みつけた！'}</b><span class="kana gn">${SLOTS[s][i].n}</span>${m ? `<small class="kana">たからもの ${got.size}／${TK.length}</small>` : ''}`; e.hidden = false; again(e, 'go'); };
  const getOff = () => { const e = $('#get'), b = $('#erabu'); b.hidden = true; app.classList.remove('choosing'); if (!e.hidden && !e.classList.contains('out')) { e.classList.remove('go'); e.classList.add('out'); setTimeout(() => { if (e.classList.contains('out')) e.hidden = true; }, 360); } };
  /* 見つけた物を、身につけるか いまのままか えらぶ（m: 0 宝箱など、1 また見つけた、2 はじめて）。えらばないときは いまのまま */
  const KOTO = { dress: 'きてみる', shoes: 'はいてみる', hand: 'もってみる' }; let ans = null;
  const offer = async (s, i, k, m = 0) => {
    const now = look[s], same = now && now[0] === i && now[1] === k, w = KOTO[s] || 'つけてみる', wide = size.W > size.H, shot_ = (a, b, y, e = .05) => cam3(a, b, 0, wide ? 17.6 - .33 * b + (s === 'head' ? 1.4 : 0) : y, 0, 0, e);
    face(0); smile(4); me.hop = 1; shot_(19, 27, 9.4); getShow(s, i, k, m); say(m === 2 && got.size === TK.length ? 'ぜんぶ、あつまったね！すごい！' : `${SLOTS[s][i].v}を、みつけた！`); hearts_(); await zzz(1.9); if (same) { getOff(); return; }
    const e = $('#erabu'); e.innerHTML = `<button data-do="erabu" data-arg="1" class="yes"><i>${UI.pic(s, i, k)}</i><span class="kana">${w}</span></button><button data-do="erabu" data-arg="0"><i>${now ? UI.pic(s, ...now) : UI.pic('dress', ...look.dress)}</i><span class="kana">いまのまま</span></button>`; ans = null; e.hidden = false; again(e, 'go'); app.classList.add('choosing'); const ask = () => say(`${w}？それとも、いまのまま？`); ask();
    for (let t = 0, n = 0; ans === null && t < 24; t += .1) { await zzz(.1); if (t > 9 && !n) { n = 1; ask(); } }
    e.hidden = true; app.classList.remove('choosing'); if (ans !== 1) { say('おへやで、いつでもえらべるよ！'); nod(.12, 0, 0); smile(2); await zzz(.5); nod(0, 0, 0); getOff(); await zzz(1); return; }
    shades[s][i] = k; look[s] = [i, k]; change(s); save(); sound(() => Snd.wear(s, k)); shot_(...{ dress: [19, 27, 9.8], shoes: [16, 26, 8.2], head: [14, 21, 11.9], neck: [13.5, 20, 11.2], hand: [18, 25, 10], megane: [12.5, 18, 12] }[s]); smile(5); face(null); spin(); await zzz(.9); say('とってもにあうよ！'); hearts_(); await zzz(1.9); getOff();
  };
  const getTre = async (w, j) => {
    const q = w.tre && w.tre[j]; if (!q) return; const o = w.treO[j], U = o.userData, g = hime.g, air = me.air || 0; me.air = 0; if (!air && Math.hypot(me.x - q.x, me.z - q.z) > 4.6) await walk(q.x, q.z - (q.high ? 0 : 3.6), 0); q.go = 1; const w0 = V(q.x, q.y, q.z);
    if (q.high) { cam3(28, 38, 0, 14, 0, 0, .04); face(0); if (!air) { say('じゃんぷ！'); await zzz(.35); } me.hold = true; const top = q.fl + Math.max(6.2, air + .8), y0 = g.position.y, x0 = g.position.x, z0 = g.position.z; hime.kick(2); sound(Snd.boing); const S = look.hand ? ['l'] : ['r', 'l']; S.forEach(h => arm(h, [(h === 'r' ? 1 : -1) * 2.6, 16.2, 1.6], { pole: [h === 'r' ? 1.2 : -1.2, -.7, -.3] })); await tw(.36, e => { g.position.set(mix(x0, q.x, e), mix(y0, top, 1 - (1 - e) ** 2), mix(z0, q.z, e)); }); }
    else { if (air) { const y0 = g.position.y; await tw(.16, e => { g.position.y = mix(y0, me.by, e * e); }); me.hold = false; hime.kick(3); } cam3(24, 32, 0, 9.5, 1.5, 0, .06); face(0); smile(3); await zzz(.45); arm('l', [-1.6, 11.4, 4.2]); if (!look.hand) arm('r', [1.6, 11.4, 4.2]); sound(Snd.fly); const p0 = U.c.position.clone(); await tw(.5, e => { const x = ease(e); U.c.position.set(mix(p0.x, me.x - q.x, x), mix(p0.y, me.by + 11.5 - q.fl, x) + arcQ(e) * 2, mix(p0.z, me.z + 3.6 - q.z, x)); }); }
    const c = V(); U.c.getWorldPosition(c); o.visible = false; w.tre[j] = null; const lq = w.list.find(l => l.k === 'otakara' && l.j === j); if (lq) lq.hide = true; dirty = true; (w.treT = w.treT || [0, 0])[j] = 35 + Math.random() * 25;
    const first = !got.has(q.s + q.i); got.add(q.s + q.i); w.glow(.7); sound(() => { Snd.bubble(); Snd.tada(); }); spark(c, 90, { kinds: [2, 0, 3, 6], cols: STAR_, v: 14, up: 5, g: -4, size: [.6, 1.6], life: [1, 2.3] }); kira.rings.add(c, { r: 9, d: .7, flat: false });
    if (q.high) { const y1 = g.position.y, y2 = w.u.h(q.x, q.z, 0); await tw(.34, e => { g.position.y = mix(y1, y2, e * e); }); me.x = me.tx = q.x; me.z = me.tz = q.z; me.by = y2; me.path = []; me.hold = false; hime.kick(4); kira.rings.add(V(q.x, y2 + .15, q.z), { r: 7, d: .5 }); sound(Snd.pon); }
    save(); rest(); await offer(q.s, q.i, q.k, first ? 2 : 1); cam3(null);
  };
  const arcQ = e => Math.sin(e * PI), hearts_ = () => spark(hime.g.position.clone().add(V(0, 16, 3)), 20, { kinds: [3], cols: ['#ff7fa8', '#ff5d8f', '#ffc2d6'], v: 4.5, up: 4, g: .5, size: [.7, 1.4], life: [1, 2] });

  /* ---- できることの ふきだし ---- */
  let dirty = true, tags = []; const spots = $('#spots');
  const drawSpots = () => { dirty = false; if (!world || world.kind !== 'castle') { spots.innerHTML = ''; tags = []; return; } const u = world.u, L = (world.list || []).filter(q => !q.hide); spots.innerHTML = L.map((q, k) => `<button class="spot" data-do="spot" data-arg="${q.i}"><i></i>${q.html ? q.html() : UI.ic(q.icon ? q.icon(u) : q.k)}</button>`).join(''); tags = $$('.spot', spots).map((b, k) => ({ b, q: L[k], v: V(...(typeof L[k].at === 'function' ? L[k].at() : L[k].at)) })); };
  const placeSpots = () => {
    if (dirty) drawSpots(); const W = size.W, H = size.H, B = Math.min(W, H) >= 600 ? 1.35 : 1, pad = (W >= H ? 44 : 38) * B, tp = W >= H ? 92 : 128, bt = H - (W >= H ? 108 : 154), edge = [[], []], p = V();
    for (const t of tags) { if (t.q.live) t.v.set(...t.q.at()); p.copy(t.v).project(cam); const back = p.z > 1, x = (p.x * .5 + .5) * W, y = (.5 - p.y * .5) * H, d = t.v.distanceTo(cam.position); t.d = Math.hypot(t.v.x - me.x, t.v.z - me.z) - (t.q.pri || 0); if (!back && x > pad && x < W - pad) { t.x = x; t.y = Math.max(tp, Math.min(bt, y)); t.s = Math.max(.72, Math.min(1.05, 84 / d)) * B; t.e = 0; } else { const s = back ? (t.v.x > me.x ? 1 : 0) : x > W / 2 ? 1 : 0; t.y = Math.max(tp, Math.min(bt, y)); edge[s].push(t); t.e = s ? 1 : -1; } }
    edge.forEach((L, s) => { L.sort((a, b) => a.d - b.d); const K = L.filter((t, i) => !L.slice(0, i).some(o => o.q.k === t.q.k)).slice(0, W >= H || world.u.info.p ? 2 : 3).sort((a, b) => a.y - b.y); L.forEach(t => { t.off = !K.includes(t); t.s = .8 * B; t.x = s ? W + 60 : -60; }); let y0 = -99; const n = K.length, mid = H * (W >= H ? .5 : .46), gap = (W >= H ? 74 : 72) * B; K.forEach((t, i) => { t.y = mid + (i - (n - 1) / 2) * gap; t.x = s ? W - pad + 4 : pad - 4; }); });
    for (const t of tags) if (!t.e && t.q.k === 'otakara') { const c = cam.position; if (t.v.distanceTo(c) < 78 && seeTo(c.x, c.z, t.v.x, t.v.z)) { t.off = true; t.e = 2; } }   // しゃぼん玉が 見えていれば ふきだしは いらない
    { const L = tags.filter(t => !t.e).sort((a, b) => a.d - b.d), n = W >= H ? 7 : 5; L.forEach((t, i) => { t.off = i >= n || L.slice(0, i).some(o => o.q.k === t.q.k && o.q.k === 'can'); if (t.off) t.e = 2; }); }   // 見えている物は、近い順に
    /* 重ならないように、少しずつ押し合う。お姫さまの顔も よける */
    const L_ = tags.filter(t => !(t.e && t.off)), hd = p.set(me.x, me.by + 14.8, me.z).distanceTo(cam.position), hr = 4.3 / (tan() * hd) * H / 2; p.project(cam); const hx = (p.x * .5 + .5) * W, hy = (.5 - p.y * .5) * H;
    for (let k = 0; k < 10; k++) { for (let i = 0; i < L_.length; i++) { const A = L_[i]; for (let j = i + 1; j < L_.length; j++) { const B = L_[j], r = 34 * (A.s + B.s) + 3; let dx = B.x - A.x, dy = B.y - A.y, q = Math.hypot(dx, dy); if (q >= r) continue; if (q < 1) { dx = .3; dy = -1; q = 1; } const m = (r - q) / q * (A.e || B.e ? 1 : .5); if (!A.e) { A.x -= dx * m; A.y -= dy * m; } if (!B.e) { B.x += dx * m; B.y += dy * m; } } if (A.e) continue; let dx = A.x - hx, dy = A.y - hy, q = Math.hypot(dx, dy), r = hr + 30 * A.s; if (q < r) { if (q < 4) { dx = 0; dy = -4; q = 4; } const m = (r - q) / q; A.x += dx * m; A.y += dy * m; } A.x = Math.max(pad, Math.min(W - pad, A.x)); A.y = Math.max(tp, Math.min(bt, A.y)); } }
    for (const t of tags) { const hide = t.e && t.off; t.cx = t.cx === undefined || !t.e !== !t.pe ? t.x : t.cx + (t.x - t.cx) * .35; t.cy = t.cy === undefined || !t.e !== !t.pe ? t.y : t.cy + (t.y - t.cy) * .35; t.pe = t.e; t.b.style.transform = `translate(${t.cx.toFixed(1)}px,${t.cy.toFixed(1)}px) scale(${t.s.toFixed(2)})`; t.b.classList.toggle('no', !!hide); t.b.classList.toggle('el', t.e < 0); t.b.classList.toggle('er', t.e > 0); }
  };

  /* ---- さわったところを 見つける ---- */
  const ray = new T.Raycaster(), zones = [], tapAt = V();
  const zone = (host, slot, geo, x, y, z) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial()); m.position.set(x, y, z); m.visible = false; m.userData.slot = slot; host.add(m); zones.push(m); };
  const cast = e => { const [x, y] = pt(e); ray.setFromCamera(new T.Vector2(x / gl.clientWidth * 2 - 1, 1 - y / gl.clientHeight * 2), cam); return ray; };
  const hitWho = () => { zones.forEach(z => z.updateWorldMatrix(true, false)); const h = ray.intersectObjects(zones.filter(z => !(z.userData.slot === 'hand' && !look.hand)), false)[0]; return h ? [h.object.userData.slot, h.distance, h.point] : null; };
  const floorAt = () => { const o = ray.ray.origin, d = ray.ray.direction; let t = d.y < -.001 ? -o.y / d.y : 90; for (let i = 0; i < 5; i++) { const x = o.x + d.x * t, z = o.z + d.z * t; t = d.y < -.001 ? (world.u.h(x, z, me.by) - o.y) / d.y : t; } t = Math.min(t, 260); return V(o.x + d.x * t, 0, o.z + d.z * t); };
  const hitThing = () => { const b = new T.Box3(), q = V(); let best = null; (world.hits || []).forEach(([o, s]) => { if (!o.visible) return; b.setFromObject(o); if (b.isEmpty()) return; const z = b.getSize(q).length(); b.expandByScalar(z < 6 ? 1.6 : .4); const p = ray.ray.intersectBox(b, q); if (p) { const d = p.distanceTo(ray.ray.origin) + z * .25; if (!best || d < best[1]) best = [o, d, s]; } }); return best; };

  /* ==== えと ぼたん ==== */
  const tray = $('#cards'); tray.innerHTML = '<button class="card" data-do="wear"></button>'.repeat(6);
  const page = Object.fromEntries(CATS.map(s => [s, 0])), pages = s => Math.ceil(SLOTS[s].length / 6), cards = $$('.card'), again = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
  const drawCards = () => { $('#flip').hidden = pages(cat_) < 2; cards.forEach((b, n) => {
    const i = Math.min(page[cat_] * 6, Math.max(0, SLOTS[cat_].length - 6)) + n, it = SLOTS[cat_][i];   // さいごのページも 6つ そろえる
    b.classList.toggle('none', !it); if (!it) { b.dataset.key = ''; return; }
    const k = shadeOf(cat_, i), on = !!cur(cat_) && cur(cat_)[0] === i, no = shut_(cat_, i), key = [cat_, i, k, no].join(); b.dataset.arg = i; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', no ? 'まだ みつけていない たからもの' : it.n); b.classList.toggle('shut', no); b.classList.toggle('lim', !!it.heya && !no);
    if (b.dataset.key !== key) { b.dataset.key = key; b.innerHTML = UI.pic(cat_, i, no ? 0 : k) + (no ? '<b class="q kana">？</b>' : cat_ === 'eye' ? '' : `<span class="dots${colsOf(cat_, i).length > 6 ? ' many' : ''}">${colsOf(cat_, i).map((q, j) => `<i style="background:${tint(q)}"${j === k ? ' class="now"' : ''}></i>`).join('')}</span>`); b.classList.toggle('me', cat_ === 'eye'); }
  }); };
  const bubbles = Object.fromEntries($$('.cat').map(b => { b.setAttribute('aria-label', KANA[b.dataset.arg]); return [b.dataset.arg, b]; }));
  const drawCats = () => { $('#offBtn').hidden = !(FREE.includes(cat_) && look[cat_]); CATS.forEach(s => { const v = cur(s), key = String(v), b = bubbles[s]; b.setAttribute('aria-pressed', s === cat_); b.dataset.s = s; if (b.dataset.key !== key) { b.dataset.key = key; b.innerHTML = `<span class="ic"${v ? '' : ' style="opacity:.32"'}>${UI.pic(s, ...(v || [0, 0]))}</span><span class="lab">${KANA[s]}</span>`; } }); };
  const plate = t => { $('#plate').textContent = t; };

  /* ---- きがえ ---- */
  const eyeTo = (i, b) => {   // 目の色をかえる：ぱちっと まばたきして、きらきらの 新しい目に
    look.eye = i; drawCards(); drawCats(); if (b) again(b, 'on'); plate(SLOTS.eye[i].n); closeUp('eye'); me.happy = 0; me.blink = 0; const c = toneOf('eye'), t = '#' + c.getHexString();
    clearTimeout(pend); pend = setTimeout(() => { dress3(); me.blink = 3; [1, -1].forEach(e => spark(V(e * .95, 14.4, 2.9).applyAxisAngle(V(0, 1, 0), hime.g.rotation.y).add(hime.g.position), 12, { v: 3.4, kinds: [6, 0], cols: [t, '#ffffff', '#ffe9a8'], size: [.2, .55], life: [.6, 1.2] })); }, 90); sound(() => { Snd.wear('head', i % 4); say(SLOTS.eye[i].v); }); save();
  };
  const takeOff = s => { if (!FREE.includes(s) || !look[s]) return; lastOn[s] = look[s]; look[s] = null; sound(Snd.off); spark(at3(s), 14, { v: 5, size: [.3, .8] }); flush(); dress3(); drawCards(); drawCats(); plate(KANA[s]); save(); };
  const wear = (slot, i, b) => {
    if (slot === 'eye') return eyeTo(i, b);
    if (shut_(slot, i)) { if (b) again(b, 'on'); plate('おしろで さがしてね'); sound(() => { Snd.soft(.3); say('おしろで、さがしてね！'); }); return; }
    const same = look[slot] && look[slot][0] === i; let k = shadeOf(slot, i); if (same) k = (k + 1) % colsOf(slot, i).length; if (slot !== 'hair') shades[slot][i] = k; look[slot] = [i, k];
    drawCards(); drawCats(); if (b) again(b, 'on'); const it = SLOTS[slot][i]; plate(it.n); closeUp(slot); change(slot); sound(() => { Snd.wear(slot, k); if (!same) say(it.v); }); save();
  };
  const openCat = s => { cat_ = s; page[s] = cur(s) ? Math.floor(cur(s)[0] / 6) : 0; drawCards(); drawCats(); plate(cur(s) ? SLOTS[s][cur(s)[0]].n : KANA[s]); }, lastOn = {};
  const touchBody = s => {
    if (s === 'face' && cat_ === 'megane') s = 'megane';   // めがねを えらんでいるときは、顔をさわると かけたり はずしたり
    if (s === 'face') { smile(2); hop(); sound(() => { Snd.pop(); praise(); }); spark(at3('hair'), 14, { kinds: [3], cols: ['#ff7fa8', '#ff5d8f'], v: 5, up: 3, size: [.4, .9] }); return; }
    if (cat_ !== s) { openCat(s); closeUp(s); again(bubbles[s], 'on'); spark(at3(s), 14, { v: 5, size: [.3, .8] }); sound(() => { Snd.pop(); say(KANA[s]); }); return; }
    if (FREE.includes(s) && look[s]) { lastOn[s] = look[s]; look[s] = null; sound(Snd.off); spark(at3(s), 14, { v: 5, size: [.3, .8] }); flush(); dress3(); } else if (FREE.includes(s) && lastOn[s]) { look[s] = lastOn[s]; sound(Snd.pop); change(s); } else { spin(); smile(); sound(() => { Snd.pop(); praise(); }); }
    drawCards(); drawCats(); save();
  };

  /* ==== へんしん ==== */
  const henshin = async (next) => {   // look に入っている衣装で 変身する。next = おわったあとに出す場面
    if (moving) return; moving = true; flush(); load(PLACE[place]).catch(() => {}); const fl = $('#flash');
    try {
      sound(() => { Snd.stop(); Snd.charge(); say('へんしん！'); }); zoom.s = null; hime.kick(4); kira.ribbons.u.uOrg.value.copy(hime.g.position); kira.ribbons.run({ y: [0, 17], r: [6.6, 3, 1], d: .8, turn: 2.6, w: 1.1 }); spark(V(0, 8, 0).add(hime.g.position), 50, { v: 12, wide: [2, 6, 2], size: [.6, 1.5] }); const t = toneOf('dress'); anim(.42, q => ORDER.forEach(k => { hime.fx[k].uTone.value.copy(t); hime.fx[k].uGlow.value = q; }));
      if (calm) { await wait(450); dress3(); ORDER.forEach(flashSlot); smile(3); sound(Snd.finale); await wait(1400); } else {
      await wait(380); fl.classList.add('full'); await wait(230); dress3(); if (!hen) hen = new Henshin(env, kira); let done; const end = new Promise(r => { done = r; }); scene = 'show'; show('show'); fit();
      hen.start(hime, cam, { beat: i => sound(() => Snd.beam(i)), bloom: () => sound(Snd.burst), pose: () => { me.happy = 9; sound(() => { Snd.quiet(); Snd.finale(); setTimeout(() => say(set.name ? ['@', 'だいへんしん！'] : 'だいへんしん！'), 900); }); }, end: () => done() }); world = { s: hen.s, u: hen.s.userData, kind: 'show' }; hime.g.rotation.set(0, 0, 0); SUN.tint.value.set(SKY.show);
      await ready(hen.s); fl.classList.remove('full'); sound(() => Snd.pulse(hen.P)); await end; }
    } finally { fl.classList.remove('full'); Snd.quiet(); moving = false; }
    if (!calm || next === 'castle') await go(next);
  };
  const ready = async s => { try { if (R.compileAsync) await Promise.race([R.compileAsync(s, cam), wait(4000)]); } catch { /* その場で用意される */ } await frame(); };
  const magic = () => { if (moving) return; sound(() => { Snd.meow(); }); hop3(neko, 1.6, 2); for (const s of ORDER) { const i = pick(openOf(s).filter(i => !(look[s] && look[s][0] === i))); const k = rand(colsOf(s, i).length); if (s !== 'hair') shades[s][i] = k; look[s] = s === 'megane' && Math.random() < .6 ? null : [i, k]; } save(); henshin('room'); };

  /* ==== ばめんの きりかえ ==== */
  const VIEWS = ['room', 'castle', 'show', 'album', 'sleep'], show = n => { scene = n; app.dataset.at = n; VIEWS.forEach(v => { $('#' + v).hidden = v !== n; }); gl.hidden = n === 'album'; $('#map').hidden = true; fit(); };
  const calmDown = () => { me.sit = null; me.rise = false; me.next = null; if (hime) { hime.sitTo = hime.strTo = 0; hime.move.uSit.value = 0; } drop(); if (hen && hen.on) hen.stop(); me.spin = me.hop = 0; me.j = null; me.land = me.dip = 0; me.happy = Math.min(me.happy, 1.5); hime.legs.forEach(l => { l.rotation.set(0, 0, 0); }); hime.g.rotation.set(0, 0, 0); rest(); nod(0, 0, 0); ORDER.concat('body').forEach(k => { hime.fx[k].uGlow.value = 0; hime.fx[k].uCut.value = 999; hime.fx[k].uBloom.value = 1; }); };
  /* ベッドで ねむる お姫さま */
  let bed = null; const wake = () => { if (bed) { bed.h.g.removeFromParent(); bed.h.dispose(); bed.c.removeFromParent(); bed = null; } };
  const layDown = w => { const h = new Hime({ ...look, head: null, neck: null, hand: null, megane: null }); h.part.dress.visible = false; h.part.body.children.forEach((x, i) => { x.visible = i === 0; }); h.mood('blink', 1); h.g.rotation.x = -PI / 2; h.g.scale.multiplyScalar(1.14); h.g.position.set(0, 6.1, 8.7); const c = cat3(ribbonOf(DRESS[look.dress[0]].cols[look.dress[1]])); c.userData.nap(true); c.scale.setScalar(1.25); c.position.set(3.6, 8.9, 6.4); c.rotation.y = -.5; w.s.add(h.g, c); bed = { h, c }; };
  const noRoof = w => {   // 寝室は上から見るので、天井をはずす
    if (w.open) return; w.open = true; const v = new T.Vector3(); w.s.updateMatrixWorld(true);
    w.s.traverse(o => { if (!o.isMesh || !o.parent || o.parent.name !== 'room' || !o.geometry.index) return; const g = o.geometry, p = g.attributes.position, ix = g.index.array, up = new Uint8Array(p.count), keep = []; for (let i = 0; i < p.count; i++) up[i] = v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y > 48.6 ? 1 : 0; for (let i = 0; i < ix.length; i += 3) if (!(up[ix[i]] && up[ix[i + 1]] && up[ix[i + 2]])) keep.push(ix[i], ix[i + 1], ix[i + 2]); if (keep.length < ix.length) { if (keep.length) g.setIndex(new T.BufferAttribute(new ix.constructor(keep), 1)); else o.visible = false; } });
  };
  const sleepShot = () => see(cam.aspect > 1 ? 40 : 21, cam.aspect > 1 ? 25 : 29, 0, 5.4, -2.6, 0, .92);
  const enter = {
    room: () => { flush(); calmDown(); use(worlds.get('heya'), 'room'); turn.a = turn.v = 0; me.yaw = 0; zoom.s = null; openCat(cat_); tickRoom(.01, now); snapTo(roomShot()); sky(true); },
    castle: () => { flush(); calmDown(); enterCastle(place); drawMap(); HEYA.tint.value.setRGB(1, 1, 1); }, album: () => { drawAlbum(); }, sleep: () => { flush(); calmDown(); wake(); use(worlds.get('nemuri'), 'sleep'); noRoof(world); layDown(world); HEYA.tint.value.setRGB(1, 1, 1); snapTo(sleepShot()); }
  };
  const nameRoom = () => { const p = $('#roomName'); p.textContent = ROOM[place].n; again(p, 'go'); };
  const arrive = { room: () => { sound(tune); setTimeout(() => load('machi').catch(() => {}), 1500); }, album: () => { sound(tune); develop(); }, castle: () => { nameRoom(); smile(1.2); hime.kick(2); sound(() => { Snd.fan(); say(ROOM[place].v); setTimeout(() => scene === 'castle' && tune(), 500); }); setTimeout(() => { if (scene === 'castle' && !act && !moving && world.tre && world.tre.some(Boolean) && Math.random() < (got.size < 4 ? 1 : .4)) say('きらきらの、たからものがあるよ！'); }, 3600); }, sleep: () => { sound(() => { tune(); say('おやすみなさい。またあそぼうね。'); setTimeout(() => scene === 'sleep' && Snd.stop(), 60000); }); } };
  const need = n => n === 'room' ? 'heya' : n === 'sleep' ? 'nemuri' : n === 'castle' ? PLACE[place] : null, sorry = () => { const p = $('#roomName'); p.textContent = 'よみこめませんでした。もういちど おしてね'; again(p, 'go'); };
  const go = async n => {
    if (moving) return; if (act) { me.skip = true; drop(); } moving = true; const cu = $('#curtain'), k = need(n); let to = n;
    try {
      cu.classList.add('shut'); sound(Snd.drape); await wait(540); if (scene === 'album' && n !== 'album') stopDeveloping(); if (k && !worlds.has(k)) { cu.classList.add('busy'); try { await load(k); } catch (e) { console.error(e); if (!worlds.has(k)) { sorry(); to = null; } } cu.classList.remove('busy'); } if (to) { const from = scene; show(n); enter[n](); fit(); if (from === 'sleep' && n !== 'sleep') wake(); if (n === 'castle') { castleShot(); seek(0, true); snapTo(castleShot()); } if (n === 'room') snapTo(roomShot()); if (n === 'sleep') snapTo(sleepShot()); $$('.snap').forEach(e => e.remove()); if (world && n !== 'album') { aim(); await ready(world.s); } await wait(80); } cu.classList.remove('shut'); await wait(360);
    } finally { cu.classList.remove('shut', 'busy'); moving = false; }
    if (to) arrive[n]();
  };
  const toRoom = i => { if (moving) return; const old = place; place = i; go('castle').then(() => { if (world && world.kind === 'castle' && world.key !== PLACE[place]) place = PLACE.indexOf(world.key) >= 0 ? PLACE.indexOf(world.key) : old; }); };
  const drawMap = () => { $('#places').innerHTML = ORDER_.map(i => `<button data-do="visit" data-arg="${i}" aria-label="${ROOM[i].n}"${i === place ? ' aria-current="true"' : ''}><img src="map-${i}.webp" alt=""><span>${ROOM[i].n}</span></button>`).join(''); };

  /* ---- しゃしんと アルバム ---- */
  let pics = {}; try { pics = JSON.parse(localStorage.getItem(PICS)) || {}; } catch { pics = {}; }
  const keyOf = r => JSON.stringify([r.l, r.p]), keepPic = (k, u) => { delete pics[k]; pics[k] = u; const L = Object.keys(pics); while (L.length > 40) delete pics[L.shift()]; try { localStorage.setItem(PICS, JSON.stringify(pics)); } catch { /* 絵は あとで描き直せる */ } };
  const snapshot = (live_) => {   // いまの場面を たて長に写す（あそびの途中なら、そのままの姿で）
    const g = hime.g, W = gl.width, H = gl.height, cw = Math.min(W, H * .8), ch = cw / .8, y0 = g.rotation.y; if (!live_) { g.rotation.y = .12; rest(); hime.arms.tick(1, g, 99); const [p, l] = see(1, 25.4 * H / ch, g.position.x, g.position.y + 10.6, g.position.z, 0, .07); cam.position.copy(p); cam.lookAt(l); cam.updateMatrixWorld(); } hime.mood('happy', 1); render3(true);
    const c = document.createElement('canvas'); c.width = 480; c.height = 600; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(gl, (W - cw) / 2, (H - ch) / 2, cw, ch, 0, 0, 480, 600); g.rotation.y = y0; hime.mood(me.mood, 1); aim(); return c.toDataURL('image/jpeg', .86);
  };
  const cleanPhoto = (o, id) => ({ id, l: cleanLook(o && o.l), p: int(o && o.p, ROOM.length), t: Number(o && o.t) || 0 }); here = here.map(o => cleanPhoto(o, ''));
  let far = [], albumRef = null, statRef = null, statReady = false, statBusy = false, statDirty = false;
  const photos = () => [...far, ...here].sort((a, b) => b.t - a.t), refresh = () => { drawFrame(); if (scene === 'album') { drawAlbum(); if (!moving) develop(); } if (!$('#panel').hidden) drawPhotosToDelete(); };
  const keep = async r => { if (albumRef) { try { await albumRef.add({ l: r.l, p: r.p, t: r.t }); return; } catch { /* つながらないときは端末に残す */ } } here.unshift(r); save(); refresh(); };
  const connect = async () => {
    let db = null; try { db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch { db = null; } if (!db) return;
    try {
      const ref = db.collection('album'); ref.orderBy('t', 'desc').limit(60).onSnapshot(s => { far = s.docs.map(d => cleanPhoto(d.data(), d.id)); refresh(); }, () => { albumRef = null; }); albumRef = ref;
      statRef = db.doc('stats/main'); statRef.onSnapshot(s => { if (s.exists && s.data().n) counts = { ...s.data().n }; if (!s.metadata.fromCache) statReady = true; }, () => { statRef = null; });
      for (const r of [...here]) { await ref.add({ l: r.l, p: r.p, t: r.t }); here = here.filter(q => q !== r); save(); }
    } catch { /* 保存先が使えなくても、この端末の中で遊べる */ }
  };
  const tally = async () => {
    counts = { ...counts }; ORDER.forEach(s => { if (look[s]) { const k = s + look[s][0]; counts[k] = (counts[k] || 0) + 1; } }); save(); if (!statRef || !statReady) return; if (statBusy) { statDirty = true; return; } statBusy = true;
    try { do { statDirty = false; await statRef.set({ n: counts }); } while (statDirty); } catch { /* 次の「へんしん」でまた試す */ } statBusy = false;
  };
  const drawFrame = () => { const f = photos().find(r => pics[keyOf(r)]), art = f ? `<img class="last" src="${pics[keyOf(f)]}" alt="">` : UI.ic('album'); $('#albumBtn').innerHTML = art; $('#castleAlbum').innerHTML = art + '<span class="lab">あるばむ</span>'; };
  let showing = []; const drawAlbum = () => { showing = photos().slice(0, 24); $('#shots').innerHTML = showing.length ? showing.map((r, i) => `<button class="shot" data-tap="shot" data-arg="${i}" aria-label="しゃしん ${i + 1}">${pics[keyOf(r)] ? `<img src="${pics[keyOf(r)]}" alt="">` : `<b class="wait">${UI.ic('camera')}</b>`}</button>`).join('') : `<div class="empty kana">${UI.ic('camera')}<span>おしろで しゃしんを とると<br>ここに はいるよ</span></div>`; };
  /* 絵がまだない写真は、アルバムを開いているあいだに 1枚ずつ描く */
  let dev = 0; const stopDeveloping = () => { dev++; hime.set(look); calmDown(); };
  const develop = async () => { const id = ++dev; for (const r of showing) { const k = keyOf(r); if (pics[k]) continue; await wait(120); if (id !== dev || scene !== 'album' || moving) return; try { const p0 = place; await load(PLACE[r.p]); if (id !== dev || scene !== 'album' || moving) return; hime.set(r.l); enterCastle(r.p); place = p0; if (world.u.P.tick) world.u.P.tick(world.u, .02, 1); await ready(world.s); if (id !== dev) return; keepPic(k, snapshot()); } catch { continue; } if (id !== dev) return; drawFrame(); $$('#shots .shot').forEach((b, i) => { if (showing[i] && pics[keyOf(showing[i])] && $('.wait', b)) b.innerHTML = `<img src="${pics[keyOf(showing[i])]}" alt="">`; }); } if (id === dev) { hime.set(look); if (!$('#panel').hidden) drawPhotosToDelete(); } };
  const photo = async () => {
    const live_ = !!act; moving = true; if (!live_) { me.tx = me.x; me.tz = me.z; me.path = []; me.yaw = 0; } const r = { id: '', l: cleanLook(look), p: place, t: Date.now() }, d = document.createElement('div');
    try { again($('#flash'), 'go'); sound(() => { Snd.snap(); say('はい、チーズ！'); }); smile(3); const u = snapshot(live_); keepPic(keyOf(r), u); d.className = 'snap'; d.innerHTML = `<img src="${u}" alt="">`; $('#castle').append(d); await wait(2100); } finally { d.remove(); moving = false; }
    keep(r); if (!live_) spin();
  };

  /* ==== まいこまの しごと ==== */
  const GRADE = { room: { ex: 1.02, bloom: .17, sat: 1.16, warm: [.995, .985, 1.045] }, castle: {}, show: { ex: 1.04, bloom: .30, sat: 1.16, warm: [1.01, 1, 1] }, sleep: { ex: 1.12, bloom: .55, sat: 1.1 } }, RG = { hiroma: { ex: 1.0, bloom: .19, sat: 1.2, warm: [.995, .985, 1.035] }, hana: { ex: 1.12, bloom: .21, sat: 1.18, warm: [1.02, 1, .985] }, tea: { ex: 1.02, bloom: .19, sat: 1.16, warm: [1.0, .99, 1.025] }, ongaku: { ex: 1.02, bloom: .19, sat: 1.16, warm: [1.0, .99, 1.02] }, hoshi: { ex: 1.10, bloom: .52, sat: 1.1 }, yuki: { ex: 1.10, bloom: .38, sat: 1.12 }, machi: { ex: 1.06, bloom: .20, sat: 1.18, warm: [1.02, 1, .985] }, ouji: { ex: 1.04, bloom: .20, sat: 1.16, warm: [1.0, .99, 1.02] } };
  const utsusu = (W_, H_) => {
    const rt = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: 4 }), v = new T.PerspectiveCamera(), P0 = V(), N0 = V(), C0 = V(), Q = V(), rot = new T.Matrix4(), sh = new T.Shape(); sh.absellipse(0, H_ / 2, W_ / 2, H_ / 2, 0, Math.PI * 2, false, 0);
    const u = { tD: { value: rt.texture }, uM: { value: new T.Matrix4() }, tEnv: { value: null }, uTint: HEYA.tint, uK: { value: 0 } }, m = new T.Mesh(new T.ShapeGeometry(sh, 40), new T.ShaderMaterial({ toneMapped: false, uniforms: u, vertexShader: 'uniform mat4 uM; varying vec4 vU; varying vec3 vW, vN; varying vec2 vP; void main() { vP = position.xy; vU = uM * vec4( position, 1. ); vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; vN = normalize( mat3( modelMatrix ) * normal ); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec4 vU; varying vec3 vW, vN; varying vec2 vP; uniform sampler2D tD, tEnv; uniform vec3 uTint; uniform float uK;
        void main() { vec3 d = reflect( normalize( vW - cameraPosition ), normalize( vN ) ); d.z = - abs( d.z ) - .35; d = normalize( d ); vec3 c = textureLod( tEnv, vec2( .5 + atan( d.x, - d.z ) * .1591549, .5 + asin( clamp( d.y, -1., 1. ) ) * .3183099 ), .6 ).rgb; c = c * c * 12.; c = c / ( 1. + max( max( c.r, c.g ), c.b ) * .45 ) * vec3( .94, .98, 1.02 ); c *= uTint; vec4 q = texture2DProj( tD, vU ); c = mix( c, q.rgb * vec3( .985, 1., 1.015 ) + .008 + c * ( 1. - min( 1., q.a / .38 ) ), uK );   /* 映っているときは、部屋とお姫さまを そのまま映す */
          vec2 e = vP / vec2( ${(W_ / 2).toFixed(2)}, ${(H_ / 2).toFixed(2)} ) - vec2( 0., 1. ); float r = length( e ); c *= mix( 1., .78, smoothstep( .90, 1., r ) ); c += vec3( .10, .11, .12 ) * smoothstep( .05, .0, abs( e.x * .8 + e.y - .78 ) ) * smoothstep( 1., .7, r ) * .8; gl_FragColor = vec4( c, .4 ); }` }));
    /* 鏡の中：お姫さまも 部屋も、鏡の向こうから見た絵を その場で描く。鏡のわくの中だけ描くので 軽い（重さの段が下がっても 止めない） */
    const cor = [[-1, 0], [1, 0], [-1, 1], [1, 1], [-1, .5], [1, .5], [0, 0], [0, 1]].map(([a, b]) => V(a * W_ / 2, b * H_, 0)), c4 = new T.Vector4(), pl = new T.Plane(), cp = new T.Vector4(), qv = new T.Vector4(), hold = [];
    m.userData.draw = (sc, D, on) => {
      u.tEnv.value = D; u.uK.value = 0; if (!on) return; m.updateWorldMatrix(true, false); P0.setFromMatrixPosition(m.matrixWorld); N0.set(0, 0, 1).transformDirection(m.matrixWorld); C0.setFromMatrixPosition(cam.matrixWorld); const w = P0.clone().sub(C0); if (w.dot(N0) > 0) return;
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9, near = false; for (const c of cor) { c4.set(c.x, c.y, 0, 1).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); if (c4.w < .5) { near = true; continue; } x0 = Math.min(x0, c4.x / c4.w); x1 = Math.max(x1, c4.x / c4.w); y0 = Math.min(y0, c4.y / c4.w); y1 = Math.max(y1, c4.y / c4.w); } if (!near && (x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1)) return; u.uK.value = 1;   // 画面に入っていなければ 描かない
      w.reflect(N0).negate().add(P0); rot.extractRotation(cam.matrixWorld); Q.set(0, 0, -1).applyMatrix4(rot).add(C0); const t = P0.clone().sub(Q).reflect(N0).negate().add(P0); v.position.copy(w); v.up.set(0, 1, 0).applyMatrix4(rot).reflect(N0); v.lookAt(t); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
      u.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse).multiply(m.matrixWorld);
      { pl.setFromNormalAndCoplanarPoint(N0, P0).applyMatrix4(v.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = v.projectionMatrix.elements; qv.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1 - .003; e[14] = cp.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); }   // 鏡より向こうの かべや手すりは うつさない
      const f = Math.min(dpr, 1.7), wd = Math.round(size.W * f), hd = Math.round(size.H * f); if (rt.width !== wd || rt.height !== hd) rt.setSize(wd, hd);
      let a0 = 1, a1 = 0, b0 = 1, b1 = 0; for (const c of cor) { c4.set(c.x, c.y, 0, 1).applyMatrix4(u.uM.value); if (c4.w < .5) { a0 = b0 = 0; a1 = b1 = 1; break; } a0 = Math.min(a0, c4.x / c4.w); a1 = Math.max(a1, c4.x / c4.w); b0 = Math.min(b0, c4.y / c4.w); b1 = Math.max(b1, c4.y / c4.w); } a0 = Math.max(0, Math.floor(a0 * wd) - 2); b0 = Math.max(0, Math.floor(b0 * hd) - 2); a1 = Math.min(wd, Math.ceil(a1 * wd) + 2); b1 = Math.min(hd, Math.ceil(b1 * hd) + 2); if (a1 <= a0 || b1 <= b0) return; rt.scissor.set(a0, b0, a1 - a0, b1 - b0); rt.scissorTest = true;
      const old = R.getRenderTarget(), au = R.shadowMap.autoUpdate, nu = R.shadowMap.needsUpdate, sw = HEYA.see.value.w, rk = HEYA.refK.value; hold.length = 0; [m, kira.sparks.o, world.shaft].forEach(x => { if (x && x.visible) { x.visible = false; hold.push(x); } }); HEYA.see.value.w = 0; HEYA.refK.value = -1; R.shadowMap.autoUpdate = R.shadowMap.needsUpdate = false; const bg = sc.background, cc = R.getClearColor(new T.Color()), ca = R.getClearAlpha(); sc.background = null; const fi = fillL.intensity, fp = fillL.position.clone(); fillL.intensity = 1.5; fillL.position.copy(fillL.target.position).addScaledVector(N0, -34); fillL.position.y += 20; fillL.updateMatrixWorld();   /* 鏡に映る顔とドレスが 暗くならないように、鏡のほうから やさしい光を当てる */ R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(sc, v); fillL.intensity = fi; fillL.position.copy(fp); fillL.updateMatrixWorld(); R.setRenderTarget(old); R.setClearColor(cc, ca); sc.background = bg; R.shadowMap.autoUpdate = au; R.shadowMap.needsUpdate = nu; HEYA.see.value.w = sw; HEYA.refK.value = rk; hold.forEach(x => { x.visible = true; });
    };
    m.name = 'sugatami'; m.userData.free = () => rt.dispose(); return m;
  };
  const tmpF = V(); let refOf = null; const seen = new Float32Array(11).fill(9e9), ugoita = () => { const p = cam.position, q = cam.quaternion, g = hime.g; let d = 0; [p.x, p.y, p.z, q.x, q.y, q.z, q.w, g.position.x, g.position.y, g.position.z, g.rotation.y].forEach((v, i) => { d = Math.max(d, Math.abs(v - seen[i])); seen[i] = v; }); return d > 2e-4; };   // まえのコマから、カメラか お姫さまが 動いたか
  const render3 = still => {
    if (world.dir) { const g = hime.g.position; HEYA.see.value.set(g.x, g.y, g.z, world.kind === 'castle' && !me.sit ? 1 : 0); }
    const k = world.kind, u = world.u, F = u && u.floor, wide = cam.aspect > 1; if (world.dir) { lamp(); HEYA.sh.value = keyL.shadow.map.depthTexture; HEYA.shK.value = k === 'sleep' ? 0 : 1; world.flash = Math.max(0, (world.flash || 0) - .03); }
    if (F && mirror.k.value && k !== 'sleep') { HEYA.refK.value = 0; if (still !== undefined || ugoita() || tick & 1 || refOf !== world) { refOf = world; HEYA.low = mirror.cam;   /* 動いているあいだは、床のうつりこみを 毎コマ描く（とばすと、歩くときに 光と影がチカチカする） */ const q = hime.part; let hide = [...F, kira.sparks.o, q.neck, q.ear, q.hand, world.shaft]; ['dress', 'body', 'face'].forEach(k => q[k] && q[k].traverse(x => { if (x.isMesh && (x.userData.fine || x.material.metalness > .5)) hide.push(x); })); hide = hide.filter(x => x && x.visible);   /* ぼんやり うつるだけなので、真珠や まつげは はぶいて軽く */ mirror.update(R, world.s, cam, hide); } HEYA.ref.value = mirror.rt.texture; HEYA.refM.value.copy(mirror.mat.value); HEYA.refK.value = u.info.refK ?? .8; } else HEYA.refK.value = 0;
    if (world.sugatami && k === 'castle') { const q = world.sugatami, d = q.position.distanceTo(hime.g.position); q.userData.draw(world.s, world.env2, d < 90); }
    const g = { ...(k === 'castle' ? RG[world.key] : GRADE[k]) }; if (world.flash) { g.ex *= 1 + .12 * Math.min(1, world.flash); g.bloom += .5 * Math.min(1, world.flash); }
    if (world.dim) { g.bloom *= 1 - .5 * world.dim; g.ex *= 1 - .09 * world.dim; }   // ショーのあいだ：まわりは暗く、白いドレスは とばさない
    if (still === true && post.ok) { post.render(R, world.s, cam, 90, .12, 40, { ...g, deep: 60, scale: dpr / dprC }); return; }
    if (post && post.ok) post.render(R, world.s, cam, cam.position.distanceTo(tmpF.copy(hime.g.position).setY(hime.g.position.y + 10)), level >= 2 ? 0 : k === 'sleep' ? 0 : k === 'show' ? .5 : k === 'castle' ? .36 : .62, k === 'castle' ? 16 : 6, { ...g, deep: k === 'castle' ? 40 : 6, scale: dpr / dprC }); else R.render(world.s, cam);
  };
  let mean = 0, tick = 0, level = 0, sum = 0, cnt = 0, slow = 0, fast = 0, backed = false, worst = -1;
  const easeOff = () => { level++; dprC = Math.min(devicePixelRatio || 1, 2); dpr = dprC * [1, .86, .75, .67, .6][Math.min(level, 4)]; if (level >= 3) mirror.k.value = 0; fit(); };   // 重いときは、細かさとうつりこみを減らす
  let frozen = false; const skip = async (s, on = true) => { frozen = true; for (let t = 0; t < s; t += 1 / 30) { step_(1 / 30); for (let i = 0; i < 8; i++) await null; } if (on) render3(); };   // 動作確認用：絵を描かずに 時間だけ進める
  const loop = ms => {
    requestAnimationFrame(loop); const raw = (ms - last) / 1000; if (frozen || document.hidden || lost || !world || scene === 'album') { last = ms; return; } if (idleNow() && raw < .03) return; last = ms;
    if (!moving && raw < .12 && !idleNow()) { sum += raw; if (++cnt >= 50) { const m = mean = sum / cnt; sum = cnt = 0; slow = m > .0385 ? slow + 1 : 0; fast = m < .036 ? fast + 1 : 0;   // 低電力モードの iPhone は いつも 1秒30コマ（.0333）なので、それより おそいときだけ 絵を軽くする
      if (slow >= 2 && level < 4) { easeOff(); slow = 0; if (backed) worst = Math.max(worst, level); }   /* 細かさを戻して また遅くなったら、そこより上へは もどさない */ else if (fast >= 8 && level > (set.light ? 2 : 0) && level > worst) { level -= 2; backed = true; mirror.k.value = 1; easeOff(); fast = 0; } } }
    step_(Math.min(.05, Math.max(.001, raw))); render3();
  };
  const step_ = dt => {
    now += dt; tick++; HEYA.time.value = now % 600;
    anims.forEach(a => { a.t += dt; const q = Math.min(1, a.t / a.d); a.f(q); if (q >= 1) { anims.delete(a); if (a.end) a.end(); } });
    /* 表情 */
    me.happy -= dt; me.blink -= dt; if (me.blink < -.13) me.blink = 2.4 + Math.random() * 3; const m = me.mood_ || (me.happy > 0 ? 'happy' : me.blink < 0 ? 'blink' : 'open'); if (m !== me.mood) { me.mood = m; hime.mood(m); }
    if (world.kind === 'show') hen.tick(dt); else if (world.kind === 'sleep') { const q = Math.sin(now * 1.5); if (bed) { headPose(bed.h, .62 + .012 * q, 0, .03); bed.c.userData.head.position.y = bed.c.userData.headY - .08 + .03 * q; bed.c.scale.y = 1.25 + .015 * q; } for (let i = 0; i < 6; i++) { const o = N('hosi' + i); if (o) { o.rotation.y = .6 * Math.sin(now * .5 + i); o.position.y = o.userData.y0 + .4 * Math.sin(now * .8 + i); } } snapTo(sleepShot()); aim(); }
    else {
      if (world.kind === 'room') tickRoom(dt, now); else tickCastle(dt, now); const g = hime.g; if (me.spin) { const s = Math.min(me.spin, Math.max(1.4, me.spin * 3.4) * dt); me.spin = me.spin - s < .01 ? 0 : me.spin - s; } if (me.hop > 0) { me.hop = Math.max(0, me.hop - dt * 1.9); if (!me.hold) g.position.y += Math.sin((1 - me.hop) * PI) * 1.2; } if (!me.hold) g.rotation.set(0, me.yaw + me.spin, 0); aim();
    }
    if (world.kind !== 'sleep') { tickPose(dt); if (me.land > 0) { me.land = Math.max(0, me.land - dt); me.dip = me.j ? me.dip : .7 * Math.sin(me.land / .22 * PI); } const q = me.hold ? 0 : me.dip || 0; if (q) hime.g.position.y -= q; hime.legs.forEach(l => { l.position.y = 8 + q; }); }
    const e = 1 - Math.exp(-8 * dt); me.hn = me.hn.map((v, i) => v + (me.head[i] - v) * e); headPose(hime, me.hn[0], me.hn[1], me.hn[2] + .022 * Math.sin(now * .8)); const n = neko.userData; n.head.rotation.z = .07 * Math.sin(now * 1.1); n.tail.rotation.y = .3 * Math.sin(now * 1.7); if (n.sim) n.sim(dt);
    pops(dt); if (world.kind === 'castle') limTick(dt); if (world.kind !== 'sleep') { hime.sim(dt, now); carry(dt); } if (world.u && world.dir) extras.tick(dt); kira.sparks.tick(dt); kira.ribbons.tick(dt); kira.rings.tick(dt); R.shadowMap.needsUpdate = true; if (scene === 'castle') placeSpots();
  };
  const idleNow = () => Date.now() - lastTouch > 25000 && !anims.size && !act && me.v < .5;   // しばらくさわらないときは ゆっくり描いて、電池をもたせる

  /* ==== さわったとき ==== */
  const DO = {
    wear: (a, b) => wear(cat_, +a, b), cat: a => { openCat(a); closeUp(a); again(bubbles[a], 'on'); sound(() => { Snd.pop(); say(KANA[a]); }); },
    off: () => takeOff(cat_), name: () => openName(), flip: () => { page[cat_] = (page[cat_] + 1) % pages(cat_); drawCards(); again(tray, 'turn'); sound(Snd.pop); }, henshin: () => { tally(); henshin('castle'); }, album: () => go('album'), room: () => go('room'), castle: () => go('castle'), photo,
    erabu: (a, b) => { if (ans !== null) return; ans = +a; again(b, 'on'); sound(Snd.pop); },
    spot: (a, b) => { const q = world.list && world.list[+a]; if (!q) return; again(b, 'on'); sound(Snd.pop); runSpot(q); },
    map: () => { const m = $('#map'); m.hidden = !m.hidden; app.dataset.at = m.hidden ? 'castle' : 'map'; sound(Snd.pop); if (!m.hidden) { drawMap(); say('どこにいく？'); } }, visit: a => { $('#map').hidden = true; app.dataset.at = 'castle'; if (+a === place) { sound(Snd.pop); return; } say(ROOM[+a].v); toRoom(+a); },
    jump: (a, b) => { again(b, 'on'); jump(); }, turn: async () => { const f = $('#flash'); moving = true; sound(Snd.pop); f.classList.add('full'); await wait(230); set.wide = !size.rot; save(); layout(); reframe(); await frame(); f.classList.remove('full'); moving = false; }
  };
  const reframe = () => { if (!world) return; if (scene === 'castle') snapTo(castleShot()); else if (scene === 'room') { zoom.s = null; snapTo(roomShot()); } aim(); };
  let turning = 0; const turned = () => { cancelAnimationFrame(turning); turning = requestAnimationFrame(() => { layout(); reframe(); }); };
  let drag = null;
  document.addEventListener('pointerdown', () => { quiet = 0; }, { passive: true });
  const tap3 = e => {
    cast(e); const w = hitWho();
    if (world.kind === 'room') { if (w && w[0] === 'neko') return magic(); if (w) return touchBody(w[0]); const p = ray.ray.at(eye.p.distanceTo(V(0, 9, 0)), V()); spark(p, 10, { v: 4, size: [.5, 1.1] }); sound(() => Snd.soft(Math.random())); return; }
    const o = hitThing(), f = floorAt(); tapAt.copy(f);
    if (act) { me.skip = true; const p = ray.ray.at(Math.min(60, eye.p.distanceTo(hime.g.position) - 6), V()); spark(p, 10, { kinds: [2, 3, 0], v: 4, size: [.5, 1.1] }); sound(() => Snd.soft(Math.random())); return; }
    if (w && w[0] === 'neko' && (!o || w[1] < o[1] + 2)) { sound(Snd.meow); hop3(neko, 1.8, 3); neko.userData.nap(true); setTimeout(() => neko.userData.nap(false), 1500); spark(neko.position.clone().add(V(0, 3.4, .6)), 12, { kinds: [3], cols: ['#ff7fa8', '#ffb3cd'], v: 3.4, up: 3, g: .6, size: [.5, 1], life: [1, 1.8] }); return; }
    if (w && (!o || w[1] < o[1] + 3)) { if (me.sit) anim(.5, q => { me.bob = Math.abs(Math.sin(q * PI * 2)) * .7 * (1 - q); }, () => { me.bob = 0; }); else spin(); smile(); sound(() => { Snd.tone(rand(8)); praise(); }); spark(hime.g.position.clone().add(V(0, 9, 2)), 26, { v: 9 }); return; }
    if (o) { if (o[2].also) o[2].also(o[0], world.u); else runSpot(o[2], o[0]); return; }
    walkTo(f.x, f.z); const c = me.goal || [me.tx, me.tz], y = world.u.h(...c, me.by); kira.rings.add(V(c[0], y + .15, c[1]), { r: 3.4, d: .6 }); spark(V(c[0], y + .5, c[1]), 8, { v: 3.4, up: 3, size: [.5, 1] }); sound(() => Snd.soft(Math.random()));
  };
  const act_ = e => { const b = e.target.closest('[data-do]'); if (moving || !b) return false; DO[b.dataset.do](b.dataset.arg, b); return true; };
  app.addEventListener('pointerdown', e => {
    lastTouch = Date.now(); if (e.pointerType === 'mouse' && e.button) return; if (e.target.closest('#panel,#naming,.lock,[data-tap]')) return; if (scene === 'show') { if (hen && hen.on && hen.t > .5) hen.skip(); return; } if (act_(e)) return; if (moving || !world || !(scene === 'castle' || scene === 'room' && e.target.closest('#scene')) || e.target.closest('#map,button')) return;
    const [x, y] = pt(e); drag = { id: e.pointerId, x, y, x0: x, y0: y, far: 0 };
  });
  app.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId || moving) return; lastTouch = Date.now(); const [x, y] = pt(e), dx = x - drag.x; drag.x = x; drag.y = y; drag.far = Math.max(drag.far, Math.hypot(x - drag.x0, y - drag.y0)); if (drag.far < 16) return;
    if (scene === 'room') { const k = TAU / Math.max(260, gl.clientWidth) * .9; turn.a += dx * k; turn.v = Math.max(-9, Math.min(9, dx * k * 40)); turn.hold = 2.6; } else if (scene === 'castle' && !act) { cast(e); const f = floorAt(); walkTo(f.x, f.z); if (Math.random() < .3) spark(V(me.tx, world.u.h(me.tx, me.tz, me.by) + .6, me.tz), 1, { v: 1, up: 2, size: [.4, .8] }); }
  });
  const lift = e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (e.type === 'pointerup' && d.far < 16 && !moving) tap3(e); }; ['pointerup', 'pointercancel'].forEach(n => app.addEventListener(n, lift));
  app.addEventListener('click', e => {
    if (e.target.closest('#panel,#naming,.lock')) return; const s = e.target.closest('[data-tap]');
    if (s && !moving) { const r = showing[+s.dataset.arg]; if (r) { look = cleanLook(r.l); ORDER.forEach(q => { if (look[q] && q !== 'hair') shades[q][look[q][0]] = look[q][1]; }); place = r.p; save(); go('castle'); } return; }
    if (e.detail === 0) act_(e);                       // キーボードでの操作
  });
  ['gesturestart', 'dblclick', 'contextmenu'].forEach(n => app.addEventListener(n, e => { if (!e.target.closest('#panel,#naming')) e.preventDefault(); }));

  /* ---- あそぶ時間：窓の空 → おやすみ ---- */
  const left = () => set.limit ? set.limit * 60000 - used : Infinity; let phase = -1;
  const sky = force => { const k = left() < 40000 ? 2 : left() < 120000 ? 1 : 0; app.dataset.sky = k; const w = worlds.get('heya'); if (!w || !world || world.kind !== 'room' || !force && k === phase) return; phase = k; HEYA.tint.value.set(['#ffffff', '#ffd2b0', '#9aa0e6'][k]); (w.views || []).forEach(m => m.color.set(['#ffffff', '#ffb890', '#4a55b0'][k]).multiplyScalar(1.12)); keyL.color.set(['#fff0dc', '#ffc592', '#b9c4ff'][k]); keyL.intensity = sun.k0 * [1, .95, .7][k]; SKY.room = ['#ffffff', '#fff4ea', '#eceeff'][k]; SUN.tint.value.set(SKY.room); };
  let sleptAt = mem.last || 0;
  setInterval(() => {
    const t = Date.now(); if (asleep && left() <= 0 && t - sleptAt > 30 * 60000 && !document.hidden && !moving && $('#panel').hidden) { used = 0; asleep = false; sky(); save(); go('room'); return; }   // 30分休んだら、また遊べる
    if (document.hidden || asleep || !$('#panel').hidden || t - lastTouch > 60000) return; used += 1000; sky(); if (used % 5000 === 0) save();
    if (left() <= 0 && !moving && (t - lastTouch > 1200 || left() < -20000)) { asleep = true; sleptAt = t; save(); go('sleep'); }
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { Snd.hush(); if (window.speechSynthesis) speechSynthesis.cancel(); save(); } else { Snd.wake(); Snd.again(); if (unlocked) tune(); } });

  /* ---- おうちの人の設定 ---- */
  const panel = $('#panel'); let before = null;
  const drawPhotosToDelete = () => {
    const P = photos().slice(0, 60); $('#pDel').innerHTML = P.map((r, i) => `<button type="button" data-i="${i}">${pics[keyOf(r)] ? `<img src="${pics[keyOf(r)]}" alt="写真 ${i + 1}">` : `<b class="wait">${UI.ic('camera')}</b>`}<span>消す</span></button>`).join(''); $('#pDelNote').textContent = P.length ? '2回押すと消えます。消した写真は元に戻せません。' : '写真はまだありません。';
    $$('#pDel button').forEach(b => { b.onclick = async () => {
      if (!b.classList.contains('sure')) { $$('#pDel .sure').forEach(x => { x.classList.remove('sure'); $('span', x).textContent = '消す'; }); b.classList.add('sure'); $('span', b).textContent = 'もう一度押す'; return; }
      const r = P[+b.dataset.i]; if (r.id && albumRef) { try { await albumRef.doc(r.id).delete(); } catch { $('#pDelNote').textContent = '消せませんでした。通信を確認して、もう一度試してください。'; return; } } else { here = here.filter(q => q !== r); save(); } refresh();
    }; });
  };
  const drawPanel = () => {
    $('#pLimit').innerHTML = [0, 5, 10, 15].map(m => `<button type="button" data-m="${m}" aria-pressed="${set.limit === m}">${m ? m + '分' : 'なし'}</button>`).join(''); $$('#pLimit button').forEach(b => { b.onclick = () => { set.limit = +b.dataset.m; if (left() <= 0) used = 0; save(); sky(); drawPanel(); }; });
    $('#pLeft').textContent = !set.limit ? '時間を区切らずに遊べます。' : left() <= 0 ? '今回の時間は終わりました。「残り時間を最初に戻す」を押すと続けられます。' : `今回はあと${Math.max(1, Math.ceil(left() / 60000))}分ほど遊べます。終わりが近づくとお部屋の窓の空が夕方、夜に変わり、お姫さまが眠ります。`;
    $('#sSound').checked = set.sound; $('#sMusic').checked = set.music; $('#sVoice').checked = set.voice; $('#sLight').checked = set.light; $('#sWide').checked = set.wide; if (document.activeElement !== $('#sName')) $('#sName').value = set.name;
    const sw = (id, list, key, col) => { $(id).innerHTML = list.map((q, i) => `<button type="button" data-i="${i}" aria-pressed="${look[key] === i}" aria-label="${i + 1}ばんめの色" style="background:${col(q)}"></button>`).join(''); $$(id + ' button').forEach(b => { b.onclick = () => { look[key] = +b.dataset.i; save(); drawPanel(); if (scene === 'sleep') enter.sleep(); else if (scene !== 'album') dress3(); }; }); };
    sw('#pSkin', SKIN, 'skin', q => q.b); sw('#pEye', EYES, 'eye', q => `linear-gradient(${q.a},${q.b},${q.c})`);
    const top = ORDER.map(s => SLOTS[s].map((it, i) => [s, i, Number(counts[s + i]) || 0]).sort((a, b) => b[2] - a[2])[0]), any = top.some(t => t[2]);
    $('#pFav').innerHTML = any ? top.map(([s, i, n]) => n ? `<li><span class="ic">${UI.pic(s, i, 0)}</span><small>${NAME[s]}</small><span>${SLOTS[s][i].v.replace(/の?(ドレス|くびかざり)$/, '')}</span><b>${n}回</b></li>` : `<li><small>${NAME[s]}</small><b>まだなし</b></li>`).join('') : ''; $('#pFavNote').textContent = any ? '「へんしん！」を押したときに身につけていた回数です。' : '「へんしん！」を押すと、身につけていたものを数えます。'; drawPhotosToDelete();
    $('#pTk').textContent = `限定の宝物：${got.size}／${TK.length}個。お城の部屋で見つけると、着せ替えで選べるようになります。`;
    $('#pGra').textContent = `画面の細かさ ${dpr.toFixed(1)}（${level + 1}／5）${mean ? '・1秒に ' + Math.round(1 / mean) + 'コマ' : ''}・${gl.width}×${gl.height}`;   // どの重さで動いているかを、おうちの人が見られるように
  };
  const openPanel = () => { before = document.activeElement; drawPanel(); panel.hidden = false; layout(); $('#pClose').focus(); };   // 設定は、いつも端末の向きのまま出す（名前を打ちやすいように）
  /* ---- おひめさまの なまえ ---- */
  const naming = $('#naming'), drawName = () => { $('#nameBtn').innerHTML = `${UI.ic('heart')}<span></span>`; $('#nameBtn span').textContent = set.name ? title() : 'なまえ'; $('#nameBtn').setAttribute('aria-label', set.name ? `なまえ：${title()}` : 'おひめさまの なまえを つける'); };
  let bag = [], trial = ''; const showTrial = () => { $('#nBig').textContent = trial ? trial + 'ひめ' : '？？？ひめ'; $$('#nChips button').forEach(b => b.setAttribute('aria-pressed', b.textContent === trial)); $('#nOk').disabled = !trial; };
  const hear = () => { const n = set.name; set.name = trial; say(['@']); set.name = n; };
  const deal = async () => { await names(); const N = Object.keys(window.NAMES || { さくら: 1, ひなた: 1, すみれ: 1, ゆめ: 1, りりい: 1, きらら: 1 }); if (bag.length < 8) bag = N.sort(() => Math.random() - .5).slice(); const L = bag.splice(0, 8); $('#nChips').innerHTML = L.map(n => `<button type="button">${n}</button>`).join(''); $$('#nChips button').forEach(b => { b.onclick = () => { trial = b.textContent; $('#nIn').value = trial; showTrial(); hear(); }; }); showTrial(); };
  const openName = () => { trial = set.name; $('#nIn').value = trial; naming.hidden = false; layout(); showTrial(); deal(); say('おなまえ、おしえて！'); };
  const closeName = () => { naming.hidden = true; lastTouch = Date.now(); layout(); reframe(); };
  $('#nIn').oninput = e => { trial = e.target.value.trim().slice(0, 10); showTrial(); }; $('#nMore').onclick = () => { sound(Snd.pop); deal(); }; $('#nHear').onclick = () => { if (trial) hear(); }; $('#nBack').onclick = closeName;
  $('#nOk').onclick = () => { if (!trial) return; set.name = trial; save(); drawName(); closeName(); smile(3); me.hop = Math.max(me.hop || 0, .55); sound(() => { Snd.fan(); say(['@', 'よろしくね！']); }); spark(V(0, 14, 2).add(hime.g.position), 40, { kinds: [3, 0], cols: ['#ff7fa8', '#ffe08a', '#ffffff'], v: 9, up: 5, size: [.6, 1.4], life: [1, 2] }); };
  naming.addEventListener('keydown', e => { if (e.key === 'Escape') closeName(); if (e.key === 'Enter' && !e.isComposing && trial) $('#nOk').click(); });
  const closePanel = () => { panel.hidden = true; lastTouch = Date.now(); layout(); reframe(); sky(); if (before && before.isConnected) before.focus(); if (scene === 'sleep' && left() > 0) { asleep = false; go('room'); } };
  $('#pClose').onclick = closePanel; $('#pReset').onclick = () => { used = 0; save(); sky(); drawPanel(); }; $('#pSleep').onclick = () => { panel.hidden = true; layout(); asleep = true; go('sleep'); };
  $('#sMusic').onchange = e => { set.music = e.target.checked; Snd.setBgm(set.music); save(); }; $('#sSound').onchange = e => { set.sound = e.target.checked; Snd.set(set.sound); save(); }; $('#sVoice').onchange = e => { set.voice = e.target.checked; if (!set.voice) { Snd.hush_(); if (window.speechSynthesis) speechSynthesis.cancel(); } save(); }; $('#sName').oninput = e => { set.name = e.target.value.trim().slice(0, 10); drawName(); save(); if (set.name) names(); };
  const quality = () => { level = set.light ? 1 : -1; mirror.k.value = 1; easeOff(); sum = cnt = slow = fast = 0; backed = false; worst = -1; }; $('#sLight').onchange = e => { set.light = e.target.checked; save(); quality(); }; $('#sWide').onchange = e => { set.wide = e.target.checked; save(); };
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { closePanel(); return; } if (e.key !== 'Tab') return; const F = $$('button,input', panel).filter(x => x.offsetParent), a = F[0], z = F[F.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
  $$('.lock').forEach(b => { let t = 0; const stop = () => { clearTimeout(t); b.classList.remove('hold'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('hold'); t = setTimeout(() => { stop(); openPanel(); }, 2000); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, stop)); b.addEventListener('click', e => { if (e.detail === 0) openPanel(); }); });

  /* ==== はじまり ==== */
  const setup = () => {
    R = new T.WebGLRenderer({ canvas: gl, antialias: false, powerPreference: 'high-performance' }); R.toneMapping = T.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; env = studio(R); mirror = new Mirror(640); post = new Post(R); cam = new T.PerspectiveCamera(38, 1, 1.5, 900); kira = { sparks: new Sparks(), ribbons: new Ribbons(), rings: new Rings() };
    keyL = new T.DirectionalLight('#fff0dc', 2.2); keyL.castShadow = true; keyL.shadow.mapSize.set(1024, 1024); Object.assign(keyL.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 120 }); keyL.shadow.normalBias = .06; { const d = new T.DepthTexture(1024, 1024, T.UnsignedIntType), m = new T.WebGLRenderTarget(1024, 1024, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: d }); d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; keyL.shadow.map = m; keyL.shadow.camera.updateProjectionMatrix(); R.setRenderTarget(m); R.clear(); R.setRenderTarget(null); HEYA.sh.value = d; }   /* 影の絵：部屋の床では 奥行きのまま なめらかに くらべる */ fillL = new T.DirectionalLight('#ffe9f0', .35); fillL.position.set(10, 14, 40);
    hime = new Hime(look); neko = cat3(ribbonOf(DRESS[look.dress[0]].cols[look.dress[1]])); neko.scale.setScalar(1.05); extras.init(); common = [hime.g, neko, kira.sparks.o, kira.ribbons.o, kira.rings.o, keyL, keyL.target, fillL, fillL.target, extras.g];
    const B = (...a) => new T.BoxGeometry(...a); zone(hime.g, 'face', new T.SphereGeometry(2.7, 14, 12), 0, 14.3, 1.2); zone(hime.g, 'hair', new T.SphereGeometry(4.1, 14, 12), 0, 14.9, -1.2); zone(hime.g, 'head', B(4.6, 2.4, 4), 0, 19, 0); zone(hime.g, 'neck', B(2.5, 1.2, 1.3), 0, 11.75, .9); zone(hime.g, 'dress', new T.CylinderGeometry(1.6, 5.4, 9.4, 14), 0, 6.4, 0); zone(hime.g, 'shoes', B(4, 1.7, 3.6), 0, .8, .8); zone(hime.g, 'hand', new T.SphereGeometry(1.6, 10, 8), HOLD.x, HOLD.y + .6, HOLD.z); zone(neko, 'neko', new T.SphereGeometry(2.1, 10, 8), 0, 1.9, .2);
    play = asobi({ me, sound, Snd, say, spark, smile, walk, face, arm, rest, take, put, tw, zzz, cam: cam3, live, N, at, nod, hop3, wag, once1, every, hime, until, tilt, present, wear: wearIt, utsusu, world: () => world, home: goHome, stream: c => extras.stream(c), drops: extras.drops, rainbow: p => extras.rainbow(p), butterflies: n => extras.butterflies(n), shoot: () => extras.shoot(), trail: p => extras.trail(p), snowfall: dt => extras.snow(dt), ring: (p, r) => kira.rings.add(V(p.x, p.y + .15, p.z), { r, d: .7 }), tune: () => tune(), spotsDirty: () => { dirty = true; }, scope: scopeView, glowNode, bag: bagShow, go: n => { bye = () => go(n); throw STOP; }, visit: i => { bye = () => toRoom(i); throw STOP; }, stroll: (x, z) => walkTo(x, z), clear, route, seeTo, kept: () => kept, swap: (side, n) => { const k = kept[side], o = N(n), old = k && k.o; if (!old || old === o) return; o.visible = true; hime.g.add(o); o.position.copy(old.position); o.quaternion.copy(old.quaternion); o.scale.copy(old.scale); k.o = o; goHome(old.name); old.visible = false; }, tapAt: () => tapAt, busy: () => !!act, isBusy: o => busy.has(o) });
    gl.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; save(); $('#curtain').classList.add('shut'); }); gl.addEventListener('webglcontextrestored', () => location.reload());
  };
  let booted = false;
  const start = async d => {
    if (booted) return; booted = true; if (d && d.look) { look = cleanLook(d.look); if (CATS.includes(d.cat)) cat_ = d.cat; place = int(d.place, ROOM.length); }
    try { await ohStart(p => { $('#loadBar').style.width = 60 + 22 * p + '%'; }, look.hair[0]); } catch (e) { console.error(e); $('#loadText').textContent = '読み込めませんでした。通信を確かめて、もう一度開いてください。'; return; }
    try { setup(); } catch (e) { console.error(e); location.replace('ehon.html'); return; }   // 3Dが使えない端末では、絵本版で遊ぶ
    Snd.set(set.sound); Snd.setBgm(set.music); drawName(); setTimeout(async () => { await extra('voice'); await extra('music'); if (unlocked) tune(); if (set.name) names(); }, 300); $('#henshinBtn').innerHTML = UI.ic('wand') + '<span class="lab">へんしん！</span>'; $('#jumpBtn').innerHTML = UI.ic('usagi') + '<span class="lab">じゃんぷ</span>'; $('#toRoom').innerHTML = UI.ic('room') + '<span class="lab">おへや</span>'; $('#shutter').innerHTML = UI.ic('camera') + '<span class="lab">しゃしん</span>'; $('#mapBtn').innerHTML = UI.ic('castle') + '<span class="lab">おしろ</span>'; $('#album .back').innerHTML = UI.ic('room'); $('#map .back').innerHTML = UI.arrow; $('#turnBtn').innerHTML = UI.ic('turn');
    layout(); if (window.ResizeObserver) new ResizeObserver(turned).observe(document.documentElement); ['resize', 'orientationchange'].forEach(n => window.addEventListener(n, turned));
    quality(); drawFrame(); drawCards(); drawCats(); const s = left() <= 0 ? 'sleep' : d && ['castle', 'album', 'room'].includes(d.scene) ? d.scene : 'room'; asleep = s === 'sleep';
    const bar = $('#loadBar'); let pc = 82; const creep = setInterval(() => { bar.style.width = (pc += (97 - pc) * .06) + '%'; }, 120);
    try { await Promise.all([load('heya'), need(s) && load(need(s))]); } catch (e) { console.error(e); clearInterval(creep); $('#loadText').textContent = '読み込めませんでした。通信を確かめて、もう一度開いてください。'; return; }
    clearInterval(creep); show(s); if (s === 'album') use(worlds.get('heya'), 'room'); enter[s](); fit(); reframe(); aim(); await frame(); ['happy', 'blink', 'open'].forEach(k => hime.mood(k)); await ready(world.s); bar.style.width = '100%'; const L = $('#load'), ask = !(d && d.look) && (!navigator.webdriver || location.hash === '#title');
    if (ask) { await wait(260); await new Promise(ok => { const b = $('#startBtn'); L.classList.add('go'); b.hidden = false; b.onclick = () => { b.onclick = null; ok(); }; }); sound(Snd.fan); }   // 表紙：「あそぶ」を おすと はじまる（最初の音も ここから鳴らせる）
    last = performance.now(); requestAnimationFrame(loop); await frame(); await frame(); L.classList.add('bye'); if (ask) await wait(260); $('#curtain').classList.remove('shut'); await wait(420); L.hidden = true; if (ask && s === 'room') setTimeout(() => sound(() => say(set.name ? ['@', 'きょうは、どんな おひめさまに なる？'] : 'きょうは、どんな おひめさまに なる？')), 700); moving = false; arrive[s](); connect(); setTimeout(ohRest, 700);
  };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ look, cat: cat_, scene, place })); if (hot && hot.ready) { hot.ready(start); setTimeout(() => start({}), 1500); } else start((hot && hot.data) || {});
  self.oshiro = { off, michi: (...a) => { const L = michi(...a), r = [L, me.tight, ng_]; me.tight = false; return r; }, okAt: (x, z) => okAt(x, z), at: (x, z, b) => near2(world.u.at, x, z, b), clear: (...a) => clear(...a), pose: i => { pose = { p: POSE[i], t: 0 }; pose.p.on(); }, stroll: (x, z) => walkTo(x, z), runq: q => runSpot(q), skip, draw: map => render3(map), pet: () => neko, bed: () => bed, fin: async (m = 60) => { frozen = true; let t = 0; while (act && t < m) { step_(1 / 30); t += 1 / 30; for (let i = 0; i < 8; i++) await null; } return +t.toFixed(1); }, thaw: () => { frozen = false; }, run: k => { const q = world.list.find(x => x.k === k); return runSpot(q); }, get act() { return act; }, get kept() { return kept; }, hime: () => hime, eye, load, place: i => toRoom(i), get world() { return world; }, get moving() { return moving; }, get scene() { return scene; }, me, cam: () => cam, R: () => R, level: () => level, hen: () => hen, look: () => look, lights: v => { level = v - 1; mirror.k.value = 1; easeOff(); } };   // 動作確認用
}

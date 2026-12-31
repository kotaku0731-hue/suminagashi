/* ==========================================================
   ばしゃ：白いおうまさんが引く馬車。まちでは 行きたい所をさわって走る。地図でほかの部屋へ行くときは、この馬車でおでかけする
   形と光は r-basha.js（Blender）。馬・御者のうさぎは dobutsu.js
   ========================================================== */
const BASHA = { c: null, p: null, async need(R) { if (BASHA.c) return; if (!BASHA.p) BASHA.p = (async () => { await Promise.all(['uma', 'usagi'].map(k => DOBU.need(k))); BASHA.c = new Basha(await loadHeya(R, 'basha')); })().catch(e => { BASHA.p = null; throw e; }); await BASHA.p; } };
class Basha {
  constructor(g) {
    const N = g.userData.nodes, Z = 6.5; Object.assign(this, { D: 13.5, L: 12.1, x: 0, z: 0, h: 0, b: 0, v: 0, path: [], dist: 0, y: () => 0, ph: 0, sway: 0, max: 30, stall: 0, best: 1e9, nod: 0, up: 0, flip: null, tobi: null, tomari: 0, kai: 0 });
    this.g = G(); this.body = G(); this.mae = G(); this.g.add(this.body, this.mae); this.body.rotation.order = this.mae.rotation.order = 'YXZ';
    N.hako.position.z = -Z; this.body.add(N.hako); N.mae.position.set(0, 0, 0); this.mae.add(N.mae); this.wa = [0, 1, 2, 3].map(i => { const w = N['wa' + i]; w.position.z -= Z; (i < 2 ? this.mae : this.body).add(w); return w; }); this.r = [3.4, 3.4, 4.6, 4.6];
    const u = this.uma = DOBU.make('uma', ['#fff6ec', '#f6dccd', '#ffb3c0', '#e2a08f', '#fffdf9'], ['#ff9dbd', '#ffe3ec'], { kura: '#ff9dbd', hana: ['#ff8fb4', '#ffffff', '#ffd25a'] }); u.scale.setScalar(1.35); u.position.set(0, 0, this.D); this.mae.add(u); N.hanek.position.set(0, 3.25, .55); N.hanek.rotation.x = -.15; N.hanek.scale.setScalar(.95); u.userData.head.add(N.hanek);
    const c = this.usa = DOBU.make('usagi', ['#fff6ee', '#ffffff', '#ffb3c0', '#5a3440', '#ffffff'], '#7f93e6'); c.scale.setScalar(1.5); c.position.set(0, 10.05, .25); this.body.add(c); N.bou.position.set(0, .74, .12); N.bou.rotation.set(-.12, 0, -.10); N.bou.scale.setScalar(.66); c.userData.head.add(N.bou);
    const nuno = ohPatch(Phys({ color: '#e88aa6', roughness: .5 }), { lit: '.95' }), tube = P => M(litConst(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V(...p))), 26, .11, 6, false), 225), nuno); [1, -1].forEach(s => this.mae.add(tube([[s * .75, 12.2, 1.7], [s * 1.2, 10.9, 5], [s * 1.5, 10.6, 9], [s * 1.5, 11.6, 13.2], [s * 1.7, 13.0, 16.2]])));
    this.g.traverse(o => { o.castShadow = false; o.userData.hit = undefined; }); [this.body, this.mae].forEach(q => q.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !(o.geometry.isInstancedBufferGeometry)) o.castShadow = true; }));
    /* 足もとの やわらかい影 */
    const k = document.createElement('canvas'); k.width = k.height = 128; const q = k.getContext('2d'), d = q.createRadialGradient(64, 64, 4, 64, 64, 63); [[0, .62], [.45, .46], [.75, .16], [1, 0]].forEach(([a, b]) => d.addColorStop(a, `rgba(60,38,40,${b})`)); q.fillStyle = d; q.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(k); this.kage = [[13, 25, -5.6], [9.5, 19, 0]].map(([w, l]) => { const m = new T.Mesh(new T.PlaneGeometry(w, l).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 1; m.rotation.order = 'YXZ'; this.g.add(m); return m; });
    this.g.userData.basha = 1;
  }
  get H() { return [this.x + Math.sin(this.h) * this.D, this.z + Math.cos(this.h) * this.D]; }      // 馬
  get R() { return [this.x - Math.sin(this.b) * this.L, this.z - Math.cos(this.b) * this.L]; }      // うしろの車輪
  /* 車体の中の点 → 部屋の中の点（z は 前の車軸から） */
  at(x, y, z) { return V(x, y, z).applyEuler(this.body.rotation).add(this.body.position); }
  put(x, z, h, b = h) { Object.assign(this, { x, z, h, b, v: 0, path: [], flip: null, tobi: null, up: 0, then: null }); this.pose(); }
  pose() {
    const { x, z, h, b, D, L } = this, [hx, hz] = this.H, [rx, rz] = this.R, a = this.y(x, z), c = this.y(hx, hz), e = this.y(rx, rz), u = this.up, w = Math.min(1, this.v / 14), s = this.dist * .33; this.gy = a;
    this.mae.position.set(x, a + u, z); this.mae.rotation.set(Math.atan2(a - c, D), h, 0); this.body.position.set(x, a + u + .10 * w * Math.sin(s * 2.1), z); this.body.rotation.set(Math.atan2(e - a, L) + .010 * w * Math.sin(s * 1.7), b, .014 * w * Math.sin(s) + this.sway);
    const m = [[x - Math.sin(b) * 6.2, z - Math.cos(b) * 6.2, b, (a + e) / 2], [hx, hz, h, c]]; this.kage.forEach((k, i) => { const [p, q, r, y] = m[i]; k.position.set(p, y + .16, q); k.rotation.set(i ? this.mae.rotation.x : this.body.rotation.x, r, 0); });
  }
  roll(a, b) { this.wa.forEach((w, i) => { w.rotation.x += (i < 2 ? a : b) / this.r[i]; }); this.dist += a; }
  /* 馬が (dx,dz) だけ進む。車は 引っぱられて ついていく */
  pull(dx, dz) {
    const { D, L } = this, [hx, hz] = this.H, [rx, rz] = this.R, X = hx + dx, Z = hz + dz; let q = Math.hypot(X - this.x, Z - this.z) || 1; const nx = X - (X - this.x) / q * D, nz = Z - (Z - this.z) / q * D, h0 = this.h, ax = nx - this.x, az = nz - this.z; this.h = Math.atan2(X - nx, Z - nz); this.x = nx; this.z = nz; q = Math.hypot(nx - rx, nz - rz) || 1; const sx = nx - (nx - rx) / q * L - rx, sz = nz - (nz - rz) / q * L - rz; this.b = Math.atan2(nx - rx, nz - rz); this.roll(ax * Math.sin(this.h) + az * Math.cos(this.h), sx * Math.sin(this.b) + sz * Math.cos(this.b)); return this.h - h0;
  }
  /* 道にそって走る。push：物に ふれない所へ よせる */
  drive(dt, push) {
    const ang = a => ((a + PI) % TAU + TAU) % TAU - PI, [hx, hz] = this.H, P = this.path; let vt = 0, dir = this.h;
    if (this.tobi) {      // どうしても出られないとき：魔法で ふわっと とんで、ひろい所へ
      const f = this.tobi, q = ease(Math.min(1, (f.t += dt) / f.T)); this.up = Math.sin(q * PI) * f.up; this.x = mix(f.x0, f.x, q); this.z = mix(f.z0, f.z, q); this.h = f.h0 + ang(f.h - f.h0) * q; this.b = f.b0 + ang(f.h - f.b0) * q; this.v = 0; if (f.t >= f.T) { this.tobi = null; this.up = 0; this.stall = 0; this.best = 1e9; if (this.land) this.land(); } return; }
    if (this.flip) {      // せまくて曲がれないとき：ぴょんと とんで、くるっと うしろを向く
      const f = this.flip, q = ease(Math.min(1, (f.t += dt) / .95)), a = f.a + PI * q, k = (this.L + this.D) / 2; this.up = Math.sin(q * PI) * 9; const s = Math.min(1, q * 5), x = f.x - Math.sin(a) * (k - this.L), z = f.z - Math.cos(a) * (k - this.L); this.x = mix(f.x0, x, s); this.z = mix(f.z0, z, s); this.h = f.h + ang(f.a - f.h) * s + PI * q; this.b = f.b + ang(f.a - f.b) * s + PI * q; this.v = 0; if (f.t >= .95) { this.flip = null; this.up = 0; this.stall = 0; this.best = 1e9; if (this.land) this.land(); } return; }
    if (P.length) {
      while (P.length > 1 && Math.hypot(P[0][0] - hx, P[0][1] - hz) < 4.5) P.shift(); const [tx, tz] = P[0], d = Math.hypot(tx - hx, tz - hz), all = d + P.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0), da = ang(Math.atan2(tx - hx, tz - hz) - this.h), k = Math.max(-1.25, Math.min(1.25, da));
      dir = this.h + k; vt = Math.min(this.max, Math.sqrt(2 * 20 * all) + 1.2) * (1 - .42 * Math.min(1, Math.abs(k) / 1.2)); if (all < this.best - .5) { this.best = all; this.stall = 0; } else this.stall += dt; if (P.length === 1 && (d < .9 || d < 17 && Math.abs(da) > 1.35) || this.stall > 2.8 || this.stall > 1.1 && !(this.kai < 2 && Math.abs(da) > .8 && this.kaiten())) { this.path = []; this.best = 1e9; this.stall = 0; this.tomari = all; if (this.then) { const f = this.then; this.then = null; f(all); } }
    }
    this.v += (vt - this.v) * Math.min(1, dt * (vt > this.v ? 1.8 : 4)); if (this.v < .15 && !vt) this.v = 0;
    if (this.v) { const m = this.v * dt, dh = this.pull(Math.sin(dir) * m, Math.cos(dir) * m); this.sway += (Math.max(-.05, Math.min(.05, dh / Math.max(dt, .004) * .035)) - this.sway) * Math.min(1, dt * 4);
      if (push) this.yoseru(push, Math.min(1, dt * 13)); } else this.sway *= Math.exp(-3 * dt);
  }
  /* 物に近い所を ひろい方へ よせる：馬 → 前の車軸（馬を中心に ふる）→ うしろ（前の車軸を中心に ふる） */
  yoseru(push, s) {
    const { D, L } = this; let [hx, hz] = this.H, [rx, rz] = this.R; { const [a, b] = push(hx, hz, 4.2); hx += (a - hx) * s; hz += (b - hz) * s; } { const [a, b] = push(this.x, this.z, 5.4), x = this.x + (a - this.x) * s, z = this.z + (b - this.z) * s; this.h = Math.atan2(hx - x, hz - z); this.x = hx - Math.sin(this.h) * D; this.z = hz - Math.cos(this.h) * D; } { const [a, b] = push(rx, rz, 6.6); rx += (a - rx) * s; rz += (b - rz) * s; this.b = Math.atan2(this.x - rx, this.z - rz); }
  }
  tobu(x, z, h) { const d = Math.hypot(x - this.x, z - this.z); this.tobi = { t: 0, T: 1 + d * .012, up: 9 + d * .25, x, z, h, x0: this.x, z0: this.z, h0: this.h, b0: this.b }; if (this.hop) this.hop(); }
  kaiten() { const [rx, rz] = this.R, [hx, hz] = this.H; this.kai++; this.flip = { t: 0, a: Math.atan2(hx - rx, hz - rz), x: (hx + rx) / 2, z: (hz + rz) / 2, x0: this.x, z0: this.z, h: this.h, b: this.b }; if (this.hop) this.hop(); return true; }
  /* 走らせてみる（ためし）：ぶつからずに着けるかを 点数にする。小さいほど よい */
  tamesu(path, flip, push) {
    const g = Object.create(this); Object.assign(g, { path: path.map(p => [...p]), v: 0, flip: null, tobi: null, up: 0, stall: 0, best: 1e9, kai: 0, sway: 0, then: null, hop: null, land: null, roll: () => {} }); if (flip) { g.kaiteni(); } const e = path[path.length - 1]; let c = flip ? 5 : 0, t = 0; const hit = (x, z, r) => { const [a, b] = push(x, z, r); return Math.hypot(a - x, b - z); };
    while ((g.path.length || g.flip) && t < 34) { g.drive(.09, push); t += .09; if (!g.flip) c += .09 * (1 + 7 * hit(...g.H, 3.4) + 7 * hit(g.x, g.z, 4.6) + 7 * hit(...g.R, 5.8)); } const [hx, hz] = g.H, d = Math.hypot(hx - e[0], hz - e[1]); return c + (d > 19 ? 1000 + d : 0) + g.kai * 4;
  }
  /* うしろ向きに おきかえる */
  kaiteni() { this.kaiten(); const f = this.flip; f.t = 5; this.drive(0); }
  go(path, then = null) { this.kai = 0; this.tomari = 0; this.path = path; this.best = 1e9; this.stall = 0; this.then = then; }
  tick(dt, t, look) {
    const u = this.uma.userData; u.gait += (Math.min(1.5, this.v / 21) - u.gait) * Math.min(1, dt * 6); u.look += ((this.v > 3 ? 0 : look) - u.look) * Math.min(1, dt * 3); this.nod *= Math.exp(-3 * dt); u.nodX = -.5 * this.nod; u.sim(dt); const c = this.usa.userData; c.look = .25 * Math.sin(t * .7); c.sim(dt); this.usa.position.y = 10.05 + (this.v > 1 ? .12 * Math.abs(Math.sin(this.dist * .5)) : 0); this.pose();
  }
}

const bashaHeya = K => {
  const { A, me, sound, Snd, say, spark, smile, walk, face, arm, rest, tw, zzz, cam, N, at, nod, once1, hop3, every, hime, W, I, neko, yay, angle, arc, PET, STAR, hearts } = K, rnd = Math.random, C = () => BASHA.c, wide = () => document.getElementById('app').classList.contains('wide');
  const OUCHI = { x: -5, z: 30, h: PI / 2 }, WIDE = [9, 7.6, 6.2], ent = { wide: 6.2 }, push = (x, z, r) => A.clear(x, z, { wide: r }), S = { riding: false, id: 0, st: 0, solid: [[1e5, 0, 1, 1], [1e5, 0, 1, 1], [1e5, 0, 1, 1]] };
  /* お姫さまと ねこの席 */
  const suso = a => { const q = a - C().b, x = Math.sin(q), z = Math.cos(q); return Math.min((x > 0 ? 3.8 : 2.8) / Math.max(.05, Math.abs(x)), (z > 0 ? 5.3 : 3) / Math.max(.05, Math.abs(z))); };   // 馬車の中の広さ（席から かべまで）
  const SEAT = [-1.5, 8.7, -9.4], seatP = () => { const c = C(), p = c.at(...SEAT); return [p.x, p.y - 7.0, p.z, c.b]; }, sit = () => { const c = C(), [x, y, z, b] = seatP(), g = hime.g; g.position.set(x, y, z); g.rotation.set(c.body.rotation.x * .6, b, c.body.rotation.z, 'YXZ'); me.x = me.tx = x; me.z = me.tz = z; me.by = y; }, nekoSit = () => { const c = C(), p = c.at(3.1, 8.75, -8.7), n = neko(); n.position.copy(p); n.rotation.y = c.b + .1; };
  const solids = () => { const c = C(), k = S.solid; if (S.riding) k.forEach(q => { q[0] = 1e5; }); else { const [hx, hz] = c.H, s = Math.sin(c.b), o = Math.cos(c.b); k[0].splice(0, 4, hx, hz, 5.4, 5.4); k[1].splice(0, 4, c.x + s * 1, c.z + o * 1, 5.6, 5.6); k[2].splice(0, 4, c.x - s * 8.6, c.z - o * 8.6, 7.6, 7.6); } };
  const sfx = dt => { const c = C(); if (c.v > 2) { S.st += c.v * dt; if (S.st > 11) { S.st = 0; const d = Math.hypot(me.x - c.x, me.z - c.z); if (d < 70) sound(Snd.trot); } } };
  /* 行ける所だけを しらべておく（馬車が通れる広さで、つながっている所） */
  const hiroi = () => { const c = C(), u = W().u, Q = 6, nx = Math.floor(2 * u.X / Q) + 1, nz = Math.floor((u.Z[1] - u.Z[0]) / Q) + 1, X = i => -u.X + (i % nx) * Q, Z = i => u.Z[0] + Math.floor(i / nx) * Q, ok = i => { const [a, b] = A.clear(X(i), Z(i), ent); return Math.abs(a - X(i)) + Math.abs(b - Z(i)) < .15; }, seen = new Uint8Array(nx * nz), L = [], [hx, hz] = c.H; let s = -1, d0 = 1e9; for (let i = 0; i < nx * nz; i++) { const d = Math.hypot(X(i) - hx, Z(i) - hz); if (d < d0 && d < 40 && ok(i)) { d0 = d; s = i; } } if (s < 0) return []; const q = [s]; seen[s] = 1; while (q.length) { const i = q.pop(), x = i % nx, z = Math.floor(i / nx); L.push([X(i), Z(i)]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = x + a, r = z + b, k = r * nx + p; if (p < 0 || r < 0 || p >= nx || r >= nz || seen[k]) continue; seen[k] = 1; if (ok(k)) q.push(k); } } return L; };
  const iku = (x, z, then, n = 0) => {      // いくつかの行き方を ためしてから、いちばん ぶつからないのを えらぶ
    const c = C(); let best = null; S.L = S.L || WIDE.map(w => { ent.wide = w; return hiroi(); });
    for (let i = 0; i < WIDE.length; i++) { ent.wide = WIDE[i]; const L = S.L[i], t = A.clear(x, z, ent); if (!L.length) continue; const n = L.reduce((b, p) => { const d = Math.hypot(p[0] - t[0], p[1] - t[1]); return d < b[0] ? [d, p] : b; }, [1e9, t]), q = n[0] > 4.5 ? n[1] : t, d = Math.hypot(q[0] - x, q[1] - z), P = A.route(...c.H, ...q, ent); for (const f of [0, 1]) { const k = c.tamesu(P, f, push) + Math.max(0, d - 8) * .6; if (!best || k < best.k) best = { k, q, P, f }; if (k < 14 && !f) break; } if (best.k < 22) break; }
    if (!best) return [x, z]; const last = left => { if (left > 19 && n < 3) return iku(x, z, then, n + 1); if (then) then(); };
    if (n && best.k > 60 || best.k > 900) {      // 出られない：近くの ひろい所と 向きを さがして、ふわっと とぶ
      const free = (x, z, h) => { const s = Math.sin(h), o = Math.cos(h); return [[x + s * c.D, z + o * c.D, 5], [x, z, 6], [x - s * c.L, z - o * c.L, 7]].every(([a, b, r]) => { const p = push(a, b, r); return Math.hypot(p[0] - a, p[1] - b) < .1; }); }, L = (S.L[0].length > 40 ? S.L[0] : S.L[1]).map(p => [Math.hypot(p[0] - c.x, p[1] - c.z), p]).sort((a, b) => a[0] - b[0]); let m = null;
      for (const [d, p] of L) { if (m && d > m.d + 24) break; for (let i = 0; i < 8; i++) { const h = i * PI / 4; if (!free(...p, h)) continue; const g = Object.create(c); Object.assign(g, { x: p[0], z: p[1], h, b: h }); ent.wide = WIDE[1]; const P = A.route(...g.H, ...best.q, ent), k = g.tamesu(P, 0, push) + d * .3; if (!m || k < m.k) m = { k, d: m ? m.d : d, p, h, P }; } }
      if (m) { c.go(m.P, last); c.tobu(...m.p, m.h); return best.q; }
    }
    c.go(best.P, last); if (best.f) c.kaiten(); return best.q;
  };
  /* 動物は、馬車が来たら ぴょんと よける */
  const doite = () => { const c = C(), P = [c.H, [c.x, c.z], c.R], w = W(); (w.tre || []).forEach((q, j) => { const o = w.treO && w.treO[j]; if (q && o) o.visible = !P.some(([x, z]) => Math.hypot(q.x - x, q.z - z) < 13); });   /* しゃぼん玉は、馬車が通るあいだだけ かくれる */ if (c.v < 3) return; for (const p of W().pets || []) { if (p.busy || !p.r || p.kind === 'ouji' || !p.o.visible) continue; const o = p.o.position; for (const [x, z] of P) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d < 15 && !(p.run && p.go)) { const s = Math.sign(dx * Math.cos(c.h) - dz * Math.sin(c.h)) || 1, t = A.clear(o.x + Math.cos(c.h) * s * 13, o.z - Math.sin(c.h) * s * 13, p); p.path = []; p.go = t; p.run = 26; p.t = 5; p.then = () => { p.run = 0; }; break; } } } };
  const kira = p => spark(p, 20, { kinds: [2, 0, 3], cols: STAR.concat(PET), v: 6, up: 4, g: -1.5, size: [.5, 1.2], life: [.8, 1.6] });
  /* ---- まち ---- */
  const kaeru = () => { const c = C(), [x, z, h] = [OUCHI.x, OUCHI.z, OUCHI.h], end = () => { S.home = { t: 0, x: c.x, z: c.z, h: c.h, b: c.b }; }; c.max = 24; const far = Math.hypot(c.x - x, c.z - z); if (far < 3 && Math.abs(angle(c.h - h)) < .2) return end(); iku(-58, 27, () => { c.go([[-26, 30], [x + c.D, z]], end); }); };
  const orosu = async () => {      // おりる：ひろい側へ ぴょん
    const c = C(), g = hime.g, L = [1, -1].map(s => { const p = c.at(s * 12.5, 0, -8), q = A.clear(p.x, p.z); return [Math.hypot(q[0] - p.x, q[1] - p.z) - p.z * .02, q]; }).sort((a, b) => a[0] - b[0])[0][1]; S.riding = false; rest(); const p0 = g.position.clone(), r0 = g.rotation.y, y1 = W().u.h(...L, 0); hime.sitTo = hime.strTo = 0; sound(Snd.pop); await tw(.75, q => { const e = ease(q); g.position.set(mix(p0.x, L[0], e), mix(p0.y, y1, e) + arc(q) * 6, mix(p0.z, L[1], e)); g.rotation.set(0, r0 + angle(.2 - r0) * e, 0, 'YXZ'); }); [me.x, me.z] = [me.tx, me.tz] = L; me.path = []; me.by = y1; me.yaw = .2; hime.kick(3); sound(Snd.pon);
  };
  const noru = async u => {
    const c = C(), g = hime.g, id = ++S.id; c.go([]); S.home = null; c.then = null; for (let i = 0; i < 12 && c.v > .4; i++) await zzz(.1); const L = [1, -1].map(s => { const p = c.at(s * 12, 0, -7), q = A.clear(p.x, p.z); return [Math.hypot(q[0] - p.x, q[1] - p.z) - p.z * .05, q, s]; }).sort((a, b) => a[0] - b[0])[0], [x, z] = L[1];
    say('ばしゃに、のろう！'); await walk(x, z, Math.atan2(c.x - x, c.z - z)); cam(46, 52, 0, 13, 0, 0, .16); me.hold = true; const p0 = g.position.clone(), r0 = g.rotation.y; sound(Snd.fly); await tw(.85, q => { const e = ease(q), [a, b, d, r] = seatP(); g.position.set(mix(p0.x, a, e), mix(p0.y, b, e) + arc(q) * 8, mix(p0.z, d, e)); g.rotation.set(0, r0 + angle(r - r0) * e, 0); if (q > .4) hime.sitTo = 1; }); S.riding = true; sit(); sound(Snd.boing); kira(g.position.clone().add(V(0, 12, 2)));
    { const n = neko(), a = n.position.clone(); me.nekoAt = () => {}; await tw(.6, q => { const p = c.at(3.1, 8.75, -8.7), e = ease(q); n.position.lerpVectors(a, p, e); n.position.y += arc(q) * 6; }); me.nekoAt = nekoSit; me.suso = suso; sound(Snd.meow); }
    smile(6); arm('r', [1.6, 9.6, 3.4]); arm('l', [-1.6, 9.6, 3.4]); say('b:しゅっぱつ、しまーす！'); c.nod = 1; sound(Snd.hihin); await zzz(1.5); S.L = null; c.max = 30; let n = 0, wave = 0, idle = 0; const app = document.getElementById('app'); app.classList.add('noru'); me.oriru = false;
    me.drive = f => { const d = Math.hypot(f.x - c.x, f.z - c.z); if (d < 9 || Math.hypot(f.x - c.H[0], f.z - c.H[1]) < 6) { sound(Snd.hihin); c.nod = 1; c.uma.userData.glad(1.2); c.usa.userData.glad(1.2); return null; } idle = 0; const t = iku(f.x, f.z); sound(Snd.ding); return t; };
    c.hop = () => { sound(() => { Snd.fly(); say('ぴょーん！'); }); smile(2); }; c.land = () => { sound(Snd.boing); hime.kick(3); kira(c.at(0, 2, -6)); };
    try {
      sound(() => Snd.music('waltz', 1.05)); say('いきたい ところを、さわってね！'); iku(-52, 40); let look = V(0, 0, 0);
      every(.001, (dt, T_) => { sit(); doite(); const s = Math.sin(c.h), o = Math.cos(c.h), k = Math.min(1, c.v / 18), w = wide(), tx = s * (w ? 12 : 9) * k, tz = o * 7 * k; look.x += (tx - look.x) * Math.min(1, dt * 1.4); look.z += (tz - look.z) * Math.min(1, dt * 1.4); cam(w ? 78 : 52, w ? 40 : 60, look.x, w ? 12.5 : 13.5, look.z, 0, w ? .20 : .24);
        hime.move.uSway.value.y = -.25 * k; const q = angle(-c.b), hy = Math.max(-.95, Math.min(.95, q * .8)); nod(-.02, Math.abs(q) > 2.4 ? .5 * Math.sin(T_ * .7) : hy * .8, .05 * Math.sin(T_ * 2.2)); if ((wave -= dt) < 0) { wave = 5 + rnd() * 4; n = 1.5; } if (n > 0) { n -= dt; const a = Math.sin(T_ * 9); arm('r', [3.2 + .3 * a, 14.0, 1.4], { pole: [1, -.8, 0] }); if (n <= 0) arm('r', [1.6, 9.6, 3.4]); }
        if (c.v > 6 && rnd() < dt * 7) spark(c.at((rnd() - .5) * 10, 4 + rnd() * 5, -15), 1, { kinds: [2, 3, 4], cols: STAR.concat(PET), v: 2.4, up: 2, g: -1, size: [.6, 1.3], life: [1, 1.9] }); if (me.happy < .5 && rnd() < dt * .5) smile(2.5); idle = c.v < 1 ? idle + dt : 0; if (idle > 14) { idle = 0; say('いきたい ところを、さわってね！'); } });
      while (!me.oriru) { await zzz(.1); me.skip = false; } c.go([]); say('ばしゃさん、ありがとう！'); for (let i = 0; i < 12 && c.v > .5; i++) await zzz(.1); every(0); nod(0, 0, 0); hime.move.uSway.value.y = 0; me.drive = null; app.classList.remove('noru'); me.nekoAt = me.suso = null; await orosu(); me.hold = false; A.tune(); c.nod = 1; sound(Snd.hihin); say('b:またのってね！'); smile(2.5); arm('l', [-3.1, 13.4, 1.4], { pole: [-.8, -1, -.1] }); await zzz(1.3); rest(); kaeru(); cam(null);
    } finally { if (S.id !== id) return; every(0); S.riding = false; me.drive = null; me.nekoAt = me.suso = null; me.hold = false; app.classList.remove('noru'); hime.sitTo = hime.strTo = 0; hime.move.uSway.value.y = 0; nod(0, 0, 0); if (c.g.parent === W().s && !S.home && !c.path.length) kaeru(); cam(null); }
  };
  const machi = {
    enter(u) { const c = C(); S.id++; S.riding = false; S.home = null; me.drive = me.nekoAt = me.suso = null; document.getElementById('app').classList.remove('noru'); c.y = (x, z) => W().u.h(x, z, 0); W().s.add(c.g); c.put(OUCHI.x, OUCHI.z, OUCHI.h); c.usa.userData.nap(false); S.solid.forEach(q => { if (!u.solid.includes(q)) u.solid.push(q); }); solids(); },
    tick(u, dt, t) {
      const c = C(); if (!c || c.g.parent !== W().s) return; if (S.home) { const s = S.home, q = ease(Math.min(1, (s.t += dt) / 1.1)); c.v = 0; c.x = mix(s.x, OUCHI.x, q); c.z = mix(s.z, OUCHI.z, q); c.h = s.h + angle(OUCHI.h - s.h) * q; c.b = s.b + angle(OUCHI.h - s.b) * q; if (s.t > 1.1) { S.home = null; c.h = c.b = OUCHI.h; } } else { c.drive(dt, push); if (!S.riding && c.v > 3) doite(); }
      const [hx, hz] = c.H; c.tick(dt, t, Math.max(-.8, Math.min(.8, angle(Math.atan2(me.x - hx, me.z - hz) - c.h)))); solids(); sfx(dt); const b = N('basha'); if (b) b.position.set(c.x - Math.sin(c.b) * 3, 0, c.z - Math.cos(c.b) * 3);
    },
    /* さわる所（目に見えない箱） */
    setup(u) { const m = new T.MeshBasicMaterial({ visible: false }), p = G(M(new T.BoxGeometry(20, 24, 20).translate(0, 12, 0), m)); p.children[0].castShadow = false; p.name = 'basha'; u.nodes.basha = p; p.userData = { x0: 0, y0: 0, z0: 0, home: { parent: W().s, p: V(), q: new T.Quaternion(), s: V(1, 1, 1) } }; W().s.add(p); },
    spot: { k: 'basha', live: 1, pri: 30, at: () => { const c = C(); return c ? [c.x - Math.sin(c.b) * 6, 36, c.z - Math.cos(c.b) * 6] : [0, 36, 30]; }, n: ['basha'], go: noru }
  };
  /* ---- おでかけの みち ---- */
  const X0 = -104, X1 = 116, road = x => { const r = I().road; return r[0] * Math.sin(x * r[1]); }, hashi = x => { const r = I().road; return r[2] * Math.exp(-(((x - r[3]) / r[4]) ** 2)) + .16; };
  const oku = (c, x) => { c.x = x; c.z = road(x); const a = x + c.D, b = x - c.L; c.h = Math.atan2(a - x, road(a) - c.z); c.b = Math.atan2(x - b, c.z - road(b)); }, shot_ = (x, k = 0) => wide() ? cam(66, 40, 10 + C().v * .16, 13.5, 0, mix(.62, .30, k), .13) : cam(50, 68, 10 + C().v * .17, 15.5, 0, mix(.90, .68, k), .15);
  const michi = {
    /* 川の水を 岸の下まで ひろげる（岸と水の あいだに すきまが見えないように） */
    setup() { const KX = z => 14 + 7 * Math.sin((z - 2) * .016) * Math.max(0, Math.min(1, Math.abs(z - 2) / 40)); const B = new T.Box3(), p = V(); W().s.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position || o.isInstancedMesh) return; const b = B.setFromObject(o); if (!(b.max.y - b.min.y < .3 && b.min.y < -1.2 && b.min.y > -1.8 && b.max.z - b.min.z > 200 && b.max.x - b.min.x < 60)) return; const a = o.geometry.attributes.position, q = new Float32Array(a.count * 3), m = o.matrixWorld.clone().invert(); for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); const k = KX(p.z); p.x = k + (p.x - k) * 1.34; p.applyMatrix4(m).toArray(q, i * 3); } o.geometry.setAttribute('position', new T.BufferAttribute(q, 3)); o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox(); }); },
    need: BASHA.need, pets: [['usagi', 'usagi', [['#d9b08a', '#fff4e6', '#ffb3a8', '#4a2f2a', '#ffffff'], '#ff7fa8']], ['inu', 'inu', [undefined, '#6fa8f2']], ['uma', 'uma', [['#e9c39a', '#fff0dc', '#ffb8a8', '#7a4a32', '#ffffff'], ['#fff3dc', '#ffffff'], { hana: 0 }]]],
    h: (x, z) => { const i = W().u.info.road; return i && Math.abs(z - i[0] * Math.sin(x * i[1])) < 8 ? i[2] * Math.exp(-(((x - i[3]) / i[4]) ** 2)) + .1 : 0; },
    enter(u) { const c = C(); S.id++; S.riding = true; S.home = null; me.drive = null; c.y = (x, z) => hashi(x); W().s.add(c.g); c.put(X0, road(X0), PI / 2); oku(c, X0); c.pose(); me.hold = true; hime.sitTo = 1; hime.move.uSit.value = 1; sit(); me.nekoAt = nekoSit; me.suso = suso; nekoSit(); arm('r', [1.6, 9.6, 3.4]); arm('l', [-1.6, 9.6, 3.4]); shot_(X0); document.getElementById('app').classList.add('tabi'); u.sp = 0; },
    tick(u, dt, t) { const c = C(); if (!c || c.g.parent !== W().s) return; const f = N('fuusha'); f.rotation.set(0, .18, 0); f.rotateZ(-t * .55); const b = N('kikyu'); b.position.y = b.userData.y0 + 2.4 * Math.sin(t * .5); b.position.x = b.userData.x0 + 8 * Math.sin(t * .08); if (S.riding && u.sp) { const x = c.x + c.v * dt; c.roll(c.v * dt, c.v * dt); oku(c, x); } c.tick(dt, t, 0); sfx(dt); if (S.riding) sit(); },
    spots: [{ k: 'tabi', at: () => [0, -90, 0], async go(u) {
      const c = C(); {
        me.hold = true; hime.sitTo = 1; S.riding = true; me.nekoAt = nekoSit; me.skip = false; c.v = 0; u.sp = 1; sound(() => { Snd.hihin(); Snd.music('town', .9); }); c.nod = 1; smile(20); say('b:しゅっぱつ、しまーす！'); let said = 0, n = 1.4, met = {};
        every(.001, (dt, T_) => { const left = X1 - c.x; c.v += (Math.max(10, Math.min(33, left * 1.6 + 6)) - c.v) * Math.min(1, dt * 1.5); shot_(c.x, step(X0, X1, c.x)); hime.move.uSway.value.y = -.3; const a = Math.sin(T_ * 9); if (n > 0) { n -= dt; arm('r', [3.2 + .3 * a, 14.0, 1.5], { pole: [1, -.8, 0] }); if (n <= 0) arm('r', [1.6, 9.6, 3.4]); } nod(-.03, -.35 + .35 * Math.sin(T_ * .8), .05 * Math.sin(T_ * 2)); if (rnd() < dt * 9) spark(c.at((rnd() - .5) * 10, 4 + rnd() * 6, -15), 1, { kinds: [2, 3, 4], cols: STAR.concat(PET), v: 2.4, up: 2, g: -1, size: [.6, 1.3], life: [1, 1.9] }); if (rnd() < dt * 7) spark(V(c.x + 30 + (rnd() - .5) * 70, 40, c.z + (rnd() - .5) * 40), 1, { kinds: [4], cols: PET, v: 1.5, up: -4, g: -.8, size: [.8, 1.5], life: [3, 5] });
          [['mimi', -78], ['kuma', 36]].forEach(([k, x]) => { if (!met[k] && c.x > x - 26) { met[k] = 1; n = 2; hop3(N(k), 2.2, 4); sound(Snd.pon); hearts(at(k).add(V(0, 13, 2)), 12); } }); if (!said && T_ > 1.7) { said = 1; say('ばしゃで、おでかけ！'); } if (said === 1 && c.x > 62) { said = 2; say('もうすぐ、つくよ！'); } });
        let T1 = 0; while (c.x < X1 - 1.5 && T1 < 16) { await zzz(.1); T1 += .1; if (me.skip && T1 > .8) break; } sound(Snd.ding); if (c.x >= X1 - 2) { kira(c.at(0, 26, -6)); await zzz(.15); } A.arrive();
      }
    } }]
  };
  return { machi, michi };
};

/* ==========================================================
   とくべつな どれす：花びら形のすそ、立体の刺繍、ビーズの帯、透ける羽
   ========================================================== */
const beads = (pts, r, mat, up = V(0, 1, 0)) => many(ball(1, 12, 9), mat, pts.map((p, i) => [p, up, typeof r === 'function' ? r(i) : r]));
const ringPts = (n, f) => Array.from({ length: n }, (_, i) => f(i / n));
function deluxe(k, { n = 18, open = .085, drape = 0, night = 0, sprig = 1 } = {}) {
  const under = Skirt({ k: .9, folds: [[46, .55, 0], [23, .2, 1]], amp: .55 }), sk = Skirt({ k: .96, off: .22, folds: [[n / 2, .62, 0], [9, .2, 1.3]], amp: .62 }), pearl = Mat.pearl(k.p || '#ffffff'), gold = Mat.gold(k.g), gem = Mat.gem(k.j), H = sk.H;
  const gap = v => .004 + open * Math.pow(Math.max(0, v), .75), sc = s => Math.pow(Math.abs(Math.sin(s * n * PI)), .55), end = s => .885 + .075 * sc(s) + .02 * Math.cos(s * TAU), U = (s, v) => mix(gap(v), 1 - gap(v), s);
  const tex = paint(1024, 1024, (g, w, h) => { grd(g, w, h, [[0, k.a], [.45, k.a], [1, k.b]]); const r = seeded(4); for (let i = 0; i < 2600; i++) { const y = Math.sqrt(r()) * h; g.fillStyle = `rgba(255,255,255,${.12 + r() * (night ? .75 : .5)})`; const z = .7 + r() * (night ? 2.2 : 1.5); g.beginPath(); g.ellipse(r() * w, y, z * .42, z * 1.1, 0, 0, 7); g.fill(); } });
  const rise = (s, V1) => { const v = Math.min(1, V1 / end(s)), e = Math.pow(Math.max(0, (v - .9) * 10), 2), f = Math.pow(1 - Math.min(1, Math.min(s, 1 - s) * 16), 2); return .16 * v + .1 * e + .22 * f * v; }, face = (s, V1, up = 0) => sk.put(U(s, V1), Math.max(.002, V1), rise(s, V1) + up);   // 上のスカートの面。up = 布からの高さ
  const over = surface((s, v) => face(s, v * end(s))[0], 330, 46, { wrap: false });
  const g = G(M(under.geo(330, 30), Mat.satin(k.u)), M(over, Mat.satin('#ffffff', { map: tex, sheenColor: light(k.b, .7), roughness: .42 })), ruffle(under, .885, .85, Mat.tulle(k.u, .8), { waves: 46, amp: .1, flare: .3, lift: .16 }));
  /* すそと前あきの ふちどり */
  const edge = []; for (let i = 0; i <= n * 9; i++) { const s = mix(.002, .998, i / (n * 9)), v = end(s); edge.push(face(s, v, .03)[0]); } const side = e => Array.from({ length: 26 }, (_, i) => { const v = mix(.03, end(e ? 1 : 0) - .01, i / 25), s = e ? .999 : .001; return face(s, v, .04)[0]; });
  g.add(hoop(edge, .055, gold, false), beads(edge.filter((_, i) => i % 9 === 0), .1, pearl), [0, 1].map(e => { const P = side(e), C = new T.CatmullRomCurve3(P); return G(hoop(P, .06, gold, false), beads(C.getSpacedPoints(34), .085, pearl)); }));
  /* 刺繍：くるんと巻く つる */
  const em = Mat.satin(k.e, { roughness: .3, clearcoat: .5 }), T1 = [], dt = [], gm = [], on = (s0, v0, x, y, up = .03) => { const v = v0 - y / H, q = s0 + x / sk.circ(v) / (1 - 2 * gap(v)); return face(Math.max(.004, Math.min(.996, q)), v, up); };
  const v0 = .885, leaf = (s, cx, cy, ang, L, W, up = .035, bul = .05) => surface((a, t) => { const q = a * 2 - 1, w = W * Math.pow(Math.sin((t * .93 + .04) * PI), .8) * q, c = Math.cos(ang), d = Math.sin(ang); return on(s, v0, cx + c * L * t - d * w, cy + d * L * t + c * w, up + bul * (1 - q * q) * Math.sin(t * PI) + .012 * (q > 0 ? 1 : -1) * Math.sin(t * PI))[0]; }, 4, 6, { wrap: false }), T2 = [];
  for (let i = 0; i < n; i++) { const s = (i + .5) / n;   // ひとつの山ごとに、左右そろいの つる・葉・花
    [1, -1].forEach(e => {
      const big = [], sm = []; for (let j = 0; j <= 24; j++) { const t = j / 24, a = 2.3 - t * 7.4, R = .30 * Math.pow(1 - t, .75) + .055; big.push(on(s, v0, e * (.38 + Math.cos(a) * R * 1.05), .50 + Math.sin(a) * R)[0]); } T1.push(strand(big, t => .040 + .016 * Math.sin(t * PI), .036, { seg: 26, rad: 6 }));
      for (let j = 0; j <= 14; j++) { const t = j / 14, a = -2.2 + t * 5.6, R = .17 * Math.pow(1 - t, .7) + .035; sm.push(on(s, v0, e * (.56 + Math.cos(a) * R), 1.08 + Math.sin(a) * R)[0]); } T1.push(strand(sm, t => .030 + .010 * Math.sin(t * PI), .028, { seg: 16, rad: 5 }));
      [[.12, .30, .9, .30], [.70, .42, .25, .26], [.33, .96, .75, .30]].forEach(([x, y, a, L]) => T2.push(leaf(s, e * x, y, e > 0 ? a : PI - a, L, .085)));
      if (sprig) [[1.12, .95, .34], [1.38, 1.0, .32], [1.64, 1.08, .27]].forEach(([y, a, L]) => T2.push(leaf(s, e * .02, y, e > 0 ? a : PI - a, L, .085)));
    });
    if (sprig) { T1.push(strand([.92, 1.3, 1.7, 2.02].map(y => on(s, v0, 0, y)[0]), t => .036 * (1 - t * .5), .03, { seg: 10, rad: 5 })); T2.push(leaf(s, 0, 1.82, PI / 2, .34, .10)); }
    for (let j = 0; j < 5; j++) T2.push(leaf(s, Math.cos(PI / 2 + j * TAU / 5) * .05, .76 + Math.sin(PI / 2 + j * TAU / 5) * .05, PI / 2 + j * TAU / 5, .21, .105, .05, .06));
    [[0, .76, .075], ...(sprig ? [[0, 2.24, .07]] : []), [.38, .50, .055], [-.38, .50, .055]].forEach(([x, y, z]) => { const [p, q] = on(s, v0, x, y, .085); gm.push([p, q, [z, z * .7, z]]); });
    for (const [x, y] of [[.86, .72], [.86, .94], [.86, 1.13]]) { const [p, q] = on(s, v0, x, y, .04); dt.push([p, q, .042 - (y - .72) * .02]); } }
  g.add(M(merge(T1), em, { cast: false }), M(merge(T2), Mat.satin(new T.Color(k.e).lerp(new T.Color('#ffffff'), night ? .15 : .30), { roughness: .36, clearcoat: .35 }), { cast: false }), many(new T.OctahedronGeometry(1, 1), gem, gm), many(ball(1, 8, 6), pearl, dt));
  const r = seeded(9), sp = []; for (let i = 0; i < 150; i++) { const s = r(), v = .12 + .66 * Math.sqrt(r()); sp.push(face(s, v, .02)); } g.add(many(ball(1, 8, 6), pearl, sp.filter((_, i) => i % 3 === 0).map(([p, q]) => [p, q, .035 + r() * .05])), glints(sp.map(q => q[0]), .42, k.s || '#ffffff', .9));
  /* 上着・帯 */
  const bd = bodice(Mat.satin(k.a, { roughness: .4 })), nl = neckline('heart', .1, 74); const bp = []; for (let i = 0; i < 70; i++) { const a = (r() - .5) * 2.6, y = mix(WAIST + .35, NLINE.heart(a) - .12, r()); bp.push(onBody(a, y, .11)); }
  g.add(bd, hoop(nl, .035, gold), beads(nl.filter((_, i) => i % 2 === 0), .062, pearl), beads(bp, i => .02 + (i % 4) * .012, gem), glints(bp, .3, '#ffffff', .8));
  const bt = y => ringPts(46, t => { const a = norm(t), d = .3 * Math.exp(-((a / .42) ** 2)); return onBody(a, WAIST + y - d, .16); }); g.add(M(surface((u, v) => { const a = norm(u), d = .3 * Math.exp(-((a / .42) ** 2)); return onBody(a, WAIST + .2 - v * .4 - d, .12 + .03 * Math.sin(v * PI)); }, 90, 8), Mat.satin(k.h)), beads(bt(.2), .07, pearl), beads(bt(0), .055, gem), beads(bt(-.2), .07, pearl));
  const c = onBody(0, WAIST - .3, .24); g.add(M(at(new T.OctahedronGeometry(.3, 1), 0, 0, 0, 0, 0, 0, [.8, 1.15, .45]), Mat.gem(k.j), { p: c.toArray() }), beads(ringPts(12, t => c.clone().add(V(Math.cos(t * TAU) * .33, Math.sin(t * TAU) * .44, -.02))), .06, pearl));
  if (drape) { const L = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) { const a = mix(.09, .91, i / 10), b = mix(.09, .91, (i + 1) / 10); for (let q = 0; q <= 17; q++) { const t = q / 17, v = .1 + j * .12 + .17 * Math.sin(t * PI); L.push(sk.put(mix(a, b, t), v, .16 * v + .13)[0]); } } g.add(beads(L, i => i % 18 === 9 ? .16 : .078, pearl)); }
  return g;
}
/* 透ける羽：うすい膜に、立体のすじ */
function wings(k) {
  const tex = paint(512, 512, (g, w, h) => { grd(g, w, h, [[0, k.w[2]], [.5, k.w[1]], [1, k.w[0]]]); const r = seeded(6); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,255,255,${.25 + r() * .7})`; g.beginPath(); g.arc(r() * w, r() * h, .8 + r() * 2.4, 0, 7); g.fill(); } });
  const mem = Phys({ map: tex, transparent: true, opacity: .8, roughness: .16, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.35, side: T.DoubleSide, depthWrite: false, emissive: new T.Color(k.w[1]), emissiveIntensity: .22, envMapIntensity: 1.3 }), vein = Mat.pearl(k.w[3] || '#ffffff', { emissive: new T.Color(k.w[2]), emissiveIntensity: .25 });
  const g = G(), sp = []; [1, -1].forEach(e => [[.0, 1.32, 9.6, 10.6, t => curve([[0, .5], [.2, .82], [.45, .92], [.7, 1], [.88, .8], [1, .34]])(t)], [-1.18, -.04, 7.6, 10.1, t => curve([[0, .36], [.2, .82], [.48, 1], [.75, .84], [1, .46]])(t)]].forEach(([a0, a1, R, y, f], wi) => {
    const P = (u, v) => { const a = mix(a0, a1, v), r = u * R * f(v) * (1 + .022 * Math.sin(v * 21) * u); return V(e * (.4 + Math.cos(a) * r), y + Math.sin(a) * r, -1.0 - 1.5 * u - .9 * Math.sin(u * PI) - .35 * Math.sin(v * PI * 3) * u); };
    g.add(M(surface((u, v) => P(u, v), 30, 34, { wrap: false, uv: (u, v) => [v, u] }), mem, { cast: false, order: 2 }));
    const L = [hoop([...Array(34)].map((_, i) => P(1, i / 33)), .1, vein, false), hoop([0, .33, .66, 1].map(u => P(u, 0)), .07, vein, false), hoop([0, .33, .66, 1].map(u => P(u, 1)), .07, vein, false)]; for (let i = 1; i < 6; i++) { const v = i / 6; L.push(M(strand([0, .25, .5, .75, .99].map(u => P(u, v + .035 * Math.sin(u * PI) * (i % 2 ? 1 : -1))), t => .085 * (1 - t * .5), undefined, { seg: 18, rad: 6 }), vein)); } L.forEach(o => { o.castShadow = false; }); g.add(L);
    const r = seeded(20 + wi); for (let i = 0; i < 16; i++) sp.push(P(.35 + r() * .62, r()).add(V(0, 0, .1)));
  })); g.add(glints(sp, .8, '#ffffff', .85)); return g;
}
/* すける肩そで */
const sheer = c => puffs(Mat.tulle(c, .55), { r: .72, trim: Mat.pearl() });
/* 花びらの そで：肩から ふんわり重なって、先が そり返る */
const petalSleeve = k => G([1, -1].map(s => {
  const c = V(s * 1.52, 11.30, 0), ax = V(s * .66, -1, .05).normalize(), X = V(0, 0, 1), Y = V().crossVectors(ax, X).normalize(), one = (a0, L, r, w) => surface((u, t) => { const q = u * 2 - 1, W = w * Math.pow(Math.sin((t * .86 + .10) * PI), .75) * (.62 + .38 * t), R = r * (.42 + .72 * Math.pow(Math.sin(Math.min(1, t * 1.02) * PI * .56), .9)) + .26 * Math.pow(t, 4) - .05 * q * q * t + .02 * Math.cos(q * 6) * t, a = a0 + q * W; return c.clone().addScaledVector(ax, -.18 + L * t * (1 - .10 * q * q * t)).addScaledVector(X, Math.cos(a) * R).addScaledVector(Y, Math.sin(a) * R); }, 12, 14, { wrap: false, flip: true });
  const g = merge([...[0, 1, 2, 3, 4].map(i => one(i / 5 * TAU + .3, 1.42, .60, .84)), ...[0, 1, 2, 3, 4].map(i => one((i + .5) / 5 * TAU + .3, 1.02, .68, .78))]), n = g.attributes.position.count, t = new Uint8Array(n); for (let i = 0; i < n; i++) t[i] = 60 + 190 * Math.pow(Math.floor((i % 195) / 13) / 14, 1.1); g.setAttribute('k_t', new T.BufferAttribute(t, 1, true)); return M(g, Petal(new T.Color(k.b).lerp(new T.Color(k.u), .10)));
}));
DRESS.push(
  { n: 'ようせいの どれす', v: 'ようせいのドレス', cols: [
    { a: '#fdf6ff', b: '#e2cdfb', u: '#b9a0f0', e: '#a987ea', g: '#e8c987', j: '#8f6fe0', h: '#a987ea', p: '#fff6fb', w: ['#ffd6ec', '#d9c6ff', '#b8e6ff'] },
    { a: '#fff7f9', b: '#ffcfe0', u: '#ff9dc0', e: '#f0749f', g: '#ecc58a', j: '#ff5d8f', h: '#f0749f', p: '#fff3ee', w: ['#fff0c4', '#ffc6dc', '#ffa6cf'] },
    { a: '#f7fffb', b: '#c4f0dc', u: '#7fd6b4', e: '#4fb994', g: '#e6d08a', j: '#2fb58a', h: '#4fb994', p: '#ffffff', w: ['#fff3c8', '#c0f2d8', '#9fe0ee'] },
    { a: '#fffcf0', b: '#ffe5a6', u: '#ffc65c', e: '#eba63a', g: '#e0a850', j: '#ff9d3c', h: '#eba63a', p: '#fff8e8', w: ['#ffe1e8', '#ffe9b0', '#ffd08a'] }] },
  { n: 'しんじゅの どれす', v: 'しんじゅのドレス', cols: [
    { a: '#fffaf3', b: '#ffe6da', u: '#ffcabb', e: '#e9b48e', g: '#eac07e', j: '#ff9d8f', h: '#f2b6a0', p: '#fff8ee' },
    { a: '#f6fbff', b: '#cfe6fb', u: '#93c4ee', e: '#6ba6dd', g: '#d8dfe8', j: '#4a93e0', h: '#6ba6dd', p: '#f4f9ff' },
    { a: '#fbf6ff', b: '#dccbf4', u: '#a98cda', e: '#8a68c6', g: '#dcc6e8', j: '#7a50c8', h: '#8a68c6', p: '#f8f0ff' },
    { a: '#ff9cb0', b: '#e85f82', u: '#fff1ee', e: '#fff0e0', g: '#f3cf8e', j: '#ffe08a', h: '#c83f66', p: '#fff6ee' }] },
  { n: 'おーろらの どれす', v: 'オーロラのドレス', cols: [
    { a: '#2b3a8c', b: '#6fe0d0', u: '#8f6be0', e: '#d9fff2', g: '#dfe6f4', j: '#8ff0e0', h: '#6fd6cc', p: '#eafcff', s: '#e6fff8' },
    { a: '#4b2a86', b: '#ff8fc8', u: '#5f7df0', e: '#ffe6f6', g: '#f2dcc0', j: '#ff9ddb', h: '#d978c8', p: '#fff0fb', s: '#ffe8fa' },
    { a: '#14606e', b: '#d4f58c', u: '#38b6c8', e: '#f6ffd8', g: '#f0e2a0', j: '#d9f56a', h: '#6fcf9a', p: '#fbffee', s: '#faffdc' },
    { a: '#7a2f6c', b: '#ffb36a', u: '#f0609a', e: '#fff0d6', g: '#ffd98a', j: '#ffc24a', h: '#f0809a', p: '#fff4e6', s: '#fff2d0' }] });
DRESS3.push(
  k => G(deluxe(k), wings(k), petalSleeve(k), [1, -1].map(s => M(blossomGeo(), Petal(k.b), { p: [s * 1.62, 11.4, .5], r: [1.1, 0, -s * .4], s: .34 }))),
  k => G(deluxe(k, { n: 16, open: .05, drape: 1, sprig: 0 }), sheer(k.a), backBow(Mat.satin(k.u), 4.2)),
  k => { const cape = surface((u, v) => { const a = mix(-1.95, 1.95, u) + PI, R = mix(1.35, 5.4, Math.pow(v, .8)) * (1 + .05 * Math.sin(u * 40) * v); return V(Math.sin(a) * R, 11.35 - v * 10.4, Math.cos(a) * R * .8 - .35 * v - .2); }, 120, 24, { wrap: false }); return G(deluxe(k, { n: 20, night: 1 }), M(cape, Mat.tulle(k.b, .34, { emissive: new T.Color(k.b), emissiveIntensity: .12 }), { cast: false }), sheer(k.b)); });
/* 首飾りと おそろいの腕輪 */
const wristlet = (k, i) => { const m = i === 0 ? Mat.pearl(k.a) : Mat.gem(k.j || k.a || k.b[0], { flatShading: false }), c = Mat.gold(k.g || '#ffcf6a'); return G(['r', 'l'].map(q => { const A = ARM[q], p = A[5], d = p.clone().sub(A[4]).normalize(), x = V().crossVectors(d, V(0, 0, 1)).normalize(), y = V().crossVectors(d, x); const o = G(); [[-.12, .078, m], [.03, .05, c], [.16, .07, m]].forEach(([l, r, mm]) => o.add(beads(ringPts(r > .06 ? 14 : 20, t => p.clone().addScaledVector(d, l - .1).addScaledVector(x, Math.cos(t * TAU) * .27).addScaledVector(y, Math.sin(t * TAU) * .25)), r, mm))); return o; })); };

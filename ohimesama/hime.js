/* ==========================================================
   おひめさま（立体）
   ========================================================== */
const SKIN = [{ b: '#ffe2d6', k: '#ff8fa4', l: '#dc6279' }, { b: '#f3c7a6', k: '#e87f7c', l: '#cc5a66' }, { b: '#c98e68', k: '#c9604f', l: '#a8434a' }, { b: '#8d5a3e', k: '#a34a3c', l: '#8a3440' }, { b: '#ffdcc6', k: '#ff8d92', l: '#dd6670' }];
const EYES = [{ d: '#26120e', a: '#4d2718', b: '#8f5230', c: '#e2a86c' }, { d: '#14233f', a: '#27508c', b: '#4d8fcd', c: '#bfe6f7' }, { d: '#12352c', a: '#2a6b52', b: '#58a980', c: '#cbf0cb' }, { d: '#2a1a4a', a: '#53388f', b: '#8e6cc9', c: '#e0ccf8' }, { d: '#120b0b', a: '#241614', b: '#452b23', c: '#94694f' },
  { d: '#4a1230', a: '#a83a68', b: '#e77aa4', c: '#ffd3e2' }, { d: '#3f2406', a: '#9a5c10', b: '#e6a62e', c: '#ffe9a0' }, { d: '#3a0810', a: '#8e1a2a', b: '#d4404c', c: '#ffb7ae' }, { d: '#20242f', a: '#5a6378', b: '#9aa6bd', c: '#e9effa' }, { d: '#5a1a5c', a: '#b04a9a', b: '#57b7e6', c: '#fff0b0' }];   // さくら・はちみつ・ルビー・ゆき・にじ
const HAIRC = [{ b: '#a05c3c', s: '#6e3434', l: '#ffc896', t: '#e08e62' }, { b: '#ffd271', s: '#e09a4e', l: '#fff3c0', t: '#ffb98a' }, { b: '#4c3f6e', s: '#2b2348', l: '#b9acf0', t: '#7f66bc' }, { b: '#ff9dc4', s: '#e0669c', l: '#ffe0ee', t: '#d08af0' }, { b: '#b698f2', s: '#8463cc', l: '#efe2ff', t: '#7cb8f5' }, { b: '#f58a4c', s: '#c4552f', l: '#ffd2a0', t: '#ffb45a' }, { b: '#d63a45', s: '#8e1f35', l: '#ffb3a8', t: '#f0605a' }, { b: '#f3eef4', s: '#b9aecb', l: '#ffffff', t: '#f1effc', lift: 1.35 }, { b: '#4fb57c', s: '#24795a', l: '#cff7cf', t: '#7fd68c' }, { b: '#4a8fe0', s: '#2a58ab', l: '#c8ecff', t: '#74bdf2' }, { b: '#2d2428', s: '#150f12', l: '#93828c', t: '#463236' }];
const HEAD_Y = 13.95, HC = V(0, HEAD_Y, 0);

/* 頭の形。d は中心からの向き。顔のデータにある表から、その向きの表面までのきょりを読む */
function skull(d, off = 0) {
  const [n, m, R] = KAO.skull, a = ((Math.atan2(d.x, d.z) / TAU) % 1 + 1) % 1 * n, b = Math.acos(Math.max(-1, Math.min(1, d.y / (d.length() || 1)))) / PI * (m - 1), i = Math.floor(a) % n, j = Math.min(m - 2, Math.floor(b)), u = a - Math.floor(a), v = b - j, at2 = (x, y) => R[y * n + (x % n)];
  const r = mix(mix(at2(i, j), at2(i + 1, j), u), mix(at2(i, j + 1), at2(i + 1, j + 1), u), v); return V(d.x, d.y, d.z).normalize().multiplyScalar(r + off);
}
const dir = (az, pol) => V(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az));   // az: 0=正面, pol: 0=てっぺん

/* からだ（首は少しうしろから前へのびる） */
const neckBack = y => -.2 * step(11.5, 12.4, y);
const bodyGeo = once(() => {
  const X = curve([[0, .5], [.09, .5], [.17, .56], [.225, .98], [.275, 1.42], [.33, 1.5], [.42, 1.34], [.55, 1.2], [.72, .93], [.85, 1.15], [1, 1.4]]), Z = curve([[0, .5], [.09, .5], [.17, .53], [.225, .62], [.275, .68], [.33, .76], [.42, .87], [.55, .86], [.72, .75], [.85, .92], [1, 1.15]]);
  return surface((u, v) => { const a = u * TAU, y = 13.1 - v * 5.6, bust = .03 * Math.exp(-(((v - .47) / .085) ** 2)) * Math.max(0, Math.cos(a)) * (1 - .55 * Math.exp(-((Math.sin(a) / .22) ** 2))); return V(Math.sin(a) * X(v), y, Math.cos(a) * Z(v) + bust + neckBack(y)); }, 56, 60);
});
/* 腕と手（骨組みにそって姿勢をつけた形）。みぎ手は、持ちものがあるときだけ にぎる */
const SHO = V(1.3, 11.16, -.02), POSE = new T.Euler(.3, -.25, 0, 'YXZ'), posed = p => p.sub(SHO).applyEuler(POSE).add(SHO);   // みぎ手は、持ちものが髪にかくれないように 少し前へ出す
const HOLD = posed(V(...KAO.arm.hold));
const ARM = (() => { const A = KAO.arm, S = SHO, L = (a, b, t) => a.clone().lerp(b, t), P = (e, w) => { const E = V(...e), W = V(...w); return [S.clone(), L(S, E, .35), L(S, E, .82), L(E, W, .22), L(E, W, .62), W]; }; return { r: P(posed(V(...A.elbow[0])).toArray(), posed(V(...A.wrist[0])).toArray()), l: P(A.elbow[1], A.wrist[1]).map(p => p.setX(-p.x)) }; })();   // 袖がそう道すじ
const armW = curve([[0, .4], [.2, .35], [.5, .27], [.65, .27], [.85, .2], [1, .17]]);
const armGeo = Object.fromEntries(['open', 'grip', 'rest'].map(k => [k, once(() => { const A = KAO.arm, P = Float32Array.from(b64(A[k], Int16Array), x => x / A.q), I = b64(A.t, Uint16Array).slice(); if (k === 'rest') { for (let i = 0; i < P.length; i += 3) P[i] *= -1; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } else { const p = V(); for (let i = 0; i < P.length; i += 3) posed(p.fromArray(P, i)).toArray(P, i); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeVertexNormals(); return g; })]));
function buildBody(sk) {
  const m = skinMat(sk), right = M(armGeo.open(), m), g = G(M(bodyGeo(), m), right, M(armGeo.rest(), m), M(at(ball(.4, 22, 18), 1.28, 11.18, -.02), m), M(at(ball(.4, 22, 18), -1.28, 11.18, -.02), m)); g.userData.hold = on => { right.geometry = armGeo[on ? 'grip' : 'open'](); };
  /* 肌着（いつも着ている） */
  const u = Mat.satin('#fff7f8'), sh = (a, b, n, k) => surface((x, y) => { const q = x * TAU, i = Math.round(mix(a, b, y) * 60) * 57, P = bodyGeo().attributes.position, j = Math.min(P.count - 57, i) + Math.round(x * 56); return V(P.getX(j) * k, P.getY(j), P.getZ(j) * k); }, 56, n);
  g.add(M(sh(.4, 1, 30, 1.035), u));
  g.userData.legs = [1, -1].map(s => { const l = G(M(strand([V(0, .6, 0), V(0, -1.1, .03)], .68, .68, { seg: 6, rad: 16 }), u), M(strand([V(0, 0, 0), V(s * .01, -3.6, .06), V(0, -7.05, -.08)], curve([[0, .62], [.4, .42], [.55, .36], [.75, .34], [1, .17]]), undefined, { seg: 18, rad: 12 }), m)); l.position.set(s * .56, 8, 0); g.add(l); return l; });
  return g;
}

/* ---- かみ ---- */
const outHead = p => V().subVectors(p, HC).setY((p.y - HEAD_Y) * .7).normalize();
const outAxis = p => V(p.x, 0, p.z).normalize();
const outMix = p => outHead(p).lerp(outAxis(p), step(.45, -.5, p.y - HEAD_Y)).normalize();   // 頭の上では表面の向き、下がった髪では まわりの向き
const onHead = (az, pol, off) => skull(dir(az, pol), off).add(HC);
const slerp = (a, b, t) => { const q = new T.Quaternion().setFromUnitVectors(a, b), p = new T.Quaternion().slerp(q, t); return a.clone().applyQuaternion(p); };
const hairline = az => { const a = Math.abs(((az + PI) % TAU + TAU) % TAU - PI); return curve([[0, .84], [.5, .92], [.95, 1.14], [1.25, 1.62], [1.55, 1.72], [1.9, 1.85], [2.4, 2.12], [PI, 2.2]])(a); };   // 生えぎわの高さ（てっぺんからの角度）
const capGeo = off => across(surface((u, v) => { const az = u * TAU + PI; return onHead(az, .001 + v * hairline(az), off * (1 - .6 * Math.pow(v, 6))); }, 90, 40, { uv: (u, v) => [u * 9, v] }), 90, 40);
/* 生えぎわから、1点に向かってとかした髪 */
function combed(target, n, { from = 0, to = TAU, off = .07, lift = .07, w = .2 } = {}) {
  const L = [], tg = target.clone().normalize(), r = seeded(12);
  for (let i = 0; i < n; i++) { const az = mix(from, to, (i + .5) / n), a = dir(az, hairline(az) + .02), pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6, d = slerp(a, tg, t * .97); pts.push(skull(d, off + lift * Math.sin(t * PI) + r() * .012 + (t > .8 ? (t - .8) * .5 : 0)).add(HC)); } L.push(strand(pts, t => w * mix(1.05, .5, t), t => .075 * mix(.55, 1, t), { out: outHead, seg: 18, rad: 6 })); }
  return L;
}
/* 分け目から横へながす前髪：耳の上で まとめ髪に なじませる */
function swept({ pa = .14, off = .08, n = 8 } = {}) {
  const L = [], W = curve([[0, .22], [.2, .27], [.6, .25], [.85, .17], [1, .03]]), H = curve([[0, .008], [.14, .025], [.45, .1], [.8, .1], [1, .015]]);
  [-1, 1].forEach(s => { for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), up = 1 - t; L.push(strand([onHead(pa - s * .035, mix(.86, .14, t), off - .02 + .08 * up), onHead(pa + s * mix(.3, .42, t), mix(.94, .5, t), off + .01 + .09 * up), onHead(pa * .6 + s * mix(.66, .98, t), mix(1.1, .84, t), off + .05 + .08 * up), onHead(pa * .15 + s * mix(.92, 1.4, t), mix(1.32, 1.1, t), off + .05 + .08 * up), onHead(s * mix(1.1, 1.72, t), mix(1.55, 1.34, t), off + .03 + .05 * up), onHead(s * mix(1.32, 1.95, t), mix(1.72, 1.5, t), off - .03)], W, H, { out: outHead, seg: 44, rad: 9 })); } });
  return L;
}
/* 大きな束の前髪：1束ずつ長さと流れる向きを変え、毛先をとがらせる */
function bangs(off = .1, side = true) {
  const L = [], one = (a, tip, end, w, bend, up = .2) => L.push(strand([onHead(a * .22, .16, off), onHead(a * .58, .46, off + .14), onHead(a * .86, .82, off + up), onHead(a * .98 + bend * .35, mix(.92, end, .56), off + up - .02), onHead(tip, end, off + .07)], t => w * curve([[0, .42], [.4, 1], [.7, .9], [.9, .42], [1, .015]])(t), curve([[0, .05], [.5, .11], [.9, .05], [1, .012]]), { out: outHead, seg: 30, rad: 9 }));
  one(-.36, -.44, 1.31, .3, -.1, .2); one(.42, .5, 1.29, .31, .1, .2); one(-.84, -.96, 1.5, .33, -.12, .18); one(.86, .99, 1.49, .33, .12, .18); one(.05, .12, 1.44, .2, .12, .25); one(-.12, -.1, 1.27, .15, -.02, .16);
  one(-.62, -.62, 1.37, .15, .05, .24); one(.66, .7, 1.4, .15, -.04, .24); one(.24, .28, 1.25, .13, .06, .15);
  if (side) [-1, 1].forEach(e => { [[0, .23, 0], [.15, .13, -.4]].forEach(([o, w, l]) => L.push(strand([onHead(e * .5, .36, off), onHead(e * (1.06 + o), .84, off + .16), onHead(e * (1.26 + o * .7), 1.34, off + .15), V(e * (1.29 + o * .3), HEAD_Y - .45, .42 - o * 1.3), V(e * (1.25 + o * .25), HEAD_Y - .82 - l * .35, .55 - o * 1.2), V(e * (1.14 + o * .3), HEAD_Y - 1.12 - l * .5, .64 - o), V(e * (1.0 + o * .3), HEAD_Y - 1.36 - l * .5, .7 - o)], t => w * curve([[0, .4], [.35, 1], [.6, .84], [.82, .42], [1, .01]])(t), curve([[0, .05], [.5, .1], [.85, .05], [1, .01]]), { out: outHead, seg: 40, rad: 9 }))); });
  return L;
}
/* 頭の横 E から下がる髪：ふくらみながら そろった大きな波になって、毛先は外へはねる */
function fall(E, az, len, ph, { wave = 1, grow = .24, fwd = 0, curl = .3, end = 1.9 } = {}) {
  const ex = Math.sin(az), ez = Math.cos(az), P = [];
  for (let k = 1; k <= 10; k++) { const u = k / 10, a = .23 * step(.02, .5, u) * wave * Math.min(1, len / 1.9), w = Math.sin(u * len * 4.1 + ph) * a, z = Math.cos(u * len * 4.1 + ph) * a * .6, g = 1 + grow * (.35 * u + .65 * step(.12, .9, u)), c = Math.max(0, (u - .7) / .3), ang = c * end, out = curl * (1 - Math.cos(ang)), y = c > 0 ? .7 * len + curl * Math.sin(ang) + c * Math.max(0, .3 * len - curl * 1.1) : u * len; P.push(V(E.x * g + ex * (out + z) + ez * w, E.y - y, E.z * g + ez * (out + z) - ex * w + fwd * step(.05, .6, u))); }
  return P;
}
const LOCK = [curve([[0, .08], [.2, .29], [.5, .38], [.72, .34], [.88, .18], [1, .008]]), curve([[0, .05], [.3, .13], [.65, .19], [.88, .11], [1, .008]])];
/* 絵本のお姫さまの前髪：分け目から左右へ大きくまるく流れ、顔のふちにそって下り、そのまま横の髪につながる */
function partedBangs({ pa = .2, off = .09, long = 0, wave = 1 } = {}) {
  const L = [], n = 9, r = seeded(9), W = curve([[0, .24], [.12, .28], [.3, .25], [.45, .27], [.72, .3], [.88, .16], [1, .008]]), H = curve([[0, .008], [.1, .022], [.3, .1], [.72, .17], [.88, .1], [1, .008]]);
  /* 前の束ほど上に重ねて、束どうしがめりこまないようにする（up） */
  [-1, 1].forEach(s => { for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), up = 1 - t, az = s * mix(1.0, 1.72, t), E = skull(dir(az, 1.56), .17 + .09 * up).add(HC), short = i < 2; L.push(strand([onHead(pa - s * .035, mix(.86, .12, t), off - .02 + .09 * up), onHead(pa + s * mix(.3, .42, t), mix(.94, .48, t), off + .02 + .11 * up), onHead(pa * .6 + s * mix(.66, .95, t), mix(1.1, .82, t), off + .07 + .1 * up), onHead(pa * .15 + s * mix(.9, 1.42, t), mix(1.33, 1.15, t), off + .08 + .1 * up), E, ...fall(E, az, (short ? 1.0 + i * .12 : mix(2.35, 2.75, t) - (i % 2) * .22 - r() * .1) + long * t, .4 + t * .9, { wave: short ? .8 : wave, fwd: mix(.02, .08, t), grow: mix(.12, .24, t), curl: short ? .2 : .3, end: 1.6 + r() * .4 })], W, H, { out: outMix, seg: 72, rad: 9 })); } });
  return L;
}
/* まっすぐな前髪 */
function fringe(off = .1) {
  const L = [], r = seeded(21);
  for (let k = 0; k < 2; k++) for (let i = 0; i < 13; i++) { const az = mix(-1.02, 1.02, (i + (k ? .5 : 0)) / 12.5), e = 1.3 + .05 * Math.cos(az * 2) + r() * .05 + Math.abs(az) * .12; L.push(strand([onHead(az * .25, .22, off), onHead(az * .6, .5, off + .1), onHead(az * .92, .86, off + .14 - k * .03), onHead(az, 1.12, off + .1 - k * .03), onHead(az * 1.01, e, off + .03)], curve([[0, .07], [.4, .17], [.85, .15], [1, .115]]), curve([[0, .05], [.5, .08], [1, .035]]), { out: outHead, seg: 20, rad: 7 })); }
  return L;
}
/* 耳の前の おくれ毛：ほおの横で ゆるく波うつ */
const wisps = (len = 1.2) => [-1, 1].flatMap(s => [0, 1].map(i => { const az = s * (1.13 + i * .13), E = skull(dir(az, 1.56), .13).add(HC); return strand([onHead(s * (.98 + i * .13), 1.12, .06), onHead(s * (1.07 + i * .13), 1.34, .13), E, ...fall(E, az, len - i * .28, .3 + i * .7, { wave: .9, fwd: .1, grow: .06, curl: .17, end: 1.9 })], curve([[0, .06], [.25, .14], [.6, .15], [.85, .09], [1, .012]]), curve([[0, .03], [.3, .08], [.7, .1], [1, .012]]), { out: outMix, seg: 48, rad: 8 }); }));
/* 束から下がる しっぽ */
function tail(from, out, len, { n = 16, wide = .55, curl = .3, turns = 2.2, sway = 0, end = 0 } = {}) {
  const L = [], r = seeded(33), o = out.clone().normalize(), side = V().crossVectors(o, V(0, 1, 0)).normalize(), N = Math.round(n * .72);
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, rr = i % 4 === 0 ? .4 : 1, ph = a * .6 + r() * .4, pts = [], ll = len * (1 - (i % 3) * .1 - r() * .06);
    for (let k = 0; k <= 10; k++) { const t = k / 10, arch = Math.sin(Math.min(1, t * 3.2) * PI * .5), body = wide * rr * Math.sin(Math.min(1, t * 1.7 + .12) * PI * .5) * (1 - .66 * Math.pow(t, 3.4)), wv = curl * 1.25 * t; pts.push(from.clone().addScaledVector(o, arch * (.75 + end * t) + Math.cos(a) * body * .74 + Math.sin(t * TAU * turns * .42 + ph) * wv).addScaledVector(side, Math.sin(a) * body + Math.cos(t * TAU * turns * .42 + ph) * wv + sway * t).add(V(0, .34 * Math.sin(Math.min(1, t * 4) * PI) - ll * Math.pow(t, 1.25), 0))); }
    L.push(strand(pts, curve([[0, .1], [.2, .27], [.6, .31], [.86, .17], [1, .012]]), curve([[0, .08], [.3, .15], [.7, .15], [1, .012]]), { seg: 40, rad: 9, out: p => V().subVectors(p, from.clone().addScaledVector(o, .7)).setY(0).normalize() }));
  }
  return L;
}
/* 三つあみ */
function braid(from, to, { r = .2, amp = .17, turns = 5.5, bow = V() } = {}) {
  const L = [], C = new T.CatmullRomCurve3([from, from.clone().lerp(to, .4).add(bow), to]), X = V(1, 0, 0), Z = V(0, 0, 1);
  for (let k = 0; k < 3; k++) { const ph = k / 3 * TAU, pts = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * TAU * turns * .5 + ph; pts.push(C.getPoint(t).addScaledVector(X, Math.sin(a) * amp * (1 - t * .3)).addScaledVector(Z, Math.sin(a * 2) * amp * .55)); } L.push(strand(pts, t => r * (1 - t * .3), t => r * .82 * (1 - t * .3), { seg: 90, rad: 9, v1: 3 })); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; L.push(strand([to.clone(), to.clone().add(V(Math.cos(a) * .16, -.35, Math.sin(a) * .13)), to.clone().add(V(Math.cos(a) * .1, -.95, Math.sin(a) * .08))], curve([[0, .07], [.4, .11], [1, .015]]), undefined, { seg: 12, rad: 6 })); }
  return L;
}
/* 分け目から耳の高さまで（下の部分は 髪型ごとに変える） */
function topPts(az, inn = 0) {
  const s = Math.sin(az) >= 0 ? 1 : -1, back = Math.sin(cl01((((az % TAU) + TAU) % TAU - 1.1) / (TAU - 2.2)) * PI), root = dir(s * mix(.12, PI * .9, back), mix(.42, .3, back)), e = dir(az, 1.45), pts = [skull(root, .07).add(HC)];
  for (let k = 1; k <= 3; k++) pts.push(skull(slerp(root, e, k / 3), .1 + .1 * Math.sin(k / 3 * PI * .6) - inn * .4).add(HC));
  return pts;
}
/* たて巻きロール1本：らせんの山と谷がある、先の細い巻き髪 */
function ringlet(c, len, r, turns, ph = 0) {
  const R = curve([[0, .12], [.1, .55], [.24, .95], [.5, 1], [.78, .74], [.94, .36], [1, .02]]), tri = p => 1 - Math.abs(2 * p - 1), P = (u, v) => (((u + v * turns + ph) % 1) + 1) % 1;
  return surface((u, v) => { const a = u * TAU, h = Math.pow(Math.sin(P(u, v) * PI), .55), q = r * R(v) * mix(.66, 1.12, h), k = 1 + .16 * Math.sin(v * PI); return V(c.x * k + Math.sin(a) * q, c.y - len * v, c.z * k + Math.cos(a) * q); }, 34, 84, { uv: (u, v) => [.5 - .3 * tri(P(u, v)), .2 + v * .6] });
}
/* 道すじにそった編みこみ */
function braidOn(path, nor, { r = .17, amp = .15, turns = 8, seg = 110 } = {}) {
  return [0, 1, 2].map(k => { const pts = []; for (let i = 0; i <= 56; i++) { const t = i / 56, a = t * TAU * turns * .5 + k / 3 * TAU, p = path(t), d = path(Math.min(1, t + .01)).sub(path(Math.max(0, t - .01))).normalize(), n = nor(t), s = V().crossVectors(d, n).normalize(); pts.push(p.addScaledVector(s, Math.sin(a) * amp).addScaledVector(n, Math.sin(a * 2) * amp * .5 + r * .5)); } return strand(pts, t => r * mix(.6, 1, Math.sin(t * PI)), t => r * .8 * mix(.6, 1, Math.sin(t * PI)), { seg, rad: 8, v1: 3 }); });
}
const waves = (opt = {}) => HAIR3[0](opt).geo;
const HAIR3 = [
  ({ front = true, wave = 1, long = 0 } = {}) => { // ふわふわロング：頭の形のまま下り、毛先がくるんと巻く
    const L = [capGeo(.07)], r = seeded(4), e = front ? 1.82 : 1.16;
    for (let q = 0; q < 2; q++) { const N = (q ? 11 : 13) + (front ? 0 : 4); for (let i = 0; i < N; i++) {
      const t = i / (N - 1), az = mix(e + q * .1, TAU - e - q * .1, t), back = Math.sin(t * PI), len = mix(2.75, 3.1, Math.pow(back, .7)) - (i % 2 ? .2 : 0) - r() * .1 + long, pts = topPts(az, q * .3), E = skull(dir(az, 1.5), .18 - q * .1).add(HC); pts.pop(); pts.push(E, ...fall(E, az, len, 1.3 + q * .6 + (i % 2) * .25 + r() * .2, { wave, fwd: .08 * step(-.2, .4, Math.cos(az)), grow: mix(.24, .32, back), end: 1.5 + r() * .8 }));
      L.push(strand(pts, x => LOCK[0](x) * (i % 2 ? .9 : 1), LOCK[1], { seg: 64, rad: 9, out: outMix }));
    } }
    return { geo: [...L, ...(front ? partedBangs({ long, wave }) : [])] };
  },
  () => { // ツインテール
    const A = s => dir(s * 1.72, 1.02), k = [-1, 1].map(s => skull(A(s), .1).add(HC));
    return { geo: [capGeo(.05), ...combed(A(1), 24, { from: 0, to: PI }), ...combed(A(-1), 24, { from: PI, to: TAU }), ...bangs(), ...tail(k[0], V(-1, .2, -.1), 2.7, { curl: .24, turns: 2.6, wide: .5, end: .2 }), ...tail(k[1], V(1, .2, -.1), 2.7, { curl: .24, turns: 2.6, wide: .5, end: .2 })], ties: k.map((p, i) => [p.add(V(i ? .12 : -.12, .04, 0)), i ? 1.35 : -1.35, .95]) };
  },
  () => { // おだんご
    const L = [capGeo(.05), ...combed(dir(1.75, .62), 26, { from: 0, to: PI }), ...combed(dir(-1.75, .62), 26, { from: PI, to: TAU }), ...fringe(), ...wisps(1.2)];
    [-1, 1].forEach(s => { const c = skull(dir(s * 1.75, .62), .46).add(HC); L.push(at(ball(.52, 20, 16), c.x, c.y, c.z)); for (let k = 0; k < 5; k++) { const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = t * TAU * .92 + k * TAU / 5, b = mix(.25, 2.3, t); pts.push(c.clone().add(V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(.56).applyEuler(new T.Euler(0, 0, -s * .5)))); } L.push(strand(pts, curve([[0, .05], [.3, .16], [.8, .18], [1, .08]]), .085, { seg: 32, rad: 7, out: p => V().subVectors(p, c).normalize() })); } });
    return { geo: L, pins: true };
  },
  () => { // ボブ
    const L = [capGeo(.08)], r = seeded(8);
    for (let q = 0; q < 2; q++) for (let i = 0; i < 25; i++) { const t = (i + (q ? .5 : 0)) / 24.5, az = mix(1.08, TAU - 1.08, t), back = Math.sin(t * PI), s = Math.sin(az) >= 0 ? 1 : -1, root = dir(s * mix(.2, PI * .9, back), .3), e = dir(az, 1.45), pts = [skull(root, .08).add(HC)]; for (let k = 1; k <= 3; k++) pts.push(skull(slerp(root, e, k / 3), .13 + .14 * Math.sin(k / 3 * PI * .6) - q * .06).add(HC)); const R = 1.4 - q * .1; [[.5, 1.03], [.95, 1.06], [1.3, .98], [1.52 + r() * .08, .8]].forEach(([d, m]) => pts.push(V(Math.sin(az) * R * m * 1.02, HEAD_Y + .15 - d, Math.cos(az) * R * m * .92))); L.push(strand(pts, curve([[0, .07], [.3, .21], [.8, .22], [1, .06]]), curve([[0, .05], [.4, .1], [1, .03]]), { seg: 30, rad: 7, out: outHead })); }
    return { geo: [...L, ...fringe(.12)] };
  },
  () => { // みつあみ
    const A = s => dir(s * 1.75, 1.72), L = [capGeo(.05), ...combed(A(1), 24, { from: 0, to: PI }), ...combed(A(-1), 24, { from: PI, to: TAU }), ...swept(), ...wisps(1.15)], ties = [];
    [-1, 1].forEach(s => { const a = skull(A(s), .08).add(HC), b = V(s * 1.42, 11.95, .62); L.push(...braid(a, b, { r: .2, amp: .18, turns: 3.6, bow: V(s * .26, -.05, .3) })); ties.push([b.clone().add(V(0, .02, .12)), s * .25, .62]); });
    return { geo: L, ties };
  },
  () => { // ポニーテール
    const A = dir(PI, .52), a = skull(A, .14).add(HC); return { geo: [capGeo(.05), ...combed(A, 46), ...swept(), ...wisps(1.35), ...tail(a, V(-.4, .75, -1), 3.1, { n: 20, wide: .56, curl: .28, turns: 2.4, end: .3 })], ties: [[a.clone().add(V(0, .12, -.05)), 0, 1.05, -.5]] };
  },
  () => { // くるくる たてロール
    const L = [capGeo(.06)], r = seeded(6);
    for (let q = 0; q < 2; q++) for (let i = 0; i < 25; i++) { const az = mix(1.1, TAU - 1.1, (i + q * .5) / 24.5), p = topPts(az, q * .16); p.push(V(Math.sin(az) * 1.2, HEAD_Y - .62, Math.cos(az) * 1.02)); L.push(strand(p, curve([[0, .07], [.4, .21], [1, .19]]), curve([[0, .05], [.5, .1], [1, .07]]), { seg: 22, rad: 7, out: outHead })); }
    [[1.18, 1.95, .27], [1.52, 2.1, .29], [1.9, 2.2, .3], [2.3, 2.3, .3], [2.72, 2.35, .3], [PI, 2.4, .3]].forEach(([a, l, w], i) => (i === 5 ? [1] : [1, -1]).forEach(s => L.push(ringlet(V(Math.sin(a * s) * 1.16, HEAD_Y + .16, Math.cos(a) * 1.02 + (i < 2 ? .14 : 0)), l + .46 + r() * .2, w * 1.25, 3.4 * s, i * .37))));
    return { geo: [...L, ...bangs()], ties: [1, -1].map(s => [skull(dir(s * 1.45, 1.12), .24).add(HC), s * 1.2, .72]) };
  },
  () => { // ハーフアップ
    const L = [...waves()], P = s => t => skull(slerp(dir(s * .95, 1.16), dir(s * 2.72, .92), t), .2 + .06 * Math.sin(t * PI)).add(HC), N = s => t => slerp(dir(s * .95, 1.16), dir(s * 2.72, .92), t);
    [1, -1].forEach(s => L.push(...braidOn(P(s), N(s), { r: .13, amp: .11, turns: 7, seg: 80 })));
    return { geo: L, ties: [[skull(dir(PI, .62), .3).add(HC), 0, 1.35, -.3]] };
  },
  () => { // ひめカット
    const L = [capGeo(.08)], r = seeded(18);
    for (let q = 0; q < 2; q++) for (let i = 0; i < 31; i++) { const az = mix(1.2, TAU - 1.2, (i + q * .5) / 30.5), p = topPts(az, q * .14), R = 1.3 - q * .1; [[.7, 1], [1.2, 1.04], [1.8, 1.07], [2.4, 1.08], [2.85, 1.07]].forEach(([d, m]) => p.push(V(Math.sin(az) * R * m * 1.04, HEAD_Y + .1 - d, Math.cos(az) * R * m * .86 + (Math.cos(az) > -.1 ? .3 * step(1, 3, d) : -.1)))); L.push(strand(p, curve([[0, .07], [.25, .2], [1, .2]]), curve([[0, .05], [.3, .09], [1, .07]]), { seg: 40, rad: 7, out: outMix })); }
    [1, -1].forEach(s => { for (let i = 0; i < 5; i++) { const a = 1.08 + i * .115; L.push(strand([onHead(s * a * .7, .5, .14), onHead(s * a, .98, .2), onHead(s * a, 1.5, .17), V(s * Math.sin(a) * 1.26, HEAD_Y - .75, Math.cos(a) * 1.1 + .2), V(s * Math.sin(a) * 1.24, HEAD_Y - 1.42, Math.cos(a) * 1.1 + .22)], curve([[0, .08], [.3, .17], [1, .17]]), curve([[0, .05], [.5, .09], [1, .07]]), { seg: 24, rad: 7, out: outHead })); } });
    return { geo: [...L, ...fringe(.12)] };
  },
  () => { // 髪のリボン
    const L = [...waves({ front: false }), ...fringe(.12)], c = skull(dir(0, .12), .2).add(HC);
    return { geo: L, hairBow: [c.add(V(0, .14, -.02)), 2.5] };
  },
  () => { // 編みこみの冠
    const D = t => { const a = mix(-1.78, 1.78, t); return V(Math.sin(a), Math.cos(a), .5 * Math.cos(a * .5)).normalize(); }, L = [...waves(), ...braidOn(t => skull(D(t), .16).add(HC), D, { r: .19, amp: .17, turns: 13, seg: 150 })];
    return { geo: L, blooms: [-.42, -.28, -.14, 0, .14, .28, .42].map(x => { const d = D(.5 + x); return [skull(d, .42).add(HC), d]; }) };
  },
  () => { // サイドポニー
    const A = dir(1.95, 1.72), a = skull(A, .14).add(HC); return { geo: [capGeo(.05), ...combed(A, 40, { from: .95, to: 4.5 }), ...bangs(), ...tail(a, V(1, 0, .6), 2.6, { n: 20, wide: .5, curl: .28, turns: 2.6, end: .15 })], ties: [[a.clone().add(V(.2, .08, .12)), 1.05, 1.0]] };
  },
  () => ({ geo: [...waves({ front: false, wave: .8, long: .15 }), ...fringe(.12)] })];   // まえがみ ろんぐ

/* リボン（むすび目が原点。w=よこ幅） */
function bowGeo(w = 1, tails = 1, swap = false) {
  const lp = s => surface((u, v) => { const a = v * TAU, t = u, h = .06 * (1 - t) + .27 * Math.pow(Math.sin(PI * Math.pow(t, .72)), .62) * (t > .999 ? 0 : 1), c = Math.cos(a), n = Math.sin(a), cr = 1 + .16 * (1 - t) * Math.cos(a * 6) - .1 * Math.pow(Math.max(0, c), 6) * t; return V(s * (.04 + t * .5 + .05 * n * n * t), n * h * cr + .03 * t, c * h * .5 * cr + .05 * Math.sin(t * PI)); }, 26, 30, { wrap: false, flip: s < 0, uv: swap ? (u, v) => [v * 3, u] : null });
  const tl = s => surface((u, v) => V(s * (.03 + v * .26 + (u - .5) * (.1 + v * .16)), -.04 - v * .62 + Math.abs(u - .5) * .12 * v * 2, .05 + .06 * Math.sin(v * 7 + s)), 8, 16, { wrap: false, flip: s < 0 });
  const g = merge([lp(1), lp(-1), at(ball(.1, 12, 10), 0, 0, .06, 0, 0, 0, [.85, 1.1, .8]), ...(tails ? [tl(1), tl(-1)] : [])]); return at(g, 0, 0, 0, 0, 0, 0, w);
}

/* 髪と、髪につく小さなリボンや花。リボンの色は ribbon(色) で変えられる */
function buildHair(L, ribbon) {
  const hc = HAIRC[L.hair[1]], g = G(); fine.on = true; const h = HAIR3[L.hair[0]](), geo = merge(h.geo); fine.on = false; const rm = Mat.satin(ribbon);
  /* 根もとと内がわを暗く、毛先を少し明るく */
  const P = geo.attributes.position, C = new Float32Array(P.count * 3), tip = new T.Color(hc.t || hc.l).multiply(new T.Color(1 / Math.max(.05, new T.Color(hc.b).r), 1 / Math.max(.05, new T.Color(hc.b).g), 1 / Math.max(.05, new T.Color(hc.b).b))), one = new T.Color(1, 1, 1), c = new T.Color(); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) - HEAD_Y, z = P.getZ(i), r = Math.hypot(x, z), hang = step(-.2, -1.2, y), k = mix(1, mix(.42, 1, step(.75, 1.5, r)), hang) * mix(.86, 1, step(1.25, .5, y)); c.copy(one).lerp(tip, .85 * step(-.5, -2.9, y)).multiplyScalar(k); C[i * 3] = Math.min(1.6, c.r); C[i * 3 + 1] = Math.min(1.6, c.g); C[i * 3 + 2] = Math.min(1.6, c.b); } geo.setAttribute('color', new T.BufferAttribute(C, 3));
  /* 毛の向きがわからない面（巻き髪など）は、たての流れにする */
  const K = geo.attributes.tangent, N = geo.attributes.normal, n = V(), up = V(0, 1, 0); for (let i = 0; i < K.count; i++) if (K.getX(i) ** 2 + K.getY(i) ** 2 + K.getZ(i) ** 2 < .01) { n.fromBufferAttribute(N, i).cross(up); if (n.lengthSq() < 1e-4) n.set(1, 0, 0); n.normalize(); K.setXYZW(i, n.x, n.y, n.z, 1); }
  g.add(M(geo, hairMat(hc)));
  (h.ties || []).forEach(([p, ry, w, rx = 0]) => { const b = M(bowGeo(w * 1.15), rm); b.position.copy(p); b.rotation.set(rx, ry, 0); g.add(b); });
  if (h.hairBow) { const b = M(bowGeo(h.hairBow[1], 0, true), new T.MeshStandardMaterial({ color: hc.b, roughness: .5, side: T.DoubleSide }), { r: [-.1, 0, 0] }); b.position.copy(h.hairBow[0]); g.add(b); }
  if (h.blooms) g.add(many(blossomGeo(), Petal('#ffffff'), h.blooms.map(([p, d], i) => [p, d, i % 2 ? .22 : .3, i])), many(ball(.14, 8, 6), Mat.gold(), h.blooms.map(([p, d], i) => [p.clone().addScaledVector(d, .03), d, i % 2 ? .3 : .42])));
  g.userData = { ribbon: c => { rm.color.set(c); rm.sheenColor.copy(light(c, .55)); } }; return g;
}

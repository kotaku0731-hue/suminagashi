/* ==========================================================
   絵本のお姫さまのような顔：大きくてまるい頭、ふっくらしたほお、つやのあるまるい目
   目・まつげ・眉・口も ぜんぶ立体で作り、なめらかな顔の上にのせる
   ========================================================== */
const EX = .515, EY = -.29, EW = .258, EH = .222;   // 目の位置と大きさ（頭の中心から）
const bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
function headForm(d) {
  let x = d.x * 1.16, y = d.y * 1.15, z = d.z * 1.1; const low = Math.max(0, -d.y); y += .05 * Math.pow(low, 1.6); x *= 1 + .09 * Math.exp(-(((low - .55) / .26) ** 2)) - .24 * Math.pow(low, 5); z *= 1 - .07 * low * low;
  if (d.z > 0) { const k = step(0, .4, d.z); z *= 1 - .06 * step(.45, 1, d.z); z += k * (.115 * bump(x, y, 0, -.61, .1, .068) + .02 * bump(x, y, 0, -.47, .06, .12) - .035 * (bump(x, y, -EX, EY + .02, .3, .28) + bump(x, y, EX, EY + .02, .3, .28)) + .105 * (bump(x, y, -.62, -.66, .32, .22) + bump(x, y, .62, -.66, .32, .22)) + .025 * bump(x, y, 0, -.81, .16, .08)); }
  return V(x, y, z);
}
{ const n = 48, m = 33, R = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, p = Math.max(.001, j / (m - 1) * PI); R.push(headForm(V(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a))).length()); } KAO.skull = [n, m, R]; KAO.heads = 2.7; KAO.down = 1.12; }
/* 正面から見て (x,y) にあたる顔の表面。off = 表面からの浮き */
const faceP = (x, y, off = 0) => { const g = V(x, y, 1); let p = V(); for (let i = 0; i < 14; i++) { p = headForm(g.clone().normalize()); g.x += x - p.x; g.y += y - p.y; g.z = p.z; } return p.add(V(x * .35, y * .3, 1).normalize().multiplyScalar(off)); };
const onFace = (pts, off = .02) => new T.CatmullRomCurve3(pts.map(([x, y, o = 0]) => faceP(x, y, off + o))).getPoints(20);
const headGeos = new Map(), headGeo = i => {
  if (headGeos.has(i)) return headGeos.get(i); const sk = SKIN[i], g = surface((u, v) => headForm(dir(u * TAU + PI, .0001 + v * (PI - .0002))), 120, 88), P = g.attributes.position, C = new Float32Array(P.count * 3), c = new T.Color(), b = new T.Color(sk.b), w = new T.Color(sk.k), lip = new T.Color(sk.l);
  for (let k = 0; k < P.count; k++) { const x = Math.abs(P.getX(k)), y = P.getY(k), f = step(.1, .7, P.getZ(k)); c.copy(b).lerp(w, f * (.6 * bump(x, y, .68, -.63, .2, .13) + .22 * bump(x, y, 0, -.61, .1, .08) + .2 * bump(x, y, EX + .02, EY + .27, .24, .07))).lerp(lip, f * .24 * bump(x, y, 0, -.9, .075, .03)); c.toArray(C, k * 3); }
  g.setAttribute('color', new T.BufferAttribute(C, 3)); KEEP.add(g); headGeos.set(i, g); return g;
};
/* 目：まるくふくらんだ玉に、ひとみの絵をはる */
const edge = (a, k = 1) => { const s = Math.sin(a), c = Math.cos(a); return [EX + s * EW * k, EY + (c > 0 ? Math.pow(c, .66) * .8 : c * .96) * EH * k + .034 * s * k]; };   // a: 0=上、+=外がわ
const eyeGeo2 = once(() => surface((u, v) => { const a = u * TAU, r = Math.min(1, v * 1.0001), [x, y] = edge(a, r); return faceP(x, y, .004 + .026 * (1 - r * r)); }, 56, 16, { uv: (u, v) => { const [x, y] = edge(u * TAU, v); return [.5 + (x - EX) / (2.1 * EW), .5 + (y - EY) / (2.1 * EW)]; }, flip: false }));
const eyeTexs2 = new Map(), eyeTex2 = (i, s) => {
  const key = i + '' + s; if (eyeTexs2.has(key)) return eyeTexs2.get(key); const e = EYES[i], t = paint(512, 512, (g, w) => {
    const c = w / 2, cx = c - s * w * .022, cy = c - w * .012, R = w * .385, r = seeded(5 + i), rad = (x, y, a, b, S) => { const d = g.createRadialGradient(x, y, a, x, y, b); S.forEach(([o, k]) => d.addColorStop(o, k)); return d; }, disc = (x, y, q, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
    g.fillStyle = rad(c, c, 0, c, [[0, '#ffffff'], [.84, '#fffafa'], [1, '#f6ddd6']]); g.fillRect(0, 0, w, w);
    disc(cx, cy, R * 1.04, rad(cx, cy, R * .93, R * 1.04, [[0, e.d], [1, e.d + '00']])); disc(cx, cy, R * .98, rad(cx, cy, R * .3, R * .98, [[0, e.a], [.4, e.b], [.76, e.b], [.93, e.a], [1, e.d]]));
    g.save(); g.beginPath(); g.arc(cx, cy, R * .96, 0, 7); g.clip(); for (let k = 0; k < 70; k++) { const a = r() * TAU, q0 = R * (.5 + r() * .1), q1 = R * (.74 + r() * .2); g.strokeStyle = r() > .4 ? e.c : e.a; g.globalAlpha = .12 + r() * .2; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(cx + Math.cos(a) * q0, cy + Math.sin(a) * q0); g.lineTo(cx + Math.cos(a) * q1, cy + Math.sin(a) * q1); g.stroke(); } g.globalAlpha = 1; g.fillStyle = rad(cx, cy + R * .72, 0, R * .62, [[0, e.c + 'e0'], [.5, e.c + '60'], [1, e.c + '00']]); g.fillRect(0, 0, w, w); const top = g.createLinearGradient(0, cy - R, 0, cy); top.addColorStop(0, e.d + 'e6'); top.addColorStop(1, e.d + '00'); g.fillStyle = top; g.fillRect(0, 0, w, w); g.restore();
    disc(cx, cy, R * .58, rad(cx, cy, R * .46, R * .58, [[0, '#1a0f14'], [1, '#1a0f1400']])); const lid = g.createLinearGradient(0, w * .1, 0, w * .34); lid.addColorStop(0, 'rgba(70,34,46,.8)'); lid.addColorStop(1, 'rgba(90,50,66,0)'); g.fillStyle = lid; g.fillRect(0, 0, w, w);
    disc(cx - R * .32, cy - R * .3, R * .27, rad(cx - R * .32, cy - R * .3, R * .22, R * .27, [[0, '#ffffff'], [1, '#ffffff00']])); disc(cx + R * .36, cy + R * .34, R * .14, rad(cx + R * .36, cy + R * .34, R * .1, R * .14, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]));
  }); t.userData.keep = true; eyeTexs2.set(key, t); return t;
};
const arcTube = (P, w, th, o = {}) => strand(P, w, th, { seg: 34, rad: 8, out: () => V(0, 0, 1), sub: [0, 0, 1, 1], ...o });
/* あけた目の まつげ（外がわへ流れる太い線と、3本の毛）と、下まぶたの細い線 */
const lashUp = once(() => { const L = [], P = [-1.5, -1.15, -.75, -.3, .15, .6, 1.0, 1.35].map(a => { const [x, y] = edge(a, 1.03); return [x, y]; }); P.push([EX + EW * 1.13, EY + .09]); L.push(arcTube(onFace(P, .034), curve([[0, .004], [.2, .016], [.5, .028], [.8, .034], [.93, .022], [1, .003]]), curve([[0, .006], [.5, .016], [.9, .014], [1, .003]]))); [[.62, .07, .06], [.95, .09, .058], [1.25, .09, .036]].forEach(([a, l, up]) => { const [x, y] = edge(a, 1.05), s = Math.sin(a); L.push(arcTube([0, .5, 1].map(t => faceP(x + s * l * t, y + up * t + .05 * t * t, .035 + .05 * t)), t => .0115 * (1 - t * .92), t => .008 * (1 - t * .8), { seg: 10, rad: 6 })); }); return merge(L); });
const lashLow = once(() => arcTube(onFace([1.62, 1.85, 2.1, 2.4, 2.7].map(a => edge(a, 1.01)), .012), t => .0075 * Math.sin(Math.min(.97, Math.max(.03, t)) * PI) + .001, .006));
const crease = once(() => arcTube(onFace([-.55, -.1, .35, .8, 1.15].map(a => { const [x, y] = edge(a, 1.0); return [x, y + .08]; }), .004), t => .0065 * Math.sin(Math.min(.97, Math.max(.03, t)) * PI) + .001, .004));
const shutLine = (up) => merge([arcTube(onFace([[EX - EW * .96, EY - .02 * up], [EX - EW * .55, EY + .085 * up], [EX, EY + .13 * up], [EX + EW * .55, EY + .085 * up], [EX + EW * 1.0, EY - .03 * up]], .014), curve([[0, .006], [.3, .028], [.7, .034], [1, .008]]), .014), ...[[.55, .085 * up, .1], [.8, .03 * up, .11], [.98, -.03 * up, .1]].map(([k, y, l], i) => { const x = EX + EW * k, s = up > 0 ? [.75, .4 - i * .22] : [.62, -.62 + i * .16]; return arcTube([0, .5, 1].map(t => faceP(x + s[0] * l * t, EY + y + s[1] * l * t, .018 + .03 * t)), t => .013 * (1 - t * .9), t => .008 * (1 - t * .8), { seg: 8, rad: 6 }); })]);
const lashSleep = once(() => shutLine(-1)), lashJoy = once(() => shutLine(1));
const browG = once(() => arcTube(onFace([[.33, .15], [.44, .182], [.56, .192], [.68, .172], [.77, .128]], .012), curve([[0, .006], [.3, .0185], [.6, .016], [1, .002]]), curve([[0, .008], [.4, .014], [1, .003]])));
/* 口：とじた ほほえみと、大きくあけた笑い */
const smileG = once(() => arcTube(onFace([[-.15, -.782], [-.1, -.816], [-.035, -.834], [.035, -.834], [.1, -.816], [.15, -.782]], .008), t => .0135 * Math.pow(Math.sin(Math.max(.03, Math.min(.97, t)) * PI), .45), .01));
const laughEdge = (a, k) => { const s = Math.sin(a), c = Math.cos(a); return [s * .18 * k, -.75 + (c > 0 ? -.03 * (1 - s * s) * k : c * .19 * k * (1 - .08 * s * s))]; };
const laughG = once(() => surface((u, v) => { const a = u * TAU, [x, y] = laughEdge(a, v); return faceP(x, y, .012); }, 48, 10, { uv: (u, v) => { const [x, y] = laughEdge(u * TAU, v); return [x / .4 + .5, (y + .95) / .2]; } }));
const laughRim = once(() => merge([arcTube(onFace([[-.22, -.712], [-.18, -.748], [-.09, -.774], [0, -.782], [.09, -.774], [.18, -.748], [.22, -.712]], .014), t => .0125 * Math.pow(Math.sin(Math.max(.03, Math.min(.97, t)) * PI), .4), .01), arcTube(onFace([1.62, 1.95, 2.35, 2.75, 3.14, 3.53, 3.93, 4.33, 4.66].map(a => laughEdge(a, 1.0)), .01), .008, .007)]));
const laughT = once(() => { const t = paint(256, 128, (g, w, h) => { g.fillStyle = '#a02a45'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8ea0'; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * .27, h * .42, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * .2); g.quadraticCurveTo(w / 2, h * .42, 0, h * .2); g.fill(); }); t.userData.keep = true; return t; });
const earG = once(() => merge([at(ball(.2, 20, 16), 0, 0, 0, 0, 0, 0, [.5, 1.1, .8]), at(new T.TorusGeometry(.13, .035, 8, 22), .05, .01, .04, 0, PI / 2 - .5, 0, [.8, 1.15, 1])]));

buildFace = function (L) {
  const sk = SKIN[L.skin], hc = HAIRC[L.hair[1]], g = G(), b = G(), m = skinMat(sk, { color: '#ffffff', vertexColors: true, roughness: .56 }), em = skinMat(sk), lm = Mat.plain('#35201f', .45), cm = Mat.plain(new T.Color(sk.b).lerp(new T.Color('#8a4a3c'), .5), .8), bm = Mat.plain(new T.Color(hc.b).lerp(new T.Color(hc.s), .6), .75), sm = Mat.plain(new T.Color(sk.l).multiplyScalar(.8), .55), open = G(), sleep = G(), joy = G(), calm = G(M(smileG(), sm)), laugh = G(M(laughG(), Mat.plain('#ffffff', .4, { map: laughT(), side: T.DoubleSide }), { cast: false }), M(laughRim(), Mat.plain('#8c2c40', .5)));
  b.position.y = HEAD_Y; g.add(b); b.add(M(headGeo(L.skin), m), open, sleep, joy, calm, laugh); const brows = [];
  [1, -1].forEach(s => { const on = (o, ...x) => { const q = G(...x); q.scale.x = s; o.add(q); return q; }; on(open, M(eyeGeo2(), Phys({ map: eyeTex2(L.eye, s), emissive: '#ffffff', emissiveMap: eyeTex2(L.eye, s), emissiveIntensity: .22, roughness: .2, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .5, side: T.DoubleSide }), { cast: false }), M(lashUp(), lm, { cast: false })); on(sleep, M(lashSleep(), lm, { cast: false })); on(joy, M(lashJoy(), lm, { cast: false })); brows.push(on(b, M(browG(), bm, { cast: false }))); on(b, M(earG(), em, { p: [1.11, -.27, -.06], r: [0, -.35, -.08] })); });
  let up = 0, goal = 0; g.userData = { mood: k => { open.visible = k === 'open'; sleep.visible = k === 'blink'; joy.visible = k === 'happy'; laugh.visible = k === 'happy'; calm.visible = k !== 'happy'; goal = k === 'happy' ? .045 : 0; }, sim: dt => { up += (goal - up) * Math.min(1, dt * 12); brows.forEach(q => { q.position.y = up; }); }, dispose() {} }; g.userData.mood('open'); return g;
};

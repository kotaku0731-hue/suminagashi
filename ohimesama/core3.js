/* ==========================================================
   3Dの どうぐ（長さの単位は 1 = 10cm。足もとが y=0、正面が +z）
   ========================================================== */
const T = THREE, PI = Math.PI, TAU = PI * 2;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, cl01 = x => Math.min(1, Math.max(0, x)), ease = t => t * t * (3 - 2 * t);
const step = (a, b, x) => ease(cl01((x - a) / (b - a)));
const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
/* 点と点を なめらかに つなぐ表： curve([[0,1],[.5,2]])(t) */
const curve = pts => t => { let i = 0; while (i < pts.length - 2 && t > pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1], p = pts[i - 1] || a, n = pts[i + 2] || b, h = b[0] - a[0] || 1, u = cl01((t - a[0]) / h), m0 = (b[1] - p[1]) / (b[0] - p[0] || 1) * h, m1 = (n[1] - a[1]) / (n[0] - a[0] || 1) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1; };

/* add に配列をそのまま渡せるようにする */
const add0 = T.Object3D.prototype.add; T.Object3D.prototype.add = function (...a) { a.flat(4).forEach(x => { if (x && x.isObject3D) add0.call(this, x); }); return this; };

/* ---- 形をつくる ---- */
/* u=よこ(0〜1), v=たて(0〜1) の面。f(u,v) が位置を返す。wrap ならよこがつながる */
function surface(f, nu, nv, { wrap = true, uv = null, flip = false } = {}) {
  const P = new Float32Array((nu + 1) * (nv + 1) * 3), Q = new Float32Array((nu + 1) * (nv + 1) * 2), I = [];
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) {
    const p = f(i / nu, j / nv); P[k * 3] = p.x; P[k * 3 + 1] = p.y; P[k * 3 + 2] = p.z;
    const q = uv ? uv(i / nu, j / nv, p) : [i / nu, 1 - j / nv]; Q[k * 2] = q[0]; Q[k * 2 + 1] = q[1];
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals();
  if (wrap) { const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } }
  g.userData.grid = [[0, nu, nv]]; return g;
}
/* すじ（髪・うで・ひも）：太さと平たさを変えられる管 */
const fine = { on: false };   // on のあいだは、1本の束の上に細い毛束を重ねて、髪のこまかさを出す
/* 髪の束：1本の束の表面に、くしでとかしたような細いみぞを流れにそって入れる */
function tress(pts, w, th, { out = null, seg = 20, v0 = 0, v1 = 1 } = {}) {
  const cv = new T.CatmullRomCurve3(pts, false, 'centripetal'), W = typeof w === 'function' ? w : () => w, H = typeof th === 'function' ? th : () => th, rad = 24, prev = V(0, 0, 1), P = [], K = [], Q = [], I = [], a0 = pts[0], z = Math.abs(Math.sin(a0.x * 37.1 + a0.y * 91.7 + a0.z * 53.3 + pts[pts.length - 1].x * 17)) * 60;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = cv.getPoint(t), d = cv.getTangent(t), o = out ? out(p, t) : prev, s = V().crossVectors(d, o); if (s.lengthSq() < 1e-6) s.crossVectors(d, V(1, 0, 0)); s.normalize(); const n = V().crossVectors(s, d).normalize(); prev.copy(n);
    const a = Math.max(1e-3, W(t)), b = Math.max(1e-3, H(t)), k = Math.min(1, b / .07) * Math.min(1, (1 - t) * 9);
    for (let j = 0; j <= rad; j++) {
      const q = j / rad * TAU, c = Math.cos(q), y = Math.sin(q), x = c + .1 * Math.sin(t * 5 + z), g = 1 + k * Math.max(0, y) * (.13 * Math.sin(x * 7.5 + z + Math.sin(t * 4 + z) * 1.1) + .085 * Math.sin(x * 15 + z * 1.7 - t * 3) + .045 * Math.sin(x * 25 + z * .7 + t * 6)), A = a * (1 + .02 * k * Math.sin(t * 20 + z)), B = b * g;
      P.push(p.x + s.x * c * A + n.x * y * B, p.y + s.y * c * A + n.y * y * B, p.z + s.z * c * A + n.z * y * B); Q.push(j / rad, mix(v0, v1, t)); const m = V(-s.x * y * a + n.x * c * b, -s.y * y * a + n.y * c * b, -s.z * y * a + n.z * c * b).normalize(); K.push(m.x, m.y, m.z, 1);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + 1, c = a + rad + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); g.setAttribute('tangent', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= seg; i++) { const a = i * (rad + 1), b = a + rad, m = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, m.x, m.y, m.z); N.setXYZ(b, m.x, m.y, m.z); }
  g.userData.grid = [[0, rad, seg]]; return g;
}
function strand(pts, w, th = w, { out = null, seg = 20, rad = 8, v0 = 0, v1 = 1, sub = null } = {}) {
  if (fine.on && !sub && seg > 12) return tress(pts, w, th, { out, seg, v0, v1 });
  const cv = new T.CatmullRomCurve3(pts, false, fine.on ? 'centripetal' : 'catmullrom', .5), W = typeof w === 'function' ? w : () => w, H = typeof th === 'function' ? th : () => th;
  const P = [], N = [], Q = [], I = [], K = [], prev = V(0, 0, 1);
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = cv.getPoint(t), d = cv.getTangent(t), o = out ? out(p, t) : prev, s = V().crossVectors(d, o);
    if (s.lengthSq() < 1e-6) s.crossVectors(d, V(1, 0, 0)); s.normalize();
    const n = V().crossVectors(s, d).normalize(); prev.copy(n);
    let a = Math.max(1e-3, W(t)), b = Math.max(1e-3, H(t)); if (sub) { const q = sub[4] === undefined ? 0 : .14 * Math.sin(t * 9 + sub[4] * 2.1); p.addScaledVector(s, a * (sub[0] + q)).addScaledVector(n, b * sub[1]); a *= sub[2]; b *= sub[3]; }
    for (let j = 0; j <= rad; j++) {
      const q = j / rad * TAU, c = Math.cos(q), z = Math.sin(q);
      P.push(p.x + s.x * c * a + n.x * z * b, p.y + s.y * c * a + n.y * z * b, p.z + s.z * c * a + n.z * z * b);
      const m = V(s.x * c / a + n.x * z / b, s.y * c / a + n.y * z / b, s.z * c / a + n.z * z / b).normalize(); N.push(m.x, m.y, m.z); Q.push(j / rad, mix(v0, v1, t));
      const k = V(-s.x * z * a + n.x * c * b, -s.y * z * a + n.y * c * b, -s.z * z * a + n.z * c * b).normalize(); K.push(k.x, k.y, k.z, 1);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + 1, c = a + rad + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); g.setAttribute('tangent', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.userData.grid = [[0, rad, seg]];
  return g;
}
/* 面の ます目（骨組みの線を引くのに使う）: [はじまりの点, よこの数, たての数] */
const gridOf = g => { const p = g.parameters; return g.userData.grid || (p && { LatheGeometry: () => [[0, p.points.length - 1, p.segments]], TubeGeometry: () => [[0, p.radialSegments, p.tubularSegments]], SphereGeometry: () => [[0, p.widthSegments, p.heightSegments]], TorusGeometry: () => [[0, p.tubularSegments, p.radialSegments]], PlaneGeometry: () => [[0, p.widthSegments, p.heightSegments]] }[g.type]?.()) || null; };
function merge(list) {
  let nv = 0, ni = 0; list = list.filter(Boolean).map(g => g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g));
  list.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Q = new Float32Array(nv * 2), I = new Uint32Array(ni), K = list.some(g => g.attributes.tangent) ? new Float32Array(nv * 4) : null, grid = [], tris = []; let a = 0, b = 0;
  list.forEach(g => { P.set(g.attributes.position.array, a * 3); N.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) Q.set(g.attributes.uv.array, a * 2); if (K && g.attributes.tangent) K.set(g.attributes.tangent.array, a * 4); const x = g.index.array, q = gridOf(g); q ? q.forEach(([o, n, m]) => grid.push([o + a, n, m])) : tris.push([b, x.length]); (g.userData.tris || []).forEach(([s, n]) => tris.push([s + b, n])); for (let i = 0; i < x.length; i++) I[b + i] = x[i] + a; a += g.attributes.position.count; b += x.length; });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(Q, 2)); if (K) g.setAttribute('tangent', new T.BufferAttribute(K, 4)); g.setIndex(new T.BufferAttribute(I, 1)); g.userData.grid = grid; g.userData.tris = tris;
  return g;
}
/* 面の よこ方向を つやの向きにする */
const across = (g, nu, nv) => { const P = g.attributes.position, K = new Float32Array(P.count * 4); for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const a = j * (nu + 1) + (i ? i - 1 : nu - 1), b = j * (nu + 1) + (i < nu ? i + 1 : 1), d = V(P.getX(b) - P.getX(a), P.getY(b) - P.getY(a), P.getZ(b) - P.getZ(a)); if (d.lengthSq() < 1e-9) d.set(1, 0, 0); d.normalize(); K.set([d.x, d.y, d.z, 1], k * 4); } g.setAttribute('tangent', new T.BufferAttribute(K, 4)); return g; };
const at = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s)); return g.applyMatrix4(m); };
const ball = (r, w = 20, h = 14) => new T.SphereGeometry(r, w, h);
const M = (g, m, o = {}) => { const x = new T.Mesh(g, m); x.castShadow = o.cast !== false; x.receiveShadow = o.receive !== false; if (o.p) x.position.set(...o.p); if (o.r) x.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? x.scale.set(...o.s) : x.scale.setScalar(o.s); if (o.order) x.renderOrder = o.order; return x; };
const G = (...a) => { const g = new T.Group(); a.flat().filter(Boolean).forEach(x => g.add(x)); return g; };
/* 同じ形を たくさん置く。list = [位置, 向き(法線), 大きさ, 回転, 色?] */
function many(geo, mat, list, up = V(0, 1, 0)) {
  const x = new T.InstancedMesh(geo, mat, list.length), m = new T.Matrix4(), q = new T.Quaternion(), r = new T.Quaternion(), c = new T.Color();
  list.forEach(([p, n, s = 1, a = 0, col], i) => { q.setFromUnitVectors(up, n || up); r.setFromAxisAngle(up, a); q.multiply(r); m.compose(p, q, Array.isArray(s) ? V(...s) : V(s, s, s)); x.setMatrixAt(i, m); if (col) x.setColorAt(i, c.set(col)); });
  x.castShadow = true; x.receiveShadow = true; x.frustumCulled = false; return x;
}

/* ---- もよう（画像ファイルは使わず、その場で描く） ---- */
const paint = (w, h, draw, { srgb = true, rep = null } = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
};
/* 一度だけ作って使い回すもの。形（ジオメトリ）は KEEP に入れて、片づけの対象から外す */
const KEEP = new WeakSet(), once = f => { let v; return () => { if (!v) { v = f(); if (v && v.isBufferGeometry) KEEP.add(v); } return v; }; };
const bumpy = (n, f, k, rep) => paint(n, n, (g) => {   // 高さ f(x,y) から でこぼこの向きを作る
  const d = g.createImageData(n, n), H = (x, y) => f(((x % n) + n) % n / n, ((y % n) + n) % n / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (H(x - 1, y) - H(x + 1, y)) * k, b = (H(x, y - 1) - H(x, y + 1)) * k, l = Math.hypot(a, b, 1), i = (y * n + x) * 4; d.data[i] = (a / l * .5 + .5) * 255; d.data[i + 1] = (-b / l * .5 + .5) * 255; d.data[i + 2] = (1 / l * .5 + .5) * 255; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
}, { srgb: false, rep });
const TX = {
  weave: once(() => bumpy(64, (x, y) => (Math.sin(x * TAU * 8) * (Math.floor(y * 16) % 2 ? 1 : -1) + Math.sin(y * TAU * 8) * (Math.floor(x * 16) % 2 ? 1 : -1)) * .5, .5, [60, 40])),
  strand: once(() => paint(256, 512, (g, w, h) => {
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); const r = seeded(5);
    for (let i = 0; i < 520; i++) { const x = r() * w, l = r() > .5; g.strokeStyle = l ? `rgba(255,255,255,${.1 + r() * .35})` : `rgba(60,50,60,${.05 + r() * .2})`; g.lineWidth = .6 + r() * 1.8; g.beginPath(); g.moveTo(x, -5); g.bezierCurveTo(x + r() * 8 - 4, h * .3, x + r() * 8 - 4, h * .6, x + r() * 10 - 5, h + 5); g.stroke(); }
  })),
  strandSoft: once(() => paint(256, 512, (g, w, h) => { g.fillStyle = '#dedede'; g.fillRect(0, 0, w, h); const r = seeded(15); for (let i = 0; i < 420; i++) { const x = r() * w, l = r() > .5; g.strokeStyle = l ? `rgba(255,255,255,${.05 + r() * .16})` : `rgba(70,55,65,${.03 + r() * .09})`; g.lineWidth = .8 + r() * 2.4; g.beginPath(); g.moveTo(x, -5); g.bezierCurveTo(x + r() * 6 - 3, h * .3, x + r() * 6 - 3, h * .6, x + r() * 8 - 4, h + 5); g.stroke(); } })),
  strandN: once(() => { const r = seeded(9), a = Array.from({ length: 256 }, () => r()); return bumpy(256, x => a[Math.floor(x * 255.9)], .9); }),
  net: once(() => paint(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = -8; i < 17; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 128, 128); g.moveTo(i * 16, 0); g.lineTo(i * 16 - 128, 128); g.stroke(); } }, { srgb: false, rep: [46, 22] })),
  glint: once(() => paint(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.25, 'rgba(255,255,255,.55)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(33, 31, 64, 32); g.quadraticCurveTo(33, 33, 32, 64); g.quadraticCurveTo(31, 33, 0, 32); g.quadraticCurveTo(31, 31, 32, 0); g.fill(); }))
};

/* ---- 素材 ---- */
const Phys = o => new T.MeshPhysicalMaterial(o);
const light = (c, k = .35) => new T.Color(c).lerp(new T.Color('#ffffff'), k), deep = (c, k = .7) => new T.Color(c).multiplyScalar(k);
const Mat = {
  satin: (c, o = {}) => Phys({ color: c, roughness: .36, sheen: .9, sheenColor: light(c, .55), sheenRoughness: .35, normalMap: TX.weave(), normalScale: new T.Vector2(.18, .18), side: T.DoubleSide, envMapIntensity: 1.1, ...o }),
  velvet: (c, o = {}) => Phys({ color: c, roughness: .85, sheen: 1, sheenColor: light(c, .45), sheenRoughness: .28, side: T.DoubleSide, envMapIntensity: .7, ...o }),
  tulle: (c, a = .42, o = {}) => Phys({ color: c, roughness: .7, sheen: .5, sheenColor: light(c, .6), alphaMap: TX.net(), transparent: true, opacity: a, side: T.DoubleSide, depthWrite: false, ...o }),
  gold: (c = '#ffc64a', o = {}) => new T.MeshStandardMaterial({ color: light(c, .12), metalness: .92, roughness: .22, envMapIntensity: 1.7, emissive: new T.Color(c).multiplyScalar(.2), ...o }),
  gem: (c, o = {}) => Phys({ color: c, metalness: .05, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.6, flatShading: true, emissive: new T.Color(c).multiplyScalar(.22), ...o }),
  pearl: (c = '#fff3ea', o = {}) => Phys({ color: c, roughness: .22, metalness: .05, clearcoat: 1, clearcoatRoughness: .12, iridescence: .6, iridescenceIOR: 1.5, sheen: .4, sheenColor: '#ffd9e6', ...o }),
  fur: (c, o = {}) => Phys({ color: c, roughness: 1, sheen: 1, sheenColor: '#ffffff', sheenRoughness: .6, side: T.DoubleSide, emissive: new T.Color(c).multiplyScalar(.12), ...o }),
  plain: (c, r = .6, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, ...o })
};

/* 色を白っぽくしない明るさの調整（Khronos Neutral） */
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure; float s = .76, x = min( color.r, min( color.g, color.b ) ), o = x < .08 ? x - 6.25 * x * x : .04; color -= o;
  float p = max( color.r, max( color.g, color.b ) ); if ( p < s ) return color;
  float d = 1. - s, n = 1. - d * d / ( p + d - s ); color *= n / p; return mix( color, vec3( n ), 1. - 1. / ( .15 * ( p - n ) + 1. ) ); }`);
/* ---- 光の当たり方のもと（まわりの明るさ） ---- */
function studio(renderer) {
  const s = new T.Scene(), box = (w, h, d, x, y, z, c, e) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(e), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(60, 40, 60, 0, 10, 0, '#c9a4ae', .42); box(62, .5, 62, 0, -9, 0, '#e8b79c', .55);
  box(14, 9, .3, -15, 14, 22, '#fff4e2', 9); box(.3, 20, 9, 24, 12, 6, '#ffe2ee', 5); box(.3, 14, 7, -25, 10, -8, '#dfeaff', 6);
  box(16, .3, 12, 0, 27, 4, '#fff8ee', 7); box(46, 26, .3, 0, 10, 29.5, '#ffeee6', 1.25); box(6, 12, .3, 12, 12, -24, '#ffd9ea', 5); box(3, 5, .3, 8, 16, 24, '#ffffff', 8);
  const p = new T.PMREMGenerator(renderer), r = p.fromScene(s, .035).texture; p.dispose(); return r;
}

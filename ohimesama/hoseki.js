/* ==========================================================
   ほうせき：8しゅるいの宝石（カットした石の中を 光がはねかえる）と、
   じぶんで宝石をはめる「てづくり」の くびかざり・てぃあら、宝石のあめ
   ========================================================== */
const HOSE = (() => {
  const K = [
    { n: 'るびー', v: 'ルビー', c: '#ff1744', heya: 'hiroma', s: 'roku' }, { n: 'えめらるど', v: 'エメラルド', c: '#14e08c', heya: 'hana', s: 'kaku' },
    { n: 'とぱーず', v: 'トパーズ', c: '#ffde38', heya: 'hoshi', s: 'hoshi' }, { n: 'ろーずくぉーつ', v: 'ローズクォーツ', c: '#ff9ccd', heya: 'tea', s: 'haato' },
    { n: 'あめじすと', v: 'アメジスト', c: '#ad5cff', heya: 'ongaku', s: 'shizuku' }, { n: 'だいやもんど', v: 'ダイヤモンド', c: '#eef8ff', heya: 'yuki', s: 'maru' },
    { n: 'にじいろの ほうせき', v: 'にじいろのほうせき', c: '#ffb3e6', heya: 'machi', s: 'hana' }, { n: 'さふぁいあ', v: 'サファイア', c: '#2f78ff', heya: 'ouji', s: 'daen' }];
  /* ---- 形：正面(+z)から見た りんかく ---- */
  const ring = (n, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, r = f(a, i); return [Math.sin(a) * r, Math.cos(a) * r]; });
  const RIN = {
    maru: ring(16, () => 1), daen: ring(16, () => 1).map(([x, y]) => [x * .80, y * 1.04]), roku: ring(12, (a, i) => i % 2 ? .955 : 1),
    kaku: [[0, 1], [.46, 1], [.76, .70], [.76, 0], [.76, -.70], [.46, -1], [0, -1], [-.46, -1], [-.76, -.70], [-.76, 0], [-.76, .70], [-.46, 1]],
    hoshi: Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU, p = (b, r) => [Math.sin(b) * r, Math.cos(b) * r]; return [p(a - .13, 1.07), p(a + .13, 1.07), p(a + PI / 5, .60)]; }).flat(),
    haato: Array.from({ length: 24 }, (_, i) => { const a = i / 24 * TAU, s = Math.sin(a); return [.98 * s * s * s, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16.6 + .10]; }),
    shizuku: Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [.80 * Math.sin(a) * Math.pow(Math.sin(a / 2), 1.15), Math.cos(a) * 1.05 - .02]; }),
    hana: ring(30, a => .90 + .13 * Math.cos(a * 5))
  };
  /* かんむり(上)・ふち・そこ を面でつなぐ。面ごとに 平らな向き */
  const cutGeo = L => {
    const P = [], N = [], c = V(), e = V(), n = L.length, at_ = (i, k, z) => V(L[(i + n) % n][0] * k, L[(i + n) % n][1] * k, z), tri = (a, b, d) => { c.subVectors(b, a); e.subVectors(d, a).cross(c).negate(); if (e.lengthSq() < 1e-9) return; e.normalize(); [a, b, d].forEach(p => { P.push(p.x, p.y, p.z); N.push(e.x, e.y, e.z); }); };
    const quad = (i, k0, z0, k1, z1) => { const a = at_(i + 1, k0, z0), b = at_(i, k0, z0), p = at_(i, k1, z1), q = at_(i + 1, k1, z1); tri(a, q, b); tri(b, q, p); };
    for (let i = 0; i < n; i++) { tri(V(0, 0, .34), at_(i, .60, .34), at_(i + 1, .60, .34)); quad(i, 1, .05, .60, .34); quad(i, 1, -.05, 1, .05); quad(i, .52, -.42, 1, -.05); tri(V(0, 0, -.68), at_(i + 1, .52, -.42), at_(i, .52, -.42)); }
    const fix = [];   // 外がわを向かせる
    for (let i = 0; i < P.length; i += 9) { const m = V((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3), q = V(N[i], N[i + 1], N[i + 2]), z = P[i + 2] + P[i + 5] + P[i + 8], out = z > .9 ? V(0, 0, 1) : Math.abs(z) < .16 ? V(m.x, m.y, 0) : V(m.x * .4, m.y * .4, z > 0 ? 1 : -1); if (q.dot(out) < 0) fix.push(i); }
    fix.forEach(i => { for (let j = 0; j < 3; j++) { const t = P[i + 3 + j]; P[i + 3 + j] = P[i + 6 + j]; P[i + 6 + j] = t; } for (let j = 0; j < 9; j++) N[i + j] *= -1; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
  };
  const GEO = {}, geo = k => GEO[k] || (GEO[k] = (() => { const g = cutGeo(RIN[K[k].s]); KEEP.add(g); return g; })());
  /* ---- 光：石に入って、中の面で3回まではねかえり、出ていくときに まわりの明かりを ひろう ---- */
  const GLSL = `
    float gEnv( vec3 d ) { float s = .30 + .75 * smoothstep( -.45, 1., d.y ); s += 4.6 * smoothstep( .86, .95, dot( d, vec3( -.40, .67, .62 ) ) ); s += 2.6 * smoothstep( .93, .985, dot( d, vec3( .72, .37, .59 ) ) ); s += 2.2 * smoothstep( .955, .99, dot( d, vec3( .10, -.26, .96 ) ) ); s += 2.8 * smoothstep( .94, .985, dot( d, vec3( -.84, .11, -.53 ) ) ); s += 2.4 * smoothstep( .93, .98, dot( d, vec3( .29, .76, -.58 ) ) ); return s; }
    float gHit( vec3 p, vec3 d, out vec3 n ) { float t = 9.; n = vec3( 0., 0., 1. ); if ( d.z > 0. ) t = max( 0., ( .34 - p.z ) / d.z ); vec2 c = vec2( 1., 0. );
      for ( int i = 0; i < 8; i ++ ) { vec3 m = vec3( c * .587, .809 ); float b = dot( m, d ), q; if ( b > 1e-4 ) { q = max( 0., ( .628 - dot( m, p ) ) / b ); if ( q < t ) { t = q; n = m; } }
        m = vec3( c * .57, - .822 ); b = dot( m, d ); if ( b > 1e-4 ) { q = max( 0., ( .611 - dot( m, p ) ) / b ); if ( q < t ) { t = q; n = m; } }
        vec2 e = vec2( c.x * .9239 - c.y * .3827, c.x * .3827 + c.y * .9239 ); m = vec3( e * .66, - .751 ); b = dot( m, d ); if ( b > 1e-4 ) { q = max( 0., ( .676 - dot( m, p ) ) / b ); if ( q < t ) { t = q; n = m; } }
        c = vec2( c.x - c.y, c.x + c.y ) * .70711; } return t; }
    vec3 gemIn( vec3 p, vec3 v, vec3 n, mat3 W, vec3 col, float fire ) { vec3 d = refract( v, n, .5 ), acc = vec3( 0. ), thr = vec3( 1. ), m; if ( dot( d, d ) < .1 ) d = v; p.xy *= .94;
      for ( int b = 0; b < 3; b ++ ) { float t = gHit( p, d, m ); p += d * t; thr *= exp( ( col - 1. ) * t * 1.15 ); vec3 o = refract( d, - m, 1.9 );
        if ( dot( o, o ) > .1 ) { float F = .10 + .90 * pow( 1. - clamp( dot( o, m ), 0., 1. ), 5. ); vec3 w = W * o; acc += thr * ( 1. - F ) * vec3( gEnv( normalize( w + fire * vec3( .07, .03, 0. ) ) ), gEnv( w ), gEnv( normalize( w - fire * vec3( .07, .03, 0. ) ) ) ); thr *= F; }
        d = reflect( d, m ); p -= m * .002; }
      return acc + thr * gEnv( W * d ) * .7; }
    vec3 gemCol( vec3 p, vec3 v, vec3 n, mat3 W, vec3 c, float niji ) { vec3 col = c; if ( niji > .5 ) col = pow( .56 + .44 * cos( 6.2832 * ( vec3( 0., .33, .67 ) + p.x * .42 - p.y * .34 + v.x * .5 ) ), vec3( 1.5 ) );
      float w = min( col.r, min( col.g, col.b ) ); vec3 q = gemIn( p, v, n, W, clamp( col, .02, .985 ), .5 + w * 1.6 ); float f = .06 + .94 * pow( 1. - clamp( - dot( v, n ), 0., 1. ), 5. );
      return q * mix( col, vec3( 1. ), .12 ) * mix( 1.0, .84, w ) + col * mix( .28, .20, w ) + f * gEnv( W * reflect( v, n ) ) * .9; }`;
  /* 部屋に うかぶ宝石・あめの宝石（光はこの中だけで計算するので、どの部屋でも同じに きれい） */
  const MAT = {}, mat = k => MAT[k] || (MAT[k] = new T.ShaderMaterial({
    uniforms: { uC: { value: lin3(K[k].c) }, uN: { value: k === 6 ? 1 : 0 }, uK: { value: 1 } },
    vertexShader: `varying vec3 vP, vV, vN; varying mat3 vW; void main() { mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
        M = M * instanceMatrix;
      #endif
      vP = position; vN = normal; vV = position - ( inverse( M ) * vec4( cameraPosition, 1. ) ).xyz; vW = mat3( normalize( M[ 0 ].xyz ), normalize( M[ 1 ].xyz ), normalize( M[ 2 ].xyz ) ); gl_Position = projectionMatrix * viewMatrix * M * vec4( position, 1. ); }`,
    fragmentShader: `uniform vec3 uC; uniform float uN, uK; varying vec3 vP, vV, vN; varying mat3 vW; ${GLSL}
      void main() { gl_FragColor = vec4( gemCol( vP, normalize( vV ), normalize( vN ), vW, uC, uN ) * uK, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }));
  /* 身につける宝石：お姫さまの ほかの部品と同じ しくみの上に、石の中の光を たす */
  const wearMat = k => ohPatch(Object.assign(Phys({ color: K[k].c, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: .8 }), {}), { vary: 'varying vec3 vGp, vGv, vGn; varying mat3 vGw;', vert: '//main vGp = position; vGn = normal; vGv = position - ( inverse( modelMatrix ) * vec4( cameraPosition, 1. ) ).xyz; vGw = mat3( normalize( modelMatrix[ 0 ].xyz ), normalize( modelMatrix[ 1 ].xyz ), normalize( modelMatrix[ 2 ].xyz ) );', frag: `uniform vec3 uGc; uniform float uGn; ${GLSL}`, last: 'gl_FragColor.rgb = gemCol( vGp, normalize( vGv ), normalize( vGn ), vGw, uGc, uGn ) + totalSpecular * .30;', uni: { uGc: { value: lin3(K[k].c) }, uGn: { value: k === 6 ? 1 : 0 } } });
  /* ---- 金の わく：石の りんかくに そわせる。つめと 小さな真珠つき。からっぽのときは まるい わく ---- */
  const WAKU = {}, waku = f => WAKU[f] || (WAKU[f] = (() => {
    const L = RIN[f], n = L.length, pts = L.map(([x, y]) => V(x * 1.07, y * 1.07, 0)), sharp = f === 'kaku' || f === 'hoshi' || f === 'roku', c = sharp ? (() => { const p = new T.CurvePath(); pts.forEach((a, i) => p.add(new T.LineCurve3(a, pts[(i + 1) % n]))); return p; })() : new T.CatmullRomCurve3(pts, true), len = c.getLength();
    const tube = r => { const g = new T.TubeGeometry(c, 90, r, 7, true); return g.toNonIndexed(); }, sh = new T.Shape(); L.forEach(([x, y], i) => sh[i ? 'lineTo' : 'moveTo'](x * 1.05, y * 1.05)); const back = new T.ShapeGeometry(sh).toNonIndexed(); back.translate(0, 0, -.16);
    const tsume = f === 'hoshi' ? [0, .2, .4, .6, .8] : f === 'haato' || f === 'shizuku' ? [0, .18, .36, .64, .82] : [0, 1, 2, 3, 4, 5].map(i => (i + .5) / 6), B = tsume.map(t => { const p = c.getPointAt(t % 1), b = ball(.105, 9, 7).toNonIndexed(); b.translate(p.x * .955, p.y * .955, .07); return b; });
    const all = [tube(.085), back, ...B], P = [], N = []; all.forEach(g => { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); KEEP.add(g);
    const m = Math.round(len / .34), pearls = Array.from({ length: m }, (_, i) => { const p = c.getPointAt(i / m); return [V(p.x * 1.17, p.y * 1.17, -.03), V(0, 0, 1), .105]; }); return { g, pearls };
  })());
  const kara = once(() => { const g = new T.CircleGeometry(1.0, 28); g.translate(0, 0, -.06); return g; });
  /* i番めの わく。q は 0=からっぽ、1〜8=宝石 */
  const ana = (i, q, s, g_, pearl = true) => { if (q < 0) { const g = G(); g.scale.setScalar(s); g.userData.ana = i; return g; } const w = waku(q ? K[q - 1].s : 'maru'), g = G(M(w.g, ohMetal(g_)), pearl ? many(ball(1, 9, 7), ohPearl(), w.pearls) : null, q ? M(geo(q - 1), wearMat(q - 1)) : M(kara(), ohPatch(Mat.plain('#ff9dbd', .5)))); g.scale.setScalar(s); g.userData.ana = i; g.userData.unit = true; return g; };
  /* ---- てづくり：5つの わくの中身を 1つの番号にして おぼえる（9進数で5けた） ---- */
  const B = 9, NA = 5, MAX = B ** NA, dec = v => Array.from({ length: NA }, (_, i) => Math.floor(v / B ** i) % B), enc = a => a.reduce((s, q, i) => s + q * B ** i, 0), KIN = '#ffd06a';
  const COLS = new Proxy({}, { get: (_, p) => { if (p === 'length') return MAX; if (typeof p !== 'string' || !/^\d+$/.test(p) || +p >= MAX) return undefined; const ge = dec(+p), c = (ge[0] || ge.find(Boolean) || 0), h = c ? K[c - 1].c : KIN; return { ge, g: KIN, a: h, j: c ? h : '#ffd9e6', k: '#ffffff' }; } });
  const te = { neck: NECK.length, head: HEAD.length };
  NECK.push({ n: 'てづくり くびかざり', v: 'てづくりのくびかざり', cols: COLS, te: 1 }); HEAD.push({ n: 'てづくり てぃあら', v: 'てづくりのティアラ', cols: COLS, te: 1 });
  NECK3.push(k => { const e = k.ge, hung = (i, t, s, dy) => { const x = ana(i, e[i], s, k.g); hang3(t, x, dy); x.position.z += .03; return x; };
    return { n: G(chain3(k, .062), pend(G(ana(0, e[0], .46, k.g)), 1.20), hung(1, .345, .345, -.36), hung(2, .655, .345, -.36), hung(3, .212, .275, -.28), hung(4, .788, .275, -.28), many(ball(1, 12, 10), ohPearl(), [.425, .575, .278, .722, .14, .86].map(t => [npt(t).add(V(0, -.07, .06)), V(0, 1, 0), .095]))), e: e[0] ? ana(-1, e[0], .27, k.g, false) : M(ball(.17, 14, 10), ohPearl()) }; });
  const BD = (a, z = .06, k = 1) => V(Math.sin(a) * 2.62 * (k + .055 * a * a), 15.34 + Math.cos(a) * 2.42 * (k + .055 * a * a), z);
  HEAD3.push(k => { const gold = ohMetal(k.g), e = k.ge, SP = [[0, 1.12, .52], [-.315, .86, .41], [.315, .86, .41], [-.60, .64, .33], [.60, .64, .33]], Z = .62;
    const tate = SP.map(([a, h, s], i) => { const g = G(ana(i, e[i], s, k.g)), q = g.children[0]; q.position.y = h; g.add(M(ball(.10 + s * .06, 12, 9), ohPearl(), { p: [0, h + s * 1.2 + .15, 0] }), M(strand([V(0, h - s * .4, -s * .20), V(0, h + s * .8, -s * .18), V(0, h + s * 1.2 + .12, 0)], .038, .038, { seg: 8, rad: 6 }), gold), [1, -1].map(d => M(strand([V(d * .40, .02, 0), V(d * .42, h * .36, .02), V(d * s * .72, h - s * .72, -.02)], .042, .042, { seg: 10, rad: 6 }), gold))); g.position.copy(BD(a, Z, 1.02)); g.rotation.set(-.30, 0, -a); return g; });
    const mado = [[-.158, .52], [.158, .52], [-.458, .42], [.458, .42], [-.80, .34], [.80, .34]].map(([a, h]) => { const g = G(M(strand([V(-.20, 0, 0), V(-.13, h * .7, .02), V(0, h, .03)], .036, .036, { seg: 9, rad: 6 }), gold), M(strand([V(.20, 0, 0), V(.13, h * .7, .02), V(0, h, .03)], .036, .036, { seg: 9, rad: 6 }), gold), M(ball(.105, 12, 9), ohPearl(), { p: [0, h + .08, .03] })); g.position.copy(BD(a, Z, 1.02)); g.rotation.set(-.30, 0, -a); return g; });
    const obi = [[.0, .052], [.085, .036], [-.085, .036]].map(([d, r]) => M(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => BD(-.98 + i / 27 * 1.96, Z - .04 + d * .9 - Math.abs(i / 27 - .5) * .42, 1.006 + Math.abs(d) * -.02))), 60, r, 6, false), gold));
    return onHead3(G(tate, mado, obi, many(ball(1, 10, 8), ohPearl(), Array.from({ length: 23 }, (_, i) => { const a = -.98 + i / 22 * 1.96, e = i % 22 === 0; return [BD(a, Z + .03 - Math.abs(i / 22 - .5) * .38, 1.018), V(0, 0, 1), e ? .15 : .068]; })))); });
  OH.d['kneck' + te.neck] = []; OH.d['khead' + te.head] = [];
  /* ---- 宝石の あめ：空から ふってきて、ぽんぽん はねて、きえる ---- */
  class Ame {
    constructor(n = 8) { this.n = n; this.o = G(); this.o.visible = false; this.m = K.map((_, k) => { const x = new T.InstancedMesh(geo(k), mat(k), n); x.frustumCulled = false; x.castShadow = x.receiveShadow = false; x.raycast = () => {}; this.o.add(x); return x; }); this.L = []; this.t = -1; }
    start(s, x, z, h, ton) { s.add(this.o); this.o.visible = true; this.t = 0; this.h = h; this.ton = ton; this.L = K.flatMap((_, k) => Array.from({ length: this.n }, (_, i) => { const a = Math.random() * TAU, r = 3.2 + Math.sqrt(Math.random()) * 15; return { k, i, p: V(x + Math.sin(a) * r, 0, z + Math.cos(a) * r), y: 30 + Math.random() * 6, w: Math.random() * 3.0, v: V((Math.random() - .5) * 2, 0, (Math.random() - .5) * 2), r: new T.Euler(Math.random() * 6, Math.random() * 6, 0), q: V((Math.random() - .5) * 7, (Math.random() - .5) * 7, 0), s: .62 + Math.random() * .5, b: 0, on: false }; })); }
    off() { this.t = -1; this.o.visible = false; this.o.removeFromParent(); }
    tick(dt) { if (this.t < 0) return; this.t += dt; const A = new T.Matrix4(), q = new T.Quaternion(), S = V(); let live = 0; this.L.forEach(d => {
      const t = this.t - d.w; if (t < 0) { A.makeScale(0, 0, 0); this.m[d.k].setMatrixAt(d.i, A); live++; return; } if (!d.on) { d.on = true; d.f = this.h(d.p.x, d.p.z); d.p.y = d.f + d.y; d.v.y = -6; }
      d.v.y -= 30 * dt; d.p.addScaledVector(d.v, dt); const lo = d.f + d.s * .62; if (d.p.y < lo) { d.p.y = lo; if (d.v.y < -3) { if (!d.b++ && this.ton) this.ton(d.k); d.v.y *= -.52; d.v.x *= .8; d.v.z *= .8; d.q.multiplyScalar(.7); } else { d.v.set(0, 0, 0); d.q.multiplyScalar(.9); } }
      d.r.x += d.q.x * dt; d.r.y += d.q.y * dt; const k = d.s * (1 - step(4.4, 5.0, t)); if (t < 5) live++; A.compose(d.p, q.setFromEuler(d.r), S.setScalar(Math.max(1e-4, k))); this.m[d.k].setMatrixAt(d.i, A); }); this.m.forEach(x => { x.instanceMatrix.needsUpdate = true; }); if (!live) this.off(); }
  }
  return { K, RIN, GLSL, geo, mat, wearMat, n: K.length, NA, MAX, dec, enc, te, Ame, ana, waku };
})();

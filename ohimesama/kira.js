/* ==========================================================
   きらきら：光の粒・光のリボン・光の輪
   ========================================================== */
/* 粒の形を並べた1枚の絵：0きらめき 1光 2星 3ハート 4花びら 5雪 6音符 7しゃぼん玉 */
const grains = once(() => paint(512, 256, g => {
  const cell = (i, f) => { g.save(); g.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64); g.beginPath(); g.rect(-63, -63, 126, 126); g.clip(); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; f(); g.restore(); };
  const soft = (r, a) => { const d = g.createRadialGradient(0, 0, 0, 0, 0, r); d.addColorStop(0, `rgba(255,255,255,${a})`); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(-64, -64, 128, 128); };
  cell(0, () => { soft(40, .75); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(3, -3, 60, 0); g.quadraticCurveTo(3, 3, 0, 60); g.quadraticCurveTo(-3, 3, -60, 0); g.quadraticCurveTo(-3, -3, 0, -60); g.fill(); });
  cell(1, () => soft(62, 1));
  cell(2, () => { g.lineJoin = 'round'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 24 : 50; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); });
  cell(3, () => { g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-34, 26, -56, 4, -54, -20); g.bezierCurveTo(-52, -44, -18, -54, 0, -28); g.bezierCurveTo(18, -54, 52, -44, 54, -20); g.bezierCurveTo(56, 4, 34, 26, 0, 50); g.fill(); });
  cell(4, () => { g.beginPath(); g.moveTo(0, 52); g.bezierCurveTo(-46, 22, -40, -30, -12, -52); g.lineTo(0, -38); g.lineTo(12, -52); g.bezierCurveTo(40, -30, 46, 22, 0, 52); g.fill(); });
  cell(5, () => { g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -54); g.moveTo(-13, -46); g.lineTo(0, -32); g.lineTo(13, -46); g.stroke(); } });
  cell(6, () => { g.beginPath(); g.ellipse(-14, 34, 20, 15, -.4, 0, 7); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(3, 30); g.lineTo(3, -46); g.quadraticCurveTo(14, -24, 32, -20); g.stroke(); });
  cell(7, () => { g.lineWidth = 5; g.globalAlpha = .9; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); g.globalAlpha = .22; g.fill(); g.globalAlpha = .9; g.beginPath(); g.ellipse(-20, -22, 13, 8, -.7, 0, 7); g.fill(); });
}));
/* 粒：打ち出したあとは画像処理側だけで動く */
class Sparks {
  constructor(n = 640) {
    this.n = n; this.i = 0; this.t = 0; const g = new T.BufferGeometry(), a = (k, s) => { const b = new T.BufferAttribute(new Float32Array(n * s), s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }; this.P = a('position', 3); this.V = a('aVel', 3); this.I = a('aInf', 4); this.C = a('aCol', 4); this.I.array.fill(-99);
    this.m = new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uPx: { value: 900 }, uMap: { value: grains() } }, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `uniform float uT, uPx; attribute vec3 aVel; attribute vec4 aInf, aCol; varying vec4 vC; varying vec3 vK;
        void main() { float q = ( uT - aInf.x ) / aInf.y; if ( q < 0. || q > 1. ) { gl_Position = vec4( 2., 2., 2., 1. ); gl_PointSize = 0.; return; } float t = uT - aInf.x, k = floor( aInf.w ), g = fract( aInf.w ) * 10. - 5.;
          vec3 p = position + aVel * ( 1. - exp( -2.4 * t ) ) / 2.4; p.y += g * t * t * .5; if ( k == 4. ) p.x += sin( t * 3. + position.x * 9. ) * .5;
          vec4 mv = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * mv; gl_PointSize = aInf.z * uPx / - mv.z * smoothstep( 0., .14, q ) * ( 1. - .45 * q ); vC = aCol; vK = vec3( k, 1. - smoothstep( .5, 1., q ), k == 0. ? 0. : aVel.x * .3 + t * aVel.z * .35 ); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec4 vC; varying vec3 vK;
        void main() { vec2 c = gl_PointCoord - .5; float s = sin( vK.z ), o = cos( vK.z ); c = mat2( o, s, - s, o ) * c * 1.04; if ( max( abs( c.x ), abs( c.y ) ) > .49 ) discard; vec2 u = vec2( mod( vK.x, 4. ) + c.x + .5, 1. - floor( vK.x / 4. ) + .5 - c.y ) / vec2( 4., 2. );
          float a = texture2D( uMap, u ).a * vK.y; vec3 col = mix( vC.rgb, vec3( 1. ), .25 * ( .5 - c.y ) ); col = pow( col, vec3( 1.25 ) ) * 1.35; gl_FragColor = vec4( col * a, a * ( 1. - vC.a ) ); }` });
    this.o = new T.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 9; this.o.raycast = () => {};
  }
  /* p から n 粒。kinds=形, cols=色, v=勢い, up=上向き, g=重さ(+で浮く), life, size, wide=出る範囲 */
  burst(p, n = 14, { kinds = [0, 2, 3], cols = ['#fff3b0', '#ff8fb8', '#ffce4f', '#ffffff'], v = 7, up = 2, g = -3, life = [.7, 1.4], size = [.5, 1.1], wide = .3, flat = 1 } = {}) {
    const c = new T.Color(), r = Math.random; for (let k = 0; k < n; k++) { const i = this.i++ % this.n, a = r() * TAU, b = Math.acos(r() * 2 - 1), s = v * (.45 + r() * .75), W = Array.isArray(wide) ? wide : [wide, wide, wide], q = kinds[Math.floor(r() * kinds.length)]; c.set(cols[Math.floor(r() * cols.length)]);
      this.P.setXYZ(i, p.x + (r() - .5) * 2 * W[0], p.y + (r() - .5) * 2 * W[1], p.z + (r() - .5) * 2 * W[2]); this.V.setXYZ(i, Math.sin(b) * Math.cos(a) * s, (Math.cos(b) * s) * flat + up, Math.sin(b) * Math.sin(a) * s); this.I.setXYZW(i, this.t + r() * .08, mix(life[0], life[1], r()), mix(size[0], size[1], r()), q + cl01((Math.max(-4.9, Math.min(4.9, g)) + 5) / 10)); this.C.setXYZW(i, c.r, c.g, c.b, q < 2 ? .85 : .1); }
    [this.P, this.V, this.I, this.C].forEach(b => { b.needsUpdate = true; });
  }
  tick(dt) { this.t += dt; this.m.uniforms.uT.value = this.t; }
}
/* 光のリボン：からだのまわりを らせんに走る */
class Ribbons {
  constructor(n = 3, seg = 110) {
    const P = [], I = []; for (let k = 0; k < n; k++) for (let i = 0; i <= seg; i++) for (let j = 0; j < 3; j++) P.push(i / seg, (j - 1) / 2, k); for (let k = 0; k < n; k++) for (let i = 0; i < seg; i++) for (let j = 0; j < 2; j++) { const a = (k * (seg + 1) + i) * 3 + j; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const v = (...a) => ({ value: new T.Vector3(...a) }), c = x => ({ value: new T.Color(x) });
    this.u = { uHead: { value: -1 }, uTail: { value: .6 }, uTurn: { value: 2.4 }, uPh: { value: 0 }, uY: { value: new T.Vector2(0, 16) }, uR: v(5, 2, 0), uW: { value: .9 }, uT: { value: 0 }, uA: { value: 1 }, uN: { value: n }, uOrg: v(0, 0, 0), c1: c('#ff6fa8'), c2: c('#ffe08a') };
    this.m = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `uniform float uHead, uTail, uTurn, uPh, uW, uT, uN; uniform vec2 uY; uniform vec3 uR, uOrg; varying vec4 vK;
        void main() { float s = uHead - position.x * uTail, a = s * 6.2832 * uTurn + position.z * 6.2832 / uN + uPh, r = mix( uR.x, uR.y, clamp( s, 0., 1. ) ) + uR.z * sin( clamp( s, 0., 1. ) * 3.1416 ); vec3 o = vec3( sin( a ), 0., cos( a ) ); float w = position.y * uW * ( .75 + .25 * sin( s * 17. + uT * 4. + position.z ) ) * sin( 3.1416 * clamp( position.x * 1.02 + .02, 0., 1. ) );
          vec3 p = uOrg + o * ( r + w * .5 * sin( s * 13. - uT * 3. + position.z * 2. ) ) + vec3( 0., mix( uY.x, uY.y, s ) + w, 0. ); vK = vec4( position.x, position.y + .5, step( 0., s ) * step( s, 1.02 ), s ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1. ); }`,
      fragmentShader: `uniform vec3 c1, c2; uniform float uA, uT; varying vec4 vK;
        void main() { if ( vK.z < .5 ) discard; float e = smoothstep( 0., .05, vK.x ) * ( 1. - smoothstep( .45, 1., vK.x ) ), b = abs( vK.y * 2. - 1. ), rim = smoothstep( .72, .95, b ), sh = pow( .5 + .5 * sin( vK.w * 46. - uT * 9. ), 5. ); vec3 c = mix( c1, c2, .5 + .5 * sin( vK.w * 9. + vK.y * 1.5 ) ); c = mix( c, vec3( 1. ), clamp( rim * .8 + sh * .45, 0., 1. ) );
          float a = e * uA * ( .62 + rim * .38 ); gl_FragColor = vec4( c * a, a * .8 ); }` });
    this.o = new T.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 8; this.o.raycast = () => {}; this.o.visible = false; this.q = [];
  }
  colors(a, b) { this.u.c1.value.set(a); this.u.c2.value.set(b); }
  /* 走らせる： y=[はじめ,おわり] r=[はじめ,おわり,ふくらみ] d=秒 */
  run({ y = [0, 16], r = [5.4, 2, 0], d = .9, turn = 2.2, w = .9, tail = .7, ph = 0 } = {}) { this.t = 0; this.d = d; this.on = true; this.u.uY.value.set(...y); this.u.uR.value.set(...r); this.u.uTurn.value = turn; this.u.uW.value = w; this.u.uTail.value = tail; this.u.uPh.value = ph; this.o.visible = true; }
  tick(dt) { if (!this.on) return; this.t += dt; const q = this.t / this.d; this.u.uT.value += dt; this.u.uHead.value = q * (1 + this.u.uTail.value * .75); this.u.uA.value = 1 - step(.72, 1, q); if (q >= 1) { this.on = false; this.o.visible = false; } }
}
/* 広がる光の輪 */
class Rings {
  constructor(n = 5) { const g = new T.RingGeometry(.8, 1, 96, 1), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, 0, (Math.hypot(p.getX(i), p.getY(i)) - .8) / .2); this.o = G(); this.L = Array.from({ length: n }, () => { const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uA: { value: 0 }, uC: { value: new T.Color('#fff') } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float v; void main() { v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'uniform float uA; uniform vec3 uC; varying float v; void main() { gl_FragColor = vec4( uC * uA * pow( sin( v * 3.1416 ), 1.6 ), 1. ); }' })); m.visible = false; m.raycast = () => {}; m.renderOrder = 8; this.o.add(m); return m; }); this.i = 0; }
  add(p, { r = 8, d = .8, col = '#ffd9ec', flat = true, a = .9 } = {}) { const m = this.L[this.i++ % this.L.length]; m.position.copy(p); m.rotation.set(flat ? -PI / 2 : 0, 0, 0); m.material.uniforms.uC.value.set(col); Object.assign(m.userData, { t: 0, d, r, a }); m.visible = true; }
  tick(dt) { this.L.forEach(m => { if (!m.visible) return; const u = m.userData; u.t += dt; const q = u.t / u.d; if (q >= 1) { m.visible = false; return; } m.scale.setScalar(u.r * (1 - Math.pow(1 - q, 3))); m.material.uniforms.uA.value = u.a * (1 - q) * (1 - q); }); }
}

/* ==========================================================
   仕上げ：明るさに余裕のある絵で描いてから、にじむ光・すきまの影・遠くのぼけ・色の調整をして画面へ出す
   ========================================================== */
class Post {
  constructor(R) {
    this.ok = true; this.size = new T.Vector2(); this.sc = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const g = R.getContext(), hdr = !!(R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')), H = { type: hdr ? T.HalfFloatType : T.UnsignedByteType }, rt = o => new T.WebGLRenderTarget(4, 4, o); this.hdr = hdr;
    this.main = rt({ samples: 4, ...H }); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.ao = rt({ depthBuffer: false }); this.soft = rt({ depthBuffer: false, ...H }); this.b = [0, 1, 2, 3].map(() => [rt({ depthBuffer: false, ...H }), rt({ depthBuffer: false, ...H })]);
    const v = x => ({ value: x }), u = this.u = { tC: v(this.main.texture), tD: v(this.main.depthTexture), tA: v(this.ao.texture), tS: v(this.soft.texture), tI: v(null), uDir: v(new T.Vector2()), b0: v(this.b[0][0].texture), b1: v(this.b[1][0].texture), b2: v(this.b[2][0].texture), b3: v(this.b[3][0].texture), uPx: v(new T.Vector2()), uNF: v(new T.Vector2()), uP: v(new T.Vector4()), uF: v(V(50, 80, 1)), uK: v(1), uEx: v(1), uBloom: v(.5), uWarm: v(V(1, 1, 1)), uSat: v(1.08), uT: v(0) };
    const head = `precision highp float; varying vec2 vU; uniform sampler2D tC, tA, tS, tI, b0, b1, b2, b3; uniform highp sampler2D tD; uniform vec2 uPx, uNF, uDir; uniform vec4 uP; uniform vec3 uF, uWarm; uniform float uK, uEx, uBloom, uSat, uT;
      float dep( vec2 p ) { float d = texture2D( tD, p ).x; return uNF.x * uNF.y / ( uNF.y - d * ( uNF.y - uNF.x ) ); }
      vec3 pos( vec2 p ) { float d = dep( p ); return vec3( ( p * 2. - 1. + uP.zw ) * uP.xy * d, - d ); }
      float far( float d ) { return max( smoothstep( uF.x, uF.y, d ), smoothstep( uF.x * .42, uF.x * .18, d ) ) * uF.z; }
      float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( floor( p ), vec2( .06711056, .00583715 ) ) ) ); }`;
    const mk = f => new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, blending: T.NoBlending, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: head + f });
    this.mAO = mk(`void main() { vec3 c = pos( vU ); if ( - c.z > 180. ) { gl_FragColor = vec4( 1. ); return; }
      vec2 e = uPx * 2.; vec3 r = pos( vU + vec2( e.x, 0. ) ) - c, l = c - pos( vU - vec2( e.x, 0. ) ), t = pos( vU + vec2( 0., e.y ) ) - c, b = c - pos( vU - vec2( 0., e.y ) );
      vec3 n = normalize( cross( abs( r.z ) < abs( l.z ) ? r : l, abs( t.z ) < abs( b.z ) ? t : b ) ); float a0 = 6.2832 * ign( vU / e ), o = 0.;
      for ( int i = 0; i < 12; i ++ ) { float k = ( float( i ) + .5 ) / 12., a = a0 + float( i ) * 2.39996, R = mix( .25, 2.6, k * k ); vec2 q = vU + vec2( cos( a ), sin( a ) ) * R / ( uP.xy * 2. * - c.z );
        vec3 v = pos( q ) - c; float d = dot( v, v ); o += max( 0., dot( v, n ) - .05 - .002 * - c.z ) / ( sqrt( d ) + .05 ) * smoothstep( 9., 1., d ); }
      gl_FragColor = vec4( vec3( clamp( 1. - o / 12. * 1.9, 0., 1. ) ), 1. ); }`);
    this.mSoft = mk(`void main() { vec4 s = vec4( 0. ); for ( int i = 0; i < 22; i ++ ) { float k = sqrt( ( float( i ) + .5 ) / 22. ), a = float( i ) * 2.39996; vec2 q = vU + vec2( cos( a ), sin( a ) ) * k * uPx.y * vec2( uPx.x / uPx.y, 1. ) * uK; float w = far( dep( q ) ) + .003; vec3 c = min( texture2D( tC, q ).rgb, vec3( 6. ) ); w *= 1. + dot( c, vec3( .2 ) ); s += vec4( c, 1. ) * w; } gl_FragColor = vec4( s.rgb / s.a, 1. ); }`);
    this.mBright = mk(`void main() { vec3 s = vec3( 0. ); vec2 e = uPx * 1.; for ( int x = 0; x < 2; x ++ ) for ( int y = 0; y < 2; y ++ ) { vec3 c = min( texture2D( tI, vU + ( vec2( x, y ) - .5 ) * e * 2. ).rgb, vec3( 5. ) ); float L = max( c.r, max( c.g, c.b ) ); s += c * smoothstep( .95, 2.1, L ); } gl_FragColor = vec4( s * .25, 1. ); }`);
    this.mBlur = mk(`void main() { vec3 s = texture2D( tI, vU ).rgb * .227; s += ( texture2D( tI, vU + uDir * 1.3846 ).rgb + texture2D( tI, vU - uDir * 1.3846 ).rgb ) * .3162; s += ( texture2D( tI, vU + uDir * 3.2308 ).rgb + texture2D( tI, vU - uDir * 3.2308 ).rgb ) * .0703; gl_FragColor = vec4( s, 1. ); }`);
    this.mOut = mk(`vec3 film( vec3 x ) { x *= uEx; const float a = .22; vec3 lo = x, hi = 1. - ( 1. - a ) * exp( - ( x - a ) / ( 1. - a ) * 1.02 ); return mix( lo, hi, step( a, x ) ); }
      void main() { float d = dep( vU ), s = 0., w = 0.; vec2 e = uPx * 2.;
      for ( int x = -1; x <= 2; x ++ ) for ( int y = -1; y <= 2; y ++ ) { vec2 q = vU + ( vec2( x, y ) - .5 ) * e; float k = exp( - abs( dep( q ) - d ) * 1.6 ) + .0001; s += texture2D( tA, q ).r * k; w += k; }
      vec4 m = texture2D( tC, vU ); float o = s / w, f = ( far( d ) * 2. + far( dep( vU + uPx * vec2( 1.2, .4 ) ) ) + far( dep( vU + uPx * vec2( -.4, 1.2 ) ) ) + far( dep( vU - uPx * vec2( 1.2, .4 ) ) ) + far( dep( vU - uPx * vec2( -.4, 1.2 ) ) ) ) / 6.; vec3 c = mix( m.rgb, texture2D( tS, vU ).rgb, smoothstep( .0, .7, f ) );
      c *= mix( vec3( 1. ), mix( vec3( .50, .30, .34 ), vec3( 1. ), o ), mix( .35, 1., smoothstep( .45, .9, m.a ) ) );
      c += ( texture2D( b0, vU ).rgb * .34 + texture2D( b1, vU ).rgb * .32 + texture2D( b2, vU ).rgb * .30 + texture2D( b3, vU ).rgb * .26 ) * uBloom;
      c = film( c * uWarm ); float L = dot( c, vec3( .3, .59, .11 ) ); c = max( vec3( 0. ), mix( vec3( L ), c, uSat ) ); vec2 v = vU - .5; c *= 1. - .20 * smoothstep( .16, .62, dot( v, v ) * 1.3 );
      c = mix( c * 12.92, 1.055 * pow( max( c, vec3( 1e-5 ) ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, c ) ); c = mix( c, c * c * ( 3. - 2. * c ), .16 ); c += ( ign( gl_FragCoord.xy + uT ) - .5 ) / 255. * 1.6; gl_FragColor = vec4( c, 1. ); }`);
  }
  pass(R, m, rt) { this.quad.material = m; R.setRenderTarget(rt); R.render(this.sc, this.cam); }
  /* focus = ピントの合う距離、blur = ぼけの強さ（0でなし） */
  render(R, scene, cam, focus = 50, blur = 1, from = 6, o = {}) {
    const q = this.size, w0 = q.x, h0 = q.y; R.getDrawingBufferSize(q); if (q.x !== w0 || q.y !== h0) { this.main.setSize(q.x, q.y); const h = n => [Math.max(2, Math.round(q.x / n)), Math.max(2, Math.round(q.y / n))]; this.ao.setSize(...h(2)); this.soft.setSize(...h(2)); this.b.forEach((p, i) => p.forEach(x => x.setSize(...h(4 << i)))); this.u.uPx.value.set(1 / q.x, 1 / q.y); }
    const e = cam.projectionMatrix.elements, u = this.u; u.uNF.value.set(cam.near, cam.far); u.uP.value.set(1 / e[0], 1 / e[5], e[8], e[9]); u.uF.value.set(focus + from, focus + from * 1.6 + 17.4 + (o.deep || 0), blur ? 1 : 0); u.uK.value = q.y * .0075 * blur; u.uEx.value = o.ex || 1; u.uBloom.value = o.bloom ?? .5; u.uWarm.value.set(...(o.warm || [1, 1, 1])); u.uSat.value = o.sat || 1.08; u.uT.value = (u.uT.value + 5.588) % 64; const lite = !!o.lite;
    R.setRenderTarget(this.main); R.clear(); R.render(scene, cam); const nu = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
    this.pass(R, this.mAO, this.ao); if (blur) this.pass(R, this.mSoft, this.soft);
    let src = this.main.texture; this.b.forEach((p, i) => { const W = p[0].width, H = p[0].height; u.tI.value = src; if (i) { u.uDir.value.set(.5 / W, 0); this.pass(R, this.mBlur, p[0]); } else this.pass(R, this.mBright, p[0]); u.tI.value = p[0].texture; u.uDir.value.set(1 / W, 0); this.pass(R, this.mBlur, p[1]); u.tI.value = p[1].texture; u.uDir.value.set(0, 1 / H); this.pass(R, this.mBlur, p[0]); src = p[0].texture; });
    this.pass(R, this.mOut, null); R.shadowMap.needsUpdate = nu;
    if (!this.tested) { this.tested = true; const g = R.getContext(), p = new Uint8Array(4 * 9); let sum = 0; g.readPixels(q.x >> 1, q.y >> 1, 3, 3, g.RGBA, g.UNSIGNED_BYTE, p); for (let i = 0; i < 36; i++) if (i % 4 < 3) sum += p[i]; if (g.getError() || !sum) { this.ok = false; R.setRenderTarget(null); R.render(scene, cam); } }   // うまく描けない端末では、使わない
  }
}

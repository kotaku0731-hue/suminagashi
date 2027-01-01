/* ==========================================================
   へや：光を計算して焼き付けた部屋を読みこんで出す
   r-名前.js（形と点ごとの光）、r-名前-l.webp（床や壁の光）、r-名前-e.webp（うつりこみ）は、Blender（Cycles）で作ったもの
   ========================================================== */
const HEYA = { data: {}, tex: new Map(), blob: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new T.Vector4(0, -99, 0, 1)) }, sh: { value: null }, shM: { value: new T.Matrix4() }, shK: { value: 0 }, shD: { value: V(0, 1, 0) }, tint: { value: new T.Color(1, 1, 1) }, see: { value: new T.Vector4() }, ref: { value: null }, refM: { value: new T.Matrix4() }, refK: { value: 0 }, time: { value: 0 }, relD: { value: V(-.36, .76, .54) }, px: { value: 900 } };
const un8 = (u, o, n, st, K) => { const a = new K(n * st); for (let s = 0; s < st; s++) { let v = 0, k = o + s * n; for (let i = s; i < a.length; i += st) { v = v + u[k++] & 255; a[i] = v; } } return a; };
const un16 = (u, o, n, st) => { const N = n * st, a = new Uint16Array(N); for (let s = 0; s < st; s++) { let v = 0, k = o + s * n; for (let i = s; i < N; i += st) { const z = u[k] | u[k + N] << 8; k++; v = v + (z >>> 1 ^ -(z & 1)) & 65535; a[i] = v; } } return a; };
/* 圧縮をほどく。新しい端末は組みこみの機能で、古い端末は自前で */
const inflate = src => {
  let pos = 0, bit = 0, cnt = 0, out = new Uint8Array(src.length * 5), n = 0; const need = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out); out = o; } };
  const bits = k => { while (cnt < k) { bit |= src[pos++] << cnt; cnt += 8; } const v = bit & (1 << k) - 1; bit >>>= k; cnt -= k; return v; };
  const tree = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); L.forEach(l => { c[l]++; }); c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i; }); return [c, s]; };
  const sym = ([c, s]) => { let code = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { if (!cnt) { bit = src[pos++]; cnt = 8; } code |= bit & 1; bit >>>= 1; cnt--; const k = c[l]; if (code - k < first) return s[i + code - first]; i += k; first = first + k << 1; code <<= 1; } throw new Error('inflate'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const fl = tree(Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), fd = tree(Array(30).fill(5));
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2); let lt = fl, dt = fd;
    if (type === 0) { bit = cnt = 0; const k = src[pos] | src[pos + 1] << 8; pos += 4; need(k); out.set(src.subarray(pos, pos + k), n); n += k; pos += k; continue; }
    if (type === 2) { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, L = Array(19).fill(0); for (let i = 0; i < nc; i++) L[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3); const h = tree(L), A = []; while (A.length < nl + nd) { const s = sym(h); if (s < 16) A.push(s); else { const v = s === 16 ? A[A.length - 1] : 0; let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) A.push(v); } } lt = tree(A.slice(0, nl)); dt = tree(A.slice(nl)); }
    for (;;) { const s = sym(lt); if (s < 256) { need(1); out[n++] = s; } else if (s === 256) break; else { const l = LB[s - 257] + bits(LX[s - 257]), d = sym(dt), q = DB[d] + bits(DX[d]); need(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - q]; } }
  }
  return out.subarray(0, n);
};
const unzip = async s => { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch { return inflate(b); } };
const script = f => new Promise((y, n) => { const s = document.createElement('script'); s.src = f + (self.VER || ''); s.onload = () => { s.remove(); y(); }; s.onerror = () => { s.remove(); n(new Error(f)); }; document.body.append(s); });
const picture = f => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = () => n(new Error(f)); i.src = f + (self.VER || ''); });
const HKS = { damask: 3, brick: 3.4, star: 2.2, wood: 1.5, pile: 1.1, weave: .8, velvet: 1.6, cobble: 3.2, stone: 1.6, bark: 3, grass: 1.4, snow: 1.6, rug: 1.2 };   // でこぼこの強さ（なければ金の飾り）
const relief = f => { f = f.replace('rugc', 'rugb'); const k = 'h-' + f; if (!HEYA.tex.has(k)) { const t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; HEYA.tex.set(k, t); t.ready = picture('h-' + f.replace(/\.\w+$/, '.webp')).then(i => { t.image = i; t.needsUpdate = true; }); } return HEYA.tex.get(k); };
const tile = f => { if (!HEYA.tex.has(f)) { const t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; HEYA.tex.set(f, t); t.ready = picture('t-' + f.replace(/\.\w+$/, '.webp')).then(i => { t.image = i; t.needsUpdate = true; }); } return HEYA.tex.get(f); };
/* 部屋の素材：色×焼いた光に、金やみがいた物のうつりこみ、布の毛羽、影を足す */
const ROOMV = `#include <common>
  attribute vec4 aN; attribute vec4 aC; varying vec3 vW, vN, vSh; varying vec4 vC; varying float vS;
  #ifdef HAS_LM
    attribute vec2 aL; varying vec2 vL;
  #endif
  #if defined( HAS_MAP ) || defined( KESSHO ) || defined( YURA )
    attribute vec2 aU; varying vec2 vU; uniform float uUv;
  #endif
  #ifdef HAS_REF
    uniform mat4 mRef; varying vec4 vRef;
  #endif
  uniform mat4 mSh; uniform vec2 uBnd;
  #ifdef YURA
    uniform float uTime;
  #endif
  #ifdef FUR
    attribute float aShell; varying float vH; varying vec3 vB; uniform float uSc, uLen;
  #endif
  void main() { vec4 w = modelMatrix * vec4( position, 1. );
  #ifdef YURA   // わかめ・いそぎんちゃく：水の中で ゆらゆら
    { vec2 y_ = aU * uUv; float a_ = y_.x * 6.2832, k_ = pow( y_.y, 1.5 ) * 2.3; w.x += k_ * ( sin( uTime * 1.15 + a_ + y_.y * 2.6 ) + .35 * sin( uTime * 2.3 + a_ * 2. + y_.y * 5. ) ); w.z += k_ * .7 * sin( uTime * .95 + a_ * 1.7 + y_.y * 2.1 ); }
  #endif
  #ifdef FUR
    vH = aShell; vB = position * uSc; { vec3 n_ = normalize( mat3( modelMatrix ) * aN.xyz ); float ln_ = uLen * clamp( ( aC.a * 255. - 118. ) * .5, 0., 1. ); w.xyz += n_ * ln_ * aShell * ( 1. - .28 * aShell ); 
  #ifndef HAPPA
    w.y -= ln_ * aShell * aShell * .38;
  #endif
    }
  #endif
    vW = w.xyz; vN = mat3( modelMatrix ) * aN.xyz; vS = aN.w; vC = aC; vSh = ( mSh * w ).xyz;
  #ifdef HAS_LM
    vL = aL;
  #endif
  #if defined( HAS_MAP ) || defined( KESSHO ) || defined( YURA )
    vU = aU * uUv;
  #endif
  #ifdef HAS_REF
    vRef = mRef * w;
  #endif
    vec4 mv = viewMatrix * w; if ( uBnd.x > 0. ) { float b = - mv.z - uBnd.y; w.y -= uBnd.x * b * b; mv = viewMatrix * w; } gl_Position = projectionMatrix * mv; }`;
const ROOMF = `#include <common>
  #include <packing>
  varying vec3 vW, vN, vSh; varying vec4 vC; varying float vS; uniform sampler2D tEnv; uniform highp sampler2DShadow tSh; uniform float uShK, uGlow, uAlpha, uGd; uniform vec3 uShD, uTint; uniform vec4 uBlob[ 8 ], uSee;
  #if defined( GLITTER ) || defined( WATER ) || defined( FALL ) || defined( KESSHO )
    uniform float uTime;
  #endif
  #ifdef UMI   // 海の中：水面から ゆれておちる光の あみと、遠くほど 青く かすむ水
    uniform float uTime2;
    float ami( vec2 p ) { float t = uTime2 * .42; vec2 a = p * .105, b = mat2( .80, .60, -.60, .80 ) * p * .088 + 3.1; float r1 = abs( sin( a.x + 1.5 * sin( a.y * .9 + t ) + .8 * sin( a.x * .7 - t * .8 + 2. ) ) ), r2 = abs( sin( b.y + 1.4 * sin( b.x * 1.1 - t * 1.1 ) + .7 * sin( b.y * .8 + t * .6 ) ) ), r3 = abs( sin( ( a.x + b.y ) * .8 + 1.3 * sin( b.x * .8 + t * .9 ) ) ); return pow( 1. - min( r1, r2 ), 6. ) * .8 + pow( 1. - min( r2, r3 ), 7. ) * .5; }
    vec3 umi( vec3 o, vec3 N ) { float d = length( cameraPosition - vW ), up = smoothstep( -.25, .85, N.y ); o += o * vec3( .62, .92, .90 ) * ami( vW.xz + vW.y * vec2( .35, .22 ) ) * up * smoothstep( 190., 50., d ) * 1.15; float f = 1. - exp( - max( 0., d - 62. ) * .0036 ); vec3 w = mix( vec3( .10, .47, .70 ), vec3( .34, .80, .92 ), smoothstep( -6., 74., vW.y ) ); return mix( o, w, f * .92 ); }
  #endif
  #ifdef KESSHO   // 水晶：中で光が はねかえって、面ごとに 明るさがかわる
    varying vec2 vU; uniform float uPika;
    float kEnv( vec3 d ) { return .34 + .62 * smoothstep( -.5, 1., d.y ) + 2.4 * smoothstep( .84, .96, dot( d, vec3( -.40, .67, .62 ) ) ) + 1.7 * smoothstep( .88, .97, dot( d, vec3( .72, .37, .59 ) ) ) + 1.5 * smoothstep( .90, .98, dot( d, vec3( -.62, -.10, .78 ) ) ) + 1.7 * smoothstep( .88, .97, dot( d, vec3( -.84, .11, -.53 ) ) ) + 1.5 * smoothstep( .88, .97, dot( d, vec3( .29, .60, -.74 ) ) ) + 1.3 * smoothstep( .90, .98, dot( d, vec3( .60, -.45, -.66 ) ) ); }
  #endif
  #ifdef WATER
    uniform vec4 uIke; vec2 nami( vec2 p ) { return vec2( sin( p.x * .52 + p.y * .23 + uTime * 1.1 ) + .6 * sin( p.y * .91 - uTime * 1.5 + p.x * .3 ), sin( p.y * .47 - p.x * .19 + uTime * .9 ) + .6 * sin( p.x * .83 + uTime * 1.3 - p.y * .25 ) ); }   // ゆらゆら
  #endif
  #ifdef HAS_LM
    varying vec2 vL; uniform sampler2D tLM;
  #endif
  #ifdef HAS_MAP
    varying vec2 vU; uniform sampler2D tMap; uniform vec3 uCol;
  #endif
  #ifdef HAS_REF
    uniform sampler2D tRef; uniform float uRefK; varying vec4 vRef;
  #endif
  #ifdef HAS_H
    uniform sampler2D tH; uniform vec3 uHk, uRelD;
  #endif
  #ifdef FUR
    varying float vH; varying vec3 vB; uniform highp sampler3D uFur; uniform float uDen;
  #endif
  vec3 dec( vec3 c ) { return c * c * 3.; }
  vec3 envS( vec3 d, float r ) { vec3 c = textureLod( tEnv, vec2( .5 + atan( d.x, - d.z ) * .1591549, .5 + asin( clamp( d.y, -1., 1. ) ) * .3183099 ), r * 6.5 ).rgb; return c * c * 12.; }
  float shade( vec3 N ) { vec3 p = vSh; if ( uShK <= 0. || p.x < .01 || p.x > .99 || p.y < .01 || p.y > .99 || p.z > 1. ) return 0.; float f = smoothstep( .02, .3, dot( N, uShD ) ); if ( f <= 0. ) return 0.; float s = 0.;   // ざらざらを使わず、きまった16か所で なめらかに（歩いても ちらつかない）
    for ( int i = 0; i < 5; i ++ ) { float a = float( i ) * 1.5708 + .4; s += 1. - texture( tSh, vec3( p.xy + ( i == 4 ? vec2( 0. ) : vec2( cos( a ), sin( a ) ) * .0108 ), p.z - .004 ) ); } if ( s < .002 ) return 0.; if ( s > 4.998 ) s = 16.; else { s = 0.;   // まわりが ぜんぶ 日なたか日かげなら、5か所だけで決める（軽い）
    for ( int i = 0; i < 16; i ++ ) { float a = float( i ) * 2.39996, r = sqrt( ( float( i ) + .5 ) / 16. ) * .0115; s += 1. - texture( tSh, vec3( p.xy + vec2( cos( a ), sin( a ) ) * r, p.z - .004 ) ); } }
    vec2 e = min( p.xy, 1. - p.xy ); return s * .0625 * f * uShK * smoothstep( 0., .08, min( e.x, e.y ) ); }
  void main() {
    /* お姫さまの手前にかぶさる物は、すける（vS がマイナスの物＝街灯は、根もとから） */
    if ( uSee.w > 0. ) { vec2 sa = cameraPosition.xz, ab = uSee.xz - sa; float L = length( ab ), t = dot( vW.xz - sa, ab ) / ( L * L ), left = ( 1. - t ) * L, d = length( vW.xz - sa - ab * t ), kn = 0.;
      #ifndef GLITTER   // カメラのすぐ前を よこぎる柱や木は、はじめから すかす（歩くたびに 画面が さえぎられて ちらつかないように）
        kn = smoothstep( .57, .49, t ) * smoothstep( 27., 20., d ) * smoothstep( 0., .8, vW.y - uSee.y - ( normalize( vN ).y > .8 ? 3.4 : 2.4 ) );   // 床と 低い台の上は のこす
      #endif
      if ( t > .02 && left > ( vS < -.2 ? 2.4 : 14. ) ) {
      float r = 4.7 * t + .7, hi = mix( cameraPosition.y, uSee.y + 20., t ), lo = vS < -.2 ? uSee.y + .2 : max( uSee.y + .6, mix( cameraPosition.y, uSee.y + 1.5, t ) );
      float k = ( 1. - smoothstep( r * .85, r * 1.2, d ) ) * smoothstep( 14., 17., left ) * smoothstep( lo, lo + 1.2, vW.y ) * smoothstep( hi + 6., hi + 2., vW.y ); if ( vS < -.2 ) k = ( 1. - smoothstep( r * 1.3, r * 1.7, length( vW.xz - sa - ab * t ) ) ) * smoothstep( 2.4, 4.4, left ) * smoothstep( .9, 1.3, vW.y - uSee.y ); kn = max( kn, k ); }
      if ( kn > fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( .06711056, .00583715 ) ) ) ) * .98 + .01 ) discard; }
    if ( vS < -.2 && ! gl_FrontFacing ) { gl_FragColor = vec4( vec3( .62, .44, .20 ) * uTint, .4 ); return; }   // 切り口の中は、金色でうめる
    float sh_ = vS < -.9 ? 1. : max( vS, 0. );
    vec3 N = normalize( vN ), E = normalize( cameraPosition - vW ); if ( dot( N, E ) < 0. && ! gl_FrontFacing ) N = - N;
  #ifdef FUR
    vec2 fs_ = texture( uFur, vB * uDen, -.7 ).rg; float fa_ = 1.; { float w_ = fwidth( fs_.r ) * .7 + .02; fa_ = smoothstep( - w_, w_, fs_.r - vH * .92 ) * smoothstep( .02, .34, abs( dot( N, E ) ) + .22 * ( 1. - vH ) ); if ( fa_ < .04 ) discard; }
  #endif
    float a = vC.a * 255.; bool metal = a > 127.5; float ro = ( metal ? a - 128. : a ) / 127.;
  #ifdef KESSHO
    { vec3 b_ = dec( vC.rgb ); float lu = max( b_.r, max( b_.g, b_.b ) ), id = vU.x * 6.2832, tt = vU.y, q = saturate( dot( N, E ) ); vec3 hu = b_ / max( lu, .001 ), d = refract( - E, N, .66 ), ac = vec3( 0. ), th = vec3( 1. ), de = pow( hu, vec3( 1.55 ) ), pa = mix( hu, vec3( 1. ), .22 ); float lit = sh_ > .99 ? .62 + .30 * lu : .30 + .85 * lu;
      for ( int i = 0; i < 3; i ++ ) { float a = id * 5. + float( i ) * 2.3 + floor( vW.y * .35 + id * 3. ) * .9; vec3 m = normalize( vec3( sin( a ), .42 * cos( a * 1.7 ), cos( a ) ) ); if ( dot( d, m ) > 0. ) m = - m; ac += th * kEnv( normalize( d + vec3( .05, .02, 0. ) * float( i ) ) ); th *= mix( de, vec3( .75 ), .18 ) * .62; d = reflect( d, m ); }
      vec3 o = ac * mix( de, pa, smoothstep( .0, 1., tt ) ) * lit * ( .74 + .30 * smoothstep( .35, 0., tt ) + .30 * smoothstep( .70, 1., tt ) ); vec3 Rl = reflect( - E, N ); float fr_ = .05 + .95 * pow( 1. - q, 4.5 ); o += ( envS( Rl, .06 ) * .55 + .35 * max( 0., kEnv( Rl ) - .8 ) ) * fr_ * 1.5 + .16 * max( 0., kEnv( Rl ) - 1. );
      vec3 gc = vW * 1.35, gi = floor( gc ); float gh = fract( sin( dot( gi, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 ); o += vec3( 1.9 ) * step( .90, gh ) * pow( .5 + .5 * sin( gh * 913. + uTime * ( .9 + gh ) ), 16. ) * smoothstep( .34, .0, length( fract( gc ) - .5 ) );
      o *= 1. + uPika * .9; o += hu * uPika * .45; gl_FragColor = vec4( o * uTint, .4 );
    #include <colorspace_fragment>
      return; }
  #endif
    if ( sh_ > .99 ) { float q = saturate( dot( N, E ) ); vec3 g = dec( vC.rgb ) * uGlow; g *= mix( vec3( .62, .46, .40 ), vec3( .92 ), smoothstep( .05, .95, q ) );
  #ifdef UMI
    g = umi( g, N );
  #endif
    gl_FragColor = vec4( g, .4 ); return; }   // 光る物にも まるみを
    float gm = 0., rl = 1.;
  #ifdef HAS_H   // 浮き彫り：高さの絵から、面の向きを細かく変える
    { vec3 hs = texture2D( tH, vU ).rgb;
    #ifdef CUT
      if ( hs.b < .5 ) discard;
    #endif
    #ifdef GOLDM
      gm = smoothstep( .3, .7, hs.b );
    #endif
      float he = uHk.x; vec2 hd = vec2( texture2D( tH, vU + vec2( he, 0. ) ).g - texture2D( tH, vU - vec2( he, 0. ) ).g, texture2D( tH, vU + vec2( 0., he ) ).g - texture2D( tH, vU - vec2( 0., he ) ).g );
      vec3 p1 = dFdx( vW ), p2 = dFdy( vW ); vec2 q1 = dFdx( vU ), q2 = dFdy( vU ); vec3 a2 = cross( p2, N ), a1 = cross( N, p1 ), Tt = a2 * q1.x + a1 * q2.x, Bb = a2 * q1.y + a1 * q2.y; float mm = inversesqrt( max( dot( Tt, Tt ), dot( Bb, Bb ) ) + 1e-14 ), fp = max( dot( q1, q1 ), dot( q2, q2 ) ) / ( he * he );
      vec3 N1 = normalize( N - ( Tt * hd.x + Bb * hd.y ) * mm * uHk.y * smoothstep( 26., 2.5, fp ) ); rl = clamp( 1. + dot( N1 - N, uRelD ) * uHk.z, .5, 1.55 ); N = N1; }
  #endif
    vec3 irr, c;
  #ifdef HAS_LM
    irr = dec( texture2D( tLM, vL ).rgb ); { float m_ = max( irr.r, max( irr.g, irr.b ) ); irr *= ( min( m_, 1.35 ) + max( m_ - 1.35, 0. ) * .42 ) / max( m_, 1e-3 ); } c = dec( vC.rgb );
    #ifdef WATER
      { vec2 wq = vU + nami( vW.xz ) * .009, dq = ( vW.xz - uIke.xy ) / uIke.zw; float w1 = texture2D( tMap, wq + uTime * vec2( .006, .004 ) ).r, w2 = texture2D( tMap, wq.yx * .81 - uTime * vec2( .005, .007 ) ).r, aq = atan( dq.x, dq.y ); dq /= vec2( 1. + .07 * sin( aq * 3. + .5 ), 1. + .06 * sin( aq * 2. ) ); float eq = length( dq ), net = smoothstep( .46, .95, .35 * max( w1, w2 ) + .65 * min( w1, w2 ) );
        c = mix( vec3( .13, .56, .80 ), vec3( .40, .85, .84 ), smoothstep( .30, .98, eq ) ) + vec3( .30, .32, .30 ) * net; c = mix( c, vec3( .95, .98, .98 ), .75 * smoothstep( .940, .972, eq + .010 * sin( aq * 34. + uTime * 1.1 ) + .006 * sin( aq * 61. - uTime * 1.7 ) ) ); }   // 池：まん中は深い青、岸は あわい水色、ふちに白い波
    #elif defined( HAS_MAP )
      c *= texture2D( tMap, vU ).rgb;
    #endif
    #ifdef HIKARU   // ひかる みずうみ：水そのものが ほんのり光る。物の影は うすく
      irr = mix( irr, vec3( .52, .90, 1.02 ), .84 );
    #endif
    c *= irr;
  #else
    irr = dec( vC.rgb ); c = irr;
    #ifdef HAS_MAP
      c *= texture2D( tMap, vU ).rgb * uCol;
    #endif
  #endif
  #ifdef FUR
  #ifdef HAPPA
    c *= mix( vec3( .42, .50, .42 ), mix( vec3( 1.05, 1.08, .92 ), vec3( 1.55, 1.42, .95 ), fs_.g ), vH ); ro = .8;
  #else
    c *= mix( .74, 1.10, vH ) * ( .92 + .16 * fs_.g ); ro = .95;
  #endif
  #endif
    c *= uTint * rl; float up = smoothstep( .3, .8, N.y ), k = 1.; if ( up > 0. ) for ( int i = 0; i < 8; i ++ ) { vec3 d = vW - uBlob[ i ].xyz; float q = length( d.xz ) / uBlob[ i ].w; k *= 1. - .62 * up * exp( - q * q * 2.2 ) * smoothstep( 1.6, 0., abs( d.y ) ); }
    float L = dot( irr, vec3( .3, .55, .15 ) ), sh = shade( N ); c *= k * mix( vec3( 1. ), vec3( .50, .42, .50 ), sh * smoothstep( .05, .5, L ) );
    float nv = saturate( dot( N, E ) ), fr = pow( 1. - nv, 5. ); vec3 R = reflect( - E, N ), en = envS( R, ro ) * uTint, o; float occ = smoothstep( .0, .55, L ) * k;
    if ( metal ) { float mx = max( c.r, max( c.g, c.b ) ); float gd = mx < .004 ? 1. : uGd >= .5 ? smoothstep( 1.4, 1., c.b / max( c.g, .001 ) ) : smoothstep( 1., .7, c.b / max( c.g, .001 ) ); c = mix( c / max( mx, .001 ), vec3( 1., .74, .36 ), gd * mix( uGd >= .5 ? .82 : .4, 1., smoothstep( .03, .004, mx ) ) ) * max( mx, .17 ); }   // 影の中の金も まっ黒にしない
    if ( metal ) { o = c * ( uGd + en * 1.05 ) + en * fr * .25 * occ; float st = R.y * .5 + .5 + .16 * sin( R.x * 3.2 + R.z * 1.7 ), gh_ = smoothstep( 1.25, 1.9, c.r / max( c.b, .001 ) ); vec3 sg = mix( vec3( .40, .19, .06 ), vec3( 1.22, .90, .44 ), smoothstep( .22, .74, st ) ) + vec3( .9, .78, .5 ) * smoothstep( .80, .97, st ); o = mix( o, sg * ( .16 + 1.02 * max( c.r, max( c.g, c.b ) ) ), ( uGd >= .5 ? .62 : .30 ) * gh_ ); 
      #ifdef KOGANE   // どうくつ：まわりの むらさきに まけない、こい金色
        vec3 ko = mix( vec3( .46, .17, .02 ), vec3( 1.02, .60, .11 ), smoothstep( .18, .74, st ) ); ko = mix( ko, vec3( 1.30, 1.06, .58 ), smoothstep( .80, .97, st ) ); o = mix( o, ko * ( .34 + .62 * min( 1.1, max( c.r, max( c.g, c.b ) ) ) ) + en * fr * .2, gh_ * .92 );
      #endif
    }   // 金：向きで 明るさがはっきり変わる
    else { float F = ( .035 + .75 * fr * ( 1. - ro ) * ( 1. - ro ) ) * ( 1. - ro * .75 ); o = c * ( 1. - F ) + en * F * occ * 1.6; o += c * sh_ * 1.27 * ( pow( 1. - nv, 2.4 ) * .85 - .06 ); }
  #ifdef GOLDM
    { vec3 gc = vec3( .98, .66, .28 ) * max( dot( irr * uTint, vec3( .3, .55, .15 ) ) * k * rl, .12 + ( uGd - .30 ) * .9 ), ge = envS( R, .30 ) * uTint; o = mix( o, gc * ( uGd + ge * 1.15 ), gm ); }
  #endif
  #ifdef HAS_REF
    if ( uRefK < 0. ) o = c * 1.04;   // 姿見の中の床：明るい外が うつりこんで 白くとばないように
    else { vec2 rp = vRef.xy / vRef.w;
      #ifdef WATER
        rp += nami( vW.xz * 1.6 ) * vec2( .0030, .0055 );
      #endif
      vec3 rf = textureLod( tRef, rp, ro * 9. + .6 ).rgb * .7 + textureLod( tRef, rp, ro * 9. + 2.2 ).rgb * .3; o = mix( o, rf, uRefK * ( .10 + .62 * pow( 1. - nv, 3. ) ) * ( 1. - .5 * sh ) ); }
  #endif
  #ifdef GLITTER
    { vec2 g0 = vW.xz * 5.5, gi = floor( g0 ); float gh = fract( sin( dot( gi, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), gt = step( .965, gh ) * pow( .5 + .5 * sin( gh * 913. + uTime * 1.1 + dot( E, vec3( 6., 3., 4. ) ) ), 10. ); o += vec3( 1.5, 1.45, 1.7 ) * gt * smoothstep( .30, .0, length( fract( g0 ) - .5 ) ) * smoothstep( 130., 40., length( cameraPosition - vW ) ) * ( 1. - sh * .7 ); }   // 雪のきらめき
  #endif
  #ifdef FUR
    gl_FragColor = vec4( o + c * .30 * pow( 1. - nv, 2.2 ), fa_ );
  #else
  #ifdef FALL
    #ifdef OOTAKI   // どうくつの大きな滝：太い すじと、下の あわ
    { float q = vW.x * .62 + vW.z * .2, s1 = .5 + .5 * sin( q * 5.3 + 1.3 * sin( vW.y * .22 + uTime * 2.1 + q ) ), s2 = .5 + .5 * sin( q * 13. + 2. * sin( vW.y * .35 + uTime * 3.3 ) ), f1 = .5 + .5 * sin( vW.y * .55 + uTime * 6.5 + q * 2.1 + 2. * s1 ), f2 = .5 + .5 * sin( vW.y * 1.6 + uTime * 10. + q * 6. ), aw = smoothstep( 6., .5, vW.y ); vec3 w_ = mix( vec3( .42, .80, .98 ), vec3( .95, 1., 1.06 ), clamp( .35 * s1 + .35 * f1 * s2 + .25 * f2 * s2 + aw * .8, 0., 1. ) ); gl_FragColor = vec4( w_ * uTint * ( .86 + .22 * f1 ), clamp( .62 + .30 * s1 * f1 + .2 * s2 + aw * .3, .5, .97 ) );
    #include <colorspace_fragment>
      return; }
    #endif
    { float q = vW.x * 1.9 + vW.z * 2.3, s1 = .5 + .5 * sin( q * 5.3 + 1.3 * sin( vW.y * .55 + uTime * 3.1 + q ) ), s2 = .5 + .5 * sin( q * 11. + 2. * sin( vW.y * .9 + uTime * 5.3 ) ), f1 = .5 + .5 * sin( vW.y * 1.3 + uTime * 8.5 + q * 2.1 + 2. * s1 ); gl_FragColor = vec4( o * ( .94 + .30 * f1 * s1 ), clamp( .26 + .55 * s1 * f1 + .38 * s2 * s2 * s2, .2, .95 ) ); return; }   // 流れおちる水のすじ
  #endif
  #ifdef UMI
    o = umi( o, N );
  #endif
    gl_FragColor = vec4( o, uAlpha < 1. ? uAlpha : .4 );
  #endif
    #include <colorspace_fragment>
  }`;
const roomMat = (u, d, o = {}) => new T.ShaderMaterial({ uniforms: u, defines: d, vertexShader: ROOMV, fragmentShader: ROOMF, side: T.DoubleSide, toneMapped: false, ...o });
/* 毛の層の順番：少ない枚数でも、根もとから先まで まんべんなく見えるように並べる。遠い時・床のうつりこみでは枚数をへらす */
const furOrder = n => { const o = [0], L = Array.from({ length: n - 1 }, (_, i) => i + 1); let k = L.length >> 1; while (L.length) { o.push(L.splice(k, 1)[0]); k = Math.floor(L.length * ((o.length * .618034) % 1)); } return new Float32Array(o.map(i => i / (n - 1))); };
const furLod = (x, n, k = 34) => { x.onBeforeRender = (r, s, c) => { const e = x.matrixWorld.elements, p = c.matrixWorld.elements, d = Math.hypot(e[12] - p[12], e[13] - p[13], e[14] - p[14]); x.geometry.instanceCount = c === HEYA.low ? 2 : Math.max(4, Math.min(n, Math.round(n * k / d))); }; return x; };
/* ぬいぐるみなど、けばだつ物を ふわふわの毛でおおう */
const fluff = (x, p, base, ha = false) => {
  const g = x.geometry, C = g.attributes.aC.array, N = g.attributes.aN.array, I = g.index.array, J = [], ok = i => C[i * 4 + 3] >= 118 && C[i * 4 + 3] < 128 && N[i * 4 + 3] >= 58 && (N[i * 4 + 3] > 92 && N[i * 4 + 3] < 98) === ha && C[i * 4] + C[i * 4 + 1] + C[i * 4 + 2] > lo; let lo = 0, sm = 0, sn = 0; for (let i = 0; i < I.length; i += 3) if (ok(I[i])) { sm += C[I[i] * 4] + C[I[i] * 4 + 1] + C[I[i] * 4 + 2]; sn++; } lo = ha || !sn ? 0 : sm / sn * .62; for (let i = 0; i < I.length; i += 3) if (ok(I[i]) && ok(I[i + 1]) && ok(I[i + 2])) J.push(I[i], I[i + 1], I[i + 2]); if (J.length < (ha ? 90 : 600)) return null;
  const n = ha || J.length > 24000 ? 6 : 8, q = new T.InstancedBufferGeometry(), a = furOrder(n + 1).slice(1); q.setIndex(new T.BufferAttribute(new Uint16Array(J), 1)); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setAttribute('aShell', new T.InstancedBufferAttribute(a, 1)); q.instanceCount = n; q.boundingBox = g.boundingBox; q.boundingSphere = g.boundingSphere;
  const m = roomMat({ ...base, uFur: { value: furTex() }, uDen: { value: ha ? .15 : .55 }, uLen: { value: ha ? .62 : .24 }, uSc: { value: p.sc } }, ha ? { FUR: '', HAPPA: '' } : { FUR: '' }, { side: T.FrontSide, alphaToCoverage: true }), y = new T.Mesh(q, m); y.position.copy(x.position); y.scale.copy(x.scale); y.raycast = () => {}; y.userData.fur = J.length / 3; y.onBeforeRender = (r, s, c) => { const p = c.matrixWorld.elements, b = q.boundingSphere.center, d = Math.hypot(b.x * p_[0] + p_[1] - p[12], b.y * p_[0] + p_[2] - p[13], b.z * p_[0] + p_[3] - p[14]); q.instanceCount = c === HEYA.low ? 0 : Math.max(3, Math.min(n, Math.round(n * (ha ? 62 : 44) / d))); }; const p_ = [p.sc, ...p.lo]; return y;
};
const mapTex = (i, lin) => { const t = new T.Texture(i); t.minFilter = lin ? T.LinearFilter : T.LinearMipmapLinearFilter; t.generateMipmaps = !lin; t.wrapS = lin ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.anisotropy = lin ? 4 : 1; t.needsUpdate = true; return t; };
/* うつりこみの絵を、お姫さまを照らす光にも使う */
function envLight(R, img, k = 1) {
  const w = 256, h = 128, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); const p = g.getImageData(0, 0, w, h).data, a = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + (x + w / 4) % w) * 4, d = (y * w + x) * 4; for (let j = 0; j < 3; j++) a[d + j] = Math.min(9, (p[s + j] / 255) ** 2 * 12 * k); a[d + 3] = 1; }
  const t = new T.DataTexture(a, w, h, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; const P = new T.PMREMGenerator(R), r = P.fromEquirectangular(t).texture; t.dispose(); P.dispose(); return r;
}
async function loadHeya(R, name) {
  const D = self.ROOMDATA = self.ROOMDATA || {}, [, li, ei] = await Promise.all([D[name] || script(`r-${name}.js`), name === 'basha' ? null : picture(`r-${name}-l.webp`).catch(() => null), picture(`r-${name}-e.webp`)]), d = D[name], u8 = await unzip(d.z); delete D[name];
  const g = G(), nodes = {}, lm = li && mapTex(li, true), en = mapTex(ei), base = { tEnv: { value: en }, tSh: HEYA.sh, mSh: HEYA.shM, uShK: HEYA.shK, uShD: HEYA.shD, uBlob: HEYA.blob, uTint: HEYA.tint, uBnd: { value: typeof BEND === "undefined" ? new T.Vector2() : BEND }, uGlow: { value: 1.6 }, uGd: { value: d.info.gd || { hoshi: .74, nemuri: .52, yuki: .5 }[name] || .30 }, uAlpha: { value: 1 }, uTime: HEYA.time, uSee: HEYA.see }, mats = {}, wait = [];
  const matOf = p => { const key = p.kind + '|' + p.mat, m = d.mats[p.mat]; if (mats[key]) return mats[key]; const u = { ...base }, f = d.info.hole ? { KOGANE: '' } : d.info.umi ? { UMI: '' } : {}; if (d.info.umi) u.uTime2 = HEYA.time; if (p.kind === 'lm') { f.HAS_LM = ''; u.tLM = { value: lm }; } if (m && m.tex) { f.HAS_MAP = ''; const t = tile(m.tex); wait.push(t.ready); u.tMap = { value: t }; u.uCol = { value: new T.Color(...m.col) }; u.uUv = { value: 1 }; if (m.h) { f.HAS_H = ''; const h = relief(m.tex), key_ = Object.keys(HKS).find(k => m.tex.startsWith(k)); wait.push(h.ready); u.tH = { value: h }; u.uHk = { value: V(1 / 1024, (key_ ? HKS[key_] : 5.5) * m.h, key_ ? 1.15 : .9) }; u.uRelD = HEYA.relD; if (m.cut) f.CUT = ''; if (m.gold) f.GOLDM = ''; } } if (p.kind === 'lm' && m && m.rough < .2 && (d.info.mirror ?? 1)) { f.HAS_REF = ''; u.tRef = HEYA.ref; u.mRef = HEYA.refM; u.uRefK = HEYA.refK; } if (p.mat === 'yuki') f.GLITTER = ''; if (p.mat === 'ks') { f.KESSHO = ''; u.uUv = { value: 1 }; u.uPika = { value: 0 }; } if (p.mat === 'yu') { f.YURA = ''; u.uUv = { value: 1 }; } if (p.mat === 'fall') { f.FALL = ''; u.uTime = HEYA.time; if (d.info.hole) f.OOTAKI = ''; } if (p.mat === 'ike' && d.info.ike) { f.WATER = ''; if (d.info.hole) f.HIKARU = ''; u.uIke = { value: new T.Vector4(...d.info.ike) }; u.uTime = HEYA.time; } const o = {}; if (m && m.glass) { u.uAlpha = { value: 1 - m.glass }; o.transparent = true; o.depthWrite = false; } return mats[key] = roomMat(u, f, o); };
  const node = n => { if (nodes[n]) return nodes[n]; const o = G(), q = d.nodes[n]; if (q) o.position.set(...q.p); o.name = n; g.add(o); return nodes[n] = o; };
  for (const p of d.prims) {
    const b = new T.BufferGeometry(), at = (k, a, s, nrm) => b.setAttribute(k, new T.BufferAttribute(a, s, nrm)); at('position', un16(u8, p.P, p.n, 3), 3); at('aN', un8(u8, p.N, p.n, 4, Int8Array), 4, true); at('aC', un8(u8, p.C, p.n, 4, Uint8Array), 4, true); b.setIndex(new T.BufferAttribute(un16(u8, p.T, p.t, 3), 1));
    let m = matOf(p); if (p.U !== undefined) { at('aU', un16(u8, p.U, p.n, 2), 2, true); if (m.uniforms.uUv.value !== p.uk) { if (m.used) { const b0 = mats[p.kind + '|' + p.mat]; m = roomMat({ ...b0.uniforms }, { ...b0.defines }, { transparent: b0.transparent, depthWrite: b0.depthWrite }); } m.uniforms.uUv = { value: p.uk }; } } if (p.L !== undefined) at('aL', un16(u8, p.L, p.n, 2), 2, true); m.used = true;
    b.computeBoundingBox(); b.computeBoundingSphere(); const x = new T.Mesh(b, m); x.position.set(...p.lo); x.scale.setScalar(p.sc); if (p.kind === 'lm') x.userData.lm = true; node(p.node).add(x); if (p.kind === 'vc' && !p.mat) [false, true].forEach(ha => { const f = fluff(x, p, base, ha); if (f) node(p.node).add(f); }); if (m.defines.HAS_REF !== undefined) (g.userData.floor = g.userData.floor || []).push(x);
  }
  if (name === 'hana' && nodes.water) [[13.4, 3.77, 12, 10.1], [6.95, 10.57, 8, 5.7], [3.8, 16.42, 1, 0]].forEach(a => nodes.water.add(minamo(...a, wait)));   // ふんすいの水面
  await Promise.all(wait); Object.assign(g.userData, { nodes, meta: d.nodes, info: d.info, env: envLight(R, ei, d.info.envK || 1), envTex: en, mats: Object.values(mats), free() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); en.dispose(); if (lm) lm.dispose(); this.env.dispose(); } }); return g;
}

/* ゆれる水面：光の網と、水が落ちたところの 輪と あわ */
const minamo = (r, y, n, r0, wait) => {
  const t = tile('mizu.png'); wait.push(t.ready); const m = new T.Mesh(new T.CircleGeometry(r, 64), new T.ShaderMaterial({ uniforms: { tM: { value: t }, uTime: HEYA.time, uTint: HEYA.tint, uS: { value: V(r, n, r0) } }, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vP; void main() { vP = vec2( position.x, - position.y ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec2 vP; uniform sampler2D tM; uniform float uTime; uniform vec3 uTint, uS; void main() {
      vec2 n = vec2( sin( vP.x * .9 + uTime * 1.3 ) + .6 * sin( vP.y * 1.7 - uTime * 1.7 ), sin( vP.y * 1.1 - uTime * 1.1 ) + .6 * sin( vP.x * 1.9 + uTime * 1.5 ) );
      float w1 = texture2D( tM, vP * .058 + n * .010 + uTime * .008 ).r, w2 = texture2D( tM, vP.yx * .049 - n * .008 - uTime * .006 ).r, net = smoothstep( .46, .95, .35 * max( w1, w2 ) + .65 * min( w1, w2 ) );
      float k = 6.2831853 / uS.y, s = ( floor( atan( vP.x, vP.y ) / k ) + .5 ) * k, d = length( vP - uS.z * vec2( sin( s ), cos( s ) ) ), wa = max( 0., sin( d * 5.2 - uTime * 8. ) ) * exp( - d * .8 ) * smoothstep( .2, .7, d ), aw = exp( - d * d * 1.5 ) * ( .7 + .3 * sin( uTime * 13. + s * 7. ) ), e = smoothstep( uS.x * .90, uS.x * .99, length( vP ) );
      gl_FragColor = vec4( vec3( .93, .985, 1. ) * uTint * 1.04, clamp( net * .50 + wa * .85 + aw * .8 + e * .22, 0., .92 ) ); }` })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = 1; m.raycast = () => {}; return m;
};

/* みがいた床に うつりこむ */
class Mirror {
  constructor(size = 640) { this.rt = new T.WebGLRenderTarget(size, size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); this.cam = new T.PerspectiveCamera(); this.mat = { value: new T.Matrix4() }; this.k = { value: 1 }; }
  update(R, scene, cam, hide) {
    const c = this.cam, p = cam.getWorldPosition(V()), d = cam.getWorldDirection(V()), t = p.clone().add(d);
    c.near = cam.near; c.far = cam.far; c.position.set(p.x, -p.y, p.z); c.up.set(0, -1, 0); c.lookAt(t.x, -t.y, t.z); c.projectionMatrix.copy(cam.projectionMatrix); c.updateMatrixWorld();
    this.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    hide.forEach(x => { x.visible = false; }); const nu = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; R.setRenderTarget(this.rt); R.clear(); R.render(scene, c); R.setRenderTarget(null); R.shadowMap.needsUpdate = nu; hide.forEach(x => { x.visible = true; });
  }
}

/* 窓からさしこむ 光のすじと、光の中をただよう きらきら */
const SHV = 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const SHF = `varying vec3 vW; uniform mat4 uInv; uniform vec3 uCol, uBar; uniform float uK, uTime; float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( floor( p ), vec2( .06711056, .00583715 ) ) ) ); }
  void main() { vec3 rw = normalize( vW - cameraPosition ), ro = ( uInv * vec4( cameraPosition, 1. ) ).xyz, rd = ( uInv * vec4( rw, 0. ) ).xyz; rd += vec3( lessThan( abs( rd ), vec3( 1e-6 ) ) ) * 1e-6; vec3 a = ( vec3( 0. ) - ro ) / rd, b = ( vec3( 1. ) - ro ) / rd, lo = min( a, b ), hi = max( a, b ); float t0 = max( max( lo.x, lo.y ), max( lo.z, 0. ) ), t1 = min( min( hi.x, hi.y ), hi.z ); if ( t1 <= t0 ) discard;
    float s = 0., j = ign( gl_FragCoord.xy ); for ( int i = 0; i < 9; i ++ ) { vec3 p = ro + rd * mix( t0, t1, ( float( i ) + j ) / 9. ); vec2 q = p.xy; float ar = uBar.z, y = ( q.y - ( 1. - ar ) ) / ar, m = y > 0. ? smoothstep( 1., .86, length( vec2( q.x * 2. - 1., y ) ) ) : smoothstep( 0., .05, min( q.x, 1. - q.x ) ); vec2 g = abs( fract( vec2( q.x * uBar.x, q.y * uBar.y ) + .5 ) - .5 ); m *= smoothstep( .02, .10, g.x ) * smoothstep( .02, .10, g.y ); s += m * smoothstep( 0., .03, p.z ) * exp( - p.z * 1.5 ) * ( .8 + .2 * sin( q.x * 23. + uTime * .13 ) * sin( q.y * 17. - uTime * .09 ) ); }
    gl_FragColor = vec4( uCol * uK * s / 9. * ( t1 - t0 ), 0. ); }`;
const MOV = `attribute vec4 aS; uniform float uTime, uPx; uniform mat4 uFwd; varying float vA; void main() { vec3 p = fract( position + vec3( sin( uTime * .11 + aS.x * 40. ), cos( uTime * .07 + aS.y * 40. ), 0. ) * .06 + vec3( 0., - uTime * .004 * aS.z, uTime * .003 ) ); vec4 w = uFwd * vec4( p, 1. ), v = viewMatrix * w; gl_Position = projectionMatrix * v; vA = ( .35 + .65 * pow( .5 + .5 * sin( uTime * ( .6 + aS.z ) + aS.w * 50. ), 3. ) ) * smoothstep( 0., .06, p.z ) * smoothstep( 1., .8, p.z ) * smoothstep( .0, .1, p.x ) * smoothstep( 1., .9, p.x ); gl_PointSize = clamp( uPx * ( .10 + .12 * aS.y ) / max( 1., - v.z ), 1.5, 9. ); }`;
function shafts(info, o = {}) {
  const g = G(), S = info.sunb && V(...info.sunb).normalize(); if (!S || !info.win) return g; const col = new T.Color(...(info.sunc || [1, .9, .7])), D = S.clone().negate();
  for (const [x, y, z, w, h, side] of info.win) {
    const n = side ? V(side, 0, 0) : V(0, 0, 1); if (D.dot(n) < .2) continue; const e1 = side ? V(0, 0, w) : V(w, 0, 0), e2 = V(0, h, 0), L = Math.min((y + h) / Math.max(.05, S.y), 190), e3 = D.clone().multiplyScalar(L), p0 = V(x, y, z).addScaledVector(e1, -.5), m = new T.Matrix4().makeBasis(e1, e2, e3).setPosition(p0);
    const u = { uInv: { value: m.clone().invert() }, uFwd: { value: m }, uCol: { value: col }, uBar: { value: V(Math.max(3, Math.round(w / 7.5)), Math.max(3, Math.round(h / 8)), Math.min(.6, w / 2 / h)) }, uK: { value: (o.k ?? 1) * .0042 }, uTime: HEYA.time, uPx: HEYA.px };
    const b = new T.Mesh(new T.BoxGeometry(1, 1, 1).translate(.5, .5, .5), new T.ShaderMaterial({ uniforms: u, vertexShader: SHV, fragmentShader: SHF, side: T.BackSide, depthWrite: false, depthTest: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false })); b.matrixAutoUpdate = false; b.matrix.copy(m); b.frustumCulled = false; b.renderOrder = 6; g.add(b);
    const N = 90, r = seeded(Math.round(x * 7 + z * 13) + 999), P = new Float32Array(N * 3).map(() => r()), A = new Float32Array(N * 4).map(() => r()), q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('aS', new T.BufferAttribute(A, 4)); const pt = new T.Points(q, new T.ShaderMaterial({ uniforms: u, vertexShader: MOV, fragmentShader: 'varying float vA; uniform vec3 uCol; void main() { float d = length( gl_PointCoord - .5 ); gl_FragColor = vec4( uCol * vA * smoothstep( .5, .05, d ) * 1.6, 0. ); }', depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false })); pt.frustumCulled = false; pt.renderOrder = 7; g.add(pt);
  }
  g.name = 'shafts'; return g;
}

/* おしたくべやの まほうの かがみ：光のおびと、またたく星 */
function kagami() {
  const r = 10.5, h = 27.5, a = new T.Shape(); a.moveTo(-r, 0); a.lineTo(r, 0); a.lineTo(r, h); a.absarc(0, h, r, 0, PI, false); a.lineTo(-r, 0);
  const u = { uTime: HEYA.time, uTint: HEYA.tint, uPop: { value: 0 } }, m = new T.Mesh(new T.ShapeGeometry(a, 48), new T.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: 'varying vec3 vP, vW; void main() { vP = position; vec4 w = modelMatrix * vec4( position, 1. ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP, vW; uniform float uTime, uPop; uniform vec3 uTint; float h1( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
      float ns( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h1( i ), h1( i + vec2( 1., 0. ) ), f.x ), mix( h1( i + vec2( 0., 1. ) ), h1( i + vec2( 1., 1. ) ), f.x ), f.y ); }
      float hoshi( vec2 p, float n, float s ) { p *= n; vec2 i = floor( p ), f = fract( p ) - .5; float k = h1( i + s ); if ( k < .62 ) return 0.; vec2 o = ( vec2( h1( i + s + 3.1 ), h1( i + s + 7.7 ) ) - .5 ) * .5; f -= o; float tw = pow( .5 + .5 * sin( uTime * ( .5 + k * 1.1 ) + k * 60. ), 3. ), d = length( f ); vec2 q = abs( f ); return tw * ( smoothstep( .10, .0, d ) + .55 * smoothstep( .30, .0, q.x + q.y * 9. ) + .55 * smoothstep( .30, .0, q.y + q.x * 9. ) ); }
      void main() { vec2 p = vP.xy / 10.5; float y = vP.y / 38., t = uTime; vec3 E = normalize( cameraPosition - vW ); vec2 w = vec2( ns( p * 1.1 + t * .05 ), ns( p * 1.1 + 9.3 - t * .04 ) ) - .5; vec2 q = p + w * 1.1 + E.xy * .5;
        vec3 c = mix( vec3( .93, .60, .70 ), vec3( .62, .52, .88 ), smoothstep( .0, .95, y + w.x * .5 ) ); c = mix( c, vec3( .52, .76, .90 ), .55 * smoothstep( .45, .85, ns( q * .9 + vec2( 0., - t * .05 ) ) ) ); c = mix( c, vec3( 1., .84, .72 ), .45 * smoothstep( .5, .9, ns( q * 1.3 + 4.7 + t * .03 ) ) );
        float b = sin( q.x * 2.1 + q.y * 1.3 + t * .22 ) * .5 + .5, b2 = sin( q.x * 3.7 - q.y * .9 - t * .17 ) * .5 + .5; c += vec3( 1., .86, .95 ) * ( .20 * pow( b, 6. ) + .13 * pow( b2, 9. ) );
        float g = p.x * .8 + p.y - 1.6 - E.x * 2.6; c += vec3( .26 ) * ( smoothstep( .34, .26, abs( g ) ) * .55 + smoothstep( .10, .05, abs( g - .56 ) ) * .45 );
        c += vec3( 1.5, 1.35, 1.2 ) * ( hoshi( p + w * .06 + E.xy * .3, 2.1, 1. ) + .7 * hoshi( p + w * .05 + E.xy * .6, 3.7, 5. ) + .5 * hoshi( p + E.xy, 6.3, 9. ) ) * ( .85 + uPop * 1.6 ); float ax = vP.y > 27.5 ? 10.5 - length( vec2( vP.x, vP.y - 27.5 ) ) : min( 10.5 - abs( vP.x ), vP.y ); c *= mix( .50, 1., smoothstep( .0, 2.6, ax ) ); c += vec3( 1., .92, .86 ) * uPop * .35 * smoothstep( 0., 8., ax ); gl_FragColor = vec4( c * .80 * mix( vec3( 1. ), uTint, .8 ), 1. ); }` }));
  m.position.set(0, 3.4, -38.28); m.renderOrder = 1; m.userData.pop = u.uPop; return m;
}

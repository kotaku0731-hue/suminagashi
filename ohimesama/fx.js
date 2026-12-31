/* ==========================================================
   あらわれる・色がつく・光になる
   材料はそのままで、下から上へ「見せる」「色をつける」「光らせる」を動かす
   uCut=ここより上は見せない / uFrom=ここより下は見せない / uInk=ここより上は色なし（ねんど）
   uGlow=光になる強さ / uWave=境目をらせんに傾ける高さ / uOrg=足もとの位置
   布と髪の動き：uHang=[ゆれ始める高さ, 1/長さ, ゆれやすさ] / uSway=流れる向き / uTwirl=回ったときの遅れ / uFlare=すその広がり / uBloom=花がひらくような開き具合
   ========================================================== */
const swing = () => ({ uSway: { value: new T.Vector2() }, uTwirl: { value: 0 }, uFlare: { value: 0 }, uSit: { value: 0 }, uStr: { value: 0 }, uYaw: { value: 0 }, uLim: { value: new Float32Array(16).fill(99) } });   /* uLim＝まわり16方向の、物までの近さ。ドレスのすそが 家具や動物に めりこまないように、布をおさえる */
/* すわる：腰から下を、もも（前へ）→ ひざ → すね（下へ）と まげる。uSit=0〜1、uSitK=まげる部品だけ1 */
const SITGLSL = `float sitT( float s ) { return 1.36 * smoothstep( 0., 1.7, s ) * ( 1. - mix( .90, .04, uStr ) * smoothstep( 3.3, 5.1, s ) ); } float miniS( float s, float z ) { return mix( mix( s, s * ( 1. + .47 * smoothstep( -1.2, 1.4, z ) ), smoothstep( 0., 2.5, s ) ), 2.3 * ( 1. - exp( - s / 2.3 ) ), smoothstep( .4, -1.6, z ) ); }`;   // uMini：短いスカート。すわると 前は ひざの先まで たれて 足をかくし、うしろの布は 席の上に まとまる
//   // uStr=1：ひざを のばして すわる（そり・すべり台・敷物）
const fxSet = (org = { value: V() }, clay = '#ead9d1', move = null, hang = null) => ({ ...(move ? { ...move, uHang: { value: hang || V(0, 0, 0) }, uBloom: { value: 1 }, uSitK: { value: 0 }, uMini: { value: 0 }, uArm: move.uArm || (swing.arm = swing.arm || { value: Array.from({ length: 6 }, () => new T.Matrix4()) }) } : {}), uCut: { value: 999 }, uFrom: { value: -999 }, uInk: { value: 999 }, uGlow: { value: 0 }, uWave: { value: 0 }, uTone: { value: new T.Color('#ffc4dc') }, uClay: { value: new T.Color(clay) }, uOrg: org });
function fxOn(m, u, { ink = false, front = 0 } = {}) {
  if (m.fx) return m; const look = m.userData.look || ''; const had = m.onBeforeCompile, key = m.customProgramCacheKey(); m.fx = u;
  m.onBeforeCompile = function (s, r) {
    had.call(this, s, r); Object.assign(s.uniforms, u);
    const v = (a, b) => { s.vertexShader = s.vertexShader.replace(a, a + '\n' + b); }, f = (a, b) => { s.fragmentShader = s.fragmentShader.replace(a, a + '\n' + b); };
    v('#include <common>', 'varying vec3 vFx;');
    if (u.uHang) {
      v('#include <common>', `uniform vec3 uHang; uniform vec2 uSway; uniform float uTwirl, uFlare, uBloom, uSit, uSitK, uMini, uStr, uYaw, uLim[ 16 ]; uniform vec3 uOrg; ${SITGLSL} attribute vec4 aArm; uniform mat4 uArm[ 6 ];
      mat4 armM( vec4 a ) { int i = a.x > 0. ? 0 : 3; return ( ( uArm[ i + 2 ] * a.w + uArm[ i + 1 ] * ( 1. - a.w ) ) * a.z + uArm[ i ] * ( 1. - a.z ) ) * a.y + mat4( 1. ) * ( 1. - a.y ); }`);
      v('#include <normal_vertex>', `
      #ifndef FLAT_SHADED
        if ( aArm.x != 0. ) vNormal = normalize( mix( mat3( viewMatrix ) * ( mat3( armM( aArm ) ) * ( transpose( mat3( viewMatrix ) ) * vNormal ) ), vNormal, min( 1., ( abs( aArm.x ) - 1. ) * 1.4 ) ) );
        else if ( uSit * uSitK > .001 ) { vec4 w0 = vec4( position, 1. );
          #ifdef USE_INSTANCING
            w0 = instanceMatrix * w0;
          #endif
          vec3 d0 = ( modelMatrix * w0 ).xyz - uOrg; float c = cos( uYaw ), s = sin( uYaw ), s0 = max( 0., 8.7 - d0.y ), th = uSit * sitT( mix( s0, miniS( s0, d0.x * s + d0.z * c ), uMini * uSit ) ), ct = cos( th ), st = sin( th ); vec3 n = transpose( mat3( viewMatrix ) ) * vNormal, l = vec3( n.x * c - n.z * s, n.y, n.x * s + n.z * c ); l = vec3( l.x, l.y * ct + l.z * st, l.z * ct - l.y * st ); vNormal = normalize( mat3( viewMatrix ) * vec3( l.x * c + l.z * s, l.y, l.z * c - l.x * s ) ); }
      #endif`);
      s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = vec4( transformed, 1. );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      vec4 wq = modelMatrix * mvPosition; if ( aArm.x != 0. ) { vec4 dr = vec4( modelMatrix[ 1 ].xyz * ( abs( aArm.x ) - 1. ), 0. ); wq = armM( aArm ) * ( wq + dr ) - dr; }
      else if ( uSit * uSitK > .001 ) { vec3 d = wq.xyz - uOrg; float c = cos( uYaw ), s_ = sin( uYaw ); vec3 p = vec3( d.x * c - d.z * s_, d.y, d.x * s_ + d.z * c ); float s = max( 0., 8.7 - p.y ), y = 0., z = 0.; s = mix( s, miniS( s, p.z ), uMini * uSit ); if ( s > 0. ) { for ( int i = 0; i < 10; i ++ ) { float t = uSit * sitT( ( float( i ) + .5 ) * s * .1 ); y -= cos( t ) * s * .1; z += sin( t ) * s * .1; }
        float th = uSit * sitT( s ), w = min( 1., th / 1.15 ), f = p.z * ( p.z > 0. ? mix( 1., .42, w ) : mix( 1., .26, w ) ) * mix( 1., .60, uSit * smoothstep( 3.4, 5.2, s ) ); p = vec3( p.x * mix( 1., .90, w ), 8.7 + y + f * sin( th ), z + f * cos( th ) ); wq.xyz = uOrg + vec3( p.x * c + p.z * s_, p.y, p.z * c - p.x * s_ ); } }
      if ( uHang.y > 0. ) { vec3 d = wq.xyz - uOrg; float h = clamp( ( uHang.x - d.y ) * uHang.y, 0., 1.3 ), k = h * h * uHang.z, a = uTwirl * h * uHang.z;
        d.xz = mat2( cos( a ), sin( a ), - sin( a ), cos( a ) ) * d.xz * ( 1. + uFlare * k ) * mix( 1., uBloom, min( 1., h * 1.8 ) ) + uSway * k; d.y += uFlare * k * 1.5;
        if ( uHang.z > .9 ) { float r = length( d.xz ), hh = smoothstep( 11., 8., d.y ); if ( r > 1.4 && hh > 0. ) { float g_ = mod( atan( d.x, d.z ) * 2.5464791 + 16., 16. ); int i0 = int( g_ ), i1 = ( i0 + 1 ) % 16; float L = max( 1.75, mix( uLim[ i0 ], uLim[ i1 ], fract( g_ ) ) ), s0 = L * .74; if ( r > s0 ) { float q = s0 + ( L - s0 ) * ( 1. - exp( - ( r - s0 ) / ( L - s0 ) ) ); d.xz *= mix( 1., q / r, hh ); d.y += ( r - q ) * .10 * hh; } } }
        wq.xyz = uOrg + d; }
      vFx = wq.xyz; mvPosition = viewMatrix * wq; gl_Position = projectionMatrix * mvPosition;`);
    } else v('#include <project_vertex>', `{ vec4 q = vec4( transformed, 1. );
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
      vFx = ( modelMatrix * q ).xyz; }${front ? ` gl_Position.z -= ${front.toFixed(5)} * gl_Position.w;` : ''}`);
    f('#include <common>', 'uniform float uCut, uFrom, uInk, uGlow, uWave; uniform vec3 uTone, uClay, uOrg; varying vec3 vFx;');
    f('#include <clipping_planes_fragment>', `vec3 fq = vFx - uOrg; float fy = fq.y + ( uWave != 0. ? uWave * atan( fq.x, fq.z ) * .15915 : 0. );
      if ( fy > uCut || fy < uFrom ) discard;${ink ? ' float ink = 1. - smoothstep( uInk - .3, uInk, fy );' : ''}`);
    if (ink) {
      f('/*ink*/', 'c = mix( uClay * mix( .7, 1., smoothstep( .42, .5, d ) ), c, ink );');
      f('#include <color_fragment>', 'diffuseColor.rgb = mix( uClay, diffuseColor.rgb, ink );');
      f('#include <metalnessmap_fragment>', 'roughnessFactor = mix( .8, roughnessFactor, ink ); metalnessFactor *= ink;');
      f('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= ink;');
      f('#include <lights_physical_fragment>', `
        #ifdef USE_CLEARCOAT
          material.clearcoat *= ink;
        #endif
        #ifdef USE_SHEEN
          material.sheenColor *= ink;
        #endif
        #ifdef USE_IRIDESCENCE
          material.iridescence *= ink;
        #endif`);
    }
    /* 肌：光がしみこんで、影のふちが赤くやわらかく見える */
    if (look === 'skin') s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `{ const vec3 W = vec3( .3, .55, .15 ); vec3 al = max( diffuseColor.rgb, vec3( .01 ) ); float L = dot( totalDiffuse, W ) / dot( al, W );
      vec3 r = mix( vec3( .74, .44, .40 ), vec3( 1.06, .84, .78 ), smoothstep( .05, .55, L ) ); r = mix( r, vec3( 1.24, 1.18, 1.14 ), smoothstep( .4, 1.3, L ) ); r *= 1. + .1 * smoothstep( 1.1, 2., L ); float rim = pow( 1. - saturate( dot( normalize( vViewPosition ), normalize( vNormal ) ) ), 3. );
      vec3 wet = vec3( 0. );
      #ifdef USE_CLEARCOAT
        wet = ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
      #endif
      gl_FragColor.rgb = mix( gl_FragColor.rgb, al * r + totalSpecular * .7 + wet * .8 + vec3( 1., .72, .66 ) * rim * .12 * L, .88 ); }
      #include <tonemapping_fragment>`);
    /* 髪：毛の流れにそった つやを2重に入れる */
    if (look === 'hair') { s.uniforms.uSun = SUN.dir; s.uniforms.uHi = m.userData.hi; f('#include <common>', 'uniform vec3 uSun, uHi;'); s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `{ vec3 E = normalize( vViewPosition ), Lk = normalize( ( viewMatrix * vec4( uSun, 0. ) ).xyz ), H = normalize( Lk + E ), D = normalize( vBitangent ), N = normalize( vNormal ) * faceDirection;
      float n = texture2D( map, vMapUv * vec2( 1., .35 ) ).r - .8, lit = saturate( dot( reflectedLight.directDiffuse, vec3( .33 ) ) / max( .02, dot( diffuseColor.rgb, vec3( .33 ) ) ) * 1.25 );
      float t1 = dot( normalize( D + N * ( .12 + n * .55 ) ), H ), t2 = dot( normalize( D + N * ( - .16 + n * .7 ) ), H ), s1 = pow( sqrt( max( 0., 1. - t1 * t1 ) ), 130. ), s2 = pow( sqrt( max( 0., 1. - t2 * t2 ) ), 34. ), g = smoothstep( - .1, .5, dot( N, Lk ) );
      gl_FragColor.rgb += diffuseColor.rgb * .2 * ( 1. - lit ); gl_FragColor.rgb += ( vec3( 1., .95, .9 ) * s1 * .2 + uHi * s2 * .34 ) * g * ( .25 + .75 * lit ); gl_FragColor.rgb += uHi * pow( 1. - saturate( dot( N, E ) ), 3.5 ) * .1; }
      #include <tonemapping_fragment>`); }
    s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', `{ float lum = dot( gl_FragColor.rgb, vec3( .3, .55, .15 ) ), e = smoothstep( uCut - .8, uCut, fy );
      gl_FragColor.rgb = mix( gl_FragColor.rgb, uTone * ( .92 + lum * .7 ), uGlow ) + uTone * e * e * 1.5${ink ? ' + uTone * ( 1. - smoothstep( 0., .2, abs( fy - uInk ) ) ) * 1.1' : ''}; }
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => `fx${+ink}${front}${look}${u.uHang ? 'h' : ''}|${key}`; m.needsUpdate = true; return m;
}

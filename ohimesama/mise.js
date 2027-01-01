/* ==========================================================
   どれすやさん：したてる（かたち・いろ・もよう・かざり・リボン）→ ミシン → きがえ／ファッションショー／おきゃくさんの おめかし／くるくるの布／三面鏡／ちょきちょき／ボタンのびん
   K は asobi.js の道具
   ========================================================== */
const miseHeya = K => {
  const { A, me, sound, Snd, say, spark, smile, walk, face, arm, rest, take, tw, zzz, cam, N, at, nod, hop3, once1, every, hime, W, I, P_, yay, hearts, angle, arc, back1, puni, sitDown, come, goPet, PET, STAR } = K, rnd = Math.random, KIN = ['#ffd45e', '#fff0a8', '#ffffff'], HAI = [3.0, 14.6, 1.4];
  /* 置き場所 [x,z,向き] から 見た所 → 部屋の場所 */
  const loc = (k, px, py, pz) => { const [x, z, a = 0] = P_(k), c = Math.cos(a), s = Math.sin(a); return V(x + c * px + s * pz, py, z - s * px + c * pz); };
  const kira_ = (p, n = 30, v = 8, c = ['#ffffff', '#fff3b0', '#ffc2d6']) => spark(p, n, { kinds: [6, 0, 2], cols: c, v, up: 3, g: -2, size: [.4, 1.2], life: [.6, 1.5] });
  const iro = code => { const q = SHI.dec(code); return [SHI.IRO[q[1]].a, SHI.IRO[q[4]].a, '#ffffff', '#fff3b0']; };
  const TY = 1.12;

  /* ---- トルソーに 着せる ---- */
  const kiseru = (u, code) => { const g = ohDress(hemUp(DRESS3[SHI.i](DRESS[SHI.i].cols[code]))); if (u.teD) { u.teD.removeFromParent(); sweep(u.teD); } u.teD = g; u.te.add(g); g.traverse(x => { x.castShadow = false; }); };

  /* ---- ミシンで ぬう。カタカタ、カタカタ ---- */
  const nuu = async (u, code, n = 3) => {
    const [, , a] = P_('mishin'), o = loc('mishin', -15.5, 0, -6), s = loc('mishin', .6, 0, -7.4), w = N('wheel'), h = N('hari'), f = N('fumi'), k = DRESS[SHI.i].cols[code], m = SHI.nunoMat(k, null), y0 = h.userData.y0; m.map.wrapS = m.map.wrapT = T.RepeatWrapping; m.map.repeat.set(.42, 1.5);
    /* 台の上の 布：前へ すべって、手前に たれる */
    const gq = surface((p, q) => { const d = q * 15 - 5.2, e = Math.max(0, d - 4.45), x = (p - .5) * 4.6 + .9; return V(x, 6.26 + .05 * Math.sin(p * 9 + d) + .10 * Math.exp(-((d - .5) ** 2) * .6) - (e > 0 ? Math.min(e, 99) * .96 : 0) + .12 * Math.sin(p * 11) * Math.min(1, e), Math.min(d, 4.45 + Math.min(.5, e * .5)) + .12 * Math.sin(p * 13) * Math.min(1, e)); }, 14, 30, { wrap: false, flip: true }), nuno = M(litConst(gq, 232), ohPatch(m)); nuno.position.copy(loc('mishin', 0, .0, 0)); nuno.rotation.y = a; nuno.visible = false; W().s.add(nuno);
    try {
      if (!(me.sit && me.sit.k === 'mishin')) { await walk(o.x, o.z, a + 1.2); await sitDown(s.x, s.z, a, 6.0, { k: 'mishin', out: [o.x, o.z], view: [20, 27, 11, a + .34, .15] }); } me.lock = true; cam(20, 27, 1.5, 9.4, 4.5, a + .30, .19); nuno.visible = true; sound(Snd.rustle); void tw(.5, q => { nuno.scale.set(1, 1, Math.max(.02, ease(q))); }).catch(() => {}); arm('r', [1.75, 8.05, 5.2], { pole: [1.5, -.5, -.2] }); arm('l', [-1.0, 8.05, 5.2], { pole: [-1.5, -.5, -.2] }); nod(.14, 0, 0); await zzz(.5); say('ミシンで、ぬおう！'); await zzz(.9);
      let v = 0, go = 0, ph = 0, cl = 0; const hp = () => loc('mishin', 1.0, 6.9, .6); me.skip = false;
      every(.001, (dt, t) => { v += (go - v) * Math.min(1, dt * 5); const p0 = ph; ph += dt * 21 * v; w.rotation.x = ph; h.position.y = y0 + .34 * Math.sin(ph * 2) * Math.min(1, v * 2); f.rotation.x = .16 * Math.sin(ph) * v; m.map.offset.y -= dt * .30 * v; if (Math.floor(ph / PI) !== Math.floor(p0 / PI) && v > .3) sound(Snd.kata); const z = .32 * Math.sin(ph * .5) * v; arm('r', [1.75, 8.05, 5.2 + z], { pole: [1.5, -.5, -.2] }); arm('l', [-1.0, 8.05, 5.2 + z], { pole: [-1.5, -.5, -.2] }); nod(.14 + .03 * Math.sin(ph * .5) * v, .08 * Math.sin(t * .9), .04 * Math.sin(t * 2)); cl += dt * v; if (cl > .07) { cl = 0; spark(hp(), 1, { kinds: [6, 0, 2], cols: iro(code), v: 2.6, up: 3, g: -3, size: [.3, .8], life: [.5, 1.0] }); } });
      for (let j = 0; j < n; j++) { go = 1; if (j !== 1) say(j ? 'もうちょっと！' : 'カタカタ、カタカタ！'); smile(1.6); await zzz(me.skip ? .7 : 1.65); go = .0; if (j < n - 1) { sound(() => Snd.tone(j * 2)); kira_(hp(), 12, 4, iro(code)); await zzz(me.skip ? .15 : .42); } }
      await zzz(.25); every(0); nod(0, 0, 0); sound(() => { Snd.chime(); say('ぬえたよ！'); }); smile(4); arm('r', HAI, { pole: [1.3, -.7, -.3] }); arm('l', [-HAI[0], HAI[1], HAI[2]], { pole: [-1.3, -.7, -.3] }); const c0 = nuno.position.clone(); kira_(hp(), 40, 9, iro(code)); await tw(.8, q => { nuno.position.y = c0.y + ease(q) * 9; nuno.scale.setScalar(1 - .85 * q); }); rest();
    } finally { me.lock = false; every(0); nuno.removeFromParent(); sweep(nuno); w.rotation.x = 0; h.position.y = y0; f.rotation.x = 0; nod(0, 0, 0); cam(null); }
  };
  /* できたドレスに、ひかりの中で きがえる */
  const kigae = async (u, code) => {
    const o = loc('mishin', -1, 0, 19); await walk(o.x, o.z, .1); cam(25, 33, 0, 11.6, 0, .05, .06); const g = hime.g, c = iro(code); arm('r', [3.2, 13.8, 1.4], { pole: [1.3, -.7, -.3] }); arm('l', [-3.2, 13.8, 1.4], { pole: [-1.3, -.7, -.3] }); sound(Snd.charge); A.rainbow(g.position); await tw(.9, q => { if (rnd() < .9) spark(g.position.clone().add(V((rnd() - .5) * 12, rnd() * 16, 3)), 2, { kinds: [6, 0, 2], cols: c, v: 1, up: 4, g: 1, size: [.4, 1.2], life: [.5, 1] }); g.rotation.y = .1 + TAU * ease(q); });
    W().glow(.9); A.shiKiru(code); sound(() => { Snd.burst(); }); spark(g.position.clone().add(V(0, 8, 2)), 90, { v: 15, up: 5, kinds: [6, 0, 2, 3], cols: c, size: [.5, 1.6], life: [.8, 1.8] }); A.ring(g.position, 12); A.ring(g.position, 7); hime.kick(5); rest(); face(.1); smile(6); await zzz(.35); sound(() => { Snd.tada(); say('できた！せかいにひとつの、ドレス！'); });
    arm('r', [3.0, 7.0, 1.2]); arm('l', [-3.0, 7.0, 1.2]); cam(21, 29, 0, 9.4, 0, -.12, .05); await tw(1.9, q => { g.rotation.y = .1 + TAU * ease(q); me.yaw = .1; if (rnd() < .5) spark(g.position.clone().add(V((rnd() - .5) * 9, rnd() * 13, 3)), 1, { kinds: [6, 0], cols: c, v: .6, up: .8, g: 0, size: [.5, 1.3], life: [.5, 1] }); }); g.rotation.y = .1; await yay('とっても、にあってる！', { t: 1.5 }); cam(null);
  };
  const shitate = async u => {
    const [x, z, a] = P_('torso'), p = loc('torso', 13.5, 0, 1.5); await walk(p.x, p.z, Math.atan2(x - p.x, z - p.z)); say('ドレスを、つくろう！'); smile(3); cam(34, 44, -5, 10, 0, a, .08); arm('l', [-2.2, 13.2, 3.6], { pole: [-1.3, -.6, 0] }); kira_(V(x, 9, z + 3), 24, 6); await zzz(1.1); rest();
    const code = await A.shitate({ pos: V(x, TY, z), yaw: a, code: u.code, put: q => { kiseru(u, SHI.enc(q)); hime.kick(.6); }, turn: r => { u.te.rotation.y = a + r; } }); u.te.rotation.y = a; if (!code) return; u.code = code; kiseru(u, code); sound(() => { Snd.chime(); say('すてきな、ドレス！'); }); kira_(V(x, 8, z + 4), 50, 10, iro(code)); cam(30, 40, -4, 10, 0, a, .08); smile(4); me.hop = 1; await zzz(1.5);
    await nuu(u, code); await kigae(u, code);
  };
  /* ミシンだけ：ねこちゃんの りぼんを ぬう */
  const NEKOC = ['#ff5d9a', '#58b4ee', '#ffb52e', '#a06bff', '#35c79c', '#ff6b5a'];
  const mishin = async u => {
    const code = SHI.enc([0, Math.floor(rnd() * 12), Math.floor(rnd() * 8), 0, Math.floor(rnd() * 12)]); await nuu(u, code, 2); const n = A.neko(), c = NEKOC[u.nekoc = ((u.nekoc || 0) + 1) % NEKOC.length], g = hime.g.position, p = A.clear(g.x + 9, g.z + 20); const o = loc('mishin', -3, 0, 18); await walk(o.x, o.z, .2); A.nekoPut(o.x + 7.5, o.z + 3); cam(22, 29, 3, 9, 0, 0, .12);
    n.userData.ribbon(c); sound(() => { Snd.pop(); Snd.meow(); say('ねこちゃんの、リボンができた！'); }); hop3(n, 2, 3); kira_(n.position.clone().add(V(0, 6, 2)), 40, 7, [c, '#ffffff', '#fff3b0']); hearts(n.position.clone().add(V(0, 9, 1)), 12); smile(4); await zzz(2.2); cam(null);
  };

  /* ---- ぬのを くるくる：まき布を ひっぱって、からだのまわりに おどらせる ---- */
  const kuru = async u => {
    const i = u.kuru = ((u.kuru === undefined ? -1 : u.kuru) + 1) % 3, r = N('maki' + i), [, , a] = P_('kake'), p = loc('kake', 2, 0, 14.5), c = Math.floor(rnd() * 12), code = SHI.enc([0, c, [3, 1, 6][i], 0, (c + 5) % 12]), m = SHI.nunoMat(DRESS[SHI.i].cols[code], null), rp = V(); m.map.wrapS = m.map.wrapT = T.RepeatWrapping; m.map.repeat.set(3.2, .42); m.side = T.DoubleSide;
    const nu = 90, nv = 5, gq = surface((q, v) => V(q * 10, v, 0), nu, nv, { wrap: false }), cl = M(litConst(gq, 236), ohPatch(m)), X = gq.attributes.position, c3 = V(); cl.frustumCulled = false; cl.castShadow = false; let T_ = 0, pull = 0, off = 0;
    const sen = (s, o) => { const g = hime.g.position, t = T_, b = s * TAU * 1.55 + t * 2.6, R = 5.6 + 1.0 * Math.sin(s * 7 + t * 2) + 1.4 * s, y = g.y + mix(2.6, 12.4, s) + .7 * Math.sin(s * 9 + t * 3) + off * 16; o.set(g.x + Math.sin(b) * R, y, g.z + Math.cos(b) * R); return o; };
    const draw = () => { const g = hime.g.position; r.getWorldPosition(rp); for (let j = 0, k = 0; j <= nv; j++) for (let q = 0; q <= nu; q++, k++) { const s = q / nu; sen(s, c3); const e = ease(cl01(pull * 2 - s * 1.0)), h = 3.1 * (j / nv - .5) * Math.min(1, (1 - s) * 9 + .15) * (1 - off); X.setXYZ(k, mix(rp.x, c3.x, e), mix(rp.y, c3.y, e) + h, mix(rp.z, c3.z, e)); } X.needsUpdate = true; gq.computeVertexNormals(); };
    await walk(p.x, p.z, a + PI); say('すてきな、ぬのだね！'); smile(2); cam(33, 43, 0, 11.5, 0, 1.15, .08); arm('r', [1.3, 11.5, 4.8], { pole: [1.4, -.6, 0] }); arm('l', [-1.3, 11.5, 4.8], { pole: [-1.4, -.6, 0] }); await zzz(.9);
    try {
      draw(); W().s.add(cl); sound(Snd.whoosh); face(1.0); every(.001, (dt, t) => { T_ += dt; draw(); r.children.length; if (rnd() < dt * 16) spark(hime.g.position.clone().add(V((rnd() - .5) * 13, rnd() * 17, (rnd() - .5) * 9)), 1, { kinds: [6, 0, 2], cols: iro(code), v: .8, up: 1, g: 0, size: [.4, 1.2], life: [.6, 1.3] }); });
      const ry = r.rotation.x; void tw(1.3, q => { pull = ease(q); r.scale.set(1, 1 + .06 * Math.sin(q * 30), 1 + .06 * Math.sin(q * 30)); if (q >= 1) r.scale.set(1, 1, 1); }).catch(() => r.scale.set(1, 1, 1)); arm('r', [3.6, 13.6, 2.0], { pole: [1.3, -.7, -.3] }); arm('l', [-3.6, 9.6, 2.4], { pole: [-1.3, -.7, -.3] }); await zzz(1.1); sound(() => { Snd.harp(); say('くるくる、くるくる！'); }); smile(5);
      const g = hime.g; await tw(3.4, q => { g.rotation.y = 1.0 + TAU * 2 * ease(q); const s = Math.sin(q * 9); arm('r', [3.6, 11.6 + 2 * s, 2.0], { pole: [1.3, -.7, -.3] }); arm('l', [-3.6, 11.6 - 2 * s, 2.0], { pole: [-1.3, -.7, -.3] }); }); g.rotation.y = me.yaw = 1.0; sound(() => { Snd.fly(); Snd.chime(); }); await tw(1.0, q => { off = ease(q); }); kira_(hime.g.position.clone().add(V(0, 18, 2)), 50, 10, iro(code)); await yay('ふわふわで、きもちいい！', { t: 1.3 });
    } finally { every(0); cl.removeFromParent(); sweep(cl); r.scale.set(1, 1, 1); rest(); cam(null); }
  };

  /* ---- おきゃくさんの おめかし：えらんだ物を、どうぶつが つける ----
     のせる所（頭の まん中から見た x,y,z・大きさ・前へのかたむき）。物は むぎわら・リボン・かんむり・シルクハット・花かんむり */
  const NOSE = { usagi: [0, 1.15, .1, .62, -.1], inu: [0, 1.5, .0, .72, -.1], pen: [0, 1.5, 0, .74, 0], neko: [0, 1.4, 0, .6, 0] }, KOTOBA = ['むぎわらぼうし！', 'おおきなリボン！', 'おうかん！', 'シルクハット！', 'おはなの、かんむり！'];
  const noseru = (p, i) => { const hd = p.o.userData.head, [x, y, z, s, rx] = NOSE[p.kind] || NOSE.inu; if (p.ome) p.ome.removeFromParent(); const src = N('ome' + i), q = G(); src.updateWorldMatrix(true, true); const inv = src.matrixWorld.clone().invert(); src.traverse(x => { if (!x.isMesh) return; const m = new T.Mesh(x.geometry, x.material); inv.clone().multiply(x.matrixWorld).decompose(m.position, m.quaternion, m.scale); m.raycast = () => {}; q.add(m); }); q.position.set(x, y, z); q.rotation.x = rx; q.scale.setScalar(s); hd.add(q); p.ome = q; p.omeI = i; once1(q, .5, (k, a, b, c) => q.scale.setScalar(Math.max(.01, c.x * back1(k)))); };
  const ome = i0 => async u => {
    const i = i0 < 0 ? (u.ome = ((u.ome === undefined ? -1 : u.ome) + 1) % 5) : i0, n = 'ome' + i, L = W().pets.filter(p => p.r && !p.busy && !p.held && p.kind !== 'neko'), d = p => Math.hypot(p.o.position.x - P_('ome')[0], p.o.position.z - P_('ome')[1]) + (p.ome ? 200 : 0); if (!L.length) { sound(Snd.pop); return; } const p = L.sort((a, b) => d(a) - d(b))[0], ix = W().pets.indexOf(p), o = loc('ome', -1, 0, 13.5), c = loc('ome', -11, 0, 21);
    come(ix, c.x, c.z, .35); say('おきゃくさん、いらっしゃい！'); sound(Snd.ding); await walk(o.x, o.z, P_('ome')[2] + PI); cam(30, 39, -3, 9, 2, .05, .14); smile(2); await zzz(.25); try {
      await take(n, 'r', { p: [.1, -.5, .5], e: [0, 0, 0], grip: 1, fly: .5 }); sound(() => say(KOTOBA[i])); arm('r', [1.7, 12.6, 3.8], { pole: [1.4, -.7, 0] }); face(.1); await zzz(.9); let t = 0; while (p.go && t < 4) { await zzz(.1); t += .1; } p.busy = 1; p.go = null; p.path = null; const q = p.o.position, H = NOSE[p.kind] || NOSE.inu, hy = (p.o.userData.headY + H[1]) * p.o.scale.x; let e = A.clear(q.x + 6.4, q.z - 1.2); const yaw = Math.atan2(q.x - e[0], q.z - e[1]); await walk(e[0], e[1], yaw); p.face = yaw + PI * .72; cam(21, 27, -2.6, 8.2, 1, -.1, .12);
      arm('r', [.9, Math.max(6.4, hy + 1.4 - W().u.h(me.x, me.z, 0)), 5.0], { pole: [1.5, -.4, -.3] }); nod(.20, 0, 0); me.dip = .9; await zzz(.6); noseru(p, i); A.home(n); once1(N(n), .5, (k, a, b, s) => N(n).scale.copy(s).multiplyScalar(Math.max(.01, back1(k)))); me.dip = 0; rest(); nod(0, 0, 0); sound(() => { Snd.pop(); Snd.chime(); }); const hp = V(q.x, hy + 1.5, q.z + 1); kira_(hp, 36, 7); await zzz(.4);
      p.o.userData.glad(4); p.face = .1; hop3(p.o, 2.2, 3); hearts(hp, 16); smile(5); say(['にあってる、かわいい！', 'とっても、おしゃれ！', 'すてきな、おきゃくさま！'][Math.floor(rnd() * 3)]); arm('r', [1.0, 11.6, 3.6], { pole: [1.4, -.7, 0] }); arm('l', [-1.0, 11.6, 3.6], { pole: [-1.4, -.7, 0] }); face(.05); await zzz(2.2);
    } finally { A.home(n); N(n).scale.setScalar(1); me.dip = 0; nod(0, 0, 0); rest(); p.busy = 0; setTimeout(() => { if (!p.busy) p.face = null; }, 5000); cam(null); }
  };

  /* ---- ファッションショー ---- */
  const hikari = () => { const g = new T.ConeGeometry(1, 1, 30, 1, true); g.translate(0, -.5, 0); g.rotateX(-PI / 2); const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < g.attributes.position.count; i++) c.fill(g.attributes.position.getZ(i) < .1 ? .34 : .0, i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return new T.Mesh(g, new T.MeshBasicMaterial({ color: '#fff2d0', vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })); };
  const POSE_ = [[[3.4, 14.8, 1.4], [-2.2, 8.6, 1.6]], [[2.0, 8.6, 1.8], [-3.6, 14.4, 1.4]], [[3.7, 11.0, 1.4], [-3.7, 11.0, 1.4]], [[1.0, 12.4, 4.0], [-1.0, 12.4, 4.0]]];
  const show = async u => {
    const [rx, z0, z1] = P_('run'), g = hime.g, pasha = (f = .0) => { f && W().glow(f); const s = rnd() < .5 ? -1 : 1, p = V(rx + s * (16 + rnd() * 10), 7 + rnd() * 7, me.z + 10 + rnd() * 20); spark(p, 3, { kinds: [6, 0], cols: ['#ffffff', '#f4fbff'], v: .1, up: 0, g: 0, size: [2.6, 4.6], life: [.12, .26] }); }, B = [[-15, -52], [-15, 20]].map(([x, z]) => { const m = hikari(); m.position.set(rx + x, 8.6, z); m.visible = false; W().s.add(m); return m; }), AU = W().pets.filter(p => p.y0), PA = W().pets.filter(p => p.r && !p.busy && !p.held && p.kind !== 'neko').slice(0, 3); let bq = 0;
    try {
      await walk(rx, z0 + 1, 0); face(0); cam(34, 46, 0, 15, 4, 0, .05); sound(() => { Snd.fan(); say('ファッションショーの、はじまり！'); }); B.forEach(m => { m.visible = true; }); arm('r', HAI, { pole: [1.3, -.7, -.3] }); smile(20);
      every(.001, (dt, t) => { bq = Math.min(1, bq + dt * 2); B.forEach((m, i) => { m.lookAt(me.x, me.by + 8, me.z); const d = m.position.distanceTo(V(me.x, me.by + 8, me.z)) + 6; m.scale.set(6.4, 6.4, d); m.material.opacity = bq * (.8 + .1 * Math.sin(t * 7 + i * 2)); }); if (rnd() < dt * 5) pasha(); if (rnd() < dt * 20) spark(V(rx + (rnd() - .5) * 26, 24 + rnd() * 6, me.z + (rnd() - .35) * 34), 1, { kinds: [1, 2, 3], cols: ['#ffc2d6', '#ffffff', '#ffe48a', '#bfe6ff', '#d9c4ff'], v: .8, up: -2, g: -1.2, size: [.5, 1.2], life: [2.4, 3.6] }); AU.forEach(p => { if (rnd() < dt * .8) { p.o.userData.glad(2); hop3(p.o, .8, 2); } }); }); await zzz(1.5); arm('r', [2.6, 8.4, .8], { pole: [1.4, -.3, -.7] }); arm('l', [-3.0, 7.2, .6]);
      cam(27, 36, 0, 11, 0, 0, .05); let bt = 0; const mu = setInterval(() => { if (!me.skip || bt < 99) sound(() => { Snd.tone([0, 2, 4, 2, 5, 4, 2, 4][bt++ % 8]); if (bt % 2) Snd.pon(); }); }, 330); try { await walk(rx, (z0 + z1) / 2, 0); sound(Snd.snap); pasha(.25); await walk(rx, z1 - 1, 0); } finally { clearInterval(mu); }
      /* いちばん前で ポーズ。うしろから どうぶつたちも あるいてくる */
      PA.forEach((p, i) => { p.busy = 1; p.go = null; p.path = null; p.held = 1; const o = p.o, x = rx + [0, -6.2, 6.2][i], ya = -84 - i * 4, yb = z1 - 17 - (i ? 3 : 0); void tw(4.6 + i * .3, q => { const z = mix(ya, yb, q); o.position.set(x, W().u.h(x, z, 0) + 1.3 * Math.abs(Math.sin(q * 30 + i)) * (q < 1 ? 1 : 0), z); o.rotation.y = 0; if (q >= 1) { o.userData.glad(5); hop3(o, 2, 3); } }).catch(() => {}); });
      for (let j = 0; j < 4; j++) { const [a, b] = POSE_[(j + (u.pose || 0)) % 4]; arm('r', a, { pole: [1.4, -.6, -.3] }); arm('l', b, { pole: [-1.4, -.6, -.3] }); face([.28, -.28, 0, 0][j]); nod(0, 0, [.14, -.14, 0, .1][j]); cam(j % 2 ? 17 : 22, j % 2 ? 23 : 30, 0, j % 2 ? 12.6 : 10.6, 0, [.22, -.22, 0, 0][j], .04); await zzz(.45); sound(Snd.snap); for (let k = 0; k < 4; k++) pasha(k ? 0 : .55); if (j === 0) say('ポーズ！'); if (j === 2) say('きらーん！'); kira_(g.position.clone().add(V(0, 12, 3)), 20, 9); await zzz(.85); } u.pose = (u.pose || 0) + 1;
      nod(0, 0, 0); cam(31, 42, 0, 12, -4, 0, .10); arm('r', [3.0, 7.0, 1.2]); arm('l', [-3.0, 7.0, 1.2]); const f0 = g.rotation.y; sound(Snd.harp); await tw(1.5, q => { g.rotation.y = f0 + TAU * ease(q); }); g.rotation.y = me.yaw = f0; sound(() => { Snd.tada(); say('ありがとう！だいせいこう！'); }); arm('r', HAI, { pole: [1.3, -.7, -.3] }); arm('l', [-HAI[0], HAI[1], HAI[2]], { pole: [-1.3, -.7, -.3] }); W().glow(.5); hearts(g.position.clone().add(V(0, 16, 3)), 26); A.ring(g.position, 12); me.hop = 1; await zzz(2.2);
    } finally { every(0); B.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); rest(); nod(0, 0, 0); face(null); cam(null); PA.forEach(p => { p.held = 0; p.busy = 0; p.face = null; p.t = 4; goPet(p, p.x0, p.z0); p.run = 11; p.then = () => { p.run = 0; }; }); }
  };

  /* ---- 三面鏡で ぽーず ---- */
  const kagami = async u => {
    await walk(0, -69.5, PI); face(PI); say('かがみの まえで、ぽーず！'); smile(14); cam(28, 37, 3.4, 12.6, -5, .50, .05); await zzz(1.0);
    for (let j = 0; j < 3; j++) { const [a, b] = POSE_[(j + (u.kg || 0)) % 4]; arm('r', a, { pole: [1.4, -.6, -.3] }); arm('l', b, { pole: [-1.4, -.6, -.3] }); nod(0, [.2, -.2, 0][j], [.12, -.12, 0][j]); sound(() => { Snd.ding(); }); kira_(V(0, 16, -78), 16, 8); await zzz(1.15); } u.kg = (u.kg || 0) + 1; nod(0, 0, 0); arm('r', [3.0, 7.0, 1.2]); arm('l', [-3.0, 7.0, 1.2]); const g = hime.g; sound(Snd.harp); await tw(2.0, q => { g.rotation.y = PI + TAU * ease(q); }); g.rotation.y = me.yaw = PI; hearts(V(0, 18, -70), 16); sound(() => { Snd.chime(); say('うん、かんぺき！'); }); await zzz(1.0); rest(); face(.1); cam(27, 36, 0, 12, 0, .1, .06); me.hop = 1; await zzz(1.3); face(null); cam(null);
  };

  /* ---- ちょきちょき：はさみで きって、ハートの つながり ---- */
  const haGeo = once(() => { const g = heartGeo().clone(); g.scale(1, 1, .42); g.computeVertexNormals(); return litConst(g, 235); });
  const choki = async u => {
    const [, , a] = P_('saidan'), o = loc('saidan', -6, 0, 12.5), n = 9, C = Math.floor(rnd() * 12), L = Array.from({ length: n }, (_, i) => M(haGeo(), ohPatch(Mat.plain(SHI.IRO[(C + (i % 3) * 4) % 11].a, .5)), { s: 1.15 })), cv = V(); await walk(o.x, o.z, a + PI); say('はさみで、ちょきちょき！'); cam(28, 37, 2, 10.6, -2, a * .5, .12); smile(2);
    const kami = M(litConst(new T.BoxGeometry(3.4, 3.8, .22), 235), ohPatch(Mat.plain(SHI.IRO[C % 11].a, .6))); kami.visible = false; W().s.add(kami);
    const pos = (i, sp, out) => { const t = (i / (n - 1) - .5) * 2; return out.set(t * 5.4 * sp, 11.5 - 1.6 * (1 - t * t) * sp, 4.2 + .9 * (1 - t * t) * sp).applyMatrix4(hime.g.matrixWorld); };
    try {
      await take('hasami', 'r', { p: [.2, .1, .5], e: [0, .6, 0], grip: 1 }); face(.12); await zzz(.3); kami.visible = true; every(.001, () => { kami.position.copy(V(-.5, 9.9, 5.2).applyMatrix4(hime.g.matrixWorld)); kami.rotation.set(-.15, hime.g.rotation.y, .06); }); arm('l', [-1.9, 9.4, 4.6], { pole: [-1.4, -.7, 0] }); sound(Snd.pop); await zzz(.5);
      for (let j = 0; j < 4; j++) { arm('r', [1.9 - j * .15, 9.2 + j * .45, 5.2], { pole: [1.5, -.5, 0] }); nod(.10, -.05, 0); await zzz(.20); sound(Snd.choki); N('hasami').scale.set(1, 1, .55); spark(V(.9 - j * .2, 9.6 + j * .4, 5.6).applyMatrix4(hime.g.matrixWorld), 9, { kinds: [1, 2], cols: [SHI.IRO[C % 11].a, '#ffffff', '#ffe48a'], v: 3, up: 2, g: -9, size: [.3, .7], life: [.5, 1.1] }); await zzz(.16); N('hasami').scale.set(1, 1, 1); await zzz(.14); }
      A.home('hasami'); kami.visible = false; every(0); L.forEach((h, i) => { W().s.add(h); }); sound(() => { Snd.harp(); say('ハートが、いっぱい！'); }); arm('r', [5.6, 11.7, 3.4], { pole: [1.3, -.7, -.2] }); arm('l', [-5.6, 11.7, 3.4], { pole: [-1.3, -.7, -.2] }); smile(5); let sp = .04; const put_ = () => L.forEach((h, i) => { pos(i, sp, h.position); h.rotation.set(0, hime.g.rotation.y, .16 * Math.sin(now_() * 3 + i)); }); put_(); await tw(.9, q => { sp = .04 + .96 * back1(q); put_(); }); every(.001, () => { put_(); if (rnd() < .3) spark(L[Math.floor(rnd() * n)].position.clone(), 1, { kinds: [6, 0], cols: ['#ffffff', '#fff3b0'], v: 1, up: .6, g: 0, size: [.4, 1], life: [.4, .8] }); }); cam(20, 27, 0, 12, 0, .12, .06); await zzz(1.9); every(0);
      /* 台の まえに かざる */
      if (u.hearts) u.hearts.forEach(h => { h.removeFromParent(); h.material.dispose(); }); u.hearts = L; cam(30, 39, 2, 10, -3, a * .6, .12); const F = L.map(h => h.position.clone()), Q = L.map((_, i) => { const t = (i / (n - 1) - .5) * 2; return loc('saidan', t * 11.6, 5.2 - 1.4 * (1 - (((i % 4) - 2) / 2) ** 2) * 0 - .9 * Math.abs(Math.sin(i / (n - 1) * PI * 2)), 6.9); }); rest(); sound(Snd.fly); await tw(1.0, q => L.forEach((h, i) => { const e = ease(cl01(q * 1.5 - i * .05)); h.position.lerpVectors(F[i], Q[i], e); h.position.y += arc(e) * 3; h.rotation.set(0, mix(.12, a, e), 0); h.scale.setScalar(mix(1.15, .95, e)); })); L.forEach((h, i) => { h.position.copy(Q[i]); h.rotation.y = a; }); u.ito && u.ito.removeFromParent(); sound(Snd.chime); await yay('かわいく、かざれたね！', { t: 1.3 });
    } finally { every(0); A.home('hasami'); N('hasami').scale.set(1, 1, 1); kami.removeFromParent(); kami.geometry.dispose(); kami.material.dispose(); if (u.hearts !== L) L.forEach(h => { h.removeFromParent(); h.material.dispose(); }); rest(); nod(0, 0, 0); face(null); cam(null); }
  };
  const now_ = () => HEYA.time.value;

  /* ---- ボタンの びん：ぽーんと とびだして、ころころ ---- */
  const boGeo = once(() => { const P = [[0, 0], [.86, 0], [1, .12], [1, .24], [.88, .32], [.76, .25], [.68, .17], [0, .17]], g = new T.LatheGeometry(P.map(([x, y]) => new T.Vector2(x, y)), 26), h = [0, 1, 2, 3].map(i => at3_(new T.CylinderGeometry(.12, .12, .05, 10), .24 * Math.cos(i * PI / 2 + PI / 4), .165, .24 * Math.sin(i * PI / 2 + PI / 4))); const m = merge([g, ...h]), n = m.attributes.position.count, c = new Float32Array(n * 3).fill(1), g0 = g.attributes.position.count; for (let i = g0; i < n; i++) c.fill(.42, i * 3, i * 3 + 3); m.setAttribute('color', new T.BufferAttribute(c, 3)); return m; });
  const at3_ = (g, x, y, z) => { g.translate(x, y, z); return g; };
  const botan = async u => {
    const jar = loc('saidan', 11, 12.9, -1.6), o = loc('saidan', 13, 0, 12), a = P_('saidan')[2], n = 54, cols = ['#ff7fb0', '#7cc8f4', '#ffd25a', '#b794f6', '#7fdcb4', '#ff8f6a', '#fff4ea'], mt = Phys({ color: '#ffffff', vertexColors: true, roughness: .22, clearcoat: .8, envMapIntensity: 1.1 }), im = new T.InstancedMesh(boGeo(), mt, n), D = new T.Object3D(); im.frustumCulled = false; im.castShadow = false;
    const S = Array.from({ length: n }, (_, i) => { const b = rnd() * TAU, r = 5 + rnd() * 15; im.setColorAt(i, new T.Color(cols[i % 7])); return { x: jar.x + Math.sin(b) * r + 3, z: Math.max(jar.z - 3, jar.z + 8 + Math.cos(b) * r * .8), h: 9 + rnd() * 9, t0: i * .018, s: .62 + rnd() * .5, rx: rnd() * 9, ry: rnd() * 6, T: 1.0 + rnd() * .5 }; }), G_ = W().u.h; let back_ = 0;
    await walk(o.x, o.z, a + PI); say('ボタンの びん、あけてみよう！'); cam(30, 40, 0, 10.5, -3, a * .5, .14); arm('r', [1.0, 13.0, 4.8], { pole: [1.4, -.6, 0] }); arm('l', [-1.0, 13.0, 4.8], { pole: [-1.4, -.6, 0] }); await zzz(.9); const f = N('futab'), fy = f.userData.y0;
    const put_ = t => { S.forEach((q, i) => { let k = cl01((t - q.t0) / q.T), fl = Math.max(.1, G_(q.x, q.z, 0) + .1), x = mix(jar.x, q.x, k), z = mix(jar.z, q.z, k), y = mix(jar.y, fl, k) + arc(k) * q.h, r = (1 - k) * 1, b = t - q.t0 - q.T; if (b > 0 && b < .5) { y += Math.abs(Math.sin(b * TAU)) * 2.4 * (1 - b * 2); } if (back_ > 0) { const e = ease(cl01(back_ * 1.6 - i / n * .6)); x = mix(x, jar.x, e); z = mix(z, jar.z, e); y = mix(y, jar.y - 2, e) + arc(e) * 7; r = e < 1 ? arc(e) : 0; } D.position.set(x, y, z); D.rotation.set(q.rx * r, q.ry, q.rx * r * .7); D.scale.setScalar(t < q.t0 || back_ >= 1 ? .001 : q.s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); }); im.instanceMatrix.needsUpdate = true; };
    try {
      put_(0); W().s.add(im); sound(() => { Snd.pop(); Snd.boing(); }); void tw(.5, q => { f.position.y = fy + 5 * ease(q); f.rotation.z = -.5 * ease(q); }).catch(() => {}); puni(f, .1, .3); let t = 0; every(.001, dt => { t += dt; put_(t); }); kira_(jar, 40, 10, cols); smile(5); rest(); arm('r', HAI, { pole: [1.3, -.7, -.3] }); arm('l', [-HAI[0], HAI[1], HAI[2]], { pole: [-1.3, -.7, -.3] }); say('わあ、ボタンが いっぱい！'); for (let j = 0; j < 8; j++) { await zzz(.14); sound(() => { Snd.tone(j); if (j % 2) Snd.pon(); }); } face(.2); me.hop = 2; await zzz(1.3); rest(); sound(() => { Snd.fly(); say('おかたづけ！'); }); arm('r', [3.2, 11.5, 3.2], { pole: [1.4, -.6, 0] }); await tw(1.5, q => { back_ = q; if (rnd() < .4) sound(() => Snd.tone(Math.floor(q * 8))); }); await tw(.35, q => { f.position.y = mix(fy + 5, fy, ease(q)); f.rotation.z = -.5 * (1 - q); }); sound(Snd.ding); puni(f, .12, .3); kira_(jar, 24, 6); await yay('ぜんぶ、もどったよ！', { t: 1.1 });
    } finally { every(0); im.removeFromParent(); im.dispose(); mt.dispose(); f.position.y = fy; f.rotation.z = 0; rest(); face(null); cam(null); }
  };

  return {
    need: () => Promise.resolve(),
    pets: [['usagi', 'usagi', [['#fffdfb', '#fff0f4', '#ffb0c4', '#5a3440', '#ffffff'], '#ff7fa8'], { side: 1 }], ['inu', 'inu', [['#fff2dc', '#f6d9b0', '#ffb9b4', '#4a2f2a', '#ffffff'], '#a98bf0']], ['usagi', 'usagi2', [['#d9b48c', '#fff4e6', '#f3a9a0', '#4a2c22', '#fff6ea'], '#8fd0b0'], { still: 1, p: () => { const [x, z, a] = P_('usagi2'); return [x, z, a, 5.6]; } }], ['pen', 'pen', [undefined, '#ff7fa8']], ['neko', 'neko', [['#f4f0fa', '#b9a8d8'], '#ffd25a'], { still: 1, nap: 1, p: () => { const [x, z, a] = P_('neko'); return [x, z, a, 1.2]; } }]],
    /* 台の上と、ショーの道は 一段 高い */
    h: (x, z) => { const [bx, bz] = P_('butai'), [rx, z0, z1] = P_('run'), r = Math.hypot(x - bx, z - bz), q = z > z1 ? Math.hypot(x - rx, z - z1) : Math.abs(x - rx); return Math.max(2.0 * step(18.6, 15.6, r), z > z0 - 12 ? 1.78 * step(11.8, 9.9, q) : 0); },
    setup(u) { const [x, z, a] = P_('torso'); u.te = G(); u.te.position.set(x, TY, z); u.te.rotation.y = a; W().s.add(u.te); u.nodes.te = u.te; u.code = A.shiNow() || SHI.enc(SHI.DEF); kiseru(u, u.code); const m = A.utsusu(11.5, 22.6); m.position.set(0, 4.5, P_('kagami')[1] + 1.95); W().s.add(m); W().sugatami = m; u.nodes.sanmen = m; },
    tick(u, dt) {
      if (rnd() < dt * 2.2) { const [x, z] = P_('torso'); spark(V(x + (rnd() - .5) * 9, 2 + rnd() * 11, z + 4), 1, { kinds: [6, 0], cols: iro(u.code), v: .3, up: .6, g: 0, size: [.5, 1.1], life: [.6, 1.1] }); } if (rnd() < dt * 4) { const [rx, z0, z1] = P_('run'); spark(V(rx + (rnd() - .5) * 20, 2 + rnd() * 8, mix(z0, z1, rnd())), 1, { kinds: [6, 0], cols: KIN, v: .3, up: .8, g: 0, size: [.4, 1.0], life: [.8, 1.6] }); }
    },
    spots: [
      { k: 'shita', at: () => { const [x, z] = P_('torso'); return [x, 18.6, z]; }, n: ['te'], go: shitate, pri: 90 },
      { k: 'mishi', at: () => { const p = loc('mishin', 0, 13.5, 0); return [p.x, p.y, p.z]; }, n: ['wheel', 'hari', 'fumi'], go: mishin },
      { k: 'nuno', at: () => { const p = loc('kake', 0, 20.5, 0); return [p.x, p.y, p.z]; }, n: ['maki0', 'maki1', 'maki2'], go: kuru },
      { k: 'ome', at: () => { const [x, z] = P_('ome'); return [x, 18.5, z]; }, go: ome(-1) },
      ...[0, 1, 2, 3, 4].map(i => ({ k: 'ome', hide: true, at: [0, 0, 0], n: ['ome' + i], go: ome(i) })),
      { k: 'show', at: () => { const [x, , z] = P_('run'); return [x, 15, z - 22]; }, go: show, pri: 45 },
      { k: 'kagami', at: () => [0, 31, -78], n: ['sanmen'], go: kagami },
      { k: 'hasa', at: () => { const p = loc('saidan', -6, 14.5, 0); return [p.x, p.y, p.z]; }, n: ['hasami'], go: choki },
      { k: 'botan', at: () => { const p = loc('saidan', 11, 19, -1.6); return [p.x, p.y, p.z]; }, n: ['futab'], go: botan }]
  };
};

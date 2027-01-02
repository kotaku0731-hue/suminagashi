/* ==========================================================
   くみたて：look から お姫さま1人をつくる
   ========================================================== */
const SLOTS = { dress: DRESS, hair: HAIR, head: HEAD, neck: NECK, shoes: SHOES, hand: HAND };
const colsOf = (s, i) => s === 'hair' ? HAIRC : SLOTS[s][i].cols;
const dark = (h, m = .74) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * m).toString(16).padStart(2, '0')).join('');
const ribbonOf = k => k.h || k.m || (typeof k.b === 'string' ? k.b : k.a);
const tint = k => k.a || k.h || k.j || k.m || (Array.isArray(k.b) ? k.b[0] : k.b);
const sweep = o => o.traverse(x => { if (x.geometry && !KEEP.has(x.geometry)) x.geometry.dispose(); if (x.material) { ['map', 'emissiveMap', 'roughnessMap', 'alphaMap'].forEach(k => { if (x.material.isShaderMaterial) return; const t = x.material[k]; if (t && t.isCanvasTexture && ![TX.net(), TX.strand(), TX.strandSoft(), TX.glint()].includes(t) && !t.userData.keep) t.dispose(); }); x.material.dispose(); } });
const HEADS = KAO.heads, HEAD_DOWN = KAO.down;   // 頭の大きさと、首へのしずみ
/* どれすの丈を足首までにして、くつが見えるようにする */
const HEM = .70, up = y => y < WAIST ? WAIST - (WAIST - y) * HEM : y;
function hemUp(g) {
  if (g.userData.fin) return g;
  g.traverse(x => { if (x.userData.unit) x.traverse(c => { if (c !== x) c.userData.inU = true; }); });   // ひとかたまりの飾りは、形をくずさずに 場所だけ動かす
  g.traverse(x => {
    if (x === g || x.userData.furIn || x.userData.inU) return; const own = x.position.lengthSq() > 0;
    if (x.isInstancedMesh) { const a = x.instanceMatrix.array; for (let i = 13; i < a.length; i += 16) a[i] = up(a[i]); } else if (own) x.position.y = up(x.position.y);
    else if ((x.isMesh || x.isPoints) && !x.parent.userData.moved) { const p = x.geometry.attributes.position, a = p.array; for (let i = 1; i < a.length; i += 3) a[i] = up(a[i]); p.needsUpdate = true; if (x.isMesh) x.geometry.computeBoundingSphere(); }
    if (own) x.userData.moved = true;
  }); return g;
}
const rigBody = o => { o.children[0].userData.torso = true; o.traverse(x => { if (x.userData.leg) x.userData.torso = true; }); rigArms(o); ['open', 'grip', 'rest'].forEach(k => { const g = armGeo[k](); if (g.attributes.aArm) return; const P = g.attributes.position, w = new Float32Array(P.count * 4), p = V(); for (let i = 0; i < P.count; i++) { armWeight(p.fromBufferAttribute(P, i), w, i * 4); const s = p.x > 0 ? 1 : -1, b = s > 0 ? BONE.r : BONE.l; w[i * 4 + 2] = step(-.95, .95, V().copy(p).sub(b.E).dot(b.m)); } g.setAttribute('aArm', new T.BufferAttribute(w, 4)); }); };
class Hime {
  constructor(look) { this.g = G(); this.headM = { value: new T.Matrix4() }; this.org = { value: this.g.position }; this.fx = {}; this.move = swing(); this.arms = new Arms(); this.move.uArm = this.arms.u; ['body', 'face', 'dress', 'hair', 'head', 'neck', 'shoes', 'hand', 'megane'].forEach(k => { this.fx[k] = fxSet(this.org, undefined, this.move, { dress: V(8.9, 1 / 8, 1), hair: V(13.2, 1 / 9, .34) }[k]); this.fx[k].uSitK.value = k === 'dress' || k === 'body' || k === 'shoes' ? 1 : 0; }); this.sitTo = 0; this.strTo = 0; this.part = {}; this.look = null; this.headG = G(); this.headG.scale.setScalar(HEADS); this.headG.position.y = -12.55 * (HEADS - 1) - HEAD_DOWN; this.g.add(this.headG, this.arms.grip.r, this.arms.grip.l); this.nod = 0; this.set(look); }
  paint(o, k) { o.traverse(x => { if (x.material) fxOn(x.material, this.fx[k], { ink: Hime.ink }); }); }
  put(slot, obj, onHead) { const o = this.part[slot]; if (o) { o.removeFromParent(); sweep(o); } this.part[slot] = obj; if (obj) { this.paint(obj, { ear: 'neck', deco: 'dress', tsume: 'body', yubi: 'body', mimi: 'head' }[slot] || slot); obj.traverse(x => { if (slot === 'deco' || slot === 'tsume' || slot === 'yubi') x.raycast = () => {}; if (!x.userData.hit) x.userData.hit = slot; if (x.isMesh && x.castShadow && (x.isInstancedMesh && x.count > 40 || slot === 'neck' || slot === 'ear' || x.material.metalness > .5 || x.material.userData.tk)) x.castShadow = false; }); (onHead ? this.headG : this.g).add(obj); if (slot === 'body') { rigBody(obj); } else if (slot === 'dress' || slot === 'neck') rigArms(obj); else if (slot === 'hand') rigArms(obj, true); } }
  set(L) {
    this.next = L; if (!OH.d['h' + L.hair[0]]) { const want = L; ohHair(L.hair[0]).then(() => { if (this.next === want && this.g.parent) this.set(want); }).catch(() => {}); L = { ...L, hair: this.look ? this.look.hair : [OH.first, L.hair[1]] }; }
    const o = this.look, ch = (...k) => !o || k.some(x => String(o[x]) !== String(L[x])), col = (s) => SLOTS[s][L[s][0]].cols[L[s][1]];
    if (ch('skin')) { this.put('body', buildBody(SKIN[L.skin])); this.part.body.traverse(x => { x.userData.hit = 'dress'; }); this.legs = this.part.body.userData.legs; if (this.look) this.look.shoes = null; { const b = this.part.body.userData, f = b.hold; b.hold = on => { f(on); this.mochi = !!on; ['tsume', 'yubi'].forEach(k => this.part[k] && TSUME.awase(this.part[k], on)); }; } }
    if (ch('dress', 'mer', 'ten', 'ofu')) this.fx.dress.uMini.value = !L.mer && (L.ten || L.ofu || DRESS[L.dress[0]].mini) ? 1 : 0; const te = L.ten ? L.ten - 1 : 0, fu = L.ofu ? L.ofu - 1 : 0, rib_ = () => L.ofu ? OFU.C[fu].r : L.ten ? TENI.C[te].r : ribbonOf(col('dress'));   /* ofu：だいよくじょうの中では バスローブ（1〜6） */   /* ten：テニスコートの中では テニスウエア（1〜6） */
    if (ch('dress', 'mer', 'ten', 'ofu')) this.put('dress', L.mer ? NINGYO.make(L.mer - 1) : L.ofu ? ohDress(hemUp(OFU.dress(fu)), 'ofu') : L.ten ? ohDress(hemUp(TENI.dress(te)), 'ten') : ohDress(hemUp(DRESS3[L.dress[0]](col('dress')))));   /* 海の中では にんぎょの しっぽ */
    if (ch('skin', 'eye', 'hair')) { const f = buildFace(L, this.headM); if (this.face) this.face.dispose(); this.face = f.userData; this.put('face', f); if (this.part.hair) this.face.lit = this.part.hair.userData.lit; }
    if (ch('hair')) { this.put('hair', buildHair(L, rib_(), this.headM)); this.face.lit = this.part.hair.userData.lit; } else if (ch('dress', 'ten', 'ofu')) this.part.hair.userData.ribbon(rib_());
    if (ch('hair', 'skin')) this.part.body.userData.lit(this.part.hair.userData.torso);
    if (L.ofu) { if (ch('ofu')) this.put('head', ohDress(OFU.head(fu), 'headofu'), true); } else if (L.ten) { if (ch('ten')) this.put('head', ohDress(TENI.head(te), 'headten'), true); } else if (ch('head', 'ten', 'ofu')) { const h = L.head && ohDress(HEAD3[L.head[0]](col('head')), 'head' + L.head[0]), [k, y] = L.head ? [[.76, 14.95], [.78, 15.06], [.74, 15.08], [1.03, 14.55], [.86, 2.24], [.95, .99]][L.head[0]] || [1, 0] : [1, 0]; if (h && y && !h.userData.fin) { h.scale.multiplyScalar(k); h.position.y = y - .41; } this.put('head', h || null, true); }
    if (ch('neck', 'dress', 'mer', 'ten', 'ofu')) { neckFit(this.part.dress); const n = L.neck && NECK3[L.neck[0]](col('neck')); if (n) { n.n.add(wristlet(col('neck'), L.neck[0])); ohDress(n.n, 'neck' + L.neck[0]); } this.put('neck', n ? n.n : null); if (n) { const e = [1, -1].map(s => { const x = s > 0 ? n.e : n.e.clone(); x.position.set(s * .815, HEAD_Y - .60, .05); x.scale.multiplyScalar(.42); x.traverse(q => { if (q.geometry && !q.geometry.attributes.k_lit) { if (KEEP.has(q.geometry)) q.geometry = q.geometry.clone(); litConst(q.geometry, 232); } }); return x; }); this.put('ear', G(e), true); this.part.ear.traverse(x => { x.userData.hit = 'neck'; }); } else this.put('ear', null); }
    if (ch('shoes', 'skin', 'ten', 'ofu')) { (this.shoes || []).forEach(x => { x.removeFromParent(); sweep(x); }); this.shoes = [1, -1].map((s, i) => { const x = L.ofu ? ohDress(OFU.shoes(fu), 'shoesofu') : L.ten ? ohDress(TENI.shoes(te), 'shoesten') : ohDress(SHOES3[L.shoes[0]](col('shoes'), SKIN[L.skin]), 'shoes' + L.shoes[0]); x.position.set(0, -8, -.05); x.rotation.y = s * .2; x.scale.setScalar(1.4); x.traverse(y => { y.userData.hit = 'shoes'; }); this.paint(x, 'shoes'); this.legs[i].children[1].visible = false; this.legs[i].add(x); return x; }); }
    this.legs.forEach(l => { l.visible = !L.mer; });
    if (ch('mimi')) this.put('mimi', L.mimi ? YUUEN.head(L.mimi - 1) : null, true);   /* ゆうえんちの ひかるカチューシャ */
    if (ch('megane')) this.put('megane', L.megane ? ohDress(MEGANE3[L.megane[0]](col('megane')), 'megane' + L.megane[0]) : null, true);
    if (L.ten) { if (ch('ten', 'rake')) { const h = TENI.raket(L.rake || 0); h.position.copy(HOLD); h.quaternion.copy(TENI.MOCHI); this.put('hand', h); } } else if (ch('hand', 'ten')) { const h = L.hand && ohDress(HAND3[L.hand[0]](col('hand')), 'hand' + L.hand[0]); if (h) { h.position.copy(HOLD); const up = [V(.5, .84, .3), V(.12, .95, .3), V(.3, .94, -.14), V(.04, 1, .12), V(.56, .8, -.3), null, null, null, null, null, null, V(.40, .88, .26)][L.hand[0]]; if (up) h.quaternion.setFromUnitVectors(V(0, 1, 0), up.normalize()); } this.put('hand', h || null); }
    /* ドレスに はった宝石・つめの色・指輪 */
    if (String(o && o.deco || '') !== String(L.deco || '')) this.put('deco', L.deco && L.deco.length ? DECO.build(L.deco) : null);
    if ((o && o.tsume || 0) !== (L.tsume || 0)) { if (!L.tsume) this.put('tsume', null); else { if (!this.part.tsume) this.put('tsume', TSUME.nails()); this.part.tsume.userData.set(TSUME.dec(L.tsume)); } } if ((o && o.yubi || 0) !== (L.yubi || 0)) this.put('yubi', L.yubi ? TSUME.rings(HOSE.dec(L.yubi)) : null); ['tsume', 'yubi'].forEach(k => this.part[k] && TSUME.awase(this.part[k], !!(L.hand || L.ten)));
    if (ch('hand', 'skin', 'ten')) { this.part.body.userData.hold(!!(L.hand || L.ten)); this.arms.rest('r', !(L.hand || L.ten), !o); this.arms.rest('l', true, !o); }
    this.look = JSON.parse(JSON.stringify(L));
  }
  /* 布と髪のゆれ：からだの動きに、ばねのように遅れてついてくる */
  kick(v) { this.haneV = Math.max(this.haneV || 0, Math.min(1, v * .3)); this.fv = (this.fv || 0) + v * .2; }
  sim(dt, t) {
    this.face.sim(dt); this.arms.tick(dt, this.g); const oy = this.part.dress && this.part.dress.userData.oyogu; if (oy) oy(dt, this.swim || 0, this.sitTo, this.mage || 0);
    { const h = this.part.dress && this.part.dress.userData.hane; if (h) { const o = this.haneK === undefined ? 1 : this.haneK, w = this.sitTo > .1 || this.haneOff ? .42 : 1; this.haneK = o + (w - o) * Math.min(1, dt * 5); this.haneT = (this.haneT || 0) + dt * (2.1 + 9 * (this.haneV || 0)); this.haneV = (this.haneV || 0) * Math.exp(-1.3 * dt); h.forEach(q => { const e = q.userData.hane, k = this.haneK; q.scale.set(k, k, k); q.rotation.set(0, e * (.10 + (.09 + .34 * Math.min(1, this.haneV)) * Math.sin(this.haneT) + .75 * (1 - k)), e * .05 * Math.sin(this.haneT * .5)); }); } }   /* 羽：ゆっくり はばたく。すわると たたむ */
    { const m = this.part.dress && this.part.dress.userData.mawaru; if (m) { const o = m.userData.k === undefined ? 0 : m.userData.k, w = this.sitTo > .1 || this.haneOff || this.mawaOff ? 0 : 1, k = m.userData.k = o + (w - o) * Math.min(1, dt * 3); m.visible = k > .02; m.scale.set(Math.max(.02, k), 1, Math.max(.02, k)); m.rotation.y += dt * (.75 + 5 * (this.haneV || 0)); m.position.y = .35 * Math.sin(t * 1.3); } }   /* まわりに うかぶ宝石。すわると かくれる */
    { const m = this.move, a = m.uSit.value, to_ = oy ? 0 : this.sitTo, d = to_ - a; m.uYaw.value = this.g.rotation.y; if (Math.abs(d) > .001) m.uSit.value = a + d * Math.min(1, dt * 7); else m.uSit.value = to_; m.uStr.value += (this.strTo - m.uStr.value) * Math.min(1, dt * 8); const on = m.uSit.value < .4; if (on !== this.shade) { this.shade = on; ['dress', 'body', 'shoes'].forEach(k => { const o = this.part[k]; if (o) o.traverse(x => { if (x.userData.cs === undefined) x.userData.cs = x.castShadow; x.castShadow = on && x.userData.cs; }); }); } }
    const g = this.g, m = this.move; if (!this.was) this.was = { y: g.rotation.y, p: g.position.clone() }; if (this.tv === undefined) Object.assign(this, { tv: 0, fv: this.fv || 0, sx: 0, sz: 0 });
    let w = g.rotation.y - this.was.y; w = (((w + PI) % TAU + TAU) % TAU - PI) / dt; const v = g.position.clone().sub(this.was.p).divideScalar(dt), jump = v.length() > 70; if (jump) v.set(0, 0, 0); this.was.y = g.rotation.y; this.was.p.copy(g.position);
    const n = Math.ceil(dt / .017), h = dt / n, goT = Math.max(-1.15, Math.min(1.15, w * .06)), goF = Math.min(.24, Math.abs(w) * .024) + Math.max(-.05, -v.y * .012), gx = -v.x * .085 + .1 * Math.sin(t * .9), gz = -v.z * .085 + .08 * Math.sin(t * 1.3 + 1);
    for (let i = 0; i < n; i++) { const S = (x, k, goal) => { this[k] += ((goal - x) * 60 - this[k] * 6.4) * h; return x + this[k] * h; }; m.uTwirl.value = S(m.uTwirl.value, 'tv', goT); m.uFlare.value = Math.max(-.12, Math.min(.42, S(m.uFlare.value, 'fv', goF))); m.uSway.value.set(S(m.uSway.value.x, 'sx', gx), S(m.uSway.value.y, 'sz', gz)); }
  }
  mood(m, now) { this.face.mood(m, now); }
  dispose() { sweep(this.g); this.face.dispose(); }
}

/* 頭の向き：うなずき・かしげ・横（首のつけ根を中心に、首がなめらかに曲がる） */
const PIVOT = V(0, 11.785, -.268), HEADK = .94, headPose = (h, x = 0, y = 0, z = 0) => { const o = h.headG, e = new T.Euler(x, y, z, 'YXZ'); h.headM.value.makeRotationFromEuler(e).scale(V(HEADK, HEADK, HEADK)).setPosition(PIVOT.clone().sub(PIVOT.clone().multiplyScalar(HEADK).applyEuler(e))); o.rotation.copy(e); o.scale.setScalar(HEADS * HEADK); const base = V(0, -12.55 * (HEADS - 1) - HEAD_DOWN, 0); o.position.copy(base.sub(PIVOT).multiplyScalar(HEADK).applyEuler(e).add(PIVOT)); };   /* HEADK＝頭の大きさ（少女らしい体つきに すこし小さく） */

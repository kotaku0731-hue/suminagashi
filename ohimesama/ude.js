/* ==========================================================
   うで：かた・ひじ・手くびを動かす。腕と、袖・腕かざり・持ちものが いっしょに曲がる
   もとの姿勢の点に「どの骨につくか」の重みをつけておき、描くときに曲げる
   ========================================================== */
const BONE = (() => {
  const A = KAO.arm, S = SHO, r = { S: S.clone(), E: posed(V(...A.elbow[0])), W: posed(V(...A.wrist[0])), H: HOLD.clone() }, l = { S: S.clone().setX(-S.x), E: V(-A.elbow[1][0], A.elbow[1][1], A.elbow[1][2]), W: V(-A.wrist[1][0], A.wrist[1][1], A.wrist[1][2]) }; l.H = l.W.clone().add(l.W.clone().sub(l.E).normalize().multiplyScalar(.62)).add(V(.1, 0, .12));
  for (const b of [r, l]) { b.u = b.E.clone().sub(b.S); b.a = b.u.length(); b.u.normalize(); b.f = b.W.clone().sub(b.E); b.b = b.f.length(); b.f.normalize(); b.m = b.u.clone().add(b.f).normalize(); } return { r, l };
})();
const armWeight = (p, o, i) => { const s = p.x > 0 ? 1 : -1, b = s > 0 ? BONE.r : BONE.l, q = V(); o[i] = s; o[i + 1] = step(-.42, .5, q.copy(p).sub(b.S).dot(b.u)); o[i + 2] = step(-.38, .38, q.copy(p).sub(b.E).dot(b.m)); o[i + 3] = step(-.22, .22, q.copy(p).sub(b.W).dot(b.f)); };
/* その形が腕まわりの物か（すべての点が腕の線の近くにあるか） */
const nearArm = p => { const b = p.x > 0 ? BONE.r : BONE.l, q = V(), d = (a, u, l) => { q.copy(p).sub(a); const t = Math.max(0, Math.min(l, q.dot(u))); return q.addScaledVector(u, -t).length(); }; return Math.min(d(b.S, b.u, b.a), d(b.E, b.f, b.b + 1)); };
/* 胴（上着・おび）に付いた粒か：腕のそばにあっても、腕といっしょには動かさない */
const onTorso = p => { if (p.y < 8.2 || p.y > 11.6) return false; const b = onBody(Math.atan2(p.x, p.z), p.y, 0); return Math.hypot(p.x, p.z) < Math.hypot(b.x, b.z) + .24; };
function rigArms(root, all) {
  root.updateMatrixWorld(true); const inv = root.parent ? root.parent.matrixWorld.clone().invert() : new T.Matrix4(), m = new T.Matrix4(), p = V();
  root.traverse(x => {
    if (!x.geometry || x.userData.torso) return; const g = x.geometry, P = g.attributes.position; if (!P) return; m.multiplyMatrices(inv, x.matrixWorld);
    if (x.isInstancedMesh) { const n = x.count, w = new Float32Array(n * 4), I = x.instanceMatrix.array; let ok = 0; for (let i = 0; i < n; i++) { p.set(I[i * 16 + 12], I[i * 16 + 13], I[i * 16 + 14]).applyMatrix4(m); if (all || (Math.abs(p.x) > .8 && p.y > 6 && nearArm(p) < (p.y > 9.3 ? 1.05 : .3) && !onTorso(p))) { armWeight(p, w, i * 4); if (all) w.fill(1, i * 4, i * 4 + 4); ok++; } } if (ok) g.setAttribute('aArm', new T.InstancedBufferAttribute(w, 4)); return; }
    if (g.userData.armed && g.userData.armed !== x.uuid) { if (g.userData.armAll === !!all && g.attributes.aArm && g.userData.same) return; x.geometry = g.clone(); }
    const n = P.count, w = new Float32Array(n * 4); let hit = 0, minx = 9; for (let i = 0; i < n; i += Math.max(1, n >> 7)) { p.fromBufferAttribute(P, i).applyMatrix4(m); minx = Math.min(minx, Math.abs(p.x)); hit = Math.max(hit, nearArm(p)); }
    if (!all && !x.userData.arm && (minx < .72 || hit > (x.userData.bell ? 4.5 : 1.7))) return;
    const D = g.userData.drop; for (let i = 0; i < n; i++) { if (all) w.fill(1, i * 4, i * 4 + 4); else { p.fromBufferAttribute(P, i).applyMatrix4(m); if (D) p.y += D[i]; armWeight(p, w, i * 4); if (D) w[i * 4] *= 1 + D[i]; } } x.geometry.setAttribute('aArm', new T.BufferAttribute(w, 4)); x.geometry.userData.armed = x.uuid; x.frustumCulled = false;
  });
}
class Arms {
  constructor() { this.u = { value: Array.from({ length: 6 }, () => new T.Matrix4()) }; const mk = (b, s) => ({ b, s, w: b.W.clone(), goal: null, k: 0, pole: V(s * .9, -1, -.35), rot: new T.Quaternion(), rg: new T.Quaternion(), hand: new T.Matrix4(), home: null, hk: 0, aq: new T.Quaternion(), ag: 0, ak: 0 }); this.r = mk(BONE.r, 1); this.l = mk(BONE.l, -1); this.active = false; this.grip = { r: G(), l: G() }; }
  /* 何もしていないときの腕（少し外へひらいた、かわいい手）。null なら もとの姿勢 */
  rest(side, on, now) { const a = this[side], s = a.s; a.home = on ? Arms.HOME[side] : null; if (now) { a.hk = on ? 1 : 0; a.w.copy(a.goal || (on ? a.home.p : a.b.W)); } }
  /* 手くびを p（お姫さまの中の位置）へ。null で下ろす。rot = 手くびの返し */
  reach(side, p, { pole, rot, now, hand } = {}) { const a = this[side]; a.ag = p && hand ? 1 : 0; if (a.ag) { const q = Arms.turn(side, hand[0], hand[1]); if (a.ak < .02) a.aq.copy(q); a.at = q; } a.goal = p ? (p.isVector3 ? p.clone() : V(...p)) : null; a.pole.set(...(pole || [a.s * .9, -1, -.35])); a.rg.setFromEuler(new T.Euler(...(rot || [0, 0, 0]))); if (now) { a.k = a.goal ? 1 : 0; a.w.copy(a.goal || a.b.W); a.rot.copy(a.rg); } }
  tick(dt, root, speed = this.sp || 7) {
    const q = new T.Quaternion(), qf = new T.Quaternion(), M = new T.Matrix4(), X = V(), stretch = (u, k) => { const m = new T.Matrix4(), e = m.elements, j = k - 1; e[0] = 1 + j * u.x * u.x; e[5] = 1 + j * u.y * u.y; e[10] = 1 + j * u.z * u.z; e[1] = e[4] = j * u.x * u.y; e[2] = e[8] = j * u.x * u.z; e[6] = e[9] = j * u.y * u.z; return m; }, about = (from, rot, st, to, out) => out.makeTranslation(to.x, to.y, to.z).multiply(M.makeRotationFromQuaternion(rot)).multiply(st).multiply(new T.Matrix4().makeTranslation(-from.x, -from.y, -from.z));
    this.active = false; const e = 1 - Math.exp(-speed * dt);
    ['r', 'l'].forEach((side, i) => {
      const a = this[side], b = a.b, o = i * 3, U = this.u.value; a.k += ((a.goal ? 1 : 0) - a.k) * e; a.hk += ((!a.goal && a.home ? 1 : 0) - a.hk) * e; a.w.lerp(a.goal || (a.home ? (this.sw ? a.home.p.clone().add(V(0, .12 * Math.abs(this.sw), a.s * this.sw)) : a.home.p) : b.W), e);   /* sw=歩くときの 腕のふり */
       a.rot.slerp(a.rg, e); a.ak += (a.ag - a.ak) * e; if (a.at) a.aq.slerp(a.at, Math.min(1, e * 1.6)); if (!a.goal && !a.home && a.hk < .01 && a.k < .004 && a.w.distanceTo(b.W) < .01) { a.w.copy(b.W); a.k = 0; [0, 1, 2].forEach(j => U[o + j].identity()); a.hand.makeTranslation(b.H.x, b.H.y, b.H.z); } else {
        this.active = true; const d = X.copy(a.w).sub(b.S), L = d.length(), k = Math.max(1, L / (b.a + b.b) * 1.001), la = b.a * k, lb = b.b * k, dir = d.clone().normalize(), c = Math.max(-1, Math.min(1, (la * la + L * L - lb * lb) / (2 * la * L))), pr = la * c, h = la * Math.sqrt(Math.max(0, 1 - c * c)), n = b.E.clone().sub(b.S).lerp(V(a.s * .75, -.5, -.55), a.hk).lerp(a.pole.clone(), step(0, .5, a.k)); n.addScaledVector(dir, -n.dot(dir)).normalize(); const E = b.S.clone().addScaledVector(dir, pr).addScaledVector(n, h), uu = E.clone().sub(b.S).normalize(), uf = a.w.clone().sub(E).normalize();
        q.setFromUnitVectors(b.u, uu); about(b.S, q, stretch(b.u, k), b.S, U[o]); qf.setFromUnitVectors(b.f.clone().applyQuaternion(q), uf).multiply(q); about(b.E, qf, stretch(b.f, k), E, U[o + 1]); const qh = qf.clone().multiply(a.rot); if (a.hk > .001) qh.slerp(Arms.HOME[side].q, a.hk); if (a.ak > .001) qh.slerp(a.aq, a.ak); about(b.W, qh, new T.Matrix4(), a.w, U[o + 2]); a.hand.copy(U[o + 2]).multiply(M.makeTranslation(b.H.x, b.H.y, b.H.z)); }
      const g = this.grip[side]; if (g.children.length) { a.hand.decompose(g.position, g.quaternion, g.scale); }
    });
    this.sw = 0;
    if (root) { root.updateMatrixWorld(); const W = root.matrixWorld, I = W.clone().invert(); this.u.value.forEach(m => m.premultiply(W).multiply(I)); }   // 画面の中の向きに合わせる
  }
}
{ /* 手の向き：指のさす方向と、手のひらの向きで決める */
  const F = (d, n) => { const x = V(...d).normalize(), y = V(...n); y.addScaledVector(x, -y.dot(x)).normalize(); return new T.Matrix4().makeBasis(x, y, V().crossVectors(x, y)); }, inv = { r: F(BONE.r.H.clone().sub(BONE.r.W).toArray(), [-.62, .76, -.02]).invert(), l: F(BONE.l.H.clone().sub(BONE.l.W).toArray(), [.90, .20, .30]).invert() };
  Arms.turn = (side, dir, palm) => new T.Quaternion().setFromRotationMatrix(F(dir, palm).multiply(inv[side]));
  Arms.HOME = { r: { p: V(2.86, 7.86, .22), q: Arms.turn('r', [.84, -.26, .30], [-.32, -.93, .04]) }, l: { p: V(-2.86, 7.86, .22), q: Arms.turn('l', [-.84, -.26, .30], [.32, -.93, .04]) } };
}

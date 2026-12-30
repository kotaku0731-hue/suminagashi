/* ==========================================================
   肌と髪の素材
   ========================================================== */
const SUN = { dir: { value: V(-.42, .6, .68).normalize() }, tint: { value: new T.Color('#ffffff') }, line: { value: .0011 } };   // 光の向き・部屋の明るさの色
const b64 = (s, K) => new K(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
const skinMat = (sk, o = {}) => { const m = Phys({ color: sk.b, roughness: .5, sheen: .3, sheenColor: new T.Color(sk.k), sheenRoughness: .5, envMapIntensity: .75, ...o }); m.userData.look = 'skin'; return m; };
const hairMat = h => { const m = Phys({ color: h.b, map: TX.strandSoft(), normalMap: TX.strandN(), normalScale: new T.Vector2(.2, .2), roughness: .46, anisotropy: .6, envMapIntensity: .46, vertexColors: true, side: T.DoubleSide }); if (h.lift) m.color.multiplyScalar(h.lift); m.userData.look = 'hair'; m.userData.hi = { value: new T.Color(h.l) }; return m; };

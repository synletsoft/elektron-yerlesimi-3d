// Orbital şekilleri: kürenin her noktası, açısal dalga fonksiyonunun büyüklüğü kadar dışarı itilir.
// Dalga fonksiyonunun işareti (faz) iki ayrı tonla gösterilir.
import * as THREE from '../vendor/three.bundle.min.js';

// Gerçek küresel harmoniklerin açısal kısımları (x, y, z birim küre üzerinde).
const ANGULAR = {
  s: () => 1,
  px: (x) => x,
  py: (x, y) => y,
  pz: (x, y, z) => z,
  dxy: (x, y) => 2 * x * y,
  dyz: (x, y, z) => 2 * y * z,
  dxz: (x, y, z) => 2 * x * z,
  dx2y2: (x, y) => x * x - y * y,
  dz2: (x, y, z) => (3 * z * z - 1) / 2,
};

const cache = {};

/** name: 's' | 'px' | ... | 'dz2'. Orbitalin z ekseni sahnede yukarı (y) bakar. */
export function orbitalGeometry(name, detail = 36) {
  const key = name + ':' + detail;
  if (cache[key]) return cache[key];
  const geo = new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7));
  const pos = geo.attributes.position;
  const n = pos.count;
  const col = new Float32Array(n * 3);
  const f = ANGULAR[name];
  const v = new THREE.Vector3();
  const val = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    val[i] = f(v.x, -v.z, v.y);
    max = Math.max(max, Math.abs(val[i]));
  }
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const r = name === 's' ? 0.74 : Math.pow(Math.abs(val[i]) / max, 0.8);
    pos.setXYZ(i, v.x * r, v.y * r, v.z * r);
    // faz: artı loblar açık, eksi loblar koyu ton
    const tone = name === 's' ? 0.82 + 0.18 * v.y : val[i] >= 0 ? 1 : 0.62;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = tone;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  cache[key] = geo;
  return geo;
}

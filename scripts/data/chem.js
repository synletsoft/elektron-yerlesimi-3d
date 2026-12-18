// Kimya verisi ve elektron dizilimiyle ilgili saf (yan etkisiz) hesaplar.

/** Alt katmanların dolma sırası (Aufbau): 4s, 3d'den önce gelir. */
export const SUBS = ['1s', '2s', '2p', '3s', '3p', '4s', '3d'];

export const ORBITALS = { s: 1, p: 3, d: 5 };

/** Oyunun renk dili: s mercan, p şeftali, d gök mavisi. */
export const COLORS = {
  s: { base: 0xff8f88, deep: 0xf2564e, edge: 0xb9574f, css: '#FF8F88' },
  p: { base: 0xffcf8b, deep: 0xf79a3c, edge: 0xcb7d51, css: '#FFCF8B' },
  d: { base: 0x72ceff, deep: 0x2f9be8, edge: 0x427a9b, css: '#72CEFF' },
};

/** Bağıl enerji diyagramındaki yükseklikler (sahne birimi). Katman içi aralık, katmanlar arası aralıktan küçüktür. */
export const LEVEL_Y = { '1s': 0, '2s': 0.5, '2p': 0.79, '3s': 1.21, '3p': 1.5, '4s': 1.92, '3d': 2.21 };

/** Orbital şekilleri: her kutunun içinde parlayan açısal dağılım. */
export const SHAPES = {
  s: ['s'],
  p: ['px', 'py', 'pz'],
  d: ['dxy', 'dyz', 'dxz', 'dx2y2', 'dz2'],
};

export const ELEMENTS = [
  ['H', 'Hidrojen'], ['He', 'Helyum'], ['Li', 'Lityum'], ['Be', 'Berilyum'], ['B', 'Bor'],
  ['C', 'Karbon'], ['N', 'Azot'], ['O', 'Oksijen'], ['F', 'Flor'], ['Ne', 'Neon'],
  ['Na', 'Sodyum'], ['Mg', 'Magnezyum'], ['Al', 'Alüminyum'], ['Si', 'Silisyum'], ['P', 'Fosfor'],
  ['S', 'Kükürt'], ['Cl', 'Klor'], ['Ar', 'Argon'], ['K', 'Potasyum'], ['Ca', 'Kalsiyum'],
  ['Sc', 'Skandiyum'], ['Ti', 'Titanyum'], ['V', 'Vanadyum'], ['Cr', 'Krom'], ['Mn', 'Mangan'],
  ['Fe', 'Demir'], ['Co', 'Kobalt'], ['Ni', 'Nikel'], ['Cu', 'Bakır'], ['Zn', 'Çinko'],
  // oyunun dışında kalan, periyodik tabloda 4. periyodu tamamlayan elementler
  ['Ga', 'Galyum'], ['Ge', 'Germanyum'], ['As', 'Arsenik'], ['Se', 'Selenyum'], ['Br', 'Brom'], ['Kr', 'Kripton'],
];

export const MAX_Z = 30;

/** En bol izotopun nötron sayısı (Z = 1…30): çekirdek modeli bu sayılarla kurulur. */
export const NEUTRONS = [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20, 24, 26, 28, 28, 30, 30, 32, 30, 34, 34];

export const symbol = (z) => ELEMENTS[z - 1][0];
export const elName = (z) => ELEMENTS[z - 1][1];

/** Nötr atomun temel hâl dizilimi: { '1s': 2, ... }. Cr ve Cu küresel simetri nedeniyle 4s¹ ile biter. */
export function configOf(z) {
  const cfg = {};
  let left = z;
  for (const sub of SUBS) {
    const cap = ORBITALS[sub[1]] * 2;
    const n = Math.min(cap, left);
    if (n > 0) cfg[sub] = n;
    left -= n;
  }
  if (z === 24 || z === 29) {
    cfg['4s'] = 1;
    cfg['3d'] = z === 24 ? 5 : 10;
  }
  return cfg;
}

/** Katman elektron dağılımı: [K, L, M, N]. */
export function shellsOf(cfg) {
  const out = [0, 0, 0, 0];
  for (const sub in cfg) out[+sub[0] - 1] += cfg[sub];
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
}

/** Periyodik tablodaki yer: periyot, IUPAC grup numarası, blok. */
export function placeOf(z) {
  const rows = [
    [1, 2],
    [3, 10],
    [11, 18],
    [19, 36],
  ];
  const period = rows.findIndex(([a, b]) => z >= a && z <= b) + 1;
  const start = rows[period - 1][0];
  const k = z - start; // periyottaki sırası (0 tabanlı)
  let group;
  if (period === 1) group = z === 1 ? 1 : 18;
  else if (period <= 3) group = k < 2 ? k + 1 : k + 11;
  else group = k + 1;
  const block = z === 2 ? 's' : group <= 2 ? 's' : group <= 12 ? 'd' : 'p';
  return { period, group, block };
}

const GROUP_AB = { 1: '1A', 2: '2A', 13: '3A', 14: '4A', 15: '5A', 16: '6A', 17: '7A', 18: '8A', 3: '3B', 4: '4B', 5: '5B', 6: '6B', 7: '7B', 8: '8B', 9: '8B', 10: '8B', 11: '1B', 12: '2B' };
export const groupAB = (g) => GROUP_AB[g];

/** Valans elektron sayısı. Program ilk 20 elementi kapsar; geçiş metalleri için null döner. */
export function valenceOf(z) {
  if (z > 20) return null;
  if (z === 2) return 2;
  const { group } = placeOf(z);
  return group <= 2 ? group : group - 10;
}

/** Küresel simetri: dolan son alt katman yarı dolu ya da tam doluysa (s¹, s², p³, p⁶, d⁵, d¹⁰). */
export function isSpherical(cfg) {
  let last = null;
  for (const sub of SUBS) if (cfg[sub]) last = sub;
  if (!last) return false;
  const cap = ORBITALS[last[1]] * 2;
  return cfg[last] === cap || cfg[last] === cap / 2;
}

const NOBLE = [
  [18, 'Ar'],
  [10, 'Ne'],
  [2, 'He'],
];

/** Dizilimi HTML olarak yazar: 1s<sup>2</sup> 2s<sup>2</sup> ... İstenirse soy gaz kısaltmasıyla.
 *  Her terim alt katman türüne göre sınıflanır (cf s | p | d): arayüzde kutularla aynı renkte görünür. */
export function configHtml(cfg, short = false) {
  let subs = SUBS.filter((s) => cfg[s]);
  let lead = '';
  if (short) {
    const total = subs.reduce((n, s) => n + cfg[s], 0);
    for (const [zn, sym] of NOBLE) {
      if (total > zn) {
        const core = configOf(zn);
        if (Object.keys(core).every((s) => cfg[s] === core[s])) {
          lead = `<span class="cf core">[${sym}]</span> `;
          subs = subs.filter((s) => !core[s]);
        }
        break;
      }
    }
  }
  return lead + subs.map((s) => `<span class="cf ${s[1]}">${s}<sup>${cfg[s]}</sup></span>`).join(' ');
}

/** ₆C biçiminde atom numaralı sembol. */
export const zSym = (z) => `<sub>${z}</sub>${symbol(z)}`;

/** Katman dağılımını ders kitabı gösterimiyle yazar: 2) 8) 1) */
export const shellsText = (sh) => sh.map((n) => `${n})`).join(' ');

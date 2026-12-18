// Sahnenin iki görünümü: koyu laboratuvar stüdyosu ve inci beyazı stüdyo.
// Arayüzün renkleri style.css içindedir; buradaki değerler yalnızca 3B sahneyi boyar.
// Renklerin anlamı iki görünümde de aynıdır: mercan / şeftali / gök mavisi = s / p / d,
// yeşil ve kırmızı = kural durumu, kehribar = eylem ve enerji.

export const PALETTES = {
  // ---------- koyu: ışık ekleyen parıltılar, kendi ışığı olan kutular ----------
  dark: {
    lights: {
      hemi: [0xe6e4ff, 0x2a2740, 1.05],
      key: [0xfff1de, 2.2],
      fill: [0xa9bcff, 0.6],
      rim: [0xb9a6ff, 1.1],
      env: 0.5,
      exposure: 1,
    },
    env: {
      light: 0,
      deep: 0x0a0a11, // fonun üstü
      haze: 0x1a1a29, // ufuk
      cool: 0x7f86ff, // ışık havuzu: düşük enerji
      warm: 0xffb85c, // ışık havuzu: yüksek enerji
      alert: 0xff5446,
      floor: 0x12121b,
      line: 0xb9b4ff, // altıgen örgü
      shade: [0.5, 0.5, 0.5], // kaidenin temas gölgesi (çarpan)
      side: { color: 0x1c1b28, roughness: 0.36, metalness: 0.5, pearl: 0 },
      top: { roughness: 0.62, metalness: 0.1, pearl: 0 },
      strip: 0xffb43b,
      stripAlert: 0xff5446,
      tex: {
        base: ['#1d1c2a', '#171621', '#101018'],
        inlay: '#ffb43b',
        ring: 'rgba(255,255,255,0.2)',
        rings: 'rgba(255,255,255,0.055)',
        tickLong: 'rgba(255,255,255,0.34)',
        tick: 'rgba(255,255,255,0.16)',
        text: 'rgba(255,255,255,0.46)',
      },
    },
    diagram: {
      ok: 0x32d74b,
      no: 0xff453a,
      tint: 0xffb43b,
      energy: 0xffe21a,
      energyAlert: 0xff5a3c,
      meniscus: 0xfff7a8,
      glowTop: 0xfff59a,
      glowOpacity: 0.55,
      glowTopOpacity: 0.8,
      tube: { glass: 0xffffff, glassOpacity: 0.3, empty: 0x1b1a28, emptyRough: 0.5, emptyMetal: 0.2 },
      foot: { color: 0x3a394f, roughness: 0.36, metalness: 0.5 },
      tick: 0xf2f0ff,
      shelf: { color: 0xc9cdf2, emissive: 0x4d5285, glow: 0.55, hiGlow: 0.55, opacity: 0.5 },
      tile: {
        s: { base: 0xff8f88, deep: 0xf2564e, edge: 0xb9574f },
        p: { base: 0xffcf8b, deep: 0xf79a3c, edge: 0xcb7d51 },
        d: { base: 0x72ceff, deep: 0x2f9be8, edge: 0x427a9b },
        glow: 0.3, // kutuların kendi ışığı (koyu sahnede renkleri canlı tutar)
        hi: 0.62,
        front: 0.66,
        back: 0.5,
        orbOpacity: [0.2, 0.62, 0.96],
        orbGlow: [0.2, 0.45, 0.7],
      },
      hover: 0xffffff,
      blob: { color: 0x05050a, rack: 0.6, atom: 0.36, card: 0.5 },
      halo: { color: 0xffc98a, opacity: 0.42 },
      ring: { color: 0xcfc4ff, on: 0.55, off: 0.13 },
      electronGlow: 0.55,
      proton: 0xff6f61,
      neutron: 0xd8d3e6,
      card: { color: 0xdcd8ef, emissive: 0x6e6a92, glow: 0.22, ghost: 0xc4bfda },
      spark: [0xfff3a0, 0xffffff],
      flash: 0xffffff,
      noble: 0x72ceff, // soy gaz ışıltısı
    },
  },

  // ---------- açık: gölgeyle derinlik, doygun ve kenarı belirgin kutular ----------
  light: {
    lights: {
      hemi: [0xffffff, 0xd9d8e6, 1.2],
      key: [0xfffaf2, 2.1],
      fill: [0xdfe6ff, 0.5],
      rim: [0xffffff, 0.7],
      env: 0.8,
      exposure: 1,
    },
    env: {
      light: 1,
      deep: 0xd9dbe7,
      haze: 0xf3f2f1,
      cool: 0xcdd1f6,
      warm: 0xffd7a0,
      alert: 0xff9c90,
      floor: 0xf0efee,
      line: 0x8086a8,
      shade: [0.72, 0.73, 0.8],
      // sedef: ince film girişimi, eğik bakışta çok hafif renk oyunu (yalnızca yüksek ve orta kalitede)
      side: { color: 0xecebef, roughness: 0.26, metalness: 0.06, pearl: 0.85 },
      top: { roughness: 0.42, metalness: 0.02, pearl: 0.85 },
      strip: 0xf5a623,
      stripAlert: 0xff5446,
      tex: {
        base: ['#f2f1f4', '#eae9ef', '#dedee8'],
        inlay: '#f2a41f',
        ring: 'rgba(40,42,74,0.2)',
        rings: 'rgba(40,42,74,0.07)',
        tickLong: 'rgba(40,42,74,0.4)',
        tick: 'rgba(40,42,74,0.2)',
        text: 'rgba(40,42,74,0.62)',
      },
    },
    diagram: {
      ok: 0x22b14c,
      no: 0xe5352b,
      tint: 0xf59a00,
      energy: 0xffab00,
      energyAlert: 0xff4a36,
      meniscus: 0xffd15c,
      glowTop: 0xffc24d,
      glowOpacity: 0.3,
      glowTopOpacity: 0.45,
      tube: { glass: 0xcfd5ec, glassOpacity: 0.46, empty: 0xc9ccdb, emptyRough: 0.45, emptyMetal: 0.1 },
      foot: { color: 0xc9ccd8, roughness: 0.3, metalness: 0.7 },
      tick: 0x666a8a,
      shelf: { color: 0x9da2c2, emissive: 0x000000, glow: 0, hiGlow: 0.45, opacity: 0.66 },
      tile: {
        s: { base: 0xff7a70, deep: 0xe0433b, edge: 0xc23c35 },
        p: { base: 0xffb648, deep: 0xea8410, edge: 0xc9760f },
        d: { base: 0x4db8ff, deep: 0x1a84dc, edge: 0x1f78bd },
        glow: 0.14,
        hi: 0.5,
        front: 0.8,
        back: 0.6,
        orbOpacity: [0.26, 0.66, 0.96],
        orbGlow: [0.12, 0.3, 0.5],
      },
      hover: 0x23232b,
      blob: { color: 0x3c3f66, rack: 0.26, atom: 0.16, card: 0.22 },
      halo: { color: 0xffb04d, opacity: 0.22 },
      ring: { color: 0x6f73a8, on: 0.62, off: 0.22 },
      electronGlow: 0.3,
      proton: 0xff5d4f,
      neutron: 0xb4b7cc,
      card: { color: 0xe9e8f3, emissive: 0x000000, glow: 0, ghost: 0xc3c1d8 },
      spark: [0xffb300, 0xff7a00],
      flash: 0xffffff,
      noble: 0x1a84dc,
    },
  },
};

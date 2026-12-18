// Bağıl enerji diyagramı: enerji tüpü, raflar, orbital kutuları, spin okları,
// atom modeli ve ok kartları. Kural denetimi (Aufbau, Pauli, Hund) de buradadır.
import * as THREE from '../vendor/three.bundle.min.js';
import { RoundedBoxGeometry, mergeGeometries } from '../vendor/three.bundle.min.js';
import * as tw from '../core/tween.js';
import { SUBS, ORBITALS, LEVEL_Y, SHAPES, NEUTRONS, symbol, elName } from '../data/chem.js';
import { orbitalGeometry } from './orbitals.js';
import { makeLabel, removeDeep } from './stage.js';
import { glowSprite, softDotTexture, PODIUM_TOP } from './environment.js';
import { PALETTES } from './palette.js';

/** Sahne ölçüleri (birim: yaklaşık metre). */
export const G = {
  TW: 0.3,
  TH: 0.235,
  TD: 0.2,
  PITCH: 0.325,
  X0: -0.5,
  TUBE_X: -1.14,
  LABEL_X: -0.845,
  Y_LO: -0.16,
  Y_HI: 2.42,
  A_TILE: 0.17,
  A_CARD: 0.3,
};

// Serbest alan dikse atom ve kartlar basamakların boşluğuna sığar; genişse sağa açılıp büyür.
const LAYOUTS = {
  tall: {
    atom: [0.74, 1.14, 0.02],
    atomScale: 1.15,
    cards: [
      [0.44, 0.24, 0.1],
      [0.82, 0.24, 0.1],
    ],
    cardScale: 1,
    target: [-0.18, 1.04, 0],
    box: [2.56, 2.96, 0.4],
  },
  wide: {
    atom: [1.5, 1.44, 0.02],
    atomScale: 1.5,
    cards: [
      [1.24, 0.3, 0.1],
      [1.76, 0.3, 0.1],
    ],
    cardScale: 1.3,
    target: [0.33, 1.04, 0],
    box: [3.52, 2.96, 0.4],
  },
};
let mode = 'tall';

/** Bütün diyagramı çerçeveleyen kamera kutusu (etkin yerleşime göre). */
export const VIEW = {
  get target() {
    return LAYOUTS[mode].target;
  },
  get box() {
    return LAYOUTS[mode].box;
  },
};

const INK = 0x2b2933; // okların kömür rengi (iki görünümde de aynı); öteki renkler palette.js içindedir

// ---------- ortak geometri ve malzemeler ----------
function capsuleBetween(a, b, r) {
  const g = new THREE.CapsuleGeometry(r, a.distanceTo(b), 6, 14);
  const dir = b.clone().sub(a).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
  const mid = a.clone().add(b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

/** Yuvarlak uçlu, tombul ok (yüksekliği 1 birim, yukarı bakar): oyunun özgün ok biçimi. */
function arrowGeometry(r) {
  const tip = new THREE.Vector3(0, 0.5 - r, 0);
  const tail = new THREE.Vector3(0, -0.5 + r, 0);
  const w = 0.33;
  return mergeGeometries([
    capsuleBetween(tail, tip, r),
    capsuleBetween(tip, new THREE.Vector3(-w, 0.5 - r - w, 0), r),
    capsuleBetween(tip, new THREE.Vector3(w, 0.5 - r - w, 0), r),
  ]);
}

function roundedRect(shape, w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/** İçi boş yuvarlak köşeli çerçeve. */
function frameGeometry(w, h, r, t) {
  const s = roundedRect(new THREE.Shape(), w, h, r);
  s.holes.push(roundedRect(new THREE.Path(), w - 2 * t, h - 2 * t, Math.max(0.004, r - t)));
  return new THREE.ShapeGeometry(s, 10);
}

let shared = null;
function sharedAssets() {
  if (shared) return shared;
  const arrow = arrowGeometry(0.08);
  const outline = arrowGeometry(0.128);
  outline.scale(1, 1, 0.32);
  shared = {
    arrow,
    outline,
    arrowMat: new THREE.MeshStandardMaterial({ color: INK, roughness: 0.38, metalness: 0.05 }),
    outlineMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    tile: new RoundedBoxGeometry(G.TW, G.TH, G.TD, 5, 0.045),
    tileFrame: frameGeometry(G.TW + 0.05, G.TH + 0.05, 0.06, 0.02),
    card: new RoundedBoxGeometry(0.3, 0.42, 0.05, 5, 0.042),
    cardFrame: frameGeometry(0.33, 0.45, 0.056, 0.016),
    ring: new THREE.TorusGeometry(0.13, 0.012, 8, 48),
    electron: new THREE.SphereGeometry(0.022, 16, 12),
  };
  return shared;
}

/** Jöle kıvamında yarı saydam kutu malzemesi: kenarlara doğru koyulaşır ve matlaşır. */
function jellyMaterial(C, side, opacity, cheap, glow) {
  const params = {
    color: C.base,
    emissive: C.base,
    emissiveIntensity: glow,
    roughness: 0.16,
    metalness: 0,
    transparent: true,
    opacity,
    side,
    depthWrite: false,
  };
  const m = cheap
    ? new THREE.MeshStandardMaterial(params)
    : new THREE.MeshPhysicalMaterial({ ...params, clearcoat: 1, clearcoatRoughness: 0.14 });
  const edge = new THREE.Color(C.edge);
  m.userData.edge = edge; // görünüm değişince kenar rengi buradan güncellenir
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uEdge = { value: edge };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uEdge;')
      .replace(
        '#include <opaque_fragment>',
        `float jRim = pow(1.0 - saturate(abs(dot(normalize(vViewPosition), normal))), 2.0);
         outgoingLight = mix(outgoingLight, uEdge, jRim * 0.62);
         diffuseColor.a = saturate(diffuseColor.a + jRim * 0.6);
         #include <opaque_fragment>`,
      );
  };
  return m;
}

/** Kömür rengi, beyaz dış çizgili ok. up=false ise aşağı bakar. */
export function makeArrow(up) {
  const A = sharedAssets();
  const g = new THREE.Group();
  const out = new THREE.Mesh(A.outline, A.outlineMat);
  out.position.z = -0.03;
  const body = new THREE.Mesh(A.arrow, A.arrowMat);
  body.castShadow = true;
  g.add(out, body);
  if (!up) g.rotation.z = Math.PI;
  g.userData.up = up;
  return g;
}

export function createDiagram(ctx, { atom = true, pool = true, env = null, theme = 'dark' } = {}) {
  const A = sharedAssets();
  let P = PALETTES[theme].diagram; // etkin görünümün renkleri
  const cheap = ctx.quality.cheap;
  const group = new THREE.Group();
  group.name = 'diyagram';
  const boxes = [];
  const rows = {};

  // ---------- enerji tüpü ----------
  const tubeLen = G.Y_HI - G.Y_LO;
  const tube = new THREE.Group();
  tube.position.set(G.TUBE_X, 0, 0);
  const glass = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.07, tubeLen, 10, 28),
    cheap
      ? new THREE.MeshStandardMaterial({ color: P.tube.glass, transparent: true, opacity: P.tube.glassOpacity, roughness: 0.1, depthWrite: false })
      : new THREE.MeshPhysicalMaterial({ color: P.tube.glass, transparent: true, opacity: P.tube.glassOpacity, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false }),
  );
  glass.position.y = (G.Y_LO + G.Y_HI) / 2;
  glass.renderOrder = 6;
  // çekirdek: boşken sönük, doldukça sarı (oyunun özgün enerji çubuğu)
  const coreR = 0.046;
  const empty = new THREE.Mesh(
    new THREE.CylinderGeometry(coreR, coreR, 1, 24),
    new THREE.MeshStandardMaterial({ color: P.tube.empty, roughness: P.tube.emptyRough, metalness: P.tube.emptyMetal }),
  );
  const liquidMat = new THREE.MeshBasicMaterial({ color: P.energy, toneMapped: false });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(coreR, coreR, 1, 24), liquidMat);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(coreR, 20, 12), empty.material);
  capTop.position.y = G.Y_HI;
  const capBot = new THREE.Mesh(new THREE.SphereGeometry(coreR, 20, 12), liquidMat);
  capBot.position.y = G.Y_LO;
  const meniscus = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.011, 10, 40), new THREE.MeshBasicMaterial({ color: P.meniscus, toneMapped: false }));
  meniscus.rotation.x = Math.PI / 2;
  const glow = glowSprite(P.energy, 0.5, 0.0);
  glow.renderOrder = 4;
  const glowTop = glowSprite(P.glowTop, 0.42, 0.0);
  glowTop.renderOrder = 5;
  tube.add(empty, liquid, capTop, capBot, meniscus, glow, glowTop, glass);
  // ayak
  const footMat = new THREE.MeshStandardMaterial({ color: P.foot.color, roughness: P.foot.roughness, metalness: P.foot.metalness });
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.07, 40), footMat);
  foot.position.y = PODIUM_TOP + 0.035;
  foot.castShadow = true;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, G.Y_LO - 0.07 - PODIUM_TOP, 16), footMat);
  pole.position.y = (G.Y_LO - 0.07 + PODIUM_TOP) / 2;
  tube.add(foot, pole);
  group.add(tube);
  const enerji = makeLabel('<span class="vt">Enerji</span>', 'enerji');
  enerji.position.set(G.TUBE_X - 0.2, (G.Y_LO + G.Y_HI) / 2, 0);
  group.add(enerji);

  // ---------- raflar ve kutular ----------
  const shelfMat = new THREE.MeshStandardMaterial({ color: P.shelf.color, emissive: P.shelf.emissive, emissiveIntensity: P.shelf.glow, roughness: 0.3, transparent: true, opacity: P.shelf.opacity });
  const tickMat = new THREE.MeshBasicMaterial({ color: P.tick, toneMapped: false });
  const tickGeo = new THREE.TorusGeometry(0.076, 0.0065, 8, 36);
  const backMats = {};
  const shelves = {};
  for (const sub of SUBS) {
    const type = sub[1];
    const n = ORBITALS[type];
    const y = LEVEL_Y[sub];
    const C = P.tile[type];
    rows[sub] = [];
    // raf: tüpten kutuların altına uzanır
    const x0 = G.TUBE_X + 0.075;
    const x1 = G.X0 + (n - 1) * G.PITCH + G.TW / 2 + 0.03;
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, 0.016, G.TD + 0.03, 2, 0.007), shelfMat.clone());
    shelf.position.set((x0 + x1) / 2, y - G.TH / 2 - 0.011, 0);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    shelves[sub] = shelf;
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.rotation.x = Math.PI / 2;
    tick.position.set(G.TUBE_X, y, 0);
    const lbl = makeLabel(sub, 'ax ' + type);
    lbl.position.set(G.LABEL_X, y + 0.012, G.TD / 2);
    group.add(shelf, tick, lbl);
    backMats[type] = backMats[type] || jellyMaterial(C, THREE.BackSide, P.tile.back, cheap, P.tile.glow);
    for (let i = 0; i < n; i++) {
      const tile = new THREE.Group();
      tile.position.set(G.X0 + i * G.PITCH, y, 0);
      const back = new THREE.Mesh(A.tile, backMats[type]);
      back.renderOrder = 1;
      const orbMat = new THREE.MeshStandardMaterial({
        color: C.deep,
        vertexColors: true,
        roughness: 0.32,
        emissive: C.deep,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      });
      const orb = new THREE.Mesh(orbitalGeometry(SHAPES[type][i], cheap ? 22 : 36), orbMat);
      orb.scale.setScalar(type === 's' ? 0.08 : 0.092);
      orb.renderOrder = 2;
      const frontMat = jellyMaterial(C, THREE.FrontSide, P.tile.front, cheap, P.tile.glow);
      const front = new THREE.Mesh(A.tile, frontMat);
      front.renderOrder = 3;
      front.castShadow = true;
      tile.add(back, orb, front);
      group.add(tile);
      const box = {
        sub,
        i,
        type,
        tile,
        front,
        mat: frontMat,
        orb,
        omat: orbMat,
        base: new THREE.Color(C.base),
        e: [],
        arrows: [],
        ph: (i * 1.7 + y * 3.1) % 6.28,
        index: boxes.length,
      };
      tile.userData.box = box;
      boxes.push(box);
      rows[sub].push(box);
    }
  }

  // üzerine gelinen kutunun çerçevesi (yer varsa zemine karşıt renk, doluysa kırmızı) ve ipucu çerçevesi
  const hoverFrame = new THREE.Mesh(A.tileFrame, new THREE.MeshBasicMaterial({ color: P.hover, toneMapped: false }));
  hoverFrame.position.z = G.TD / 2 + 0.004;
  hoverFrame.visible = false;
  const hintFrame = new THREE.Mesh(A.tileFrame, new THREE.MeshBasicMaterial({ color: P.tint, transparent: true, opacity: 0.9, toneMapped: false }));
  hintFrame.position.z = G.TD / 2 + 0.006;
  hintFrame.visible = false;
  group.add(hoverFrame, hintFrame);

  // ---------- kaide üzerindeki yumuşak gölgeler ----------
  const blobMat = (op) => new THREE.MeshBasicMaterial({ map: softDotTexture(), color: P.blob.color, transparent: true, opacity: op, depthWrite: false, toneMapped: false });
  const blob = (op) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 40), blobMat(op));
    m.rotation.x = -Math.PI / 2;
    m.position.y = PODIUM_TOP + 0.004;
    m.renderOrder = -1;
    group.add(m);
    return m;
  };
  const rackShadow = blob(P.blob.rack);
  rackShadow.position.x = -0.42;
  rackShadow.position.z = 0.02;
  rackShadow.scale.set(1.35, 0.62, 1);
  const atomShadow = blob(P.blob.atom);
  const cardShadows = [blob(P.blob.card), blob(P.blob.card)];
  function placeShadows() {
    const L = LAYOUTS[mode];
    atomShadow.position.x = L.atom[0];
    atomShadow.position.z = L.atom[2];
    atomShadow.scale.set(0.5 * L.atomScale, 0.34 * L.atomScale, 1);
    atomShadow.visible = atom;
    cardShadows.forEach((b, k) => {
      b.position.x = L.cards[k][0];
      b.position.z = L.cards[k][2];
      b.scale.set(0.34 * L.cardScale, 0.2 * L.cardScale, 1);
    });
  }

  // ---------- atom modeli ----------
  const atomG = new THREE.Group();
  atomG.position.set(...LAYOUTS[mode].atom);
  atomG.scale.setScalar(LAYOUTS[mode].atomScale);
  atomG.visible = atom;
  group.add(atomG);
  const spin = new THREE.Group(); // yavaşça salınan kısım
  atomG.add(spin);
  const halo = glowSprite(P.halo.color, 0.5, P.halo.opacity);
  halo.renderOrder = 0;
  spin.add(halo);
  const symHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.382, 0.39, 96),
    new THREE.MeshBasicMaterial({ color: P.tint, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  atomG.add(symHalo);
  const TILT = [
    [0.3, 0],
    [1.12, 0.5],
    [1.28, -0.72],
    [0.62, 1.32],
  ];
  const ringMat = () => new THREE.MeshBasicMaterial({ color: P.ring.color, transparent: true, opacity: 0.2, toneMapped: false });
  const shells = [1, 2, 3, 4].map((n, k) => {
    const r = 0.095 + n * 0.062;
    const planeG = new THREE.Group();
    planeG.rotation.set(TILT[k][0], TILT[k][1], 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0052, 8, 96), ringMat());
    planeG.add(ring);
    spin.add(planeG);
    return { r, ring, plane: planeG, es: [], types: '' };
  });
  const eMat = (t) => new THREE.MeshStandardMaterial({ color: P.tile[t].deep, emissive: P.tile[t].deep, emissiveIntensity: P.electronGlow, roughness: 0.3 });
  const eMats = { s: eMat('s'), p: eMat('p'), d: eMat('d') };
  let nucleus = null;
  let nucleusZ = -1;
  let nucleusKinds = []; // 1: proton, 0: nötron (görünüm değişince yeniden boyamak için)
  const elLabel = makeLabel('', 'el');
  elLabel.position.set(0, -0.43, 0);
  atomG.add(elLabel);

  function paintNucleus() {
    if (!nucleus) return;
    const c = new THREE.Color();
    nucleusKinds.forEach((k, i) => nucleus.setColorAt(i, c.set(k ? P.proton : P.neutron)));
    nucleus.instanceColor.needsUpdate = true;
  }

  function setNucleus(z) {
    z = Math.max(1, z);
    if (z === nucleusZ) return;
    nucleusZ = z;
    if (nucleus) {
      spin.remove(nucleus);
      nucleus.geometry.dispose();
    }
    const p = z;
    const nn = NEUTRONS[z - 1] ?? Math.round(z * 1.15);
    const total = p + nn;
    const r = 0.021 + 0.0004 * Math.min(z, 30);
    nucleus = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ roughness: 0.35 }), total);
    // protonlar ve nötronlar karışık dizilir (tekrarlanabilir karıştırma)
    const kinds = Array.from({ length: total }, (_, i) => (i < p ? 1 : 0));
    let s = z * 7 + 3;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = total - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    const R = total === 1 ? 0 : r * Math.cbrt(total) * 0.94;
    const m = new THREE.Matrix4();
    for (let i = 0; i < total; i++) {
      const f = (i + 0.5) / total;
      const rad = R * Math.cbrt(f);
      const th = Math.acos(1 - 2 * f);
      const ph = Math.PI * (1 + Math.sqrt(5)) * i;
      m.makeTranslation(rad * Math.cos(ph) * Math.sin(th), rad * Math.cos(th), rad * Math.sin(ph) * Math.sin(th));
      nucleus.setMatrixAt(i, m);
    }
    nucleusKinds = kinds;
    paintNucleus();
    nucleus.castShadow = true;
    spin.add(nucleus);
    halo.scale.setScalar((R + r) * 6.5);
  }

  /** Atom modelini kutulardaki elektronlara göre günceller: katmanlar, elektron renkleri, etiket. */
  function syncAtom() {
    const perShell = ['', '', '', ''];
    let total = 0;
    for (const b of boxes) {
      perShell[+b.sub[0] - 1] += b.type.repeat(b.e.length);
      total += b.e.length;
      const k = Math.min(2, b.e.length);
      b.omat.opacity = P.tile.orbOpacity[k];
      b.omat.emissiveIntensity = P.tile.orbGlow[k];
    }
    shells.forEach((sh, k) => {
      const types = perShell[k];
      if (types !== sh.types) {
        sh.types = types;
        for (const e of sh.es) sh.plane.remove(e);
        sh.es = [...types].map((t) => {
          const e = new THREE.Mesh(A.electron, eMats[t]);
          sh.plane.add(e);
          return e;
        });
      }
      sh.ring.material.opacity = types.length ? P.ring.on : P.ring.off;
    });
    return total;
  }

  function setElement(z, html) {
    elLabel.element.innerHTML = html ?? (z ? `<sub>${z}</sub><b>${symbol(z)}</b><small>${elName(z)}</small>` : '<small>Elektron yok</small>');
  }

  // ---------- ok kartları ----------
  const cards = [true, false].map((up, k) => {
    const g = new THREE.Group();
    g.position.set(...LAYOUTS[mode].cards[k]);
    g.scale.setScalar(LAYOUTS[mode].cardScale);
    const body = new THREE.Mesh(
      A.card,
      cheap
        ? new THREE.MeshStandardMaterial({ color: P.card.color, emissive: P.card.emissive, emissiveIntensity: P.card.glow, roughness: 0.3 })
        : new THREE.MeshPhysicalMaterial({ color: P.card.color, emissive: P.card.emissive, emissiveIntensity: P.card.glow, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12 }),
    );
    const frame = new THREE.Mesh(A.cardFrame, new THREE.MeshBasicMaterial({ color: P.tint, toneMapped: false }));
    frame.position.z = 0.0265;
    frame.visible = false;
    const ghost = makeArrow(up);
    ghost.scale.setScalar(G.A_CARD);
    ghost.position.z = 0.03;
    ghost.children[1].material = new THREE.MeshBasicMaterial({ color: P.card.ghost });
    ghost.children[0].visible = false;
    ghost.children[1].castShadow = false;
    ghost.scale.z = 0.02;
    const arrow = makeArrow(up);
    arrow.scale.setScalar(G.A_CARD);
    arrow.position.z = 0.052;
    g.add(body, frame, ghost, arrow);
    g.userData = { up, home: g.position.clone(), arrow, arrowHome: arrow.position.clone(), frame, body, ghost };
    g.visible = pool;
    group.add(g);
    return g;
  });

  function select(up) {
    cards.forEach((c) => {
      const on = up !== null && c.userData.up === up;
      c.userData.frame.visible = on;
      tw.to(c.position, { z: c.userData.home.z + (on ? 0.05 : 0) }, { dur: 0.2, ease: tw.ease.backOut });
    });
  }
  const showCards = (on) => {
    cards.forEach((c) => (c.visible = on));
    cardShadows.forEach((b) => (b.visible = on));
  };
  placeShadows();
  showCards(pool);
  /** Serbest alanın biçimine göre atomu ve kartları yerleştirir. */
  function setLayout(wide) {
    const next = wide ? 'wide' : 'tall';
    if (next === mode && atomG.userData.mode === next) return;
    mode = next;
    atomG.userData.mode = next;
    const L = LAYOUTS[mode];
    atomG.position.set(...L.atom);
    atomG.scale.setScalar(L.atomScale);
    cards.forEach((c, k) => {
      tw.kill(c.position);
      c.position.set(...L.cards[k]);
      c.userData.home.copy(c.position);
      c.scale.setScalar(L.cardScale);
      const on = c.userData.frame.visible;
      if (on) c.position.z += 0.05;
    });
    placeShadows();
  }
  const cardOf = (s) => cards[s > 0 ? 0 : 1];
  /** Kartların ölçek çarpanı ve karttaki okun sahnedeki boyu. */
  const cardFactor = () => LAYOUTS[mode].cardScale;
  const cardArrowSize = () => G.A_CARD * LAYOUTS[mode].cardScale;
  /** Kartın okunun dünya konumu (uçuşların başlangıcı). */
  const cardWorld = (s) => cardOf(s).userData.arrow.getWorldPosition(new THREE.Vector3());
  /** Karttaki oku yuvasına geri koyar; pop=true ise yeni ok belirir. */
  function resetCard(s, pop = false) {
    const c = cardOf(s);
    const a = c.userData.arrow;
    tw.kill(a.position);
    tw.kill(a.scale);
    if (pop) {
      a.position.copy(c.userData.arrowHome);
      a.scale.setScalar(0.001);
      tw.to(a.scale, { x: G.A_CARD, y: G.A_CARD, z: G.A_CARD }, { dur: 0.32, delay: 0.18, ease: tw.ease.backOutBig });
    } else {
      const h = c.userData.arrowHome;
      tw.to(a.position, { x: h.x, y: h.y, z: h.z }, { dur: 0.3, ease: tw.ease.sineInOut });
      tw.to(a.scale, { x: G.A_CARD, y: G.A_CARD, z: G.A_CARD }, { dur: 0.3, ease: tw.ease.sineInOut });
    }
  }

  // ---------- durum sorguları ----------
  const count = () => boxes.reduce((n, b) => n + b.e.length, 0);
  const isFull = (sub) => rows[sub].every((b) => b.e.length === 2);
  /** Aufbau'ya göre sırası gelen (henüz dolmamış en düşük enerjili) alt katman. */
  const active = () => SUBS.find((s) => !isFull(s)) || null;
  const level = (sub) => (LEVEL_Y[sub] - G.Y_LO) / tubeLen;
  const baseEnergy = () => (count() ? level(active() || '3d') : 0);
  function config() {
    const cfg = {};
    for (const sub of SUBS) {
      const n = rows[sub].reduce((k, b) => k + b.e.length, 0);
      if (n) cfg[sub] = n;
    }
    return cfg;
  }

  /**
   * spin (+1 ↑, -1 ↓) elektronu box'a konabilir mi?
   * { ok } | { full } | { viol: ['aufbau'|'pauli'|'hund'], E, early }
   */
  function check(box, s) {
    if (box.e.length >= 2) return { full: true };
    const act = active();
    const row = rows[box.sub];
    const base = baseEnergy();
    if (box.sub !== act) return { viol: ['aufbau'], E: Math.max(base, level(box.sub)) };
    if (box.e.length === 0) {
      const single = row.find((b) => b.e.length === 1);
      return single && single.e[0] !== s ? { viol: ['hund'], E: Math.min(1, base + 0.3), early: false } : { ok: true };
    }
    const allHaveOne = row.every((b) => b.e.length >= 1);
    if (box.e[0] === s) {
      return allHaveOne ? { viol: ['pauli'], E: Math.min(1, base + 0.3) } : { viol: ['pauli', 'hund'], E: 1, early: true };
    }
    return allHaveOne ? { ok: true } : { viol: ['hund'], E: Math.min(1, base + 0.3), early: true };
  }

  /** Kurallara uygun sıradaki hamle. */
  function nextMove() {
    const act = active();
    if (!act) return null;
    const row = rows[act];
    const emptyBox = row.find((b) => !b.e.length);
    const single = row.find((b) => b.e.length === 1);
    return emptyBox ? { box: emptyBox, spin: single ? single.e[0] : 1 } : { box: single, spin: -single.e[0] };
  }

  // ---------- oklar ----------
  const SLOT = 0.068;
  const slotZ = G.TD / 2 + 0.017;
  function slotX(box, i) {
    if (box.e.length === 1) return 0;
    if (box.e[0] === box.e[1]) return i === 0 ? -SLOT : SLOT;
    return box.e[i] > 0 ? -SLOT : SLOT;
  }
  function settle(box, except = null, instant = false) {
    box.arrows.forEach((a, i) => {
      if (a === except) return;
      if (instant) a.position.set(slotX(box, i), 0, slotZ);
      else tw.to(a.position, { x: slotX(box, i), y: 0, z: slotZ }, { dur: 0.25 });
    });
  }

  /** Elektron okunu kutuya koyar. fromWorld verilirse ok oradan uçarak gelir. */
  function put(box, s, fromWorld = null, dur = 0.38, fromScale = cardArrowSize()) {
    const instant = dur < 0.01 || !fromWorld;
    const a = makeArrow(s > 0);
    box.tile.add(a);
    box.e.push(s);
    box.arrows.push(a);
    const i = box.e.length - 1;
    const tx = slotX(box, i);
    settle(box, a, instant);
    if (instant) {
      a.position.set(tx, 0, slotZ);
      a.scale.setScalar(G.A_TILE);
    } else {
      a.position.copy(box.tile.worldToLocal(fromWorld.clone()));
      a.scale.setScalar(fromScale);
      // yay çizerek yuvaya iner
      const p0 = a.position.clone();
      const k = { t: 0 };
      tw.to(k, { t: 1 }, {
        dur,
        ease: tw.ease.cubicOut,
        onUpdate: () => {
          a.position.x = p0.x + (tx - p0.x) * k.t;
          a.position.y = p0.y + (0 - p0.y) * k.t + Math.sin(k.t * Math.PI) * 0.09;
          a.position.z = p0.z + (slotZ - p0.z) * k.t + Math.sin(k.t * Math.PI) * 0.12;
        },
      });
      tw.to(a.scale, { x: G.A_TILE, y: G.A_TILE, z: G.A_TILE }, { dur, ease: tw.ease.cubicOut });
    }
    syncAtom();
    return a;
  }

  function removeAt(box, i, instant = true) {
    if (i < 0 || i >= box.e.length) return;
    box.e.splice(i, 1);
    const a = box.arrows.splice(i, 1)[0];
    tw.kill(a.position);
    tw.kill(a.scale);
    removeDeep(a);
    settle(box, null, instant);
    syncAtom();
  }
  const pop = (box) => removeAt(box, box.e.length - 1, true);
  function clear() {
    for (const b of boxes) while (b.e.length) pop(b);
  }

  /** Krom (24) ve bakırda (29) 4s² 3dⁿ hâli geçicidir: bir 4s elektronu 3d'ye geçmeyi bekler. */
  function pendingHop() {
    const n = count();
    if (n !== 24 && n !== 29) return false;
    const d = rows['3d'].reduce((k, b) => k + b.e.length, 0);
    return rows['4s'][0].e.length === 2 && d === (n === 24 ? 4 : 9);
  }
  /** Geçecek 4s elektronunun spini: kromda 3d'deki teklerle aynı, bakırda son tek elektronun zıttı. */
  function hopSpin() {
    const single = rows['3d'].find((b) => b.e.length === 1);
    if (!single) return 1;
    return count() === 24 ? single.e[0] : -single.e[0];
  }

  /** Küresel simetri: 4s'deki s spinli elektron 3d'ye geçer (Cr: 4s¹3d⁵, Cu: 4s¹3d¹⁰). */
  function move4s(s, dur = 0.8) {
    const from = rows['4s'][0];
    const n = count();
    const i = from.e.indexOf(s);
    const to = n === 24 ? rows['3d'].find((b) => b.e.length === 0) : rows['3d'].find((b) => b.e.length === 1);
    if (i < 0 || !to) return null;
    const start = from.arrows[i].getWorldPosition(new THREE.Vector3());
    removeAt(from, i, dur < 0.01);
    put(to, s, dur < 0.01 ? null : start, dur, G.A_TILE);
    // kromda 4s'de kalan elektron da 3d'dekilerle aynı yönlüdür: altı tek elektronun spini paraleldir
    if (n === 24 && from.e.length === 1 && from.e[0] !== s) {
      from.e[0] = s;
      const a = from.arrows[0];
      a.userData.up = s > 0;
      const target = s > 0 ? 0 : Math.PI;
      if (dur < 0.01) a.rotation.z = target;
      else tw.to(a.rotation, { z: target }, { dur: 0.5, delay: dur * 0.6, ease: tw.ease.backOut });
    }
    return { from, to, spin: s };
  }
  /** Kurallara uygun biçimde n elektrona kadar anında doldurur. */
  function fillTo(n) {
    clear();
    while (count() < n) {
      const mv = nextMove();
      if (!mv) break;
      put(mv.box, mv.spin, null, 0);
      if (pendingHop()) move4s(hopSpin(), 0);
    }
  }

  // ---------- görsel tepkiler ----------
  function bounce(box) {
    const x = G.X0 + box.i * G.PITCH;
    const s = { k: 0 };
    tw.to(s, { k: 1 }, {
      dur: 0.42,
      ease: tw.ease.linear,
      onUpdate: () => {
        box.tile.position.x = x + Math.sin(s.k * Math.PI * 6) * 0.022 * (1 - s.k);
      },
      onDone: () => {
        box.tile.position.x = x;
      },
    });
    flash(box, P.no, 0.9);
  }
  function flash(box, hex, dur = 0.8) {
    const c = new THREE.Color(hex);
    tw.fromTo(box.mat.emissive, { r: c.r, g: c.g, b: c.b }, { r: box.base.r, g: box.base.g, b: box.base.b }, { dur });
    tw.fromTo(box.mat, { emissiveIntensity: 0.85 }, { emissiveIntensity: P.tile.glow }, { dur });
  }

  const sparkMat = new THREE.SpriteMaterial({ map: softDotTexture(), color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false });
  /** Kutudan yayılan halka ve kıvılcımlar. ok=false ise kırmızı uyarı halkası. */
  function burst(box, ok = true) {
    const ring = new THREE.Mesh(A.ring, new THREE.MeshBasicMaterial({ color: ok ? P.ok : P.no, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
    ring.position.set(0, 0, G.TD / 2 + 0.03);
    ring.scale.setScalar(0.5);
    ring.renderOrder = 8;
    box.tile.add(ring);
    tw.to(ring.scale, { x: 2.0, y: 2.0, z: 2.0 }, { dur: 0.6, ease: tw.ease.quadOut });
    tw.to(ring.material, { opacity: 0 }, {
      dur: 0.6,
      ease: tw.ease.quadIn,
      onDone: () => {
        box.tile.remove(ring);
        ring.material.dispose();
      },
    });
    if (ok) {
      // sevimli bir esneme
      tw.fromTo(box.tile.scale, { x: 1.12, y: 0.84, z: 1.06 }, { x: 1, y: 1, z: 1 }, { dur: 0.5, ease: tw.ease.elasticOut });
      flash(box, P.flash, 0.6);
      if (!cheap && !tw.isQuick()) {
        for (let i = 0; i < 7; i++) {
          const sp = new THREE.Sprite(sparkMat.clone());
          sp.material.color.set(P.spark[i % 2 ? 0 : 1]);
          const ang = (i / 7) * Math.PI * 2 + box.ph;
          sp.position.set(0, 0, G.TD / 2 + 0.04);
          sp.scale.setScalar(0.07);
          sp.renderOrder = 9;
          box.tile.add(sp);
          tw.to(sp.position, { x: Math.cos(ang) * 0.3, y: Math.sin(ang) * 0.26 }, { dur: 0.55, ease: tw.ease.cubicOut });
          tw.to(sp.material, { opacity: 0 }, {
            dur: 0.55,
            ease: tw.ease.quadIn,
            onDone: () => {
              box.tile.remove(sp);
              sp.material.dispose();
            },
          });
        }
      }
    } else {
      flash(box, P.no, 1.1);
    }
  }

  /** Üzerine gelinen kutu: yer varsa zemine karşıt renkte, doluysa kırmızı çerçeve. */
  let hoverBox = null;
  function hover(box) {
    hoverBox = box;
    if (!box) {
      hoverFrame.visible = false;
      return;
    }
    hoverFrame.visible = true;
    hoverFrame.material.color.set(box.e.length >= 2 ? P.no : P.hover);
    hoverFrame.position.set(box.tile.position.x, box.tile.position.y, G.TD / 2 + 0.004);
  }
  let hintBox = null;
  function hint(box) {
    hintBox = box;
    hintFrame.visible = !!box;
    if (box) hintFrame.position.set(box.tile.position.x, box.tile.position.y, G.TD / 2 + 0.006);
  }
  /** Alt katman dolunca rafı kısa süre kehribar rengiyle parlar. */
  function flashShelf(sub) {
    const m = shelves[sub].material;
    const a = new THREE.Color(P.tint);
    const c = new THREE.Color(P.shelf.color);
    const g = new THREE.Color(P.shelf.emissive);
    tw.fromTo(m.color, { r: a.r, g: a.g, b: a.b }, { r: c.r, g: c.g, b: c.b }, { dur: 1.1, ease: tw.ease.quadIn });
    tw.fromTo(m.emissive, { r: a.r, g: a.g, b: a.b }, { r: g.r, g: g.g, b: g.b }, { dur: 1.1, ease: tw.ease.quadIn });
  }
  /** Bir alt katmanın rafını ve kutularını vurgular (gösterimlerde). */
  let hiSub = null;
  function highlight(sub, on) {
    hiSub = on ? sub : null;
    for (const s of SUBS) {
      const hit = on && s === sub;
      const m = shelves[s].material;
      m.color.set(hit ? P.tint : P.shelf.color);
      m.emissive.set(hit ? P.tint : P.shelf.emissive);
      m.emissiveIntensity = hit ? P.shelf.hiGlow : P.shelf.glow;
      for (const b of rows[s]) b.mat.emissiveIntensity = hit ? P.tile.hi : P.tile.glow;
    }
  }

  // ---------- enerji ----------
  let eNow = 0;
  let eTarget = 0;
  let eAlert = false;
  const cE = new THREE.Color(P.energy);
  const cA = new THREE.Color(P.energyAlert);
  function setEnergy(E, alert = false) {
    eTarget = Math.max(0, Math.min(1, E));
    eAlert = alert;
    if (env) env.setEnergy(eTarget, alert);
  }

  let symOn = false;
  let symT = 0;
  /** Küresel simetri hâlesini açar/kapatır. */
  function setSymmetry(on) {
    symOn = on;
  }
  /** Atomun çevresinde kısa bir ışıltı. kind: 'noble' (soy gaz) ya da boş (küresel simetri, kehribar). */
  function shimmer(kind) {
    if (tw.isQuick()) return;
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.37, 64),
      new THREE.MeshBasicMaterial({ color: kind === 'noble' ? P.noble : P.tint, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
    );
    atomG.add(r);
    tw.fromTo(r.scale, { x: 0.4, y: 0.4, z: 0.4 }, { x: 1.55, y: 1.55, z: 1.55 }, { dur: 0.9, ease: tw.ease.cubicOut });
    tw.to(r.material, { opacity: 0 }, {
      dur: 0.9,
      onDone: () => {
        atomG.remove(r);
        r.geometry.dispose();
        r.material.dispose();
      },
    });
  }

  /** Diyagramı verilen görünümün renkleriyle boyar (malzemeler yerinde güncellenir). */
  function setTheme(name) {
    P = PALETTES[name].diagram;
    // enerji tüpü
    glass.material.color.set(P.tube.glass);
    glass.material.opacity = P.tube.glassOpacity;
    empty.material.color.set(P.tube.empty);
    empty.material.roughness = P.tube.emptyRough;
    empty.material.metalness = P.tube.emptyMetal;
    cE.set(P.energy);
    cA.set(P.energyAlert);
    liquidMat.color.copy(eAlert ? cA : cE);
    meniscus.material.color.set(P.meniscus);
    glowTop.material.color.set(P.glowTop);
    footMat.color.set(P.foot.color);
    footMat.roughness = P.foot.roughness;
    footMat.metalness = P.foot.metalness;
    tickMat.color.set(P.tick);
    // raflar ve kutular
    for (const sub of SUBS) {
      const m = shelves[sub].material;
      tw.kill(m.color);
      tw.kill(m.emissive);
      m.opacity = P.shelf.opacity;
    }
    for (const t of ['s', 'p', 'd']) {
      const C = P.tile[t];
      const bm = backMats[t];
      bm.color.set(C.base);
      bm.emissive.set(C.base);
      bm.emissiveIntensity = P.tile.glow;
      bm.opacity = P.tile.back;
      bm.userData.edge.set(C.edge);
      eMats[t].color.set(C.deep);
      eMats[t].emissive.set(C.deep);
      eMats[t].emissiveIntensity = P.electronGlow;
    }
    for (const b of boxes) {
      const C = P.tile[b.type];
      tw.kill(b.mat.emissive);
      tw.kill(b.mat);
      b.base.set(C.base);
      b.mat.color.set(C.base);
      b.mat.emissive.set(C.base);
      b.mat.opacity = P.tile.front;
      b.mat.userData.edge.set(C.edge);
      b.omat.color.set(C.deep);
      b.omat.emissive.set(C.deep);
    }
    highlight(hiSub, !!hiSub); // raf renkleri ve kutuların ışığı (vurgu varsa korunur)
    hoverFrame.material.color.set(P.hover);
    hover(hoverBox);
    hintFrame.material.color.set(P.tint);
    // gölgeler
    rackShadow.material.color.set(P.blob.color);
    rackShadow.material.opacity = P.blob.rack;
    atomShadow.material.color.set(P.blob.color);
    atomShadow.material.opacity = P.blob.atom;
    for (const b of cardShadows) {
      b.material.color.set(P.blob.color);
      b.material.opacity = P.blob.card;
    }
    // atom modeli
    halo.material.color.set(P.halo.color);
    halo.material.opacity = P.halo.opacity;
    symHalo.material.color.set(P.tint);
    for (const sh of shells) sh.ring.material.color.set(P.ring.color);
    paintNucleus();
    // ok kartları
    for (const c of cards) {
      const m = c.userData.body.material;
      m.color.set(P.card.color);
      m.emissive.set(P.card.emissive);
      m.emissiveIntensity = P.card.glow;
      c.userData.frame.material.color.set(P.tint);
      c.userData.ghost.children[1].material.color.set(P.card.ghost);
    }
    syncAtom(); // orbital şekillerinin ve yörünge halkalarının saydamlığı
    update(0); // enerji parıltısının rengi ve saydamlığı (ilk kare de yeni görünümle çizilsin)
  }

  let clock = 0;
  function update(dt) {
    clock += dt;
    // elektronlar yörüngede döner
    shells.forEach((sh, k) => {
      const n = sh.es.length;
      sh.es.forEach((e, i) => {
        const a = clock * (1.5 - k * 0.24) + (i / Math.max(1, n)) * Math.PI * 2;
        e.position.set(Math.cos(a) * sh.r, Math.sin(a) * sh.r, 0);
      });
    });
    spin.rotation.y = Math.sin(clock * 0.3) * 0.5;
    if (nucleus) nucleus.rotation.y += dt * 0.4;
    // orbital şekilleri hafifçe salınır
    for (const b of boxes) {
      b.orb.rotation.set(0.42 + Math.sin(clock * 0.45 + b.ph * 1.3) * 0.16, -0.55 + Math.sin(clock * 0.6 + b.ph) * 0.4, 0);
    }
    // enerji sıvısı
    eNow += (eTarget - eNow) * Math.min(1, dt * 5);
    const h = Math.max(0.0001, eNow * tubeLen);
    liquid.scale.y = h;
    liquid.position.y = G.Y_LO + h / 2;
    const rest = Math.max(0.0001, tubeLen - h);
    empty.scale.y = rest;
    empty.position.y = G.Y_LO + h + rest / 2;
    meniscus.position.y = G.Y_LO + h;
    meniscus.visible = eNow > 0.004;
    capTop.material = eNow > 0.995 ? liquidMat : empty.material;
    liquidMat.color.lerp(eAlert ? cA : cE, Math.min(1, dt * 6));
    glow.material.color.copy(liquidMat.color);
    glow.material.opacity = eNow > 0.004 ? P.glowOpacity : 0;
    glow.scale.set(0.34, h + 0.26, 1);
    glow.position.set(0, G.Y_LO + h / 2, -0.02);
    glowTop.material.opacity = eNow > 0.004 ? P.glowTopOpacity : 0;
    glowTop.position.set(0, G.Y_LO + h, 0.01);
    glowTop.scale.setScalar(0.34 + Math.sin(clock * 3) * 0.03);
    // seçili kart hafifçe sallanır
    for (const c of cards) c.rotation.z = c.userData.frame.visible ? Math.sin(clock * 2.1) * 0.028 : 0;
    // ipucu çerçevesi nabız gibi atar
    if (hintFrame.visible) {
      const s = 1 + Math.sin(clock * 5) * 0.045;
      hintFrame.scale.set(s, s, 1);
      hintFrame.material.opacity = 0.65 + Math.sin(clock * 5) * 0.3;
    }
    // küresel simetri hâlesi kameraya bakar
    symT += ((symOn ? 1 : 0) - symT) * Math.min(1, dt * 4);
    symHalo.material.opacity = symT * (0.5 + Math.sin(clock * 2.2) * 0.18);
    symHalo.visible = symT > 0.01;
    if (symHalo.visible) symHalo.quaternion.copy(ctx.camera.quaternion);
  }

  syncAtom();
  setElement(0);

  return {
    group,
    boxes,
    rows,
    cards,
    atomG,
    count,
    isFull,
    active,
    check,
    nextMove,
    put,
    pop,
    removeAt,
    clear,
    move4s,
    pendingHop,
    hopSpin,
    fillTo,
    config,
    bounce,
    burst,
    flash,
    hover,
    hint,
    hintBox: () => hintBox,
    highlight,
    flashShelf,
    setEnergy,
    baseEnergy,
    level,
    setNucleus,
    setElement,
    syncAtom,
    setSymmetry,
    shimmer,
    select,
    setLayout,
    setTheme,
    showCards,
    cardOf,
    cardFactor,
    cardArrowSize,
    cardWorld,
    resetCard,
    update,
  };
}

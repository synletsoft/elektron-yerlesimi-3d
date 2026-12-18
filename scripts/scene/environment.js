// Arka plan: koyu bir laboratuvar stüdyosu.
// Zemin, grafen tabakasını andıran altıgen bir ağla kaplıdır ve arka duvarla kesintisiz birleşir
// (sonsuz fon); diyagram, gösteri kaidesinin üzerinde durur. Kaidenin çevresindeki ışık havuzu
// atomun enerjisiyle ısınır, kural çiğnenince kızarır. Yazılar hep koyu ve sakin bir zemine düşer.
import * as THREE from '../vendor/three.bundle.min.js';

export const FLOOR_Y = -0.58;
export const PODIUM_TOP = -0.4;
export const PODIUM_R = 2.05;

// Fon ve zeminin ortak kullandığı renk işlevleri (zemin, uzakta aynı işlevle fona karışır).
const BACKDROP_GLSL = /* glsl */ `
uniform vec3 cDeep; uniform vec3 cHaze; uniform vec3 cCool; uniform vec3 cWarm; uniform vec3 cAlert;
uniform float uEnergy; uniform float uAlert;
// zemindeki ışık havuzunun rengi: enerji yükseldikçe serin mordan kehribara döner
vec3 glowColor() {
  vec3 g = mix(cCool, cWarm, smoothstep(0.15, 1.0, uEnergy) * 0.8);
  return mix(g, cAlert, uAlert * 0.5);
}
vec3 backdrop(vec3 d) {
  // ufukta hafif aydınlık, yukarı doğru koyulaşan düz bir fon
  vec3 col = mix(cHaze, cDeep, smoothstep(-0.04, 0.46, d.y));
  // diyagramın arkasında geniş, serin ve yumuşak bir ışık; kural ihlalinde hafifçe ısınır
  float g = pow(max(dot(d, normalize(vec3(0.0, 0.18, -1.0))), 0.0), 2.4);
  col += mix(cCool, cAlert, uAlert * 0.18) * g * 0.06;
  return col;
}`;

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

let softDot = null;
/** Ortası dolu, kenarı eriyen yuvarlak doku (parıltı, hale, temas gölgesi). */
export function softDotTexture() {
  if (!softDot) {
    softDot = canvasTexture(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.22, 'rgba(255,255,255,0.85)');
      r.addColorStop(0.5, 'rgba(255,255,255,0.28)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    });
  }
  return softDot;
}

export function glowSprite(color, size, opacity = 1) {
  const m = new THREE.SpriteMaterial({ map: softDotTexture(), color, transparent: true, opacity, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  return s;
}

const FONT = '"Inter Variable", -apple-system, "Segoe UI", system-ui, sans-serif';

/** Kaidenin üst yüzü: ölçü aleti kadranı gibi halkalar, çentikler ve çevresinde ilke adları. */
function podiumTexture() {
  const S = 1024;
  return canvasTexture(S, S, (g) => {
    const c = S / 2;
    const base = g.createRadialGradient(c, c, 0, c, c, c);
    base.addColorStop(0, '#1d1c2a');
    base.addColorStop(0.62, '#171621');
    base.addColorStop(1, '#101018');
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
    const ring = (r, w, col) => {
      g.beginPath();
      g.arc(c, c, r, 0, Math.PI * 2);
      g.lineWidth = w;
      g.strokeStyle = col;
      g.stroke();
    };
    ring(c - 12, 5, '#ffb43b'); // kehribar kakma halka
    ring(c - 26, 2, 'rgba(255,255,255,0.2)');
    for (let i = 1; i <= 5; i++) ring(i * 76, 1.5, 'rgba(255,255,255,0.055)');
    // açı çentikleri
    for (let a = 0; a < 72; a++) {
      const long = a % 6 === 0;
      const ang = (a / 72) * Math.PI * 2;
      const r0 = c - 96;
      const r1 = r0 - (long ? 26 : 12);
      g.beginPath();
      g.moveTo(c + Math.cos(ang) * r0, c + Math.sin(ang) * r0);
      g.lineTo(c + Math.cos(ang) * r1, c + Math.sin(ang) * r1);
      g.lineWidth = long ? 3 : 1.5;
      g.strokeStyle = long ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.16)';
      g.stroke();
    }
    // çevre yazısı
    const text = 'Aufbau ilkesi   ·   Pauli dışlama ilkesi   ·   Hund kuralı   ·   ';
    const full = text.repeat(2);
    g.font = `600 27px ${FONT}`;
    g.fillStyle = 'rgba(255,255,255,0.46)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // harflerin tepesi dışa bakar: kaidenin karşı kenarındaki yazı, önden bakan kameraya düz görünür
    const R = c - 62;
    const step = (Math.PI * 2) / full.length;
    for (let i = 0; i < full.length; i++) {
      const ang = -Math.PI / 2 + i * step;
      g.save();
      g.translate(c + Math.cos(ang) * R, c + Math.sin(ang) * R);
      g.rotate(ang + Math.PI / 2);
      g.fillText(full[i], 0, 0);
      g.restore();
    }
  });
}

export function createEnvironment(ctx) {
  const { scene } = ctx;
  const group = new THREE.Group();
  group.name = 'ortam';
  scene.add(group);

  const uniforms = {
    cDeep: { value: new THREE.Color(0x0a0a11) },
    cHaze: { value: new THREE.Color(0x1a1a29) },
    cCool: { value: new THREE.Color(0x7f86ff) },
    cWarm: { value: new THREE.Color(0xffb85c) },
    cAlert: { value: new THREE.Color(0xff5446) },
    uEnergy: { value: 0 },
    uAlert: { value: 0 },
  };

  // --- fon: kamerayı izleyen kubbe ---
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(140, 48, 24),
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vDir = w.xyz - cameraPosition;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        ${BACKDROP_GLSL}
        void main() {
          vec3 col = backdrop(normalize(vDir));
          // renk bantlarını önleyen çok hafif gren
          col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  group.add(dome);

  // --- zemin: altıgen ağ, ışık havuzu, sığ açıda parlayan yüzey ---
  const floorUniforms = {
    ...uniforms,
    cFloor: { value: new THREE.Color(0x12121b) },
    cLine: { value: new THREE.Color(0xb9b4ff) },
    uPodium: { value: new THREE.Vector3(0, PODIUM_R, 0) },
  };
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(140, 64),
    new THREE.ShaderMaterial({
      uniforms: floorUniforms,
      toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vWorld = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld;
        uniform vec3 cFloor; uniform vec3 cLine; uniform vec3 uPodium;
        ${BACKDROP_GLSL}
        // Altıgen ızgara: hücre içi konum (xy). Kenara uzaklık hexEdge ile ölçülür.
        vec2 hexCell(vec2 uv) {
          vec2 r = vec2(1.0, 1.7320508);
          vec2 h = r * 0.5;
          vec2 a = mod(uv, r) - h;
          vec2 b = mod(uv - h, r) - h;
          return dot(a, a) < dot(b, b) ? a : b;
        }
        float hexEdge(vec2 p) {
          p = abs(p);
          return 0.5 - max(dot(p, vec2(0.5, 0.8660254)), p.x);
        }
        void main() {
          vec3 v = normalize(vWorld - cameraPosition);
          float d = length(vWorld.xz - uPodium.xz);
          float dist = length(vWorld.xz - cameraPosition.xz);
          float R = uPodium.y;
          vec3 glow = glowColor();

          vec3 col = cFloor;
          // kaidenin çevresinde ışık havuzu
          col += glow * (0.13 * exp(-d * d / 13.0) + 0.035 * exp(-d * d / 110.0));

          // altıgen ağ: kaideden uzaklaştıkça ve ufka yaklaştıkça silinir
          vec2 g = hexCell(vWorld.xz * 2.1);
          float e = hexEdge(g);
          float aa = fwidth(e) * 1.25 + 0.002;
          float line = 1.0 - smoothstep(0.009, 0.009 + aa, e);
          float nearK = exp(-d * 0.15);
          float farK = 1.0 - smoothstep(6.0, 22.0, dist);
          col += mix(cLine, glow, 0.3) * line * nearK * farK * (0.075 + 0.15 * exp(-d * d / 18.0));

          // sığ açıda fonu yansıtan parlak yüzey
          float fres = pow(1.0 - max(dot(-v, vec3(0.0, 1.0, 0.0)), 0.0), 4.0);
          col = mix(col, backdrop(normalize(reflect(v, vec3(0.0, 1.0, 0.0)))), 0.42 * fres);

          // kaidenin temas gölgesi
          col *= 1.0 - 0.5 * smoothstep(R * 1.55, R * 0.98, d);
          // uzakta fonla birleşir (sonsuz fon)
          col = mix(col, backdrop(normalize(vec3(v.x, 0.0, v.z))), smoothstep(12.0, 64.0, dist));
          col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR_Y;
  floor.renderOrder = -9;
  group.add(floor);

  // --- gösteri kaidesi: koyu eloksal, kehribar kakma ---
  const H = PODIUM_TOP - FLOOR_Y;
  const profile = [
    new THREE.Vector2(PODIUM_R - 0.035, 0),
    new THREE.Vector2(PODIUM_R - 0.008, -0.012),
    new THREE.Vector2(PODIUM_R, -0.04),
    new THREE.Vector2(PODIUM_R + 0.012, -H * 0.62),
    new THREE.Vector2(PODIUM_R + 0.055, -H * 0.86),
    new THREE.Vector2(PODIUM_R + 0.07, -H),
  ];
  const side = new THREE.Mesh(
    new THREE.LatheGeometry(profile, 96),
    new THREE.MeshStandardMaterial({ color: 0x1c1b28, roughness: 0.36, metalness: 0.5 }),
  );
  side.position.y = PODIUM_TOP;
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(PODIUM_R - 0.035, 96),
    new THREE.MeshStandardMaterial({ map: podiumTexture(), roughness: 0.62, metalness: 0.1 }),
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = PODIUM_TOP;
  // kaidenin altında ince bir ışık şeridi: rengi enerjiyi izler
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffb43b, toneMapped: false });
  const strip = new THREE.Mesh(new THREE.CylinderGeometry(PODIUM_R + 0.076, PODIUM_R + 0.076, 0.014, 96, 1, true), stripMat);
  strip.position.y = FLOOR_Y + 0.009;
  group.add(side, top, strip);

  let energy = 0;
  let alert = 0;
  let tgtE = 0;
  let tgtA = 0;
  const cStrip = new THREE.Color(0xffb43b);
  const cStripAlert = new THREE.Color(0xff5446);

  return {
    group,
    /** Işığın rengi: e 0..1 arası enerji, alertOn kural ihlali. */
    setEnergy(e, alertOn = false) {
      tgtE = Math.max(0, Math.min(1, e));
      tgtA = alertOn ? 1 : 0;
    },
    update(dt) {
      energy += (tgtE - energy) * Math.min(1, dt * 2.2);
      alert += (tgtA - alert) * Math.min(1, dt * 5);
      uniforms.uEnergy.value = energy;
      uniforms.uAlert.value = alert;
      stripMat.color.copy(cStrip).lerp(cStripAlert, alert);
      dome.position.copy(ctx.camera.position); // kubbe kamerayı izler: ufuk hep göz hizasında kalır
      dome.position.y = 0;
    },
  };
}

// Bölümlerin ortak yardımcıları: gösterge eşitleme, sahne içi kısa notlar ve otomatik gösterim.
import * as THREE from '../vendor/three.bundle.min.js';
import * as tw from '../core/tween.js';
import { sfx } from '../core/audio.js';
import { makeLabel, removeDeep } from '../scene/stage.js';
import { G, VIEW } from '../scene/diagram.js';
import { configHtml, isSpherical, symbol } from '../data/chem.js';

/** Bütün adımların kullandığı kamera görüşü; dir ile hafifçe farklı açılardan bakılır.
 *  Hedef ve kutu, diyagramın o anki yerleşiminden (dik / geniş) okunur. */
export const camOf = (dir = [0.08, 0.18, 1]) => ({
  dir,
  get target() {
    return VIEW.target;
  },
  get box() {
    return VIEW.box;
  },
});

/** Durum adasındaki element simgesi: küçük atom numarasıyla sembol. */
export const elHtml = (z) => `<span class="is-el"><sub>${z}</sub><b>${symbol(z)}</b></span>`;

/** Durum adasının içeriği: element ve dizilimi; withConfig=false ise yalnızca element (kural ihlali sırasında). */
export function dizHtml(D, short = false, withConfig = true) {
  const z = D.count();
  if (!z) return '<span class="is-none">Elektron yok</span>';
  return elHtml(z) + (withConfig ? `<span class="is-cf">${configHtml(D.config(), short)}</span>` : '');
}

/** Diyagramın durumuna göre durum adasını, enerjiyi ve atom modelini günceller. */
export function sync(app, { blink = [], lights = null, sym = app.showSym } = {}) {
  const { D, H } = app;
  const z = D.count();
  H.setDiz(dizHtml(D, app.state.short));
  const st = z ? 'ok' : 'idle';
  H.lights(lights || { aufbau: st, hund: st, pauli: st }, z ? blink : []);
  D.setEnergy(D.baseEnergy());
  D.setNucleus(Math.max(1, z));
  D.setElement(z);
  D.setSymmetry(!!sym && z > 0 && isSpherical(D.config()));
}

const captions = new Set();
/** Kutunun üstünde kısa süre görünen açıklama etiketi. */
export function caption(app, box, text, secs = 2.2) {
  const l = makeLabel(text, 'tip');
  l.position.set(0, G.TH / 2 + 0.11, G.TD / 2);
  box.tile.add(l);
  captions.add(l);
  tw.after(secs, () => {
    if (captions.delete(l)) removeDeep(l);
  });
  return l;
}
/** Ekrandaki bütün açıklama etiketlerini kaldırır (adım ya da gösterim değişince). */
export function clearCaptions() {
  for (const l of captions) removeDeep(l);
  captions.clear();
}

/** Gösterimlerde elektronun yola çıktığı nokta: kutunun sağ üst önü. */
const sourceOf = (box) => box.tile.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.55, 0.3, 0.35));

/**
 * Zamanlanmış gösterim kuyruğu. Adımlar art arda eklenir, update(dt) ile oynar;
 * loop() verilirse kuyruk bitince yeniden kurulur.
 * sound: kural ihlali ve sıçrama sesleri; chime: her elektronda nota.
 */
export function createDemo(app, { sound = false, chime = false } = {}) {
  const { D, H } = app;
  let queue = [];
  let t = 0;
  let clock = 0;
  let builder = null;
  const at = (delay, fn) => {
    t += delay;
    queue.push({ t, fn });
  };
  const hop = () => {
    if (!D.pendingHop()) return;
    const m = D.move4s(D.hopSpin(), 0.5);
    if (m) {
      D.burst(m.to, true);
      D.shimmer();
      if (sound) sfx.play('sicra');
    }
    sync(app);
  };
  const api = {
    at,
    hop: () => at(0.9, hop),
    wait: (sec) => at(sec, () => {}),
    /** Kurallara uygun n elektron koyar. */
    fill(n = 1, gap = 0.3, { blink = true } = {}) {
      for (let i = 0; i < n; i++) {
        at(gap, () => {
          hop(); // bekleyen bir 4s -> 3d geçişi varsa önce o tamamlanır
          const mv = D.nextMove();
          if (!mv) return;
          const pair = mv.box.e.length === 1;
          D.put(mv.box, mv.spin, sourceOf(mv.box), 0.34);
          D.burst(mv.box, true);
          if (chime) sfx.play('elektron', mv.box.sub, pair);
          sync(app, { blink: blink ? ['aufbau', 'hund', 'pauli'] : [] });
          // küresel simetri: kısa bir duraklamadan sonra 4s -> 3d
          if (D.pendingHop()) tw.after(Math.min(0.45, gap * 0.8), hop, 'demo');
        });
      }
      return api;
    },
    /** Kural dışı bir yerleştirme dener: ilke kırmızı yanar, enerji yükselir, elektron geri döner. */
    wrong(sub, i, spin, text, hold = 2.2) {
      let arrow = null;
      let box = null;
      at(0.7, () => {
        box = D.rows[sub][i];
        const res = D.check(box, spin);
        if (res.ok || res.full) return;
        const valid = dizHtml(D, app.state.short);
        arrow = D.put(box, spin, sourceOf(box), 0.34);
        D.burst(box, false);
        const st = {};
        res.viol.forEach((k) => (st[k] = 'bad'));
        H.lights(st, res.viol);
        H.setDiz(valid, true);
        D.setEnergy(res.E, true);
        if (sound) {
          sfx.play('yanlis');
          sfx.play('yuksel');
        }
        if (text) caption(app, box, text, hold);
      });
      at(hold, () => {
        if (!arrow || !box.arrows.includes(arrow)) return;
        const back = box.tile.worldToLocal(sourceOf(box));
        const a = arrow;
        const b = box;
        tw.to(a.position, { x: back.x, y: back.y, z: back.z }, { dur: 0.35, ease: tw.ease.quadIn });
        tw.to(a.scale, { x: 0.02, y: 0.02, z: 0.02 }, { dur: 0.35, ease: tw.ease.quadIn });
        tw.after(0.36, () => {
          if (b.arrows.includes(a)) D.removeAt(b, b.arrows.indexOf(a), true);
          sync(app);
        }, 'demo');
      });
      at(0.6, () => {});
      return api;
    },
    /** Dolu orbitale bir elektron daha denenir: kutu sarsılır. */
    full(sub, text) {
      at(0.7, () => {
        const box = D.rows[sub][0];
        D.bounce(box);
        if (sound) sfx.play('dolu');
        if (text) caption(app, box, text, 1.8);
      });
      at(1.2, () => {});
      return api;
    },
    /** Kuyruğu sıfırlayıp build(api) ile yeniden kurar; bittiğinde baştan oynatır. */
    loop(build) {
      builder = build;
      api.restart();
    },
    restart() {
      tw.clearScope('demo');
      clearCaptions();
      queue = [];
      t = clock;
      if (builder) {
        builder(api);
        at(0.01, () => api.restart());
      }
    },
    stop() {
      tw.clearScope('demo');
      clearCaptions();
      builder = null;
      queue = [];
    },
    update(dt) {
      clock += dt;
      while (queue.length && queue[0].t <= clock) queue.shift().fn();
    },
  };
  return api;
}

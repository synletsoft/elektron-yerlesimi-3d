// Yerleştir: oyunun kendisi. Öğrenci ↑ / ↓ oklarını kutulara bırakarak H'den Zn'ye 30 atomu kurar.
// Panelin özet satırında element kutusu ve adımlayıcı durur; ayrıntılar (katman dağılımı, valans
// elektron, küresel simetri, periyodik tablo) panel büyütülünce görünür.
import * as THREE from '../vendor/three.bundle.min.js';
import * as tw from '../core/tween.js';
import { sfx, haptic } from '../core/audio.js';
import { G } from '../scene/diagram.js';
import { PLAY, RULES, RULE_KEYS } from '../data/content.js';
import { SUBS, MAX_Z, ELEMENTS, symbol, elName, shellsOf, shellsText, valenceOf, isSpherical, placeOf, groupAB } from '../data/chem.js';
import * as K from '../ui/kit.js';
import { camOf, dizHtml, sync } from './common.js';

const NOBLE = [2, 10, 18];

export function buildPlay(app) {
  const { D, H, stage } = app;
  const st = { sel: 1, busy: false, done: false, finished: false, streak: 0, idle: 0 };
  let ui = null;
  let active = false;
  const hist = () => app.state.hist;

  // ---------- özet satırı: element kutusu, ad ve durum, adımlayıcı ----------
  const tile = K.h('div', 'el-tile');
  const name = K.h('b', 'pk-name');
  const status = K.h('span', 'pk-status'); // son geri bildirim: sayfa küçükken görünür
  const where = K.h('span', 'pk-place'); // periyodik tablodaki yer: sayfa açıkken görünür
  const txt = K.h('div', 'pk-txt');
  txt.append(name, status, where);
  const step = K.stepper({ onMinus: () => undo(), onPlus: () => autoStep(), minusLabel: 'Son elektronu geri al', plusLabel: 'Sıradaki elektronu yerleştir' });
  const peekRow = K.h('div', 'pk-row');
  peekRow.append(tile, txt, step.el);

  // ---------- ayrıntılar ----------
  const note = K.callout();
  note.el.removeAttribute('aria-live'); // oyunda geri bildirim tek bir canlı bölgeden okunur (ui.announce)
  const rKat = K.row('Katman dağılımı');
  const rVal = K.row('Valans elektron');
  const rSim = K.row('Küresel simetri');
  const karne = K.h('div', 'karne');
  karne.hidden = true;
  const toQuiz = K.button({ label: 'Teste geç', kind: 'prominent', id: 'c-teste', on: () => app.go('test') });

  // periyodik tablo: s, p, d blokları kutu renkleriyle; dokunulan elemente kadar atom kurulur
  const cells = {};
  const ptCap = K.h('p', 'pt-cap');
  const pt = K.h('div', 'pt');
  pt.setAttribute('role', 'group');
  pt.setAttribute('aria-label', 'Periyodik tablo: hidrojenden çinkoya');
  (() => {
    const at = {};
    for (let z = 1; z <= ELEMENTS.length; z++) {
      const p = placeOf(z);
      at[`${p.period}-${p.group}`] = { z, block: p.block };
    }
    for (let period = 1; period <= 4; period++) {
      for (let group = 1; group <= 18; group++) {
        const e = at[`${period}-${group}`];
        if (e && e.z <= MAX_Z) {
          const b = K.h('button', `pt-c ${e.block}`);
          b.type = 'button';
          b.dataset.z = e.z;
          b.setAttribute('aria-label', `${elName(e.z)}, ${e.z}`);
          cells[e.z] = b;
          pt.appendChild(b);
        } else {
          pt.appendChild(K.h('i', e ? 'pt-x' : ''));
        }
      }
    }
  })();
  const placeText = (z) => {
    const p = placeOf(z);
    return `${p.period}. periyot · ${p.group}. grup (${groupAB(p.group)}) · ${p.block} bloğu`;
  };
  const capFor = (z) => `<b><sub>${z}</sub>${symbol(z)}</b> ${elName(z)} · ${placeText(z)}`;
  // parmağı tablonun üzerinde gezdirince element önizlenir, bırakınca atom o elemente kurulur
  let scrub = null;
  const cellAt = (e) => {
    const t = document.elementFromPoint(e.clientX, e.clientY);
    return t && t.closest ? t.closest('.pt-c') : null;
  };
  const preview = (c) => {
    if (scrub && scrub.cell === c) return;
    if (scrub && scrub.cell) scrub.cell.classList.remove('peek');
    if (scrub) scrub.cell = c;
    ptCap.innerHTML = c ? capFor(+c.dataset.z) : PLAY.tablo;
    if (c) c.classList.add('peek');
  };
  pt.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    scrub = { cell: undefined };
    try {
      pt.setPointerCapture(e.pointerId);
    } catch {
      /* yakalama desteklenmiyorsa dokunuş yine çalışır */
    }
    preview(cellAt(e));
  });
  pt.addEventListener('pointermove', (e) => {
    if (scrub) preview(cellAt(e));
  });
  const endScrub = (e, commit) => {
    if (!scrub) return;
    const c = commit ? cellAt(e) : null;
    if (scrub.cell) scrub.cell.classList.remove('peek');
    scrub = null;
    ptCap.innerHTML = PLAY.tablo;
    if (c) jump(+c.dataset.z);
  };
  pt.addEventListener('pointerup', (e) => endScrub(e, true));
  pt.addEventListener('pointercancel', (e) => endScrub(e, false));
  // klavye: düğmeye Enter ya da boşlukla basılınca
  pt.addEventListener('click', (e) => {
    const c = e.detail === 0 && e.target.closest('.pt-c');
    if (c) jump(+c.dataset.z);
  });

  function drawTable() {
    const z = D.count();
    for (let k = 1; k <= MAX_Z; k++) {
      cells[k].classList.toggle('dim', k > z);
      cells[k].classList.toggle('on', k === z);
    }
    if (!scrub) ptCap.innerHTML = PLAY.tablo;
  }

  // ---------- göstergeler ----------
  function readouts() {
    const z = D.count();
    const cfg = D.config();
    const block = z ? placeOf(z).block : '';
    tile.className = `el-tile ${block}`;
    tile.innerHTML = z ? `<sub>${z}</sub><b>${symbol(z)}</b>` : '<b>–</b>';
    name.textContent = z ? elName(z) : 'Elektron yok';
    where.textContent = z ? placeText(z) : PLAY.bos;
    rKat.v.textContent = z ? shellsText(shellsOf(cfg)) : '–';
    const v = z ? valenceOf(z) : null;
    rVal.v.textContent = !z ? '–' : v != null ? String(v) : 'Geçiş metali';
    const sym = z > 0 && isSpherical(cfg);
    rSim.v.textContent = !z ? '–' : sym ? 'Var' : 'Yok';
    rSim.el.classList.toggle('on', sym);
    step.minus.disabled = !hist().length || st.busy;
    step.plus.disabled = z >= MAX_Z || st.busy;
    drawTable();
  }
  function refresh(blink = []) {
    sync(app, { blink });
    readouts();
  }
  /** Geri bildirim: özet satırı, ayrıntı kutusu ve (kural ihlalinde) durum adasının altındaki uyarı. */
  function say(m, hold = 0) {
    if (!m) return;
    note.set(m);
    status.innerHTML = m.kind === 'ok' ? m.text : m.title;
    status.dataset.kind = m.kind;
    H.alert(m.kind === 'no' ? m : null, hold);
    if (ui) ui.announce(`${m.title}. ${m.text}`.replace(/<[^>]+>/g, ''));
  }

  /** Kayıtlı hamleleri anında yeniden uygular (geri alma, bölüme dönüş, sayfa yenileme). */
  function replay() {
    D.clear();
    for (const [bi, s] of hist()) {
      D.put(D.boxes[bi], s, null, 0);
      if (D.pendingHop()) D.move4s(D.hopSpin(), 0);
    }
  }

  function choose(s, quiet = false) {
    st.idle = 0;
    st.sel = s;
    D.select(s > 0);
    if (!quiet) {
      sfx.play('sec');
      say(PLAY.secildi(s > 0));
    }
  }

  // Dar ekranda oyun alanını büyütmek için sayfa ilk hamlede kendiliğinden küçülür.
  function makeRoom() {
    if (ui && !ui.isSide() && ui.getDetent() !== 'compact') ui.detent('compact');
  }

  function showHint() {
    const mv = D.nextMove();
    if (!mv) return;
    D.hint(mv.box);
    sfx.play('ipucu');
    say(PLAY.ipucu);
  }

  function showKarne(on) {
    karne.hidden = !on;
    if (ui) ui.foot(on ? toQuiz : null);
    if (!on) return;
    const e = app.state.errs;
    const total = e.aufbau + e.hund + e.pauli;
    const g = K.group(
      ...RULE_KEYS.map((k) => {
        const r = K.row(RULES[k].ad, e[k] ? `${e[k]} hata` : 'Hatasız');
        r.el.classList.toggle('on', !e[k]);
        return r.el;
      }),
    );
    karne.replaceChildren(K.heading('Karne'), g, K.footnote(total ? 'Hata yaptığın kuralı Keşfet adımlarında yeniden izleyebilirsin.' : 'Tek bir kuralı bile çiğnemedin.'));
  }

  function finish() {
    ui && ui.celebrate();
    sfx.play('kutlama');
    D.shimmer();
    D.boxes.forEach((b, i) => {
      tw.after(i * 0.035, () => tw.fromTo(b.tile.scale, { x: 0.9, y: 1.2, z: 1 }, { x: 1, y: 1, z: 1 }, { dur: 0.6, ease: tw.ease.elasticOut }), 'play');
    });
    st.finished = true;
    say(PLAY.bitti);
    showKarne(true);
    if (ui && !ui.isSide()) ui.detent('medium');
  }

  /** Elektronu kutuya koymayı dener: doğruysa kalır, kural dışıysa açıklamayla geri döner. */
  function place(box, s, from, fromScale = D.cardArrowSize()) {
    if (st.busy) return false;
    st.idle = 0;
    if (D.count() >= MAX_Z) {
      sfx.play('dolu');
      say(PLAY.bitti);
      return false;
    }
    const res = D.check(box, s);
    if (res.full) {
      D.bounce(box);
      sfx.play('dolu');
      say(PLAY.dolu, 2.6);
      return false;
    }
    if (res.ok) {
      const pair = box.e.length === 1;
      const rule = pair ? 'pauli' : D.rows[box.sub].length > 1 ? 'hund' : 'aufbau';
      D.put(box, s, from, 0.38, fromScale);
      tw.after(0.3, () => D.burst(box, true), 'play');
      hist().push([box.index, s]);
      st.streak = 0;
      D.hint(null);
      const z = D.count();
      sfx.play('elektron', box.sub, pair);
      haptic(8);
      refresh(RULE_KEYS);
      say(PLAY.dogru(rule, z));
      if (D.pendingHop()) {
        // krom ve bakır: 4s'deki bir elektron 3d'ye geçer
        st.busy = true;
        readouts();
        tw.after(1.1, () => {
          const m = D.move4s(D.hopSpin(), 0.8);
          if (m) tw.after(0.8, () => D.burst(m.to, true), 'play');
          sfx.play('sicra');
          D.shimmer();
          st.busy = false;
          refresh(RULE_KEYS);
          say(z === 24 ? PLAY.krom : PLAY.bakir);
        }, 'play');
      } else if (NOBLE.includes(z)) {
        tw.after(0.45, () => {
          D.shimmer(0x72ceff);
          sfx.play('parilti');
          say(PLAY.soygaz(z));
        }, 'play');
      } else if (D.isFull(box.sub)) {
        tw.after(0.25, () => sfx.play('dogru'), 'play');
      }
      if (D.isFull(box.sub)) tw.after(0.3, () => D.flashShelf(box.sub), 'play');
      if (z === MAX_Z && !st.done) {
        st.done = true;
        tw.after(0.9, finish, 'play');
      }
      app.save();
      return true;
    }
    // kural ihlali: ada ve göstergeler son geçerli atomu göstermeyi sürdürür
    st.busy = true;
    const valid = dizHtml(D, app.state.short);
    const arrow = D.put(box, s, from, 0.38, fromScale);
    tw.after(0.3, () => D.burst(box, false), 'play');
    const lights = {};
    res.viol.forEach((k) => {
      lights[k] = 'bad';
      app.state.errs[k]++;
    });
    H.lights(lights, res.viol);
    H.setDiz(valid, true);
    D.setEnergy(res.E, true);
    D.setSymmetry(false);
    sfx.play('yanlis');
    haptic([16, 60, 16]);
    if (res.E > D.baseEnergy() + 0.01) tw.after(0.16, () => sfx.play('yuksel'), 'play');
    say(PLAY.aykiri(res.viol, box.sub, D.active(), res.early));
    step.minus.disabled = true;
    step.plus.disabled = true;
    st.streak++;
    tw.after(2.8, () => {
      const home = box.tile.worldToLocal(D.cardWorld(s));
      sfx.play('geri');
      tw.to(arrow.position, { x: home.x, y: home.y, z: home.z }, { dur: 0.4, ease: tw.ease.quadIn });
      const big = D.cardArrowSize();
      tw.to(arrow.scale, { x: big, y: big, z: big }, { dur: 0.4, ease: tw.ease.quadIn });
      tw.after(0.42, () => {
        if (box.arrows.includes(arrow)) D.removeAt(box, box.arrows.indexOf(arrow), true);
        st.busy = false;
        H.alert(null);
        refresh();
        if (st.streak >= 2) showHint();
      }, 'play');
    }, 'play');
    app.save();
    return false;
  }

  function undo() {
    if (st.busy || !hist().length) return;
    hist().pop();
    replay();
    st.done = false;
    st.finished = false;
    D.hint(null);
    sfx.play('gerial');
    refresh();
    say(PLAY.geri(D.count()));
    showKarne(false);
    app.save();
  }

  /** Atomu doğrudan z numaralı elemente kadar kurar (periyodik tablodan). */
  function jump(z) {
    if (st.busy || z === D.count()) return;
    tw.clearScope('play');
    const moves = [];
    D.clear();
    while (D.count() < z) {
      const mv = D.nextMove();
      if (!mv) break;
      D.put(mv.box, mv.spin, null, 0);
      moves.push([mv.box.index, mv.spin]);
      if (D.pendingHop()) D.move4s(D.hopSpin(), 0);
    }
    app.state.hist = moves;
    Object.assign(st, { done: z >= MAX_Z, finished: false, streak: 0 });
    D.hint(null);
    sfx.play('gecis');
    D.shimmer();
    refresh();
    say(z ? PLAY.git(z) : PLAY.geri(0));
    showKarne(false);
    app.save();
  }

  function reset(quiet = false) {
    tw.clearScope('play');
    app.state.hist = [];
    app.state.errs = { aufbau: 0, hund: 0, pauli: 0 };
    Object.assign(st, { busy: false, done: false, finished: false, streak: 0 });
    D.clear();
    D.hint(null);
    D.hover(null);
    H.alert(null);
    if (active) {
      refresh();
      showKarne(false);
      if (!quiet) say(PLAY.basla);
    }
    app.save();
  }

  /** Sıradaki elektronu kurala göre yerleştirir (adımlayıcının + düğmesi). */
  function autoStep() {
    if (st.busy) return;
    const mv = D.nextMove();
    if (!mv || D.count() >= MAX_Z) return;
    D.resetCard(mv.spin, true);
    place(mv.box, mv.spin, D.cardWorld(mv.spin));
  }

  // ---------- sürükleme ve dokunma (sahne bir kez kurulur; yalnızca bu bölüm açıkken etkindir) ----------
  const usable = () => active && !st.busy;
  D.cards.forEach((card) => {
    const s = card.userData.up ? 1 : -1;
    const k = (v) => ({ x: v, y: v, z: v });
    stage.drag(card, {
      handle: () => card.userData.arrow,
      lift: 0.3,
      when: usable,
      onTap: () => choose(s),
      onStart: (arrow) => {
        choose(s, true);
        sfx.play('al');
        makeRoom();
        tw.to(arrow.scale, k(G.A_CARD * 0.8), { dur: 0.15 });
      },
      onOver: (target, arrow) => {
        D.hover(target ? target.box : null);
        if (target) sfx.play('ustunde');
        tw.to(arrow.scale, k(target ? (G.A_TILE * 1.12) / D.cardFactor() : G.A_CARD * 0.8), { dur: 0.14 });
      },
      onCancel: () => {
        D.hover(null);
        sfx.play('geri');
        D.resetCard(s);
      },
      targets: D.boxes.map((box) => ({
        obj: box.tile,
        box,
        half: G.TW / 2,
        when: usable,
        onDrop: (arrow) => {
          D.hover(null);
          const from = arrow.getWorldPosition(new THREE.Vector3());
          const sc = arrow.getWorldScale(new THREE.Vector3()).x;
          D.resetCard(s, true);
          sfx.play('birak');
          place(box, s, from, sc);
        },
      })),
    });
  });
  D.boxes.forEach((box) => {
    stage.pick(
      box.tile,
      () => {
        if (!usable()) return;
        makeRoom();
        const from = D.cardWorld(st.sel);
        D.resetCard(st.sel, true);
        place(box, st.sel, from);
      },
      { when: () => active },
    );
  });

  // klavye: ↑ ↓ ok seçer, 1–7 elektronu ilgili alt katmana koyar
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (!active || e.metaKey || e.ctrlKey || e.altKey || (t && t.closest && t.closest('input, textarea, button, [role="tablist"], [role="menu"], [role="dialog"]'))) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      choose(e.key === 'ArrowUp' ? 1 : -1);
      return;
    }
    const n = Number(e.key);
    if (n >= 1 && n <= SUBS.length && usable()) {
      const row = D.rows[SUBS[n - 1]];
      const box = row.find((b) => !b.e.length) || row.find((b) => b.e.length === 1) || row[0];
      place(box, st.sel, D.cardWorld(st.sel));
    }
  });

  if (window.__TEST__) {
    app._place = (boxIndex, s) => place(D.boxes[boxIndex], s, D.cardWorld(s));
    app._jump = jump;
  }

  return {
    reset,
    detent: 'compact',
    steps: [
      {
        title: 'Yerleştir',
        cam: camOf([0.05, 0.16, 1]),
        enter(u) {
          ui = u;
          active = true;
          app.showSym = true;
          for (const k of RULE_KEYS) H.lock(k, false);
          D.showCards(true);
          replay();
          st.done = D.count() >= MAX_Z;
          ui.head();
          ui.peek(peekRow);
          ui.body(
            note.el,
            karne,
            K.heading('Atom'),
            K.group(
              K.switchRow({
                label: 'Soy gaz kısaltmasıyla yaz',
                value: app.state.short,
                id: 'c-kisa',
                on: (v) => {
                  app.state.short = v;
                  app.save();
                  if (!st.busy) refresh();
                },
              }),
              rKat.el,
              rVal.el,
              rSim.el,
            ),
            K.heading('Periyodik tablo'),
            K.h('div', 'group pt-box', '').appendChild(pt).parentElement,
            ptCap,
            K.footnote(PLAY.klavye, 'kbd'),
          );
          showKarne(st.finished);
          D.select(st.sel > 0);
          refresh();
          say(D.count() ? (st.done ? PLAY.bitti : PLAY.surdur) : PLAY.basla);
        },
        exit() {
          active = false;
          tw.clearScope('play');
          st.busy = false;
          H.alert(null);
          D.hover(null);
          D.hint(null);
          D.select(null);
          D.showCards(false);
          ui = null;
        },
        update(dt) {
          // oyunun başında bir süre hamle gelmezse ilk kutu işaretlenir
          if (!st.busy && D.count() === 0 && !D.hintBox()) {
            st.idle += dt;
            if (st.idle > 9) {
              st.idle = 0;
              const mv = D.nextMove();
              if (mv) D.hint(mv.box);
            }
          }
        },
      },
    ],
  };
}

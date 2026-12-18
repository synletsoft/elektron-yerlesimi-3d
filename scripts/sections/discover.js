// Keşfet: öğrenci gösterimi izler, örüntüyü bulur ve genellemeye (ilkenin adına) ulaşır.
// Maarif Modeli'ndeki tümevarımsal akış: gözlem -> örüntü -> genelleme -> bilimsel ilke.
// İlk adım açılış ekranıdır; arkada hidrojenden çinkoya atomlar kendiliğinden kurulur.
import { sfx } from '../core/audio.js';
import { DISCOVER, HERO, RULE_KEYS, UI } from '../data/content.js';
import * as K from '../ui/kit.js';
import { camOf, caption, createDemo, sync } from './common.js';

const KEYS = ['enerji', 'aufbau', 'pauli', 'hund', 'simetri', 'ozet'];

export function buildDiscover(app) {
  const { D, H } = app;
  const demo = createDemo(app, { sound: true });
  const quiet = createDemo(app);
  const cam = camOf([0.07, 0.17, 1]);
  const total = KEYS.length + 1;
  const reset = (n = 0) => () => {
    if (n) D.fillTo(n);
    else D.clear();
    D.highlight(null, false);
    sync(app);
  };
  const lockBadges = (all = false) => {
    for (const k of RULE_KEYS) H.lock(k, !all && !app.state.found[k]);
  };

  // Her adımın gösterimleri: ask = soru sorulurken, wrong = yanlış yanıtta bir kez, after = doğru yanıttan sonra.
  const SCRIPTS = {
    enerji: {
      ask(d) {
        d.at(0.3, reset(0));
        d.fill(18, 0.16, { blink: false });
        d.at(0.5, () => D.highlight('4s', true));
        d.at(0.8, () => D.highlight('3d', true));
        d.at(0.8, () => D.highlight('4s', true));
        d.at(0.8, () => D.highlight('3d', true));
        d.at(0.8, () => D.highlight(null, false));
        d.wait(1.2);
      },
      after(d) {
        d.at(0.3, reset(18));
        d.wrong('3d', 0, 1, 'Enerji yükseldi', 2.2);
        d.fill(2, 0.8);
        d.fill(1, 0.8);
        d.wait(2.6);
      },
    },
    aufbau: {
      ask(d) {
        d.at(0.3, reset(0));
        d.fill(5, 0.8);
        d.wait(2.2);
      },
      wrong(d) {
        d.at(0.3, reset(2));
        d.wrong('2p', 0, 1, '2s boşken 2p’ye: enerji yükseldi', 2.4);
        d.fill(1, 0.6);
        d.wait(1.4);
      },
      after(d) {
        d.at(0.3, reset(0));
        d.fill(10, 0.6);
        d.wait(2.4);
      },
    },
    pauli: {
      ask(d) {
        d.at(0.3, reset(0));
        d.fill(1, 0.7);
        d.wrong('1s', 0, 1, 'Aynı yönlü iki ok', 2.0);
        d.fill(1, 0.6);
        d.full('1s', 'Üçüncü ok sığmıyor');
        d.fill(2, 0.7);
        d.wait(2);
      },
    },
    hund: {
      ask(d) {
        d.at(0.3, reset(4));
        d.fill(3, 0.85);
        d.wait(0.5);
        d.fill(1, 0.9);
        d.wait(2.2);
      },
      wrong(d) {
        d.at(0.3, reset(5));
        d.wrong('2p', 0, -1, 'Boş kutu varken eşleşme', 2.2);
        d.fill(1, 0.6);
        d.wrong('2p', 2, -1, 'Tekler aynı yönlü olmalı', 2.2);
        d.fill(1, 0.6);
        d.wait(1.2);
      },
    },
    simetri: {
      ask(d) {
        d.at(0.3, reset(23));
        d.at(0.7, () => D.highlight('4s', true));
        d.at(0.9, () => D.highlight('3d', true));
        d.at(0.9, () => D.highlight(null, false));
        d.wait(1);
      },
      after(d) {
        d.at(0.3, reset(23));
        d.fill(1, 1.0);
        d.at(1.3, () => caption(app, D.rows['3d'][2], 'Yarı dolu 3d: küresel simetri', 2.6));
        d.wait(1.6);
        d.fill(4, 0.55);
        d.fill(1, 1.0);
        d.at(1.3, () => caption(app, D.rows['3d'][2], 'Tam dolu 3d: küresel simetri', 2.6));
        d.wait(1.6);
        d.fill(1, 0.8);
        d.wait(2.6);
      },
    },
    ozet: {
      ask(d) {
        d.at(0.3, reset(0));
        d.fill(30, 0.3, { blink: false });
        d.wait(4);
      },
    },
  };

  const head = (ui, i) => ui.head({ caption: 'Keşfet', accessory: K.dots(total, i), onBack: i > 0 ? () => app.prev() : null });
  const title = (text, hero = false) => K.h('h1', hero ? 'title hero' : 'title', text);

  // ---------- açılış ----------
  const hero = {
    title: HERO.title,
    hero: true,
    cam: camOf([0.22, 0.2, 1]),
    enter(ui) {
      app.showSym = false;
      lockBadges();
      D.select(null);
      D.hint(null);
      D.clear();
      sync(app);
      head(ui, 0);
      ui.peek(K.h('p', 'pk-title', HERO.title), { compactOnly: true });
      ui.body(title(HERO.title, true), K.h('div', 'prose', HERO.text), K.footnote(HERO.foot));
      ui.foot(K.button({ label: HERO.action, kind: 'prominent', id: 'c-basla', on: () => app.next() }));
      quiet.loop((d) => {
        d.at(0.4, () => {
          D.clear();
          sync(app);
        });
        d.fill(30, 0.42, { blink: false });
        d.wait(5);
      });
    },
    exit() {
      quiet.stop();
    },
    update(dt) {
      quiet.update(dt);
    },
  };

  // ---------- soru adımları ----------
  function step(key, n) {
    const c = DISCOVER[key];
    const sc = SCRIPTS[key];
    let ui = null;
    let opts = null;
    let note = null;
    let cont = null;

    function showAnswered(m) {
      opts.mark(c.a, 'ok');
      opts.lock();
      note.set({ kind: m === c.no ? 'no' : 'ok', title: m.title, text: m.text + (c.after ? `<br>${c.after}` : '') });
      cont.className = 'btn prominent';
    }

    function answer(v) {
      if (app.state.found[key]) return;
      if (v === c.a) {
        app.state.found[key] = true;
        app.save();
        showAnswered(c.ok);
        sfx.play('kilit');
        D.shimmer();
        if (RULE_KEYS.includes(key)) H.lock(key, false, true);
        demo.loop(sc.after || sc.ask);
        return;
      }
      // yanlış yanıt: seçenek işaretlenir, karşı örnek bir kez oynar, soru açık kalır
      opts.mark(v, 'no');
      sfx.play('yanlis');
      if (key === 'enerji' || key === 'simetri') {
        // tahmin sorularında veri hemen gösterilir
        app.state.found[key] = true;
        app.save();
        showAnswered(c.no);
        demo.loop(sc.after || sc.ask);
      } else {
        note.set({ kind: 'no', ...c.no });
        if (sc.wrong) {
          demo.loop((d) => {
            sc.wrong(d);
            d.at(0.01, () => demo.loop(sc.ask));
          });
        } else {
          demo.restart();
        }
      }
    }

    return {
      title: c.title,
      cam,
      enter(u) {
        ui = u;
        app.showSym = key === 'simetri';
        lockBadges();
        D.select(null);
        D.hint(null);
        opts = K.options(c.opts, answer);
        note = K.callout();
        cont = K.button({ label: UI.devam, kind: 'tinted', id: 'c-devam', on: () => app.next() });
        head(ui, n);
        ui.peek(K.h('p', 'pk-title', c.title), { compactOnly: true });
        ui.body(title(c.title), K.h('div', 'prose', c.text), K.h('p', 'q', c.q), opts.el, note.el);
        ui.foot(cont);
        if (app.state.found[key]) {
          showAnswered(c.ok);
          demo.loop(sc.after || sc.ask);
        } else {
          demo.loop(sc.ask);
        }
      },
      exit() {
        demo.stop();
        D.highlight(null, false);
        ui = null;
      },
      update(dt) {
        demo.update(dt);
      },
    };
  }

  // ---------- özet ----------
  const ozet = {
    title: DISCOVER.ozet.title,
    cam,
    enter(ui) {
      const c = DISCOVER.ozet;
      app.showSym = true;
      lockBadges(true);
      D.select(null);
      D.hint(null);
      const tabs = c.card;
      const keys = Object.keys(tabs);
      const box = K.h('div', 'tabbox');
      const show = (k) => {
        const t = tabs[k];
        box.replaceChildren();
        if (t.lead) box.appendChild(K.h('p', 'lead', t.lead));
        const g = K.h('div', 'group text');
        for (const it of t.items) g.appendChild(K.h('div', 'row', `<span class="k">${it}</span>`));
        box.appendChild(g);
      };
      const seg = K.segmented(
        keys.map((k) => ({ v: k, label: tabs[k].title })),
        {
          value: keys[0],
          label: 'Özet',
          cls: 'inline',
          on: (k) => {
            seg.set(k);
            show(k);
          },
        },
      );
      show(keys[0]);
      head(ui, total - 1);
      ui.peek(K.h('p', 'pk-title', c.title), { compactOnly: true });
      ui.body(title(c.title), K.h('div', 'prose', c.text), seg.el, box);
      ui.foot(K.button({ label: UI.oyna, kind: 'prominent', id: 'c-oyna', on: () => app.go('yerlestir') }));
      requestAnimationFrame(() => seg.place());
      demo.loop(SCRIPTS.ozet.ask);
    },
    exit() {
      demo.stop();
      D.highlight(null, false);
    },
    update(dt) {
      demo.update(dt);
    },
  };

  return {
    detent: 'medium',
    steps: [hero, ...KEYS.slice(0, -1).map((k, i) => step(k, i + 1)), ozet],
  };
}

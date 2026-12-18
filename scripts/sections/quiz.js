// Test: sorular karıştırılır; her soruda diyagram ilgili atomu (ya da hatalı şemayı) gösterir,
// yanıttan sonra doğru yerleşim canlandırılır. Sonuç bir halkayla verilir.
import * as tw from '../core/tween.js';
import { sfx } from '../core/audio.js';
import { QUIZ, QUIZ_LEN, RULE_KEYS } from '../data/content.js';
import * as K from '../ui/kit.js';
import { camOf, createDemo, elHtml, sync } from './common.js';

export function buildQuiz(app) {
  const { D, H } = app;
  const demo = createDemo(app, { sound: true, chime: true });
  let items = [];
  let idx = 0;
  let score = 0;
  let answered = false;
  let ui = null;
  let opts = null;
  let note = null;

  function setScene(set) {
    demo.stop();
    D.highlight(null, false);
    D.fillTo(set.fill || 0);
    sync(app);
    if (set.put) {
      // bilerek hatalı çizilmiş şema: yalnızca sembol gösterilir, rozetler beklemede kalır
      for (const [sub, i, s] of set.put) D.put(D.rows[sub][i], s, null, 0);
      H.setDiz(`${elHtml(set.z)}<span class="is-cf">?</span>`);
      H.lights({ aufbau: 'idle', hund: 'idle', pauli: 'idle' });
      D.setNucleus(set.z);
      D.setElement(set.z);
      D.setSymmetry(false);
    }
    if (set.row) D.highlight(set.row, true);
  }

  function reveal(item) {
    const r = item.reveal;
    if (!r) return;
    tw.after(0.9, () => {
      if (item.set.put) {
        D.fillTo(item.set.fill || 0);
        sync(app);
      }
      const n = r.fill - D.count();
      demo.loop(null);
      if (n > 0) demo.fill(n, 0.5);
    }, 'quiz');
  }

  function ask() {
    answered = false;
    const it = items[idx];
    setScene(it.set);
    opts = K.options(it.opts, answer);
    note = K.callout();
    ui.head({ caption: `Soru ${idx + 1} / ${items.length}`, accessory: K.progress(idx, items.length) });
    ui.peek(K.h('p', 'pk-title', it.q), { compactOnly: true });
    ui.body(K.h('p', 'q big', it.q), opts.el, note.el);
    ui.foot();
  }

  function answer(v) {
    if (answered) return;
    answered = true;
    const it = items[idx];
    const ok = v === it.a;
    if (ok) {
      score++;
      sfx.play('dogru');
    } else {
      sfx.play('yanlis');
      opts.mark(v, 'no');
    }
    opts.mark(it.a, 'ok');
    opts.lock();
    // "hangi ilke çiğnenmiş" sorularında ilgili rozet kırmızı yanar
    if (it.set.put) {
      const key = ['aufbau', 'pauli', 'hund'][it.a];
      H.lights({ [key]: 'bad' }, [key]);
    }
    note.set({ kind: ok ? 'ok' : 'no', title: ok ? 'Doğru' : `Doğru yanıt: ${it.opts[it.a]}`, text: it.why });
    reveal(it);
    const last = idx === items.length - 1;
    ui.head({ caption: `Soru ${idx + 1} / ${items.length}`, accessory: K.progress(idx + 1, items.length) });
    ui.foot(
      K.button({
        label: last ? 'Sonucu gör' : 'Sonraki soru',
        kind: 'prominent',
        id: 'c-nextq',
        on: () => {
          tw.clearScope('quiz');
          if (last) result();
          else {
            idx++;
            ask();
          }
        },
      }),
    );
    if (!ui.isSide() && ui.getDetent() === 'compact') ui.detent('medium');
  }

  function result() {
    demo.stop();
    D.highlight(null, false);
    D.fillTo(30);
    sync(app);
    const n = items.length;
    let text = 'Keşfet adımlarındaki gösterimleri yeniden izle, sonra tekrar dene.';
    if (score >= Math.ceil(n * 0.85)) {
      text = 'Konuyu kavramışsın.';
      ui.celebrate();
      sfx.play('kutlama');
    } else if (score >= Math.ceil(n * 0.6)) {
      text = 'İyi gidiyorsun. Yanlış yaptığın soruların kurallarına Keşfet adımlarında bir kez daha göz at.';
    }
    const box = K.h('div', 'result');
    box.append(K.ring(score, n), K.h('h1', 'title', `${n} sorudan ${score} doğru`), K.h('p', 'lead', text));
    ui.head({ caption: 'Sonuç' });
    ui.peek(K.h('p', 'pk-title', `${n} sorudan ${score} doğru`), { compactOnly: true });
    ui.body(box);
    ui.foot(K.button({ label: 'Yeniden dene', kind: 'prominent', id: 'c-again', on: start }));
  }

  function start() {
    items = QUIZ.slice();
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    items = items.slice(0, QUIZ_LEN);
    idx = 0;
    score = 0;
    ask();
  }

  return {
    detent: 'medium',
    steps: [
      {
        title: 'Test',
        cam: camOf([0.14, 0.18, 1]),
        enter(u) {
          ui = u;
          app.showSym = false;
          for (const k of RULE_KEYS) H.lock(k, false);
          D.select(null);
          D.hint(null);
          start();
        },
        exit() {
          demo.stop();
          tw.clearScope('quiz');
          D.highlight(null, false);
          ui = null;
        },
        update(dt) {
          demo.update(dt);
        },
      },
    ],
  };
}

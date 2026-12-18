// Açılış ve yükleme. Synlet açılışı özgün oyundaki gibidir: çubuk 1 saniyede yarıya gelir,
// kalan yarısı yükleme ilerledikçe dolar; yükleme bitince 0,2 saniye sonra oyun açılır.

const params = new URLSearchParams(location.search);
const TEST = params.has('test');
if (TEST) {
  window.__TEST__ = true;
  document.body.classList.add('test');
}

// Yeni bir sürüm yayınlandığında açık sayfa yeniden yüklenir; önceki durum buradan geri gelir.
// İstek en başta yapılır: görüntüleyici sayfayı bekletmeden gösterir, Synlet açılışı baştan görünür.
const hot = window.claude && window.claude.hot;
const savedState = new Promise((resolve) => {
  if (!(hot && hot.ready)) {
    resolve(hot ? hot.data : null);
    return;
  }
  let answered = false;
  const answer = (data) => {
    if (answered) return;
    answered = true;
    resolve(data);
  };
  try {
    hot.ready(answer);
  } catch {
    answer(null);
  }
  setTimeout(() => answer(null), 4000); // yanıt gelmezse temiz bir başlangıç yapılır
});

const intro = document.getElementById('intro');
const fill = document.getElementById('fill');
const bar = fill.parentElement;

let progress = 0; // gerçek yükleme ilerlemesi (0..1)
let shown = 0;
let ready = false;
let startGame = null;
const t0 = performance.now();
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

function introFrame(now) {
  const t = (now - t0) / 1000;
  const half = 0.5 * easeInOutSine(Math.min(1, t));
  if (t >= 1) shown += (progress - shown) * 0.18;
  const w = half + (t >= 1 ? 0.5 * shown : 0);
  fill.style.width = `${(w * 100).toFixed(2)}%`;
  bar.setAttribute('aria-valuenow', String(Math.round(w * 100)));
  if (ready && t >= 1 && shown > 0.995) {
    fill.style.width = '100%';
    setTimeout(() => {
      startGame();
      intro.classList.add('done');
      // beyaz açılıştan koyu sahneye geçerken tarayıcı çubuğunun rengi de değişir
      const theme = document.querySelector('meta[name="theme-color"]');
      if (theme) theme.content = '#0e0e15';
    }, 200);
    return;
  }
  requestAnimationFrame(introFrame);
}
if (TEST) intro.classList.add('done');
else requestAnimationFrame(introFrame);

const step = (p) => {
  progress = Math.max(progress, p);
};

function fail(message) {
  document.body.classList.add('nogl');
  document.getElementById('sh-head').hidden = true;
  document.getElementById('sh-body').innerHTML = `<h1 class="title">3B görüntü açılamadı</h1><div class="prose"><p>${message}</p><p>Tarayıcını güncelleyip yeniden dene.</p></div>`;
  ready = true;
  progress = 1;
  startGame = () => {};
}

async function boot() {
  // 1) yazı tipi (kaide üzerindeki yazı tuvale çizildiği için önceden yüklenir)
  try {
    await Promise.all([document.fonts.load('600 20px "Inter Variable"', 'Aufbau ığşİ'), document.fonts.load('400 17px "Inter Variable"', 'Pauli ığşİ')]);
  } catch {
    /* yazı tipi gelmezse sistem yazı tipiyle sürer */
  }
  step(0.1);

  // 2) modüller
  const [{ detectTier }, audio, tw] = await Promise.all([import('./core/quality.js'), import('./core/audio.js'), import('./core/tween.js')]);
  const tier = detectTier();
  if (tier === 'yok') {
    fail('Bu cihaz 3B görüntülemeyi (WebGL 2) desteklemiyor.');
    return;
  }
  // düşük güçlü cihazda cam yüzeylerin arkası bulanıklaştırılmaz
  document.documentElement.classList.toggle('noblur', tier === 'dusuk');
  if (TEST) audio.setSilent(true);
  tw.setQuick(matchMedia('(prefers-reduced-motion: reduce)').matches && !params.has('hareket'));
  const soundsReady = audio.preload((p) => step(0.1 + 0.1 * p));
  // tarayıcılar sesi ancak kullanıcı dokunuşuyla açar (iOS'ta dokunuşun bitişi sayılır)
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
    window.addEventListener(type, () => audio.unlock(), { capture: true, passive: true });
  }

  const [stageMod, envMod, diagMod, kit, hudMod, panelMod, appMod] = await Promise.all([
    import('./scene/stage.js'),
    import('./scene/environment.js'),
    import('./scene/diagram.js'),
    import('./ui/kit.js'),
    import('./ui/hud.js'),
    import('./ui/panel.js'),
    import('./app.js'),
  ]);
  step(0.6);
  await soundsReady;
  step(0.7);

  // 3) sahne
  const dom = {
    stage: document.getElementById('stage'),
    canvas: document.getElementById('gl'),
    topbar: document.getElementById('topbar'),
    panel: document.getElementById('sheet'),
    hud: document.getElementById('island-wrap'),
  };
  let stage;
  try {
    stage = stageMod.createStage({ ...dom, tier, manual: TEST });
  } catch (e) {
    console.error(e);
    fail('Bu cihazda 3B görüntüleme açılamadı.');
    return;
  }
  await new Promise((r) => setTimeout(r, 0));
  const env = envMod.createEnvironment(stage);
  // kare hızı düşerse cam yüzeylerin arkasındaki bulanıklık kapatılır
  stage.onLowPower = () => document.documentElement.classList.add('noblur');
  step(0.8);
  await new Promise((r) => setTimeout(r, 0));
  const D = diagMod.createDiagram(stage, { env });
  stage.scene.add(D.group);
  const H = hudMod.createHud(dom.hud, kit.createPopover(document.getElementById('pop'), dom.stage));
  const ui = panelMod.createUI(dom.stage);
  step(0.9);
  await new Promise((r) => setTimeout(r, 0));

  // panelin üst kenarı üst şeridin altına hizalanır
  const setTop = () => {
    const top = dom.topbar.getBoundingClientRect().bottom - dom.stage.getBoundingClientRect().top + 8;
    dom.stage.style.setProperty('--top', `${Math.round(top)}px`);
  };
  setTop();
  new ResizeObserver(setTop).observe(dom.topbar);

  // 4) uygulama: yeniden yüklemede önceki durum geri gelir
  const begin = (saved) => {
    const app = appMod.createApp({ stage, env, D, H, ui, saved: saved && typeof saved === 'object' ? saved : {} });
    if (hot && hot.snapshot) hot.snapshot(() => JSON.parse(JSON.stringify(app.state)));
    stage.layout();
    app.start(true);
    try {
      stage.renderer.compile(stage.scene, stage.camera);
    } catch {
      /* derleme ilk karede yapılır */
    }
    stage.tick(0.016);
    stage.draw();
    step(1);
    startGame = () => {
      stage.start();
    };
    ready = true;
    if (TEST) {
      window.__app = { app, stage, D, H, env, tw, ui };
      document.body.classList.add('ready');
    }
  };
  begin(await savedState);

  // çevrimdışı kullanım: yalnızca sayfa kendi adresinde (çerçeve dışında) açıldığında
  let top = false;
  try {
    top = window.top === window.self;
  } catch {
    top = false;
  }
  if (top && 'serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
  }
}

boot().catch((e) => {
  console.error(e);
  fail('Oyun yüklenirken bir sorun oluştu.');
});

// Türkçe metinler. İçerik, Türkiye Yüzyılı Maarif Modeli 9. sınıf kimya programının
// "Atom Orbitalleri ve Elektron Dizilimi" konusuyla (1. tema: Etkileşim) uyumludur:
// öğrenci önce örüntüyü bulur, sonra genellemeye ve ilkenin adına ulaşır.
import { elName } from './chem.js';

export const SECTIONS = [
  { id: 'kesfet', short: 'Keşfet' },
  { id: 'yerlestir', short: 'Yerleştir' },
  { id: 'test', short: 'Test' },
];

/** Özgün oyundaki sıra: Aufbau, Hund, Pauli. */
export const RULE_KEYS = ['aufbau', 'hund', 'pauli'];

export const RULES = {
  aufbau: {
    ad: 'Aufbau ilkesi',
    kisa_ad: 'Aufbau',
    tanim: 'Elektronlar, boş olan en düşük enerjili orbitalden başlayarak yerleşir.',
  },
  pauli: {
    ad: 'Pauli dışlama ilkesi',
    kisa_ad: 'Pauli',
    tanim: 'Bir orbitalde en fazla iki elektron bulunur ve bu iki elektronun spinleri zıttır.',
  },
  hund: {
    ad: 'Hund kuralı',
    kisa_ad: 'Hund',
    tanim: 'Eş enerjili orbitallere elektronlar önce birer birer ve aynı spinle yerleşir; sonra eşleşir.',
  },
};

/** Henüz keşfedilmemiş bir kuralın rozetine dokununca görünen not. */
export const RULE_LOCKED = 'Bu kuralı Keşfet adımlarında kendin bulacaksın.';

/** Keşfet bölümünün açılış adımı. */
export const HERO = {
  title: 'Elektron hangi orbitale?',
  text:
    '<p>Elektronlar orbitallere gelişigüzel dağılmaz; atomun enerjisini en düşük tutacak biçimde yerleşir.</p>' +
    '<p>Beş kısa adımda üç kuralı kendin bul, sonra hidrojenden çinkoya 30 atomu kur.</p>',
  action: 'Başla',
  foot: 'Sahneyi sürükleyerek döndürebilir, iki parmakla ya da fare tekerleğiyle yakınlaştırabilirsin.',
};

/** Menü, başlıklar ve Hakkında sayfası. */
export const UI = {
  devam: 'Devam',
  oyna: 'Yerleştirmeye geç',
  gorunum: { acik: 'Açık görünüme geç', koyu: 'Koyu görünüme geç' },
  menu: {
    bastan: 'Baştan başla',
    ses: 'Ses',
    tam: 'Tam ekran',
    tamCik: 'Tam ekrandan çık',
    paylas: 'Paylaş',
    hakkinda: 'Hakkında',
  },
  hakkinda: {
    title: 'Elektronların Orbitallere Yerleşme Kuralları',
    lead: 'Aufbau ilkesi, Pauli dışlama ilkesi ve Hund kuralı için üç boyutlu orbital şeması.',
    program: 'Türkiye Yüzyılı Maarif Modeli, 9. sınıf kimya, 1. tema: Etkileşim',
    items: [
      ['KİM.9.1.4', 'Atom orbitallerinin bağıl enerjileri hakkında veriye dayalı tahmin yapma.'],
      ['KİM.9.1.5', 'Elektronların orbitallere yerleşimindeki örüntüden ilkelere ulaşma.'],
    ],
    kavramlar: 'Orbital, Aufbau ilkesi, Pauli dışlama ilkesi, Hund kuralı, küresel simetri, valans elektron.',
  },
};

/** Keşif adımları: her biri bir gösterim, bir soru ve ulaşılan genelleme içerir. */
export const DISCOVER = {
  enerji: {
    title: 'Hangi orbital önce dolar?',
    text:
      '<p>Soldaki tüp atomun enerjisini gösterir. Her raf bir alt katmandır; raf ne kadar yukarıdaysa orbitalin enerjisi o kadar yüksektir. ' +
      'Kutuların içinde o orbitalin şekli parlar: s küresel, p iki loblu, d çoğunlukla dört lobludur.</p>' +
      '<p>Elektronlar 3p’ye kadar yerleşiyor. Sıradaki için tahmin yürüt.</p>',
    q: '3p dolduktan sonra sıradaki elektron hangi orbitale girer?',
    opts: ['3d', '4s'],
    a: 1,
    ok: { title: 'Doğru tahmin', text: 'Veriler 4s orbitalinin enerjisinin 3d’den düşük olduğunu gösterir: potasyum ve kalsiyumda elektronlar önce 4s’ye girer.' },
    no: { title: 'Veriler başka söylüyor', text: '3d orbitali 3. katmanda olsa da enerjisi 4s’den yüksektir. Elektron 3d’ye konursa atomun enerjisi yükselir; bu yüzden önce 4s dolar.' },
    after: 'Bağıl enerji sırası: 1s &lt; 2s &lt; 2p &lt; 3s &lt; 3p &lt; 4s &lt; 3d',
  },
  aufbau: {
    title: 'Birinci örüntü',
    text: '<p>Hidrojenden bora beş atom art arda kuruluyor. Her yeni elektronun hangi orbitale girdiğine dikkat et.</p>',
    q: 'Elektronlar orbitallere hangi sırayla yerleşiyor?',
    opts: ['Boş olan en düşük enerjili orbitalden başlayarak', 'Çekirdekten en uzak orbitalden başlayarak', 'Belirli bir sıra olmadan'],
    a: 0,
    ok: { title: 'Genellemen doğru', text: 'Elektronlar, boş olan en düşük enerjili orbitalden başlayarak yerleşir. Bilim insanları bu genellemeye <b>Aufbau ilkesi</b> der; “Aufbau” Almancada “inşa, kuruluş” demektir.' },
    no: { title: 'Bir daha bak', text: 'Lityumun üçüncü elektronu 2p’ye konunca enerji yükseliyor ve elektron geri dönüyor. Sırayı belirleyen ne olabilir?' },
  },
  pauli: {
    title: 'İkinci örüntü',
    text: '<p>Şimdi tek bir orbitale bak. 1s ve 2s orbitallerine elektronlar art arda giriyor. Aynı yönlü ikinci bir ok ya da üçüncü bir ok denendiğinde ne oluyor?</p>',
    q: 'Aynı orbitaldeki elektronlar için hangisi doğrudur?',
    opts: ['En fazla iki elektron bulunur ve spinleri zıttır (↑↓)', 'İki elektron aynı spinli olabilir (↑↑)', 'Yer varsa üçüncü elektron da girer'],
    a: 0,
    ok: { title: 'Genellemen doğru', text: 'Bir orbitalde en fazla iki elektron bulunur ve bu elektronların spinleri zıttır. Bu genelleme <b>Pauli dışlama ilkesi</b>dir.' },
    no: { title: 'Gösterimi yeniden izle', text: 'Aynı yönlü ikinci ok kırmızı yanıp geri dönüyor; dolu orbital üçüncü oku kabul etmiyor.' },
  },
  hund: {
    title: 'Üçüncü örüntü',
    text: '<p>2p alt katmanında enerjileri eşit üç orbital var. Bor, karbon, azot ve oksijen kurulurken okların 2p kutularına nasıl dağıldığını izle.</p>',
    q: 'Eş enerjili orbitallere elektronlar nasıl yerleşiyor?',
    opts: ['Önce her orbitale birer birer ve aynı spinle, sonra eşleşerek', 'Önce bir orbitali tam doldurup sonra diğerine geçerek', 'Birer birer ama gelişigüzel spinlerle'],
    a: 0,
    ok: { title: 'Genellemen doğru', text: 'Eş enerjili orbitallere elektronlar önce birer birer ve aynı spinle yerleşir; her orbitalde bir elektron olunca eşleşme başlar. Bu genelleme <b>Hund kuralı</b>dır.' },
    no: { title: 'Azota dikkat et', text: 'Üç 2p elektronu üç ayrı kutuda ve aynı yönlü duruyor. Eşleşme ancak oksijende başlıyor.' },
  },
  simetri: {
    title: 'Küresel simetri',
    text:
      '<p>Son alt katman yarı dolu ya da tam dolu olduğunda elektron bulutu küresel simetriktir ve atom daha kararlıdır: ' +
      's<sup>1</sup>, s<sup>2</sup>, p<sup>3</sup>, p<sup>6</sup>, d<sup>5</sup>, d<sup>10</sup>.</p>' +
      '<p>Vanadyumdan kroma geçilirken ne olacağını tahmin et.</p>',
    q: '<sub>24</sub>Cr için hangi dizilim daha kararlıdır?',
    opts: ['[Ar] 4s<sup>2</sup> 3d<sup>4</sup>', '[Ar] 4s<sup>1</sup> 3d<sup>5</sup>'],
    a: 1,
    ok: { title: 'Doğru', text: '4s’deki bir elektron 3d’ye geçer; yarı dolu 3d<sup>5</sup> küresel simetri sağlar. Bakırda da benzeri görülür: [Ar] 4s<sup>1</sup> 3d<sup>10</sup>.' },
    no: { title: 'Sıraya göre beklenen bu olurdu', text: 'Ama ölçümler kromun [Ar] 4s<sup>1</sup> 3d<sup>5</sup> diziliminde olduğunu gösterir: yarı dolu 3d alt katmanı atomu daha kararlı yapar. Bakırda da benzeri görülür: [Ar] 4s<sup>1</sup> 3d<sup>10</sup>.' },
  },
  ozet: {
    title: 'Özet',
    text: '<p>Üç ilke birlikte bir atomun temel hâl elektron dizilimini belirler. Kurala uyan her elektronda üç rozet de yeşil yanar.</p>',
    card: {
      ilke: {
        title: 'İlkeler',
        items: [
          '<b>Aufbau ilkesi:</b> elektronlar boş olan en düşük enerjili orbitalden başlayarak yerleşir: 1s, 2s, 2p, 3s, 3p, 4s, 3d.',
          '<b>Pauli dışlama ilkesi:</b> bir orbitalde en fazla iki elektron bulunur, spinleri zıttır (↑↓).',
          '<b>Hund kuralı:</b> eş enerjili orbitallere önce birer birer ve aynı spinle, sonra eşleşerek.',
        ],
      },
      yazim: {
        title: 'Yazım',
        lead: 'Her alt katmanın yanına içindeki elektron sayısı üst simge olarak yazılır.',
        items: [
          '<sub>8</sub>O: 1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>4</sup>',
          '<sub>11</sub>Na: 1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>6</sup> 3s<sup>1</sup>',
          'Soy gaz kısaltmasıyla <sub>20</sub>Ca: [Ar] 4s<sup>2</sup>',
          'Katman elektron dağılımıyla <sub>11</sub>Na: 2) 8) 1)',
        ],
      },
      kavram: {
        title: 'Kavramlar',
        items: [
          '<b>Orbital:</b> elektronun bulunma olasılığının yüksek olduğu bölge. Bir orbital en fazla 2 elektron alır; p alt katmanı 3 orbitalle 6, d alt katmanı 5 orbitalle 10 elektron alır.',
          '<b>Valans elektron:</b> en dış katmandaki elektron. <sub>17</sub>Cl: 3s<sup>2</sup> 3p<sup>5</sup>, yani 7 valans elektron.',
          '<b>Küresel simetri:</b> son alt katmanın yarı dolu ya da tam dolu olması.',
        ],
      },
    },
  },
};

const DOGRU = {
  aufbau: 'Elektron, boş olan en düşük enerjili orbitale girdi.',
  hund: 'Eş enerjili orbitallere önce birer birer ve aynı spinle.',
  pauli: 'İkinci elektron zıt spinle eşleşti.',
};

/** Oyun iletileri. kind: 'ok' | 'no' | 'info'. Başlık kısa durur; açıklama panelde ve uyarıda görünür. */
export const PLAY = {
  basla: { kind: 'info', title: 'Bir oku orbitale sürükle', text: 'İstersen oku seçip kutuya dokun. Her doğru elektron bir sonraki elementi oluşturur.' },
  secildi: (up) => ({ kind: 'info', title: `${up ? '↑' : '↓'} seçildi`, text: 'Şimdi bir orbital kutusuna dokun.' }),
  dogru: (rule, z) => ({ kind: 'ok', title: `${elName(z)} oluştu`, text: DOGRU[rule] }),
  aykiri: (viol, sub, act, early) => {
    const text = [];
    if (viol.includes('aufbau')) text.push(`Önce ${act} dolmalı; ${sub} daha yüksek enerjili.`);
    if (viol.includes('pauli')) text.push('Aynı orbitaldeki iki elektronun spinleri zıt olmalı (↑↓).');
    if (viol.includes('hund')) {
      text.push(early ? `${sub} orbitallerinin her biri birer elektron almadan eşleşme olmaz.` : `${sub} orbitallerindeki tek elektronlar aynı yönlü olmalı.`);
    }
    const title =
      viol.length > 1
        ? 'Pauli ilkesine ve Hund kuralına aykırı'
        : viol[0] === 'aufbau'
          ? 'Aufbau ilkesine aykırı'
          : viol[0] === 'pauli'
            ? 'Pauli dışlama ilkesine aykırı'
            : 'Hund kuralına aykırı';
    return { kind: 'no', title, text: text.join(' ') };
  },
  dolu: { kind: 'no', title: 'Bu orbital dolu', text: 'Bir orbitalde en fazla iki elektron bulunur.' },
  geri: (z) => (z ? { kind: 'info', title: 'Son elektron geri alındı', text: `Şimdi ${elName(z)} atomu var.` } : { kind: 'info', title: 'Diyagram boş', text: 'İlk elektronu yerleştir.' }),
  git: (z) => ({ kind: 'info', title: 'Atom kuruldu', text: `Diyagram ${elName(z)} atomunu gösteriyor.` }),
  surdur: { kind: 'info', title: 'Kaldığın yerden sürdür', text: 'Sıradaki elektronu yerleştir.' },
  krom: { kind: 'ok', title: 'Küresel simetri', text: '4s’deki bir elektron 3d’ye geçti: 4s<sup>1</sup> 3d<sup>5</sup>. Yarı dolu alt katmanlar kromu daha kararlı yapar; altı tek elektronun hepsi aynı yönlüdür.' },
  bakir: { kind: 'ok', title: 'Küresel simetri', text: '4s’deki bir elektron 3d’ye geçti: 4s<sup>1</sup> 3d<sup>10</sup>. Tam dolu 3d alt katmanı bakırı daha kararlı yapar.' },
  soygaz: (z) => ({ kind: 'ok', title: `${elName(z)}: soy gaz`, text: 'Kararlı soy gaz dizilimine ulaştın.' }),
  ipucu: { kind: 'info', title: 'İpucu', text: 'Çerçevesi parlayan orbital, sıradaki elektronun yeri.' },
  bitti: { kind: 'ok', title: '30 atomu kurdun', text: 'Hidrojenden çinkoya bütün elektronları kurallara uygun yerleştirdin.' },
  bos: 'İlk elektronla birlikte hidrojen oluşur.',
  tablo: 'Bir elemente dokun: atom o elemente kadar kurulur.',
  klavye: 'Klavye: ↑ ↓ ok seçer; 1–7 tuşları elektronu 1s, 2s, 2p, 3s, 3p, 4s, 3d alt katmanına koyar.',
};

/**
 * Test soruları. set: soru sorulurken diyagramın durumu; reveal: yanıttan sonra oynatılan gösterim.
 * fill: kurallara uygun n elektron; put: [alt katman, kutu, spin] eklemeleri (kural dışı olabilir).
 */
export const QUIZ = [
  {
    q: '<sub>7</sub>N atomu için çizilen bu orbital şemasında hangi ilke ya da kural çiğnenmiş?',
    opts: ['Aufbau ilkesi', 'Pauli dışlama ilkesi', 'Hund kuralı'],
    a: 2,
    why: 'Boş bir 2p orbitali varken eşleşme yapılmış. Hund kuralına göre üç 2p elektronu üç orbitale birer birer ve aynı spinle yerleşir.',
    set: { fill: 4, put: [['2p', 0, 1], ['2p', 0, -1], ['2p', 1, 1]], z: 7 },
    reveal: { fill: 7 },
  },
  {
    q: '<sub>4</sub>Be atomu için çizilen bu orbital şemasında hangi ilke ya da kural çiğnenmiş?',
    opts: ['Aufbau ilkesi', 'Pauli dışlama ilkesi', 'Hund kuralı'],
    a: 1,
    why: '2s orbitalindeki iki elektron aynı yönlü çizilmiş. Pauli dışlama ilkesine göre aynı orbitaldeki iki elektronun spinleri zıt olmalıdır.',
    set: { fill: 2, put: [['2s', 0, 1], ['2s', 0, 1]], z: 4 },
    reveal: { fill: 4 },
  },
  {
    q: '<sub>3</sub>Li atomu için çizilen bu orbital şemasında hangi ilke ya da kural çiğnenmiş?',
    opts: ['Aufbau ilkesi', 'Pauli dışlama ilkesi', 'Hund kuralı'],
    a: 0,
    why: '2s boşken elektron daha yüksek enerjili 2p’ye konmuş. Aufbau ilkesine göre önce en düşük enerjili boş orbital dolar.',
    set: { fill: 2, put: [['2p', 0, 1]], z: 3 },
    reveal: { fill: 3 },
  },
  {
    q: 'Diyagramda <sub>18</sub>Ar görülüyor. <sub>19</sub>K atomunun son elektronu hangi orbitale girer?',
    opts: ['3d', '4s', '3p'],
    a: 1,
    why: '3p dolduktan sonra boş olan en düşük enerjili orbital 4s’dir; 4s’nin enerjisi 3d’den düşüktür.',
    set: { fill: 18 },
    reveal: { fill: 19 },
  },
  {
    q: 'Diyagramda <sub>23</sub>V görülüyor. Sıradaki element <sub>24</sub>Cr’nin dizilimi hangisidir?',
    opts: ['[Ar] 4s<sup>2</sup> 3d<sup>4</sup>', '[Ar] 4s<sup>1</sup> 3d<sup>5</sup>', '[Ar] 3d<sup>6</sup>'],
    a: 1,
    why: 'Yarı dolu 3d<sup>5</sup> küresel simetri sağlar; bu yüzden 4s’deki bir elektron 3d’ye geçer.',
    set: { fill: 23 },
    reveal: { fill: 24 },
  },
  {
    q: 'Hangi atom küresel simetri gösterir?',
    opts: ['<sub>6</sub>C: 1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>2</sup>', '<sub>7</sub>N: 1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>3</sup>', '<sub>8</sub>O: 1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>4</sup>'],
    a: 1,
    why: 'Azotta 2p alt katmanı yarı doludur (p<sup>3</sup>). Son alt katmanı yarı dolu ya da tam dolu olan atomlar küresel simetriktir.',
    set: { fill: 5 },
    reveal: { fill: 7 },
  },
  {
    q: 'Diyagramda <sub>17</sub>Cl görülüyor. Klorun valans elektron sayısı kaçtır?',
    opts: ['5', '7', '17'],
    a: 1,
    why: 'En dış katman 3. katmandır: 3s<sup>2</sup> 3p<sup>5</sup>. 2 + 5 = 7 valans elektron.',
    set: { fill: 17 },
  },
  {
    q: 'Bir p orbitali en fazla kaç elektron alır?',
    opts: ['2', '3', '6'],
    a: 0,
    why: 'Her orbital en fazla 2 elektron alır. p alt katmanında 3 orbital bulunduğu için alt katmanın tamamı 6 elektron alır.',
    set: { fill: 10, row: '2p' },
  },
  {
    q: '<sub>12</sub>Mg atomunun katman elektron dağılımı hangisidir?',
    opts: ['2) 8) 2)', '2) 10)', '2) 2) 8)'],
    a: 0,
    why: '1s<sup>2</sup> | 2s<sup>2</sup> 2p<sup>6</sup> | 3s<sup>2</sup>: 1. katmanda 2, 2. katmanda 8, 3. katmanda 2 elektron vardır.',
    set: { fill: 12 },
  },
  {
    q: 'Elektron dizilimi 1s<sup>2</sup> 2s<sup>2</sup> 2p<sup>6</sup> 3s<sup>2</sup> 3p<sup>4</sup> olan element periyodik tabloda nerededir?',
    opts: ['3. periyot, 16. grup (6A)', '4. periyot, 6. grup (6B)', '3. periyot, 4. grup (4B)'],
    a: 0,
    why: 'En yüksek katman numarası 3 olduğu için 3. periyottadır. Valans elektron sayısı 2 + 4 = 6 olduğu için 6A, yani 16. gruptadır: kükürt.',
    set: { fill: 16 },
  },
];

export const QUIZ_LEN = 8;
